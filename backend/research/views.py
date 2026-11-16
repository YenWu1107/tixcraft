import json

from django.http import JsonResponse
from django.utils.dateparse import parse_datetime
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import Feedback, UIEvent

# 本站 React Router 對應的 page_id（見 src/tracker/tracker.js 的 pageIdFromPath）
VALID_PAGES = {"home", "search", "event", "zone", "quantity", "verify", "login", "payment", "success", "register"}
REQUIRED_FIELDS = ["event_id", "session_id", "seq", "event_type", "page_id", "occurred_at"]


def _error(message, status=400):
    return JsonResponse({"success": False, "message": message}, status=status)


@require_GET
@ensure_csrf_cookie
def csrf(request):
    """React 開發模式（5173）不是 Django 送出的頁面，需要這支 API 來取得 csrftoken cookie"""
    return JsonResponse({"success": True})


@require_POST
@csrf_protect
def receive_event(request):
    """接收 tracker.js 的操作紀錄 → 檢查 → 寫入 Neon，回傳資料庫 id"""
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return _error("JSON 格式錯誤")
    if not isinstance(data, dict):
        return _error("資料格式錯誤")

    missing = [f for f in REQUIRED_FIELDS if data.get(f) is None]
    if missing:
        return _error("缺少必要欄位：" + "、".join(missing))

    occurred_at = parse_datetime(str(data["occurred_at"]))
    if occurred_at is None or occurred_at.tzinfo is None:
        return _error("occurred_at 必須是含時區的 ISO 時間")
    try:
        seq = int(data["seq"])
    except (TypeError, ValueError):
        return _error("seq 必須是整數")
    if seq < 0:
        return _error("seq 必須是整數")

    extra = data.get("data", {})
    if not isinstance(extra, dict):
        return _error("data 必須是 JSON 物件")

    # 同一個 event_id 重送不會重複寫入（回傳原本那筆）
    record, created = UIEvent.objects.get_or_create(
        event_id=str(data["event_id"])[:100],
        defaults=dict(
            session_id=str(data["session_id"])[:100],
            seq=seq,
            event_type=str(data["event_type"])[:50],
            page_id=str(data["page_id"])[:100],
            target_id=str(data.get("target_id") or "")[:200],
            occurred_at=occurred_at,
            ui_version=str(data.get("ui_version") or "")[:50],
            test_phase=str(data.get("test_phase") or "")[:50],
            data=extra,
        ),
    )
    return JsonResponse({
        "success": True,
        "message": "操作紀錄已儲存" if created else "此事件已存在，未重複寫入",
        "id": record.id,
    })


@require_POST
@csrf_protect
def receive_feedback(request):
    """接收使用者的按讚／倒讚與意見，驗證後寫入 Neon"""
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return _error("JSON 格式錯誤")
    if not isinstance(data, dict):
        return _error("資料格式錯誤")

    page_id = data.get("page_id")
    rating = data.get("rating")
    comment = data.get("comment")

    if page_id not in VALID_PAGES:
        return _error("頁面識別碼錯誤")
    if rating not in ("like", "dislike"):
        return _error("請選擇按讚或倒讚")
    if not isinstance(comment, str) or not comment.strip():
        return _error("請填寫意見")
    if len(comment.strip()) > 2000:
        return _error("意見不可超過 2000 字")

    record = Feedback.objects.create(page_id=page_id, rating=rating, comment=comment.strip())
    return JsonResponse({"success": True, "message": "感謝你的回饋，意見已儲存！", "id": record.id})
