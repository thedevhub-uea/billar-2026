import json
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.utils import timezone

from .models import CloudSave, LedgerEntry, Run

User = get_user_model()
PASSWORD = "billar-chaos-2026"  # gitleaks:allow (fake password used only in tests)


def envelope(revision=1, best=0):
    return {
        "schemaVersion": 1,
        "engineVersion": "0.1.0",
        "revision": revision,
        "data": {"savedAt": "2026-12-01T10:00:00Z", "game": None, "profile": {"bestRound": best}},
    }


class ApiTestCase(TestCase):
    def setUp(self):
        # Enforce CSRF like a real browser would.
        self.client = Client(enforce_csrf_checks=True)

    def csrf_token(self, client=None):
        client = client or self.client
        client.get("/api/v1/auth/csrf")
        return client.cookies["csrftoken"].value

    def call(self, method, url, body=None, client=None):
        client = client or self.client
        token = self.csrf_token(client)
        return getattr(client, method)(
            url,
            data=json.dumps(body) if body is not None else None,
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

    def register(self, username="mafer", client=None):
        return self.call(
            "post", "/api/v1/auth/register", {"username": username, "password": PASSWORD}, client
        )


class AuthTests(ApiTestCase):
    def test_register_logs_in_and_returns_profile(self):
        res = self.register()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()["username"], "mafer")
        self.assertEqual(res.json()["chips"], 0)
        self.assertEqual(self.client.get("/api/v1/profile").status_code, 200)

    def test_post_without_csrf_is_rejected(self):
        res = self.client.post(
            "/api/v1/auth/register",
            data=json.dumps({"username": "x", "password": PASSWORD}),
            content_type="application/json",
        )
        self.assertEqual(res.status_code, 403)

    def test_weak_password_and_duplicate_username(self):
        res = self.call("post", "/api/v1/auth/register", {"username": "a", "password": "123"})
        self.assertEqual(res.status_code, 400)
        self.register()
        other = Client(enforce_csrf_checks=True)
        self.assertEqual(self.register(client=other).status_code, 409)

    def test_me_reports_session(self):
        self.assertEqual(self.client.get("/api/v1/auth/me").json(), {"user": None})
        self.register()
        self.assertEqual(self.client.get("/api/v1/auth/me").json()["user"]["username"], "mafer")

    def test_login_logout(self):
        User.objects.create_user("ana", password=PASSWORD)
        bad = self.call("post", "/api/v1/auth/login", {"username": "ana", "password": "nope"})
        self.assertEqual(bad.status_code, 400)
        ok = self.call("post", "/api/v1/auth/login", {"username": "ana", "password": PASSWORD})
        self.assertEqual(ok.status_code, 200)
        self.call("post", "/api/v1/auth/logout")
        self.assertEqual(self.client.get("/api/v1/profile").status_code, 401)

    def test_delete_account_removes_everything(self):
        self.register()
        self.call("put", "/api/v1/sync", {"baseRevision": 0, "envelope": envelope()})
        wrong = self.call("post", "/api/v1/profile/delete", {"password": "wrong"})
        self.assertEqual(wrong.status_code, 400)
        res = self.call("post", "/api/v1/profile/delete", {"password": PASSWORD})
        self.assertEqual(res.status_code, 200)
        self.assertFalse(User.objects.filter(username="mafer").exists())
        self.assertEqual(CloudSave.objects.count(), 0)


class SyncTests(ApiTestCase):
    def test_requires_login(self):
        self.assertEqual(self.client.get("/api/v1/sync").status_code, 401)

    def test_empty_then_upload_then_download_from_other_computer(self):
        self.register()
        self.assertEqual(self.client.get("/api/v1/sync").json(), {
            "revision": 0, "envelope": None, "updatedAt": None,
        })
        res = self.call("put", "/api/v1/sync", {"baseRevision": 0, "envelope": envelope(best=5)})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["revision"], 1)

        # Same user, another computer (new client, new session).
        laptop = Client(enforce_csrf_checks=True)
        self.call("post", "/api/v1/auth/login", {"username": "mafer", "password": PASSWORD}, laptop)
        data = laptop.get("/api/v1/sync").json()
        self.assertEqual(data["revision"], 1)
        self.assertEqual(data["envelope"]["data"]["profile"]["bestRound"], 5)

    def test_stale_upload_gets_409_with_server_copy(self):
        self.register()
        self.call("put", "/api/v1/sync", {"baseRevision": 0, "envelope": envelope(best=1)})
        res = self.call("put", "/api/v1/sync", {"baseRevision": 0, "envelope": envelope(best=2)})
        self.assertEqual(res.status_code, 409)
        self.assertEqual(res.json()["envelope"]["data"]["profile"]["bestRound"], 1)

    def test_rejects_invalid_envelopes(self):
        self.register()
        for bad in [None, "x", {"schemaVersion": "1"}, {**envelope(), "data": []}]:
            res = self.call("put", "/api/v1/sync", {"baseRevision": 0, "envelope": bad})
            self.assertEqual(res.status_code, 400, bad)

    def test_rejects_huge_saves(self):
        self.register()
        big = envelope()
        big["data"]["blob"] = "x" * (300 * 1024)
        res = self.call("put", "/api/v1/sync", {"baseRevision": 0, "envelope": big})
        self.assertEqual(res.status_code, 413)

    def test_users_cannot_see_each_other(self):
        self.register("one")
        self.call("put", "/api/v1/sync", {"baseRevision": 0, "envelope": envelope(best=9)})
        other = Client(enforce_csrf_checks=True)
        self.register("two", client=other)
        self.assertIsNone(other.get("/api/v1/sync").json()["envelope"])


class RunTests(ApiTestCase):
    def start(self):
        res = self.call("post", "/api/v1/runs", {"seed": "abc", "engineVersion": "0.1.0"})
        self.assertEqual(res.status_code, 201)
        return res.json()["id"]

    def age_run(self, run_id, seconds):
        Run.objects.filter(pk=run_id).update(started_at=timezone.now() - timedelta(seconds=seconds))

    def test_server_computes_chips_from_ledger(self):
        self.register()
        run_id = self.start()
        self.age_run(run_id, 600)
        res = self.call("post", f"/api/v1/runs/{run_id}/finish", {"roundsReached": 4, "chips": 9999})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["chipsEarned"], 3)  # client "chips" field is ignored
        self.assertEqual(self.client.get("/api/v1/profile").json()["chips"], 3)
        self.assertEqual(LedgerEntry.objects.count(), 1)

    def test_cannot_finish_twice_or_too_fast(self):
        self.register()
        run_id = self.start()
        fast = self.call("post", f"/api/v1/runs/{run_id}/finish", {"roundsReached": 20})
        self.assertEqual(fast.status_code, 400)
        self.age_run(run_id, 600)
        self.assertEqual(
            self.call("post", f"/api/v1/runs/{run_id}/finish", {"roundsReached": 2}).status_code, 200
        )
        self.assertEqual(
            self.call("post", f"/api/v1/runs/{run_id}/finish", {"roundsReached": 2}).status_code, 409
        )

    def test_cannot_finish_someone_elses_run(self):
        self.register("one")
        run_id = self.start()
        other = Client(enforce_csrf_checks=True)
        self.register("two", client=other)
        res = self.call("post", f"/api/v1/runs/{run_id}/finish", {"roundsReached": 1}, other)
        self.assertEqual(res.status_code, 404)


class HealthTests(TestCase):
    def test_health(self):
        self.assertEqual(self.client.get("/api/v1/health").json(), {"status": "ok"})
