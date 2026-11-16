from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Feedback",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("page_id", models.CharField(max_length=100, verbose_name="頁面識別碼")),
                ("rating", models.CharField(choices=[("like", "按讚"), ("dislike", "倒讚")], max_length=10, verbose_name="頁面評價")),
                ("comment", models.TextField(max_length=2000, verbose_name="意見內容")),
                ("created_at", models.DateTimeField(auto_now_add=True, verbose_name="送出時間")),
            ],
            options={
                "verbose_name": "意見回饋",
                "verbose_name_plural": "意見回饋",
                "ordering": ["-id"],
            },
        ),
        migrations.CreateModel(
            name="UIEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("event_id", models.CharField(max_length=100, unique=True, verbose_name="事件識別碼")),
                ("session_id", models.CharField(db_index=True, max_length=100, verbose_name="使用階段識別碼")),
                ("seq", models.PositiveIntegerField(verbose_name="事件順序")),
                ("event_type", models.CharField(max_length=50, verbose_name="操作類型")),
                ("page_id", models.CharField(max_length=100, verbose_name="頁面識別碼")),
                ("target_id", models.CharField(blank=True, default="", max_length=200, verbose_name="操作元件")),
                ("occurred_at", models.DateTimeField(verbose_name="操作發生時間")),
                ("created_at", models.DateTimeField(auto_now_add=True, verbose_name="資料庫寫入時間")),
                ("ui_version", models.CharField(blank=True, default="", max_length=50, verbose_name="介面版本")),
                ("test_phase", models.CharField(blank=True, default="", max_length=50, verbose_name="測試階段")),
                ("data", models.JSONField(blank=True, default=dict, verbose_name="附加資料")),
            ],
            options={
                "verbose_name": "操作紀錄",
                "verbose_name_plural": "操作紀錄",
                "ordering": ["-id"],
            },
        ),
    ]
