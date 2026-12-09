from django.conf import settings
from django.db import models
from django.db.models import Sum


class CloudSave(models.Model):
    """The player's synced save. One per user; `revision` grows on every accepted upload."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cloud_save"
    )
    revision = models.PositiveIntegerField(default=0)
    # The SaveEnvelope exactly as the client sent it (schemaVersion, engineVersion, revision, data).
    envelope = models.JSONField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"Save of {self.user} (rev {self.revision})"


class Run(models.Model):
    """A roguelike run started on the server, used to award permanent Chips (Fichas)."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="runs")
    seed = models.CharField(max_length=64)
    engine_version = models.CharField(max_length=32)
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    rounds_reached = models.PositiveIntegerField(default=0)
    # Optional shot log for later verification/replays (docs/05, section 7).
    shot_log = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self) -> str:
        return f"Run {self.pk} of {self.user}"


class LedgerEntry(models.Model):
    """
    Movements of permanent Chips. The balance is ALWAYS the sum of the ledger:
    the server never accepts a balance sent by the client (RNF-12).
    """

    class Reason(models.TextChoices):
        RUN_REWARD = "run_reward", "Run reward"
        PURCHASE = "purchase", "Purchase"
        ADJUSTMENT = "adjustment", "Manual adjustment"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ledger"
    )
    amount = models.IntegerField()
    reason = models.CharField(max_length=20, choices=Reason.choices)
    run = models.OneToOneField(Run, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    @staticmethod
    def balance_for(user) -> int:
        return LedgerEntry.objects.filter(user=user).aggregate(total=Sum("amount"))["total"] or 0
