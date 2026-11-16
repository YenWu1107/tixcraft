from django.urls import path

from . import views

# 注意：/api/events/ 已經是「活動列表」API，所以操作紀錄改用 /api/ui-events/
urlpatterns = [
    path("csrf/", views.csrf, name="csrf"),
    path("ui-events/", views.receive_event, name="receive_event"),
    path("feedback/", views.receive_feedback, name="receive_feedback"),
]
