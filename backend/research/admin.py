from django.contrib import admin

from .models import Feedback, UIEvent


@admin.register(UIEvent)
class UIEventAdmin(admin.ModelAdmin):
    list_display = ("id", "event_type", "page_id", "target_id", "seq", "session_id", "occurred_at", "ui_version", "test_phase")
    list_filter = ("event_type", "page_id", "test_phase", "ui_version")
    search_fields = ("event_id", "session_id", "target_id")
    date_hierarchy = "occurred_at"


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ("id", "page_id", "rating", "comment", "created_at")
    list_filter = ("rating", "page_id")
    search_fields = ("comment",)
