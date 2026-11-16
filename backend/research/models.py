from django.db import models


class UIEvent(models.Model):
    """Week 11：前端 tracker.js 傳來的一筆操作紀錄（誰、何時、在哪頁、做了什麼）"""

    # 事件識別
    event_id = models.CharField("事件識別碼", max_length=100, unique=True)
    session_id = models.CharField("使用階段識別碼", max_length=100, db_index=True)
    seq = models.PositiveIntegerField("事件順序")
    # 操作位置
    event_type = models.CharField("操作類型", max_length=50)
    page_id = models.CharField("頁面識別碼", max_length=100)
    target_id = models.CharField("操作元件", max_length=200, blank=True, default="")
    # 事件時間
    occurred_at = models.DateTimeField("操作發生時間")
    created_at = models.DateTimeField("資料庫寫入時間", auto_now_add=True)
    # 測試資訊
    ui_version = models.CharField("介面版本", max_length=50, blank=True, default="")
    test_phase = models.CharField("測試階段", max_length=50, blank=True, default="")
    # 附加資料
    data = models.JSONField("附加資料", default=dict, blank=True)

    class Meta:
        verbose_name = "操作紀錄"
        verbose_name_plural = "操作紀錄"
        ordering = ["-id"]

    def __str__(self):
        return f"{self.session_id}#{self.seq} {self.event_type}/{self.target_id}"


class Feedback(models.Model):
    """Week 11 延伸：使用者對頁面的按讚／倒讚與意見"""

    RATING_CHOICES = [
        ("like", "按讚"),
        ("dislike", "倒讚"),
    ]
    page_id = models.CharField("頁面識別碼", max_length=100)
    rating = models.CharField("頁面評價", max_length=10, choices=RATING_CHOICES)
    comment = models.TextField("意見內容", max_length=2000)
    created_at = models.DateTimeField("送出時間", auto_now_add=True)

    class Meta:
        verbose_name = "意見回饋"
        verbose_name_plural = "意見回饋"
        ordering = ["-id"]

    def __str__(self):
        return f"{self.page_id} - {self.get_rating_display()}"
