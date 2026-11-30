from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET

from .models import TIER_CHOICES, Event

TIER_KEYS = [k for k, _ in TIER_CHOICES]
# 沒有設定「票價等級」的活動：依 LUMEN 的比例，以「最低票價」換算
LUMEN_PRICES = {"vip": 6800, "rock": 4800, "stand": 3800, "upper": 2800, "back": 1800}


def tiers_json(e):
    saved = {t.key: t.price for t in e.tiers.all()}
    out = []
    for key in TIER_KEYS:
        price = saved.get(key)
        if price is None:
            price = int(LUMEN_PRICES[key] / 1800 * e.price / 100 + 0.5) * 100
        out.append({"id": key, "price": price})
    return out


def upcoming_sessions(e, today):
    """還沒結束的場次（日期 >= 今天，以台北時間計算）。"""
    return [s for s in e.sessions.all() if s.date >= today]


def is_on_sale_now(e, today):
    """「即將開賣」的活動，到了開賣日就自動變成「熱賣中」。"""
    return e.status == "soon" and e.sale_date is not None and e.sale_date <= today


def is_expired(e, today):
    """所有場次都已結束 → 前台不再顯示（資料庫裡的資料不會被刪除）。"""
    if e.sessions.all():
        return not upcoming_sessions(e, today)
    return e.starts_at < today


def sessions_json(e, today, status):
    on_sale = is_on_sale_now(e, today)
    rows = [
        {
            "id": s.id,
            "date": s.date.isoformat(),
            "time": s.time.strftime("%H:%M"),
            "status": ("hot" if on_sale and s.status in ("", "soon") else s.status) or status,
            "desc": s.desc,
            "extra": s.is_extra,
            "doors": s.doors,
            "qrOpen": s.qr_open,
        }
        for s in upcoming_sessions(e, today)
    ]
    if not rows:  # 後台還沒建立場次時，用首場日期自動產生 1 場，避免前台壞掉
        rows = [{
            "id": f"auto-{e.slug}", "date": e.starts_at.isoformat(), "time": "19:30", "status": status,
            "desc": "演出約 150 分鐘", "extra": False, "doors": "", "qrOpen": "",
        }]
    return rows


def event_json(e, today):
    poster = e.poster_image or f"/images/poster-{e.slug}.webp"
    on_sale = is_on_sale_now(e, today)
    status = "hot" if on_sale else e.status
    sessions = sessions_json(e, today, status)
    return {
        "id": e.slug,
        "en": e.en,
        "sub": e.sub,
        "title": e.title,
        "shortTitle": e.short_title or None,
        "date": e.date_text,
        "startsAt": sessions[0]["date"],  # 搜尋與排序用：取「下一場」的日期
        "venue": e.venue,
        "region": e.region,
        "category": e.category,
        "price": e.price,
        "status": status,
        "note": "" if on_sale else e.note,
        "saleAt": e.sale_at_text,
        "saleDate": e.sale_date.isoformat() if e.sale_date else None,
        "art": e.art,
        "poster": poster,
        "banner": e.banner_image or poster,
        "about": e.about,
        "address": e.address,
        "organizer": e.organizer,
        "sessions": sessions,
        "tiers": tiers_json(e),
    }


@require_GET
def event_list(request):
    today = timezone.localdate()  # settings.TIME_ZONE = Asia/Taipei
    qs = Event.objects.filter(is_published=True).prefetch_related("sessions", "tiers")
    events = [e for e in qs if not is_expired(e, today)]  # 已依 sort_order、首場日期排序

    def section(e):
        return "hot" if is_on_sale_now(e, today) and e.home_section == "soon" else e.home_section

    def hero_tag(e):
        return e.hero_tag.replace("即將開賣", "熱賣中") if is_on_sale_now(e, today) else e.hero_tag

    hero = sorted((e for e in events if e.hero_enabled), key=lambda e: e.hero_order)
    return JsonResponse({
        "events": [event_json(e, today) for e in events],
        "hot": [e.slug for e in events if section(e) == "hot"],
        "soon": [e.slug for e in events if section(e) == "soon"],
        "hero": [
            {
                "eventId": e.slug,
                "tag": hero_tag(e),
                "watermark": e.hero_watermark,
                "dateText": e.hero_date_text,
                "image": e.hero_image or e.banner_image or e.poster_image or f"/images/poster-{e.slug}.webp",
                "position": e.hero_position or "center 30%",
            }
            for e in hero
        ],
    })
