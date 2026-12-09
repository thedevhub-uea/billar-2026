from django.contrib import admin

from .models import CloudSave, LedgerEntry, Run


@admin.register(CloudSave)
class CloudSaveAdmin(admin.ModelAdmin):
    list_display = ("user", "revision", "updated_at")
    search_fields = ("user__username",)


@admin.register(Run)
class RunAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "seed", "rounds_reached", "started_at", "finished_at")
    list_filter = ("finished_at",)


@admin.register(LedgerEntry)
class LedgerEntryAdmin(admin.ModelAdmin):
    list_display = ("user", "amount", "reason", "created_at")
    list_filter = ("reason",)
