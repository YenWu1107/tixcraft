import uuid

from django.http import HttpResponseForbidden
from django.test import Client, TestCase, override_settings
from django.utils import timezone

from .models import Feedback, UIEvent


def csrf_failure(request, reason=""):
    # Django 4.2 搭配 Python 3.14 時，測試環境渲染內建 403 頁會出錯，測試改用簡單回應
    return HttpResponseForbidden("csrf failed")


def make_event(**over):
    event = {
        "event_id": str(uuid.uuid4()),
        "session_id": "week11_test",
        "seq": 1,
        "event_type": "nav_click",
        "page_id": "home",
        "target_id": "nav_programs",
        "occurred_at": timezone.now().isoformat(),
        "ui_version": "tixcraft-w11-v1",
        "test_phase": "self_test",
        "data": {},
    }
    event.update(over)
    return event


class UIEventApiTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_HOST="127.0.0.1")

    def post(self, payload):
        return self.client.post("/api/ui-events/", payload, content_type="application/json")

    def test_saves_event_and_returns_id(self):
        event = make_event()
        res = self.post(event)
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["success"])
        self.assertEqual(UIEvent.objects.filter(event_id=event["event_id"]).count(), 1)
        self.assertEqual(UIEvent.objects.get(event_id=event["event_id"]).id, res.json()["id"])

    def test_duplicate_event_id_not_saved_twice(self):
        event = make_event()
        self.post(event)
        self.post(event)
        self.assertEqual(UIEvent.objects.filter(event_id=event["event_id"]).count(), 1)

    def test_missing_required_field_is_400(self):
        event = make_event()
        del event["page_id"]
        self.assertEqual(self.post(event).status_code, 400)
        self.assertEqual(UIEvent.objects.count(), 0)

    def test_bad_json_is_400(self):
        res = self.client.post("/api/ui-events/", "{壞掉", content_type="application/json")
        self.assertEqual(res.status_code, 400)

    def test_get_is_405(self):
        self.assertEqual(self.client.get("/api/ui-events/").status_code, 405)

    @override_settings(CSRF_FAILURE_VIEW="research.tests.csrf_failure")
    def test_csrf_is_enforced(self):
        strict = Client(HTTP_HOST="127.0.0.1", enforce_csrf_checks=True)
        res = strict.post("/api/ui-events/", make_event(), content_type="application/json")
        self.assertEqual(res.status_code, 403)
        strict.get("/api/csrf/")  # 取得 csrftoken cookie
        token = strict.cookies["csrftoken"].value
        res = strict.post(
            "/api/ui-events/", make_event(), content_type="application/json", HTTP_X_CSRFTOKEN=token
        )
        self.assertEqual(res.status_code, 200)


class FeedbackApiTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_HOST="127.0.0.1")

    def post(self, payload):
        return self.client.post("/api/feedback/", payload, content_type="application/json")

    def test_like_and_dislike_saved(self):
        for rating in ("like", "dislike"):
            res = self.post({"page_id": "home", "rating": rating, "comment": "測試意見"})
            self.assertEqual(res.status_code, 200)
            self.assertEqual(Feedback.objects.get(id=res.json()["id"]).rating, rating)

    def test_blank_comment_rejected(self):
        res = self.post({"page_id": "home", "rating": "like", "comment": "   "})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(Feedback.objects.count(), 0)

    def test_invalid_rating_and_page_rejected(self):
        self.assertEqual(self.post({"page_id": "home", "rating": "meh", "comment": "x"}).status_code, 400)
        self.assertEqual(self.post({"page_id": "nope", "rating": "like", "comment": "x"}).status_code, 400)

    def test_too_long_comment_rejected(self):
        res = self.post({"page_id": "home", "rating": "like", "comment": "字" * 2001})
        self.assertEqual(res.status_code, 400)
