"""
JSON API for accounts, sync and runs (docs/05-arquitectura-y-contratos.md, section 7).

Authentication: Django session cookie. Every request that changes data must carry the
CSRF token in the X-CSRFToken header (Django's CsrfViewMiddleware checks it).
"""

import json
from functools import wraps

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.http import HttpRequest, JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .models import CloudSave, LedgerEntry, Run

User = get_user_model()

# Anti-cheat sanity limits for runs.
MIN_SECONDS_PER_ROUND = 15
MAX_ROUNDS = 100


class BadRequest(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def error(message: str, status: int) -> JsonResponse:
    return JsonResponse({"error": message}, status=status)


def read_json(request: HttpRequest) -> dict:
    if len(request.body) > settings.MAX_SAVE_BYTES:
        raise BadRequest("Request too large", 413)
    try:
        data = json.loads(request.body or b"{}")
    except json.JSONDecodeError as exc:
        raise BadRequest("Invalid JSON") from exc
    if not isinstance(data, dict):
        raise BadRequest("Expected a JSON object")
    return data


def api_view(require_login: bool = False):
    """Turns BadRequest into JSON errors and optionally requires a logged-in user."""

    def decorator(view):
        @wraps(view)
        def wrapper(request, *args, **kwargs):
            if require_login and not request.user.is_authenticated:
                return error("Authentication required", 401)
            try:
                return view(request, *args, **kwargs)
            except BadRequest as exc:
                return error(str(exc), exc.status)

        return wrapper

    return decorator


def profile_json(user) -> dict:
    return {
        "username": user.username,
        "email": user.email,
        "chips": LedgerEntry.balance_for(user),
        "dateJoined": user.date_joined.isoformat(),
    }


# ---------------------------------------------------------------------------- auth


@require_GET
@ensure_csrf_cookie
def csrf(request):
    """Sets the csrftoken cookie. The frontend calls this once at startup."""
    return JsonResponse({"ok": True})


@require_POST
@api_view()
def register(request):
    data = read_json(request)
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    email = str(data.get("email", "")).strip()

    if not username or len(username) > 30:
        raise BadRequest("Username must have between 1 and 30 characters")
    try:
        User.username_validator(username)
    except ValidationError as exc:
        raise BadRequest("Invalid username") from exc
    candidate = User(username=username, email=email)
    try:
        validate_password(password, user=candidate)
    except ValidationError as exc:
        return JsonResponse({"error": "Weak password", "details": exc.messages}, status=400)
    try:
        user = User.objects.create_user(username=username, password=password, email=email)
    except IntegrityError:
        raise BadRequest("Username already taken", 409)
    login(request, user)
    return JsonResponse(profile_json(user), status=201)


@require_POST
@api_view()
def login_view(request):
    data = read_json(request)
    user = authenticate(
        request, username=str(data.get("username", "")), password=str(data.get("password", ""))
    )
    if user is None:
        return error("Wrong username or password", 400)
    login(request, user)
    return JsonResponse(profile_json(user))


@require_GET
def me(request):
    """Who is logged in. Always 200 so the browser console stays clean when nobody is."""
    user = request.user if request.user.is_authenticated else None
    return JsonResponse({"user": profile_json(user) if user else None})


@require_POST
@api_view()
def logout_view(request):
    logout(request)
    return JsonResponse({"ok": True})


@require_GET
@api_view(require_login=True)
def profile(request):
    return JsonResponse(profile_json(request.user))


@require_POST
@api_view(require_login=True)
def delete_account(request):
    """Deletes the user and everything linked to it (RNF-15). Asks for the password again."""
    data = read_json(request)
    if not request.user.check_password(str(data.get("password", ""))):
        return error("Wrong password", 400)
    user = request.user
    logout(request)
    user.delete()
    return JsonResponse({"ok": True})


# ---------------------------------------------------------------------------- sync


def save_json(save: CloudSave | None) -> dict:
    if save is None:
        return {"revision": 0, "envelope": None, "updatedAt": None}
    return {
        "revision": save.revision,
        "envelope": save.envelope,
        "updatedAt": save.updated_at.isoformat() if save.updated_at else None,
    }


def validate_envelope(envelope) -> dict:
    if not isinstance(envelope, dict):
        raise BadRequest("envelope must be an object")
    for field in ("schemaVersion", "revision"):
        value = envelope.get(field)
        if not isinstance(value, int) or isinstance(value, bool) or value < 0:
            raise BadRequest(f"envelope.{field} must be a non-negative integer")
    if not isinstance(envelope.get("engineVersion"), str):
        raise BadRequest("envelope.engineVersion must be a string")
    if not isinstance(envelope.get("data"), dict):
        raise BadRequest("envelope.data must be an object")
    return envelope


@require_http_methods(["GET", "PUT"])
@api_view(require_login=True)
def sync(request):
    """
    GET  -> {revision, envelope, updatedAt}
    PUT  {baseRevision, envelope} -> stores it if baseRevision matches the server revision,
         otherwise 409 with the server copy so the client can resolve the conflict.
    """
    if request.method == "GET":
        return JsonResponse(save_json(CloudSave.objects.filter(user=request.user).first()))

    data = read_json(request)
    base = data.get("baseRevision")
    if not isinstance(base, int) or isinstance(base, bool) or base < 0:
        raise BadRequest("baseRevision must be a non-negative integer")
    envelope = validate_envelope(data.get("envelope"))

    with transaction.atomic():
        save, _ = CloudSave.objects.select_for_update().get_or_create(user=request.user)
        if save.revision != base:
            return JsonResponse(save_json(save), status=409)
        save.envelope = envelope
        save.revision += 1
        save.save()
    return JsonResponse(save_json(save))


# ---------------------------------------------------------------------------- runs


@require_POST
@api_view(require_login=True)
def start_run(request):
    data = read_json(request)
    seed = str(data.get("seed", ""))[:64]
    engine_version = str(data.get("engineVersion", ""))[:32]
    if not seed:
        raise BadRequest("seed is required")
    run = Run.objects.create(user=request.user, seed=seed, engine_version=engine_version)
    return JsonResponse({"id": run.pk, "startedAt": run.started_at.isoformat()}, status=201)


def chips_for(rounds_reached: int) -> int:
    """Permanent Chips earned by a run: one per round won. Tune with the balance simulator."""
    return max(0, rounds_reached - 1)


@require_POST
@api_view(require_login=True)
def finish_run(request, run_id: int):
    """
    The client sends how far it got; the SERVER decides how many Chips that is worth
    and writes them in the ledger. A run can only be finished once.
    """
    data = read_json(request)
    rounds = data.get("roundsReached")
    if not isinstance(rounds, int) or isinstance(rounds, bool) or not 1 <= rounds <= MAX_ROUNDS:
        raise BadRequest(f"roundsReached must be an integer between 1 and {MAX_ROUNDS}")
    shot_log = data.get("shotLog", [])
    if not isinstance(shot_log, list):
        raise BadRequest("shotLog must be a list")

    with transaction.atomic():
        run = Run.objects.select_for_update().filter(pk=run_id, user=request.user).first()
        if run is None:
            return error("Run not found", 404)
        if run.finished_at is not None:
            return error("Run already finished", 409)
        now = timezone.now()
        elapsed = (now - run.started_at).total_seconds()
        # Reject impossible speeds instead of trusting the client.
        if elapsed < (rounds - 1) * MIN_SECONDS_PER_ROUND:
            return error("Run finished too fast", 400)
        run.finished_at = now
        run.rounds_reached = rounds
        run.shot_log = shot_log
        run.save()
        chips = chips_for(rounds)
        if chips:
            LedgerEntry.objects.create(
                user=request.user, amount=chips, reason=LedgerEntry.Reason.RUN_REWARD, run=run
            )
    return JsonResponse({"chipsEarned": chips, "chips": LedgerEntry.balance_for(request.user)})


@require_GET
def health(request):
    """Used by the deployment to check the server is alive."""
    return JsonResponse({"status": "ok"})
