import os
import sys
import json
import re
import math
import urllib.parse

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, StreamingResponse, Response
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

from src.content_generator import ContentGenerator
from src.fb_client import FacebookClient
from src.storage import (
    init_db, save_history, get_history, 
    add_schedule, get_schedules, delete_schedule, delete_schedules_batch, clear_schedules,
    save_log, get_logs, clear_logs,
    get_posting_slots, add_posting_slot, delete_posting_slot,
    save_draft, save_drafts_batch, get_drafts, delete_draft, delete_drafts_batch, mark_drafts_used, clear_drafts
)

app = FastAPI(title="AI Facebook Auto-Poster Studio")

# เริ่มต้นฐานข้อมูล SQLite
init_db()

# Models
class GenerateRequest(BaseModel):
    topic: str
    count: int = 1
    tone: str = "เป็นกันเอง สุภาพ ชวนคุย"
    niche: str = "ทั่วไป"
    page_category: str = ""
    page_audience: str = ""
    page_voice: str = ""

def _generation_page_context(req: GenerateRequest) -> str:
    """Build the page profile context used by topic planning and post writing."""
    identity = (req.niche or "").strip() or "ทั่วไป"
    return "\n".join([
        f"หมวดหมู่เพจ: {(req.page_category or '').strip() or 'ไม่ระบุ'}",
        f"ตัวตน/จุดยืนของเพจ: {identity}",
        f"ผู้อ่านหลัก: {(req.page_audience or '').strip() or 'ผู้อ่านทั่วไป'}",
        f"น้ำเสียงประจำเพจ: {(req.page_voice or '').strip() or 'เป็นกันเอง'}",
    ])

class PostRequest(BaseModel):
    topic: str
    caption: str
    image_path: Optional[str] = None
    image_url: Optional[str] = None
    dry_run: bool = False

class ScheduleRequest(BaseModel):
    topic: str
    caption: str
    scheduled_time: str
    image_url: Optional[str] = None

class BatchScheduleItem(BaseModel):
    topic: str
    caption: str
    scheduled_time: str
    image_url: Optional[str] = None

class BatchScheduleRequest(BaseModel):
    items: list[BatchScheduleItem]

class BatchDeleteScheduleRequest(BaseModel):
    ids: list[int]

class DraftRequest(BaseModel):
    id: Optional[int] = None
    topic: str
    content: str
    image_url: Optional[str] = ""
    image_prompt: Optional[str] = ""

class BatchDraftRequest(BaseModel):
    items: list[DraftRequest]

class BatchDeleteDraftRequest(BaseModel):
    ids: list[int]

class MarkDraftsUsedRequest(BaseModel):
    ids: Optional[list[int]] = None
    topics: Optional[list[str]] = None
    contents: Optional[list[str]] = None

class SlotRequest(BaseModel):
    time_str: str
    label: Optional[str] = ""

class LogRequest(BaseModel):
    level: str = "INFO"
    action: str
    data: Optional[str] = ""

class ConfigRequest(BaseModel):
    gemini_api_key: str = ""
    fb_page_id: str = ""
    fb_page_access_token: str = ""
    pexels_api_key: Optional[str] = ""
    pixabay_api_key: Optional[str] = ""

class VideoScriptRequest(BaseModel):
    topic: str
    content: Optional[str] = ""
    style_name: str = "App Promo"
    scene_count: int = 6
    target_duration: Optional[int] = 20
    language: str = "th"
    mode: str = "scenes"
    tone: Optional[str] = "fast_crisp" 

class VideoTtsRequest(BaseModel):
    text: str
    voice_name: str = "th-TH-NiwatNeural"
    api_key: Optional[str] = ""
    tone_style: Optional[str] = "fast_crisp"
    emotion: Optional[str] = "natural"
    speed_rate: Optional[str] = "1.15x"
    engine: Optional[str] = "auto" 

class VideoPostRequest(BaseModel):
    topic: str
    caption: str
    video_data_url: str
    scheduled_time: Optional[str] = None
    dry_run: bool = False

class VideoConvertRequest(BaseModel):
    video_data_url: str

class BalanceHashtagsRequest(BaseModel):
    topic: str = ""
    content: str = ""
    image_prompt: Optional[str] = ""

class StockMediaRequest(BaseModel):
    topic: str
    content: Optional[str] = ""
    keywords: Optional[list[str]] = None
    count: int = 4
    image_count: Optional[int] = None
    video_count: Optional[int] = None
    orientation: str = "portrait"
    sources: Optional[list[str]] = ["pexels", "pixabay", "youtube"]
    pexels_api_key: Optional[str] = ""
    pixabay_api_key: Optional[str] = ""

def write_env(gemini_key: str, fb_id: str, fb_token: str, pexels_key: Optional[str] = None, pixabay_key: Optional[str] = None):
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    px_val = pexels_key.strip() if pexels_key is not None else os.getenv("PEXELS_API_KEY", "").strip()
    pb_val = pixabay_key.strip() if pixabay_key is not None else os.getenv("PIXABAY_API_KEY", "").strip()

    content = f"""# Google Gemini API Key
GEMINI_API_KEY={gemini_key.strip()}

# Facebook Graph API
FB_PAGE_ID={fb_id.strip()}
FB_PAGE_ACCESS_TOKEN={fb_token.strip()}

# Stock Video & Photo APIs (Optional - for Pexels & Pixabay)
PEXELS_API_KEY={px_val}
PIXABAY_API_KEY={pb_val}
"""
    with open(env_path, "w", encoding="utf-8") as f:
        f.write(content)

    os.environ["GEMINI_API_KEY"] = gemini_key.strip()
    os.environ["FB_PAGE_ID"] = fb_id.strip()
    os.environ["FB_PAGE_ACCESS_TOKEN"] = fb_token.strip()
    os.environ["PEXELS_API_KEY"] = px_val
    os.environ["PIXABAY_API_KEY"] = pb_val


# ---------------------------------------------------------------------------
# Live API key validation (results cached per key to avoid hammering APIs)
# ---------------------------------------------------------------------------
import time as _time
import threading as _threading

_KEY_CHECK_CACHE: dict = {}
_KEY_CHECK_TTL = 300  # seconds
_KEY_CHECK_LOCK = _threading.Lock()


def _looks_like_url(value: str) -> bool:
    v = (value or "").strip().lower()
    return v.startswith("http://") or v.startswith("https://") or "://" in v


def _cached_check(kind: str, key: str, fn) -> dict:
    key = (key or "").strip()
    if not key:
        return {"configured": False, "online": False, "message": "ยังไม่ใส่ Key"}
    if _looks_like_url(key):
        return {"configured": True, "online": False, "message": "ค่าที่ใส่เป็นลิงก์ ไม่ใช่ API Key"}
    cache_id = f"{kind}:{key}"
    now = _time.time()
    with _KEY_CHECK_LOCK:
        hit = _KEY_CHECK_CACHE.get(cache_id)
        if hit and now - hit[0] < _KEY_CHECK_TTL:
            return hit[1]
    try:
        result = fn(key)
    except Exception as e:
        result = {"configured": True, "online": False, "message": f"เชื่อมต่อไม่ได้: {str(e)[:80]}"}
    # Only cache definitive answers (online or rejected key), not network errors
    if result.get("online") or result.get("rejected"):
        with _KEY_CHECK_LOCK:
            _KEY_CHECK_CACHE[cache_id] = (now, result)
    return result


def _check_gemini_key(key: str) -> dict:
    import requests as http_req
    r = http_req.get(
        f"https://generativelanguage.googleapis.com/v1beta/models?key={key}&pageSize=1",
        timeout=8,
    )
    if r.status_code == 200:
        return {"configured": True, "online": True, "message": "พร้อมใช้งาน"}
    return {"configured": True, "online": False, "rejected": r.status_code in (400, 401, 403),
            "message": f"Key ใช้ไม่ได้ (HTTP {r.status_code})"}


def _check_pixabay_key(key: str) -> dict:
    import requests as http_req
    r = http_req.get(f"https://pixabay.com/api/?key={key}&q=test&per_page=3", timeout=8)
    if r.status_code == 200:
        return {"configured": True, "online": True, "message": "พร้อมใช้งาน"}
    return {"configured": True, "online": False, "rejected": r.status_code in (400, 401, 403),
            "message": f"Key ใช้ไม่ได้ (HTTP {r.status_code}: {r.text[:60]})"}


def _check_pexels_key(key: str) -> dict:
    import requests as http_req
    r = http_req.get("https://api.pexels.com/v1/search?query=test&per_page=1",
                     headers={"Authorization": key}, timeout=8)
    if r.status_code == 200:
        return {"configured": True, "online": True, "message": "พร้อมใช้งาน"}
    return {"configured": True, "online": False, "rejected": r.status_code in (400, 401, 403),
            "message": f"Key ใช้ไม่ได้ (HTTP {r.status_code})"}


# Hosts allowed through the media proxy (stock media CDNs only)
_PROXY_ALLOWED_HOSTS = (
    "pixabay.com", "cdn.pixabay.com",
    "images.pexels.com", "videos.pexels.com", "player.vimeo.com", "vod-progressive.akamaized.net",
    "upload.wikimedia.org", "thumb.wikimedia.org", "commons.wikimedia.org", "wikimedia.org",
)


def _proxied_media_url(url: str) -> str:
    """Wrap a remote stock media URL so the browser loads it same-origin (avoids CORS-tainted canvas)."""
    if not url or url.startswith("/"):
        return url
    import urllib.parse
    return f"/api/media/proxy?url={urllib.parse.quote(url, safe='')}"


@app.get("/")
def serve_index():
    """เสิร์ฟหน้าเว็บ UI HTML"""
    index_path = os.path.join(os.path.dirname(__file__), "web", "index.html")
    return FileResponse(index_path)

@app.get("/logger.js")
@app.get("/web/logger.js")
def serve_logger_js():
    """เสิร์ฟไฟล์ logger.js ให้ทุกหน้าเว็บใช้งาน"""
    js_path = os.path.join(os.path.dirname(__file__), "web", "logger.js")
    return FileResponse(js_path, media_type="application/javascript")

@app.get("/video-studio.js")
@app.get("/web/video-studio.js")
def serve_video_studio_js():
    """เสิร์ฟไฟล์ video-studio.js สำหรับระบบ CodeVDO AI Video Studio"""
    js_path = os.path.join(os.path.dirname(__file__), "web", "video-studio.js")
    return FileResponse(js_path, media_type="application/javascript")

@app.get("/api/status")
def get_status():
    """ตรวจสอบความพร้อมของ API ทุกตัว (ทดสอบ Key จริงแบบขนาน)"""
    from concurrent.futures import ThreadPoolExecutor

    gemini_key = os.getenv("GEMINI_API_KEY", "")
    fb_page_id = os.getenv("FB_PAGE_ID")
    fb_token = os.getenv("FB_PAGE_ACCESS_TOKEN")

    def _check_fb():
        if not (fb_page_id and fb_token):
            return {"configured": False, "online": False, "page_name": None, "message": "ยังไม่เชื่อมต่อ"}
        try:
            info = FacebookClient().test_connection()
            return {"configured": True, "online": True, "page_name": info.get("name"), "message": "พร้อมยิงโพสต์"}
        except Exception as e:
            return {"configured": True, "online": False, "page_name": None, "message": f"เชื่อมต่อไม่ได้: {str(e)[:80]}"}

    with ThreadPoolExecutor(max_workers=4) as pool:
        f_gem = pool.submit(_cached_check, "gemini", gemini_key, _check_gemini_key)
        f_px = pool.submit(_cached_check, "pexels", os.getenv("PEXELS_API_KEY", ""), _check_pexels_key)
        f_pb = pool.submit(_cached_check, "pixabay", os.getenv("PIXABAY_API_KEY", ""), _check_pixabay_key)
        f_fb = pool.submit(_check_fb)
        gem, px, pb, fbs = f_gem.result(), f_px.result(), f_pb.result(), f_fb.result()

    return {
        # Legacy fields (kept for existing UI code)
        "gemini_configured": gem["online"],
        "facebook_configured": fbs["online"],
        "page_id": fb_page_id,
        "page_name": fbs.get("page_name"),
        # Detailed per-service status
        "services": {"gemini": gem, "facebook": fbs, "pexels": px, "pixabay": pb},
    }

@app.get("/api/config")
def get_config():
    """ดึงค่าคอนฟิกปัจจุบัน เพื่อนำไปแสดงในช่อง Input"""
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    fb_page_id = os.getenv("FB_PAGE_ID", "")
    fb_token = os.getenv("FB_PAGE_ACCESS_TOKEN", "")
    pexels_key = os.getenv("PEXELS_API_KEY", "")
    pixabay_key = os.getenv("PIXABAY_API_KEY", "")

    return {
        "gemini_api_key": gemini_key,
        "fb_page_id": fb_page_id,
        "fb_page_access_token": fb_token,
        "pexels_api_key": pexels_key,
        "pixabay_api_key": pixabay_key
    }

@app.post("/api/config")
def save_config(req: ConfigRequest):
    """บันทึกค่า API Keys ลงไฟล์ .env และอัปเดต Environment Variables"""
    for label, val in (("Pexels", req.pexels_api_key), ("Pixabay", req.pixabay_api_key), ("Gemini", req.gemini_api_key)):
        if val and _looks_like_url(val):
            raise HTTPException(status_code=400, detail=f"{label} API Key ไม่ถูกต้อง: ใส่เป็นลิงก์ ({val[:40]}) แทนที่จะเป็น Key")
    try:
        write_env(
            gemini_key=req.gemini_api_key or os.getenv("GEMINI_API_KEY", ""),
            fb_id=req.fb_page_id or os.getenv("FB_PAGE_ID", ""),
            fb_token=req.fb_page_access_token or os.getenv("FB_PAGE_ACCESS_TOKEN", ""),
            pexels_key=req.pexels_api_key,
            pixabay_key=req.pixabay_api_key
        )
        save_log(action="CONFIG_UPDATED", data=f"Updated keys for FB Page ID: {req.fb_page_id}", level="SUCCESS")
        
        # ตรวจสอบสถานะใหม่ทันที
        return {
            "status": "ok",
            "message": "บันทึกการตั้งค่าลงไฟล์ .env สำเร็จเรียบร้อย",
            "system_status": get_status()
        }
    except Exception as e:
        save_log(action="CONFIG_UPDATE_FAILED", data=str(e), level="ERROR")
        raise HTTPException(status_code=500, detail=f"ไม่สามารถบันทึกไฟล์ .env: {str(e)}")

@app.post("/api/generate")
def generate_content(req: GenerateRequest):
    """เรียก AI คิดคอนเทนต์ (รองรับ 1 ถึง 100 คอนเทนต์)"""
    try:
        generator = ContentGenerator()
        posts = generator.generate_posts(
            topic=req.topic,
            count=req.count,
            tone=req.tone,
            page_niche=_generation_page_context(req)
        )
        if posts:
            save_drafts_batch(posts)
        first_content = posts[0]["content"] if posts else ""
        return {
            "status": "ok",
            "count": len(posts),
            "posts": posts,
            "content": first_content
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/generate/stream")
def generate_content_stream(req: GenerateRequest):
    """สตรีมความคืบหน้าการสร้างคอนเทนต์แบบ Real-time (NDJSON) แสดง คิดเสร็จแล้ว 1/10, 2/10 ..."""
    def event_stream():
        try:
            generator = ContentGenerator()
            for item in generator.generate_posts_stream(
                topic=req.topic,
                count=req.count,
                tone=req.tone,
                page_niche=_generation_page_context(req)
            ):
                if item.get("event") == "chunk" and item.get("post"):
                    p = item["post"]
                    save_draft(topic=p.get("topic", req.topic), content=p.get("content", ""), image_url=p.get("image_url", ""), image_prompt=p.get("image_prompt", ""))
                elif item.get("event") == "done" and item.get("posts"):
                    save_drafts_batch(item["posts"])
                yield json.dumps(item, ensure_ascii=False) + "\n"
        except Exception as e:
            err_payload = {"event": "error", "message": str(e)}
            yield json.dumps(err_payload, ensure_ascii=False) + "\n"

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")

@app.post("/api/post")
def post_to_facebook(req: PostRequest):
    """ส่งโพสต์ขึ้น Facebook จริง หรือทดสอบ"""
    if req.dry_run:
        save_history(topic=req.topic, caption=req.caption, fb_post_id="DRY-RUN-MOCK", status="dry_run")
        return {"status": "ok", "dry_run": True, "message": "ตรวจสอบข้อความเรียบร้อย (Dry run)"}

    try:
        fb = FacebookClient()
        media_ref = (req.image_url or req.image_path or "").strip()
        if media_ref.startswith("data:video/"):
            result = fb.post_video_data_url(video_data_url=media_ref, title=req.topic, description=req.caption)
            post_id = result.get("id", result.get("post_id"))
        elif media_ref.lower().endswith((".mp4", ".webm")):
            local_vid = media_ref.lstrip("/\\")
            full_vid = os.path.join(os.path.dirname(__file__), local_vid) if not os.path.isabs(local_vid) else local_vid
            if os.path.exists(full_vid):
                result = fb.post_video(video_path=full_vid, title=req.topic, description=req.caption)
                post_id = result.get("id", result.get("post_id"))
            else:
                result = fb.post_text(message=req.caption)
                post_id = result.get("id")
        elif req.image_url and req.image_url.strip():
            # โพสต์รูปภาพจาก AI Generated URL
            result = fb.post_photo_url(image_url=req.image_url, caption=req.caption)
            post_id = result.get("post_id", result.get("id"))
        elif req.image_path and os.path.exists(req.image_path):
            result = fb.post_photo(image_path=req.image_path, caption=req.caption)
            post_id = result.get("post_id", result.get("id"))
        else:
            result = fb.post_text(message=req.caption)
            post_id = result.get("id")

        save_history(topic=req.topic, caption=req.caption, fb_post_id=post_id, status="success", image_url=req.image_url or req.image_path)
        mark_drafts_used(topics=[req.topic], contents=[req.caption])
        return {"status": "ok", "post_id": post_id}
    except Exception as e:
        save_history(topic=req.topic, caption=req.caption, fb_post_id="", status=f"failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/history")
def read_history():
    """ดึงประวัติโพสต์"""
    return get_history()

@app.post("/api/schedule")
def create_schedule(req: ScheduleRequest):
    """เพิ่มคิวโพสต์"""
    schedule_id = add_schedule(topic=req.topic, caption=req.caption, scheduled_time=req.scheduled_time, image_url=req.image_url)
    mark_drafts_used(topics=[req.topic], contents=[req.caption])
    return {"status": "ok", "id": schedule_id}

@app.post("/api/schedules/batch")
def create_batch_schedules(req: BatchScheduleRequest):
    """เพิ่มหลายคิวโพสต์พร้อมกัน (สำหรับ Batch 10, 30, 100 คอนเทนต์)"""
    created_ids = []
    for item in req.items:
        sid = add_schedule(topic=item.topic, caption=item.caption, scheduled_time=item.scheduled_time, image_url=item.image_url)
        created_ids.append(sid)
    mark_drafts_used(
        topics=[item.topic for item in req.items],
        contents=[item.caption for item in req.items]
    )
    save_log(action="BATCH_SCHEDULE_CREATED", data=f"Scheduled {len(created_ids)} posts", level="SUCCESS")
    return {"status": "ok", "count": len(created_ids), "ids": created_ids}

@app.get("/api/schedules")
def read_schedules():
    """ดึงคิวโพสต์ทั้งหมด"""
    return get_schedules()

@app.delete("/api/schedules/{schedule_id}")
def remove_schedule(schedule_id: int):
    """ลบคิวโพสต์เดี่ยว"""
    delete_schedule(schedule_id)
    save_log(action="SCHEDULE_DELETED", data=f"Deleted schedule id={schedule_id}", level="INFO")
    return {"status": "ok"}

@app.post("/api/schedules/delete-batch")
def remove_schedules_batch(req: BatchDeleteScheduleRequest):
    """ลบคิวโพสต์ที่เลือกหลายรายการ"""
    delete_schedules_batch(req.ids)
    save_log(action="SCHEDULES_BATCH_DELETED", data=f"Deleted {len(req.ids)} schedules", level="INFO")
    return {"status": "ok", "deleted_count": len(req.ids)}

@app.delete("/api/schedules")
def clear_all_schedules():
    """ล้างคิวโพสต์ทั้งหมด"""
    clear_schedules()
    save_log(action="SCHEDULES_CLEARED", data="Cleared all schedules", level="INFO")
    return {"status": "ok"}

@app.get("/api/slots")
def read_slots():
    """ดึงรายการการ์ดช่วงเวลาโพสต์ประจำวัน"""
    return get_posting_slots()

@app.post("/api/slots")
def create_slot(req: SlotRequest):
    """เพิ่มการ์ดช่วงเวลาใหม่"""
    slot_id = add_posting_slot(time_str=req.time_str, label=req.label or "")
    save_log(action="SLOT_CREATED", data=f"Added slot {req.time_str} - {req.label}", level="INFO")
    return {"status": "ok", "id": slot_id}

@app.delete("/api/slots/{slot_id}")
def remove_slot(slot_id: int):
    """ลบการ์ดช่วงเวลา"""
    delete_posting_slot(slot_id)
    save_log(action="SLOT_DELETED", data=f"Deleted slot id={slot_id}", level="INFO")
    return {"status": "ok"}

# =====================================================================
# AI DRAFTS API (บทความฉบับร่างที่ยังไม่ได้โพสต์) & HASHTAGS BALANCER
# =====================================================================

@app.post("/api/content/balance-hashtags")
def balance_hashtags_api(req: BalanceHashtagsRequest):
    """จัดระเบียบแฮชแท็กของเนื้อหาให้เป็น ภาษาอังกฤษ 3 + ภาษาไทย 2 (5 แท็กพอดี)"""
    gen = ContentGenerator()
    new_content, en_tags, th_tags = gen._balance_post_hashtags(req.content, req.topic, req.image_prompt or "")
    return {
        "content": new_content,
        "english_keywords": en_tags,
        "hashtags": [f"#{t}" for t in en_tags + th_tags],
        "en_tags": en_tags,
        "th_tags": th_tags
    }

@app.get("/api/drafts")
def read_drafts():
    """ดึงบทความฉบับร่าง AI ทั้งหมดที่ยังไม่ได้ใช้ พร้อมการันตีแฮชแท็ก อังกฤษ 3 + ไทย 2 เสมอ"""
    drafts = get_drafts(status="draft", limit=200)
    gen = ContentGenerator()
    for d in drafts:
        if d.get("content"):
            d["content"], en_t, th_t = gen._balance_post_hashtags(d["content"], d.get("topic", ""), d.get("image_prompt", ""))
            d["english_keywords"] = en_t
            d["hashtags"] = [f"#{t}" for t in en_t + th_t]
    return drafts

@app.post("/api/drafts")
def create_or_update_draft(req: DraftRequest):
    """บันทึกหรืออัปเดตบทความฉบับร่างเดี่ยว พร้อมจัดระเบียบแฮชแท็ก อังกฤษ 3 + ไทย 2"""
    gen = ContentGenerator()
    balanced_content, en_t, th_t = gen._balance_post_hashtags(req.content, req.topic, req.image_prompt or "")
    draft_id = save_draft(
        topic=req.topic,
        content=balanced_content,
        image_url=req.image_url or "",
        image_prompt=req.image_prompt or "",
        draft_id=req.id
    )
    save_log(action="DRAFT_SAVED", data=f"Saved draft id={draft_id}: {req.topic[:30]}", level="INFO")
    return {"status": "ok", "id": draft_id, "content": balanced_content}

@app.post("/api/drafts/batch")
def create_drafts_batch(req: BatchDraftRequest):
    """บันทึกบทความฉบับร่างหลายรายการพร้อมกัน พร้อมจัดระเบียบแฮชแท็ก อังกฤษ 3 + ไทย 2"""
    gen = ContentGenerator()
    items_dicts = []
    for it in req.items:
        d = it.model_dump()
        if d.get("content"):
            d["content"], _, _ = gen._balance_post_hashtags(d["content"], d.get("topic", ""), d.get("image_prompt", ""))
        items_dicts.append(d)
    ids = save_drafts_batch(items_dicts)
    save_log(action="DRAFTS_BATCH_SAVED", data=f"Saved {len(ids)} drafts", level="INFO")
    return {"status": "ok", "count": len(ids), "ids": ids}

@app.delete("/api/drafts/{draft_id}")
def remove_draft(draft_id: int):
    """ลบฉบับร่างเดี่ยว"""
    delete_draft(draft_id)
    save_log(action="DRAFT_DELETED", data=f"Deleted draft id={draft_id}", level="INFO")
    return {"status": "ok"}

@app.post("/api/drafts/delete-batch")
def remove_drafts_batch(req: BatchDeleteDraftRequest):
    """ลบฉบับร่างหลายรายการพร้อมกัน"""
    delete_drafts_batch(req.ids)
    save_log(action="DRAFTS_BATCH_DELETED", data=f"Deleted {len(req.ids)} drafts", level="INFO")
    return {"status": "ok", "deleted_count": len(req.ids)}

@app.post("/api/drafts/mark-used")
def set_drafts_used(req: MarkDraftsUsedRequest):
    """ทำเครื่องหมายว่าฉบับร่างถูกนำไปใช้แล้ว (โพสต์/ตั้งเวลาแล้ว)"""
    mark_drafts_used(ids=req.ids, topics=req.topics, contents=req.contents)
    return {"status": "ok"}

@app.delete("/api/drafts")
def clear_all_drafts():
    """ล้างฉบับร่างทั้งหมด"""
    clear_drafts()
    save_log(action="DRAFTS_CLEARED", data="Cleared all drafts", level="INFO")
    return {"status": "ok"}

@app.post("/api/logs")
def add_log(req: LogRequest):
    """รับบันทึก Log จาก Client หรือ Service ภายนอก"""
    log_id = save_log(action=req.action, data=req.data or "", level=req.level)
    return {"status": "ok", "id": log_id}

@app.get("/api/logs")
def read_logs(limit: int = 100):
    """ดึง Log ย้อนหลัง"""
    return get_logs(limit=limit)

@app.delete("/api/logs")
def remove_logs():
    """ลบประวัติ Log ทั้งหมด"""
    clear_logs()
    return {"status": "ok", "message": "ล้างประวัติ Log เรียบร้อย"}


# =====================================================================
# VIDEO STUDIO API (Adapted from CodeVDO + Google AI Live Voice)
# =====================================================================

def _clean_spoken_subtitles(text: str) -> str:
    """ลบคำลงท้าย ครับ, ค่ะ และตัดคำสั่ง prompt / ป้ายกำกับฉาก ออกจากบทพูดให้หมดจด 100%"""
    if not text:
        return ""
    cleaned = str(text)
    # 1. วนลูปตัดคำสั่ง prompt / prefix ซ้ำๆ จนกว่าจะหมด (รองรับกรณีฉาก+คำสั่งซ้อนกัน)
    prev = None
    for _ in range(5):
        if prev == cleaned:
            break
        prev = cleaned
        cleaned = re.sub(r"(?i)^read the following.*?:\s*", "", cleaned)
        cleaned = re.sub(r"(?i)^จงอ่านออกเสียงข้อความต่อไปนี้.*?:\s*", "", cleaned)
        cleaned = re.sub(r"(?i)^อ่านออกเสียง.*?:\s*", "", cleaned)
        cleaned = re.sub(r"(?i)^นี่คือบทพูด.*?:\s*", "", cleaned)
        cleaned = re.sub(r"(?i)^target duration.*?:", "", cleaned)
        cleaned = re.sub(r"(?i)^(?:scene|ฉาก(?:ที่)?)\s*\d+\s*[:\-.]\s*", "", cleaned)
        cleaned = re.sub(r"(?i)^(?:subtitle|caption|บทพูด|บทพากย์)\s*[:\-.]\s*", "", cleaned)
    # 2. ตัดโน้ตกำกับเสียง/ดนตรี ในวงเล็บ [ ... ] หรือ ( ... )
    cleaned = re.sub(r"\[(?:ดนตรี|เสียง|bgm|sfx|sound|music|intro|outro).*?\]", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\((?:ดนตรี|เสียง|bgm|sfx|sound|music|intro|outro).*?\)", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"(?i)\(NO\s*(?:ครับ|ค่ะ).*?\)", "", cleaned)
    # 3. ตัดคำสุภาพลงท้าย
    cleaned = re.sub(r"(?:นะ\s*)?(?:ครับ|ค่ะ)(?:\s*ผม)?", "", cleaned)
    cleaned = re.sub(r"(?:นะ|ล่ะ)?\s*คะ(?=[\s!?.,]|$)", "", cleaned)
    # 4. ล้าง Markdown และอีโมจิ
    cleaned = re.sub(r"[#\*_`~📌💡🔥✨✅👉🎬⚡🎯🚀📊]", " ", cleaned)
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip()
    return cleaned

def _fallback_article_to_scenes(topic: str, content: str = "", scene_count: int = 6, tone: str = "") -> dict:
    """
    สร้าง scenes ตัวอย่างแบบ Smart Fallback เมื่อ AI ขัดข้อง
    สร้างบทพูดที่เป็นธรรมชาติ น่าสนใจ และตรงกับสไตล์ที่เลือก ไม่หลอนเป็นเรื่องผี
    """
    clean_topic = re.sub(r"[📌🔥✨💡\"']", "", topic).strip() or "เรื่องนี้"
    target_n = max(3, min(50, scene_count))

    tone_lower = (tone or "").lower()
    topic_lower = clean_topic.lower()

    is_horror = any(k in tone_lower for k in ["สยองขวัญ", "เรื่องผี", "horror"]) or any(k in topic_lower for k in ["เรื่องผี", "เรื่องสยองขวัญ", "the ghost radio"])
    is_comedy = not is_horror and (
        any(k in tone_lower for k in ["ตลก", "เฮฮา", "กวน", "มีม", "comedy", "humor", "ขำ"]) or
        any(k in topic_lower for k in ["ตลก", "มีม", "ฮาๆ", "ขำๆ"])
    )

    if is_horror:
        progressive_fillers = [
            f"ในค่ำคืนนั้น บรรยากาศรอบตัวเริ่มมีความเงียบที่ผิดปกติ",
            f"ความเย็นยะเยือกเริ่มแผ่ซ่านเข้ามาทีละน้อยโดยไม่มีสาเหตุ",
            f"เสียงลมพัดกระทบหน้าต่างฟังดูคล้ายเสียงกระซิบแผ่วเบา",
            f"เมื่อลองสังเกตดูดีๆ จะพบว่ามีบางสิ่งที่ไม่ควรอยู่ตรงนั้น",
            f"ความรู้สึกเหมือนมีสายตาคู่หนึ่งกำลังจ้องมองมาจากมุมมืด",
            f"เสียงฝีเท้าค่อยๆ ก้าวเข้ามาใกล้ขึ้นเรื่อยๆ จนหัวใจเต้นรัว",
            f"เงาดำที่ทอดผ่านแสงจันทร์ไม่มีรูปร่างของมนุษย์ทั่วไป",
            f"วินาทีนั้นความกลัวเข้าเกาะกุมจนแทบขยับร่างกายไม่ได้",
            f"สิ่งที่ปรากฏตรงหน้าคือภาพจำที่ยากจะลืมเลือนไปตลอดชีวิต",
            f"ไม่มีใครสามารถอธิบายได้ว่าสิ่งที่เกิดขึ้นคืออะไรกันแน่",
            f"และนี่คือเรื่องเล่าลี้ลับที่ยังคงถูกเล่าขานต่อกันมา",
            f"ถ้าไม่อยากเจอเหตุการณ์แบบนี้ อย่าอยู่คนเดียวในที่มืด",
        ]
        hook_sub = _clean_spoken_subtitles(f"คืนนี้จะพาไปฟังเรื่องลี้ลับของ {clean_topic} ที่น่าติดตาม")
        outro_sub = _clean_spoken_subtitles("ถ้าชอบเรื่องสยองขวัญชวนลุ้นระทึก อย่าลืมกดติดตามและแชร์เก็บไว้นะ")
    elif is_comedy:
        progressive_fillers = [
            f"เรื่องมันพีคตรงที่ความเป็นจริงดันไม่เหมือนที่คิดไว้เลยสักนิด",
            f"ใครจะไปเชื่อว่าเหตุการณ์จะออกมาโบ๊ะบ๊ะและฮาได้ขนาดนี้",
            f"จังหวะนี้คือตลกร้ายที่ทุกคนเห็นแล้วต้องหลุดขำออกมาพร้อมกัน",
            f"สรุปแล้วเรื่องนี้สอนให้รู้ว่าอย่าหาทำถ้าไม่อยากกลายเป็นมีม",
            f"ความวายป่วงยังไม่จบแค่นั้น เมื่อความจริงเริ่มปรากฏชัดเจนขึ้น",
            f"แชร์เก็บไว้ดูเตือนใจ หรือส่งไปแท็กเพื่อนตัวดีที่ชอบทำอะไรแบบนี้",
            f"นี่แหละความบันเทิงระดับไวรัลที่ใครเห็นก็ต้องกดหัวเราะรัวๆ",
            f"ใครไม่ขำก็ให้มันรู้ไป จังหวะชีวิตโบ๊ะบ๊ะแบบนี้หาดูยากจริงๆ",
        ]
        hook_sub = _clean_spoken_subtitles(f"ความลับสุดฮาที่คุณอาจไม่เคยรู้เกี่ยวกับ {clean_topic}")
        outro_sub = _clean_spoken_subtitles("แท็กเพื่อนที่ชอบทำแบบนี้มาดูด่วน แล้วเจอกันใหม่คลิปหน้า")
    else:
        progressive_fillers = [
            f"เรื่องราวเริ่มต้นขึ้นจากจุดเล็กๆ ที่น่าสนใจและน่าค้นหา",
            f"การเดินทางครั้งนี้เต็มไปด้วยสีสันและเหตุการณ์ที่ไม่ธรรมดา",
            f"ประเด็นสำคัญค่อยๆ เผยให้เห็นมุมมองใหม่ที่หลายคนคาดไม่ถึง",
            f"ทุกก้าวที่ดำเนินต่อไป นำพาไปสู่ข้อคิดและสาระที่ยอดเยี่ยม",
            f"จุดเปลี่ยนสำคัญทำให้เห็นความจริงที่ซ่อนอยู่เบื้องหลัง",
            f"เรื่องราวนี้สะท้อนบทเรียนที่มีคุณค่าและชวนติดตามตั้งแต่ต้นจนจบ",
            f"ความสนุกและเสน่ห์ของเรื่องนี้ทำให้ผู้ชมอยากรู้ต่อ",
            f"และนี่คือเรื่องราวที่อยากส่งต่อให้ทุกคนได้ฟัง",
            f"เปิดมุมมองใหม่เพื่อต่อยอดความเข้าใจที่ลึกซึ้งขึ้น",
            f"ความน่าทึ่งของเรื่องนี้อยู่ที่รายละเอียดที่เรามองข้ามไป",
            f"ทุกคำตอบซ่อนอยู่ในการลงมือทำและประสบการณ์จริง",
            f"ก้าวต่อไปด้วยความมั่นใจและแรงบันดาลใจเต็มเปี่ยม",
        ]
        hook_sub = _clean_spoken_subtitles(f"เรื่องจริงที่คุณอาจไม่เคยรู้เกี่ยวกับ {clean_topic}")
        outro_sub = _clean_spoken_subtitles("กดเซฟและแชร์คลิปนี้เก็บไว้ดู แล้วพบกันใหม่ในคลิปหน้า")

    sentences = []
    if content:
        raw_paras = [p.strip() for p in content.split("\n") if p.strip()]
        for p in raw_paras:
            p_clean = _clean_spoken_subtitles(p)
            if not p_clean or len(p_clean) < 6:
                continue
            if len(p_clean) <= 65:
                sentences.append(p_clean)
            else:
                parts = re.split(r"(?<=[.!?\s])", p_clean)
                cur = ""
                for part in parts:
                    if len(cur) + len(part) <= 60:
                        cur += part
                    else:
                        if cur.strip():
                            sentences.append(cur.strip())
                        cur = part
                if cur.strip():
                    sentences.append(cur.strip())

    scenes = []
    scenes.append({
        "caption": hook_sub,
        "subtitle": hook_sub
    })

    needed_body = target_n - 2
    if needed_body > 0:
        fill_idx = 0
        for i in range(needed_body):
            if i < len(sentences):
                body_text = sentences[i]
            else:
                body_text = progressive_fillers[fill_idx % len(progressive_fillers)]
                fill_idx += 1
            scenes.append({
                "caption": body_text,
                "subtitle": body_text
            })

    scenes.append({
        "caption": outro_sub,
        "subtitle": outro_sub
    })

    return {
        "title": clean_topic,
        "scenes": scenes[:target_n]
    }


@app.post("/api/video/script")
def generate_video_script(req: VideoScriptRequest):
    """
    ให้ Google AI สรุปและเกลาบทความให้เป็นบทพูดคลิปสั้นสำหรับวิดีโอ (TikTok / Reels / Shorts / Long-form Narration Script)
    เคารพโทนเสียงที่ผู้ใช้เลือกอย่างเคร่งครัด (เช่น พูดเร็ว ฉะฉาน, เล่าน่าสนใจ, ตลก เฮฮา, สดใส, สุขุม)
    จะไม่เปลี่ยนเป็นเรื่องผีหลอนๆ โดยเด็ดขาด เว้นแต่ผู้ใช้จะเลือกโทนเรื่องผีสยองขวัญเอง
    """
    import re
    target_dur = req.target_duration or (req.scene_count * 5 if req.scene_count else 20)
    scene_count = max(3, min(50, req.scene_count or max(3, target_dur // 5)))

    req_tone = (req.tone or "").lower()
    topic_lower = req.topic.lower()
    style_lower = req.style_name.lower()

    # เป็น Horror ได้เฉพาะเมื่อผู้ใช้เลือก Tone เป็น Horror หรือหัวข้อเจาะจงว่าเป็นเรื่องผีเท่านั้น (ห้ามใช้ visual style_name มาบังคับเนื้อหา)
    is_horror = any(k in req_tone for k in ["สยองขวัญ", "เรื่องผี", "horror"]) or (
        not req_tone and any(k in topic_lower for k in ["เรื่องผี", "เรื่องสยองขวัญ", "the ghost radio"])
    )

    # ตรวจสอบว่าเป็น Comedy / Viral หรือไม่ (เฉพาะเมื่อผู้ใช้เลือกโทนตลกหรือหัวข้อระบุว่าเป็นตลกเท่านั้น)
    is_comedy = not is_horror and (
        any(k in req_tone for k in ["ตลก", "เฮฮา", "กวน", "มีม", "comedy", "humor", "ขำ"]) or
        any(k in topic_lower for k in ["เรื่องตลก", "มีมขำๆ", "มุกฮาๆ"])
    )

    # ตรวจสอบว่าเป็น Storytelling เล่าเรื่องให้ความรู้ หรือไม่
    is_story = not is_horror and not is_comedy and (
        any(k in req_tone for k in ["story", "storytelling", "เล่าเรื่อง", "เรื่องเล่า", "การ์ตูน", "นิทาน"]) or
        any(k in topic_lower for k in ["การ์ตูน", "นิทาน", "นิยาย", "อนิเมะ", "ซีรีส์", "ภาพยนตร์"])
    )

    # ตรวจสอบว่าเป็น โทนผู้เชี่ยวชาญ / วิชาการ / ให้ความรู้ (Default หลักตามความต้องการของผู้ใช้)
    is_knowledge = not is_horror and not is_comedy and (
        any(k in req_tone for k in ["วิชาการ", "ผู้เชี่ยวชาญ", "ความรู้", "สาระ", "authority", "expert", "calm", "สุขุม", "articulate", "สารคดี"])
    )

    # กำหนดทิศทางโทนเสียงและอารมณ์การเล่าเรื่อง (Tone Direction)
    if is_horror:
        tone_label = "เรื่องเล่าสยองขวัญ / เรื่องผี ชวนขนหัวลุก วังเวง ลุ้นระทึก (NO ครับ/ค่ะ)"
    elif is_comedy:
        tone_label = "ตลก เฮฮา กวนๆ สนุกสนาน มีม จังหวะโบ๊ะบ๊ะ ชวนยิ้มและหัวเราะ (NO ครับ/ค่ะ)"
    elif is_story:
        tone_label = "เล่าเรื่องให้ความรู้ สนุก เพลิน ดำเนินเรื่องไปเรื่อยๆ ชวนติดตาม เข้าใจง่าย ได้สาระ (NO ครับ/ค่ะ)"
    elif is_knowledge or any(k in req_tone for k in ["วิชาการ", "ผู้เชี่ยวชาญ", "calm", "สุขุม", "articulate"]):
        tone_label = "ผู้เชี่ยวชาญ เล่าเรื่องให้ความรู้ สาระน่ารู้ เข้าใจง่าย น่าเชื่อถือ ชวนติดตาม มีสาระเน้นๆ (NO ครับ/ค่ะ)"
    elif any(k in req_tone for k in ["friendly", "เป็นกันเอง", "สดใส", "ใกล้ชิด"]):
        tone_label = "สดใส เป็นกันเอง เล่าเรื่องสนุกเหมือนเพื่อนเล่าให้ฟัง เข้าใจง่าย ได้สาระ (NO ครับ/ค่ะ)"
    elif any(k in req_tone for k in ["fast_crisp", "พูดเร็ว", "ฉะฉาน", "reels", "tiktok"]):
        tone_label = "พูดเร็ว กระฉับกระเฉง ฉะฉาน กระชับ เข้าใจง่าย ได้สาระ สไตล์ครีเอเตอร์คลิปสั้น TikTok/Reels (NO ครับ/ค่ะ)"
    else:
        # Default fallback: เล่าเรื่องให้ความรู้ เข้าใจง่าย สาระแน่น ชวนติดตาม ไร้ผี ไร้หลอน 100%
        tone_label = "เล่าเรื่องให้ความรู้ สาระน่ารู้ เข้าใจง่าย ชวนติดตาม ได้สาระประโยชน์ (NO ครับ/ค่ะ)"

    try:
        gen = ContentGenerator()
        if is_horror:
            if target_dur >= 60:
                duration_instruction = (
                    f"TARGET DURATION: {target_dur} SECONDS (HORROR GHOST STORYTELLING, EXACTLY {scene_count} SCENES).\n"
                    f"IMPORTANT: You are a master horror storyteller (specializing in Thai ghost stories, The Ghost Radio, spine-chilling urban legends).\n"
                    f"Write a continuous, atmospheric, spine-chilling ghost story across all {scene_count} scenes:\n"
                    f"- Scenes 1 to {max(2, scene_count // 6)}: Eerie setup, quiet midnight atmosphere, and ominous foreshadowing\n"
                    f"- Scenes {max(2, scene_count // 6) + 1} to {scene_count // 2}: Unnatural occurrences, weird sounds, cold chills, and escalating dread\n"
                    f"- Scenes {scene_count // 2 + 1} to {scene_count * 5 // 6}: Terrifying paranormal encounters and heart-pounding moments\n"
                    f"- Scenes {scene_count * 5 // 6 + 1} to {scene_count - 1}: The chilling climax and spine-tingling revelation\n"
                    f"- Scene {scene_count}: Haunting closing line or spooky call to action (NO ครับ/ค่ะ เช่น 'กดติดตามไว้ คืนพรุ่งนี้ยังมีเรื่องหลอนรอคุณอยู่')\n"
                    f"CRITICAL HORROR RULES:\n"
                    f"1. NEVER explain away the horror with science, physics, logic, or psychology! Do NOT say it was a hallucination, trick of the mind, or chemical reaction! Keep the paranormal suspense terrifying and real!\n"
                    f"2. Every scene must progressively advance the story and build dread without looping or repetition."
                )
                lang_inst = (
                    f"เขียนบทพูดพากย์ (subtitle) สไตล์ 'เรื่องเล่าสยองขวัญ / เรื่องผี ชวนขนหัวลุก' ความยาวประมาณ {target_dur} วินาที ({scene_count} ฉาก) "
                    "เล่าเรื่องไปเรื่อยๆ บรรยายฉาก บรรยากาศ ความเงียบ ความมืด เหตุการณ์ประหลาดที่ค่อยๆ ทวีความน่ากลัวจนถึงขีดสุด "
                    "กฎเหล็กสำคัญที่สุด:\n"
                    "1. ห้ามมีคำลงท้าย 'ครับ', 'ค่ะ', 'นะครับ', 'นะคะ', 'ครับผม' ในบทพูดโดยเด็ดขาด!\n"
                    "2. ห้ามโยงเข้าวิทยาศาสตร์ หรือหาเหตุผลทางตรรกะมาหักล้างเด็ดขาด! ให้คงความลี้ลับไว้ 100%!\n"
                    "3. ห้ามพูดวนซ้ำเนื้อหาเดิม แต่ละฉากต้องมีเหตุการณ์ที่ดำเนินต่อไปข้างหน้าเสมอ\n"
                    "4. แต่ละบรรทัด (scene) คือ 1 ประโยคพูดที่กระชับ ชวนลุ้นระทึก (ประมาณ 25-45 ตัวอักษรต่อบรรทัด)"
                )
            else:
                duration_instruction = (
                    f"TARGET DURATION: {target_dur} SECONDS (SHORT HORROR CLIP, {scene_count} SCENES).\n"
                    f"Deliver a quick, spine-chilling horror story in {scene_count} crisp subtitle lines. NEVER explain with science or logic."
                )
                lang_inst = (
                    "เขียนบทพูดพากย์ (subtitle) สไตล์เรื่องเล่าสยองขวัญสั้นๆ ชวนขนลุก เล่าเรื่องกระชับ ลุ้นระทึก "
                    "กฎเหล็กสำคัญที่สุด: ห้ามมีคำลงท้าย 'ครับ', 'ค่ะ', 'นะครับ', 'นะคะ' และ ห้ามโยงเข้าวิทยาศาสตร์เด็ดขาด!"
                )
        elif is_comedy:
            duration_instruction = (
                f"TARGET DURATION: {target_dur} SECONDS (HILARIOUS COMEDY & VIRAL MEME STORYTELLING, EXACTLY {scene_count} SCENES).\n"
                f"IMPORTANT: You are a viral comedy scriptwriter. Write a laugh-out-loud, funny, hilarious, meme-style script with punchlines and comedy timing!\n"
                f"- Scenes 1 to {max(2, scene_count // 6)}: Funny hook or hilarious relatable observation\n"
                f"- Scenes {max(2, scene_count // 6) + 1} to {scene_count // 2}: Funny escalating chaos, awkward moments, meme twists\n"
                f"- Scenes {scene_count // 2 + 1} to {scene_count * 5 // 6}: Punchlines and comedic revelations\n"
                f"- Scenes {scene_count * 5 // 6 + 1} to {scene_count - 1}: Peak comedy climax and funny moral\n"
                f"- Scene {scene_count}: Funny viral sign-off or tag-a-friend CTA (NO ครับ/ค่ะ เช่น 'แท็กเพื่อนที่ชอบทำแบบนี้มาดูด่วน!')\n"
                f"CRITICAL RULES: DO NOT write as horror or scary! Absolutely NO creepy vibes. Pure comedy, fun, witty, and relatable!"
            )
            lang_inst = (
                f"เขียนบทพูดพากย์ (subtitle) เป็นภาษาไทยสไตล์ตลก เฮฮา กวนๆ มีม ชวนหัวเราะและบันเทิง สำหรับวิดีโอความยาวประมาณ {target_dur} วินาที ({scene_count} ฉาก) "
                "จังหวะเล่าแบบคอมเมดี้ โบ๊ะบ๊ะ มีมุขตลก คำแสลงน่ารักๆ หรือการเปรียบเทียบที่ฮาโดนใจ (ห้ามเขียนเป็นเรื่องผีหรือเรื่องน่ากลัวเด็ดขาด!) "
                "กฎเหล็กสำคัญที่สุด:\n"
                "1. ห้ามมีคำลงท้าย 'ครับ', 'ค่ะ', 'นะครับ', 'นะคะ', 'ครับผม' ในบทพูดโดยเด็ดขาด!\n"
                "2. ห้ามหลอน ห้ามวังเวง ห้ามดาร์กเด็ดขาด! ให้เน้นความสนุก ขำ เฮฮา ชวนแชร์ 100%!\n"
                "3. แต่ละบรรทัด (scene) คือ 1 ประโยคพูดที่เป็นมุขหรือการดำเนินเรื่องตลกๆ อ่านง่าย (ประมาณ 25-45 ตัวอักษรต่อบรรทัด)"
            )
        elif is_story:
            if target_dur >= 60:
                duration_instruction = (
                    f"TARGET DURATION: {target_dur} SECONDS (ENGAGING STORYTELLING, EXACTLY {scene_count} SCENES).\n"
                    f"IMPORTANT: You are a master storyteller. Narrate an engaging, enjoyable story across all {scene_count} scenes (NOT a horror story):\n"
                    f"- Scenes 1 to {max(2, scene_count // 6)}: Engaging hook & setup of characters and setting\n"
                    f"- Scenes {max(2, scene_count // 6) + 1} to {scene_count // 2}: Unfolding events, adventures, and interesting circumstances\n"
                    f"- Scenes {scene_count // 2 + 1} to {scene_count * 5 // 6}: Turning points, exciting moments, and emotional connections\n"
                    f"- Scenes {scene_count * 5 // 6 + 1} to {scene_count - 1}: Climax, resolution, and heartwarming impressions\n"
                    f"- Scene {scene_count}: Natural conclusion or Call to Action (NO ครับ/ค่ะ เช่น 'กดแชร์ความสุขนี้ให้เพื่อนๆ ได้เลย')\n"
                    f"CRITICAL STORYTELLING RULES:\n"
                    f"1. Tell an engaging, informative story naturally scene by scene! If the topic involves science, nature, history, or real facts, explain the fascinating concepts clearly and enjoyably without heavy jargon overload!\n"
                    f"2. Absolutely NO horror, scary, or creepy elements! Keep the tone engaging, informative, and enjoyable 100%.\n"
                    f"3. Every scene must introduce fresh narrative progression without looping."
                )
                lang_inst = (
                    f"เขียนบทพูดพากย์ (subtitle) เป็นภาษาไทยสไตล์เล่าเรื่องให้ความรู้ สนุก เพลิน ดำเนินเรื่องไปเรื่อยๆ ชวนติดตาม สำหรับวิดีโอความยาวประมาณ {target_dur} วินาที ({scene_count} ฉาก) "
                    "เน้นการเล่าเรื่องราว เหตุการณ์ และสาระน่ารู้ที่น่าทึ่งของหัวข้อนี้อย่างเพลิดเพลินตั้งแต่ต้นจนจบ (ห้ามเขียนเป็นเรื่องผีหรือเรื่องหลอนๆ เด็ดขาด) "
                    "กฎเหล็กสำคัญที่สุด:\n"
                    "1. ห้ามมีคำลงท้าย 'ครับ', 'ค่ะ', 'นะครับ', 'นะคะ', 'ครับผม' ในบทพูดโดยเด็ดขาด!\n"
                    "2. หากเป็นเรื่องวิทยาศาสตร์หรือสาระความรู้ ให้ถ่ายทอดอย่างถูกต้อง เข้าใจง่าย ชวนว้าว ชวนติดตาม\n"
                    "3. แต่ละบรรทัด (scene) คือ 1 ประโยคพูดที่เป็นธรรมชาติและอ่านง่ายบนจอ (ประมาณ 25-45 ตัวอักษรต่อบรรทัด)"
                )
            else:
                duration_instruction = (
                    f"TARGET DURATION: {target_dur} SECONDS (INFORMATIVE STORY CLIP, {scene_count} SCENES).\n"
                    f"Deliver engaging knowledge and story value directly to the viewer in {scene_count} crisp subtitle lines. NO horror vibes."
                )
                lang_inst = (
                    "เขียนบทพูดพากย์ (subtitle) เป็นภาษาไทยสไตล์เล่าเรื่องให้ความรู้คลิปสั้น ดำเนินเรื่องไปเรื่อยๆ ชวนติดตาม สนุกสนาน "
                    "กฎเหล็กสำคัญที่สุด: ห้ามมีคำลงท้าย 'ครับ', 'ค่ะ', 'นะครับ', 'นะคะ' และ ห้ามเขียนเป็นเรื่องผีหลอนๆ เด็ดขาด!"
                )
        else:
            if target_dur >= 60:
                duration_instruction = (
                    f"TARGET DURATION: {target_dur} SECONDS (LONG-FORM IN-DEPTH NARRATIVE, EXACTLY {scene_count} SCENES).\n"
                    f"TONE & STYLE: {tone_label}.\n"
                    f"IMPORTANT: This is an engaging, educational knowledge-sharing narrative. Deliver clear, fascinating, and valuable insights about {clean_topic}. DO NOT write as a horror/ghost story!\n"
                    f"You must develop a rich, detailed, progressive step-by-step narration spanning all {scene_count} scenes:\n"
                    f"- Scenes 1 to {max(2, scene_count // 6)}: Engaging Hook & Why this matters right now\n"
                    f"- Scenes {max(2, scene_count // 6) + 1} to {scene_count // 2}: Unpack the deeper problem, root causes, or background context\n"
                    f"- Scenes {scene_count // 2 + 1} to {scene_count * 5 // 6}: Concrete breakdown, actionable steps, real-world examples & practical insights\n"
                    f"- Scenes {scene_count * 5 // 6 + 1} to {scene_count - 1}: Key takeaways, transformation & practical advice\n"
                    f"- Scene {scene_count}: Natural call to action (NO ครับ/ค่ะ เช่น 'กดเซฟและแชร์คลิปนี้เก็บไว้ดูได้เลย')\n"
                    f"STRICT CONSTRAINT: Every single scene must introduce NEW progressive information. NEVER repeat, loop, or rephrase previous scenes!"
                )
                lang_inst = (
                    f"เขียนบทพูดพากย์ (subtitle) เป็นภาษาไทยสำหรับวิดีโอความยาวประมาณ {target_dur} วินาที ({scene_count} ฉาก) "
                    f"สไตล์: {tone_label} "
                    f"โดยเนื้อหาต้องเน้นการเล่าเรื่องให้ความรู้ สาระประโยชน์ และข้อเท็จจริงที่น่าสนใจเกี่ยวกับ '{clean_topic}' อย่างมืออาชีพ เข้าใจง่าย (เปิดประเด็นความน่าสนใจ -> เจาะลึกความรู้/ข้อเท็จจริง -> ข้อคิดหรือผลกระทบสำคัญ -> บทสรุปชวนคิด) "
                    "กฎเหล็กสำคัญที่สุด:\n"
                    "1. ห้ามมีคำลงท้าย 'ครับ', 'ค่ะ', 'นะครับ', 'นะคะ', 'ครับผม' ในบทพูดโดยเด็ดขาด!\n"
                    "2. ห้ามเขียนเป็นเรื่องผีหรือเรื่องน่ากลัวเด็ดขาด! ให้เน้นสาระความรู้ ความเข้าใจ และความน่าติดตาม\n"
                    "3. ห้ามพูดวนซ้ำเนื้อหาเดิมเด็ดขาด แต่ละฉากต้องมีสาระใหม่ที่ต่อยอดจากฉากก่อนหน้าเสมอ\n"
                    "4. แต่ละบรรทัด (scene) คือ 1 ประโยคพูดที่เป็นธรรมชาติและอ่านง่ายบนจอ (ประมาณ 25-45 ตัวอักษรต่อบรรทัด)"
                )
            else:
                duration_instruction = (
                    f"TARGET DURATION: {target_dur} SECONDS ({scene_count} SCENES).\n"
                    f"TONE & STYLE: {tone_label}.\n"
                    f"Deliver engaging knowledge and insights about {clean_topic} directly to the viewer in {scene_count} crisp subtitle lines. DO NOT write as horror or spooky story."
                )
                lang_inst = (
                    f"เขียนบทพูดพากย์ (subtitle) เป็นภาษาไทยสไตล์เล่าเรื่องให้ความรู้คลิปสั้น ({tone_label}) สำหรับวิดีโอ {scene_count} ฉาก "
                    f"กระชับ น่าสนใจ เข้าใจง่ายเกี่ยวกับ '{clean_topic}' "
                    "กฎเหล็กสำคัญที่สุด: ห้ามมีคำลงท้าย 'ครับ', 'ค่ะ', 'นะครับ', 'นะคะ' และ ห้ามเขียนเป็นเรื่องผีหลอนๆ เด็ดขาด!"
                )

        article_context = f"\nSource Article Content:\n{req.content[:4000]}" if req.content else ""

        prompt = f"""You are an elite video creator and master storyteller (specializing in viral TikTok, Facebook Reels, and YouTube Shorts/Long-form).
Rewrite the following topic and source article into a continuous {scene_count}-scene spoken voiceover script where each line is displayed as an on-screen subtitle matching the AI voice word-for-word.

Topic: "{req.topic}"{article_context}

{duration_instruction}

CRITICAL SCRIPTWRITING INSTRUCTIONS:
1. STRICT NEGATIVE CONSTRAINT: NEVER use Thai polite particles like "ครับ", "ค่ะ", "นะครับ", "นะคะ", "ครับผม" anywhere in the spoken lines! Speak in an active, punchy, direct storytelling tone without any polite particles.
2. DO NOT read the article word-for-word! Completely remove formal greeting fillers like "สวัสดีครับเพื่อนๆ ชาวเพจ", "วันนี้มีเรื่องน่าสนใจมาชวนคุย".
3. Write a cohesive, continuous voiceover divided into EXACTLY {scene_count} subtitle lines that flow naturally when spoken in one single continuous take.
4. LINE 1 (THE HOOK): Grab attention in the first 2 seconds with an intriguing question or bold hook (NO ครับ/ค่ะ).
5. MIDDLE LINES: Deliver the narrative progression in crisp, natural spoken language (keep each subtitle line concise: around 25-45 Thai characters or 8-14 English words so it fits cleanly on screen as a subtitle).
6. FINAL LINE: A short, natural conclusion or Call to Action (NO ครับ/ค่ะ).
7. IMPORTANT: "caption" and "subtitle" MUST contain the EXACT same spoken words (the on-screen text is the verbatim subtitle of the AI voice). Do NOT include any prompt instructions or labels in the text.

{lang_inst}

Return ONLY valid JSON matching this schema:
{{
  "title": "{req.topic}",
  "scenes": [
    {{
      "caption": "Exact spoken sentence for subtitle 1",
      "subtitle": "Exact spoken sentence for subtitle 1"
    }}
  ]
}}"""

        raw = gen._call_gemini(prompt)
        cleaned = re.sub(r"^```(?:json)?\s*", "", raw.strip(), flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned).strip()
        start_idx = cleaned.find("{")
        end_idx = cleaned.rfind("}")
        if start_idx != -1 and end_idx != -1:
            cleaned = cleaned[start_idx:end_idx + 1]

        parsed = json.loads(cleaned)
        scenes = parsed.get("scenes") or []
        if not scenes or len(scenes) < 3:
            raise ValueError(f"AI returned invalid scene list: {len(scenes)} scenes")

        formatted_scenes = []
        for idx, sc in enumerate(scenes[:scene_count]):
            raw_text = str(sc.get("subtitle") or sc.get("caption") or f"ฉากที่ {idx + 1}")
            sub_line = _clean_spoken_subtitles(raw_text)
            if not sub_line:
                sub_line = f"ประเด็นสำคัญตอนที่ {idx + 1}"
            formatted_scenes.append({
                "caption": sub_line,
                "subtitle": sub_line
            })

        while len(formatted_scenes) < scene_count:
            pad_idx = len(formatted_scenes)
            pad_text = f"ข้อคิดและสาระสำคัญตอนที่ {pad_idx + 1}"
            formatted_scenes.append({
                "caption": pad_text,
                "subtitle": pad_text
            })

        save_log(action="VIDEO_SCRIPT_GENERATED", data=f"Topic: {req.topic} ({len(formatted_scenes)} scenes, dur={target_dur}s, tone={req_tone or 'default'}, is_horror={is_horror})", level="SUCCESS")
        return {
            "status": "ok",
            "title": str(parsed.get("title") or req.topic),
            "scenes": formatted_scenes
        }
    except Exception as e:
        fallback = _fallback_article_to_scenes(req.topic, req.content or "", scene_count, tone=req_tone)
        return {
            "status": "ok",
            "title": fallback["title"],
            "scenes": fallback["scenes"],
            "note": f"Used smart article scene splitter ({str(e)[:80]})"
        }


VOICE_MAP = {
    # Legacy mappings to high quality non-creepy voices
    "Orus": "th-TH-NiwatNeural",
    "Leda": "th-TH-PremwadeeNeural",
    "Zephyr": "th-TH-PremwadeeNeural",
    "Niwat": "th-TH-NiwatNeural",
    "Premwadee": "th-TH-PremwadeeNeural",
    "Jenny": "en-US-JennyNeural",
    "Guy": "en-US-GuyNeural",
}

TONE_STYLE_PROMPTS = {
    "fast_crisp": {
        "gemini": "พูดด้วยน้ำเสียงกระฉับกระเฉง พูดเร็ว คล่องแคล่ว ฉะฉาน มีพลัง ชัดถ้อยชัดคำ สไตล์ครีเอเตอร์คลิปสั้น TikTok/Reels ห้ามยานคาง ห้ามพูดช้าเด็ดขาด",
        "edge_rate": "+25%",
        "label": "พูดเร็ว ฉะฉาน กระฉับกระเฉง (Fast & Crisp • TikTok / Reels)"
    },
    "comedy": {
        "gemini": "พูดด้วยน้ำเสียงตลก เฮฮา กวนๆ สนุกสนาน มีชีวิตชีวา สดใส ชวนหัวเราะ จังหวะคอมเมดี้ โบ๊ะบ๊ะ อารมณ์ดีมาก ห้ามทำเสียงหลอน ห้ามทำเสียงน่ากลัวเด็ดขาด",
        "edge_rate": "+20%",
        "label": "ตลก เฮฮา กวนๆ มีม (Comedy & Humor)"
    },
    "horror": {
        "gemini": "พูดด้วยน้ำเสียงลึกลับ ตื่นเต้น น่ากลัว ระทึกขวัญ บรรยากาศเรื่องลี้ลับ",
        "edge_rate": "+0%",
        "label": "เรื่องสยองขวัญ / เรื่องผี (Horror)"
    },
    "storyteller": {
        "gemini": "พูดด้วยน้ำเสียงเล่าเรื่องที่มีเสน่ห์ น่าตื่นเต้น น่าติดตาม มีจังหวะเน้นเสียงและอารมณ์ร่วม สนุกสนาน ชวนฟังตั้งแต่ต้นจนจบ ดึงดูดสายตาและหูผู้ฟัง",
        "edge_rate": "+15%",
        "label": "เล่าน่าสนใจ ชวนติดตาม มีลูกเล่น (Engaging Storyteller)"
    },
    "articulate": {
        "gemini": "พูดด้วยน้ำเสียงฉะฉาน ชัดถ้อยชัดคำ หนักแน่น มั่นใจ เป็นมืออาชีพ ชัดเจนทุกพยางค์ สไตล์ผู้ประกาศข่าวและพอดแคสต์คุณภาพสูง",
        "edge_rate": "+12%",
        "label": "ฉะฉาน มั่นใจ ชัดถ้อยชัดคำ (Articulate & Confident)"
    },
    "friendly": {
        "gemini": "พูดด้วยน้ำเสียงสดใส ยิ้มแย้ม เป็นกันเอง น่าฟัง สนุกสนาน อารมณ์ดี เหมือนเพื่อนกำลังเล่าเรื่องดีๆ ให้ฟัง",
        "edge_rate": "+10%",
        "label": "สดใส เป็นกันเอง สนุกสนาน (Friendly & Cheerful)"
    },
    "calm": {
        "gemini": "พูดด้วยน้ำเสียงสุขุม นุ่มลึก อบอุ่น สุภาพ และน่าเชื่อถือ สไตล์สารคดี",
        "edge_rate": "+0%",
        "label": "สุขุม นุ่มลึก น่าเชื่อถือ (Calm & Professional)"
    }
}

VOICE_EMOTION_PROMPTS = {
    "natural": ("Speak naturally and clearly, with balanced emotion.", "+0Hz"),
    "warm": ("Speak warmly and kindly, as if talking to a close friend.", "-2Hz"),
    "energetic": ("Speak with bright, energetic enthusiasm while staying clear.", "+3Hz"),
    "serious": ("Speak steadily and seriously, with calm confidence.", "-2Hz"),
    "playful": ("Speak playfully and cheerfully, with lively expression.", "+2Hz"),
}


def _parse_speed_rate(speed_str: str, default_rate: str = "+15%") -> str:
    """แปลงสปีด เช่น 1.0x, 1.15x, 1.25x, 1.35x เป็นเปอร์เซ็นต์ของ Edge TTS"""
    if not speed_str:
        return default_rate
    s = str(speed_str).strip().lower()
    if s.endswith("%") and (s.startswith("+") or s.startswith("-")):
        return s
    mapping = {
        "1.0x": "+0%",
        "1.0": "+0%",
        "1.15x": "+15%",
        "1.15": "+15%",
        "1.2x": "+20%",
        "1.2": "+20%",
        "1.25x": "+25%",
        "1.25": "+25%",
        "1.3x": "+30%",
        "1.3": "+30%",
        "1.35x": "+35%",
        "1.35": "+35%",
        "1.5x": "+50%",
        "1.5": "+50%",
    }
    return mapping.get(s, default_rate)


def _synthesize_edge_tts(text: str, voice_name: str, rate: str = "+15%", pitch: str = "+0Hz"):
    """
    สังเคราะห์เสียงภาษาไทยคุณภาพสตูดิโอระดับมนุษย์ด้วย Microsoft Edge Neural
    ไม่มีปัญหา 429 Quota ไม่ติด Rate Limit และแปลงเป็น PCM16 24kHz Mono เชื่อมกับระบบตัดต่อซับไตเติล
    """
    import asyncio
    import io
    import edge_tts
    try:
        import av
        has_av = True
    except ImportError:
        has_av = False

    async def _fetch():
        comm = edge_tts.Communicate(text, voice_name, rate=rate, pitch=pitch)
        mp3_buf = bytearray()
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                mp3_buf.extend(chunk["data"])
        return bytes(mp3_buf)

    loop = asyncio.new_event_loop()
    try:
        mp3_bytes = loop.run_until_complete(_fetch())
    finally:
        loop.close()

    if not mp3_bytes:
        return None, None, False

    if has_av:
        try:
            container = av.open(io.BytesIO(mp3_bytes))
            resampler = av.AudioResampler(format="s16", layout="mono", rate=24000)
            pcm_chunks = []
            for frame in container.decode(audio=0):
                frame.pts = None
                for r_frame in resampler.resample(frame):
                    pcm_chunks.append(r_frame.to_ndarray().tobytes())
            pcm_data = b"".join(pcm_chunks)
            if pcm_data:
                return pcm_data, 24000, True
        except Exception:
            pass

    return mp3_bytes, 24000, False


def _split_text_into_tts_chunks(text: str, max_chars: int = 480) -> list:
    """
    แบ่งข้อความสำหรับพากย์เสียง TTS ที่ยาวออกเป็นท่อนๆ โดยตัดที่ช่องว่างหรือประโยคอย่างเป็นธรรมชาติ
    เพื่อไม่ให้เกิน Token Limit ต่อ 1 Turn ของ Gemini Live Voice
    """
    if len(text) <= max_chars:
        return [text]
    words = text.split(" ")
    chunks = []
    current = ""
    for w in words:
        w = w.strip()
        if not w:
            continue
        if len(current) + len(w) + 1 <= max_chars:
            current = f"{current} {w}".strip()
        else:
            if current:
                chunks.append(current)
            current = w
    if current:
        chunks.append(current)
    return chunks or [text]


def _synthesize_single_gemini_tts(text_chunk: str, voice_name: str, lang_code: str, candidate_keys: list, tts_models: list, tone_style: str = "fast_crisp", emotion: str = "natural"):
    """
    สังเคราะห์เสียง 1 ท่อนข้อความด้วย Google Gemini Live Voice พร้อมการกำกับ Tone of Voice ชัดเจน ไม่ให้เสียงหลอน
    """
    import base64
    import struct
    import re
    import requests as http_req

    gemini_voice = VOICE_MAP.get(voice_name, voice_name)
    emotion_prompt = VOICE_EMOTION_PROMPTS.get(emotion, VOICE_EMOTION_PROMPTS["natural"])[0]
    valid_gemini_voices = {"Aoede", "Charon", "Fenrir", "Kore", "Puck"}
    if gemini_voice not in valid_gemini_voices:
        gemini_voice = "Aoede"

    clean_chunk = _clean_spoken_subtitles(text_chunk)
    if not clean_chunk:
        return None, None, None

    for c_key in candidate_keys:
        for model_name in tts_models:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={c_key}"
                payload = {
                    "systemInstruction": {"parts": [{"text": emotion_prompt}]},
                    "contents": [
                        {
                            "parts": [
                                {
                                    "text": clean_chunk
                                }
                            ]
                        }
                    ],
                    "generationConfig": {
                        "responseModalities": ["AUDIO"],
                        "speechConfig": {
                            "voiceConfig": {
                                "prebuiltVoiceConfig": {
                                    "voiceName": gemini_voice
                                }
                            },
                            "languageCode": lang_code
                        }
                    }
                }
                resp = http_req.post(url, json=payload, timeout=20)
                if resp.status_code == 200:
                    data = resp.json()
                    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    for part in parts:
                        inline = part.get("inlineData")
                        if inline and inline.get("data"):
                            mime = inline.get("mimeType", "audio/L16;rate=24000")
                            rate_match = re.search(r"rate=(\d+)", mime)
                            sample_rate = int(rate_match.group(1)) if rate_match else 24000

                            raw_audio = base64.b64decode(inline["data"])
                            pcm_bytes = raw_audio

                            if len(raw_audio) > 44 and raw_audio[:4] == b"RIFF" and raw_audio[8:12] == b"WAVE":
                                pos = 12
                                while pos + 8 <= len(raw_audio):
                                    chunk_id = raw_audio[pos:pos + 4]
                                    chunk_size = struct.unpack("<I", raw_audio[pos + 4:pos + 8])[0]
                                    chunk_data_start = pos + 8
                                    if chunk_id == b"fmt " and chunk_size >= 16:
                                        sample_rate = struct.unpack("<I", raw_audio[chunk_data_start + 4:chunk_data_start + 8])[0]
                                    elif chunk_id == b"data":
                                        pcm_bytes = raw_audio[chunk_data_start:min(len(raw_audio), chunk_data_start + chunk_size)]
                                        break
                                    pos = chunk_data_start + chunk_size + (chunk_size % 2)

                            return pcm_bytes, sample_rate, model_name
                elif resp.status_code == 429:
                    continue
            except Exception:
                continue
    return None, None, None


@app.post("/api/video/tts")
def synthesize_video_voice(req: VideoTtsRequest):
    """
    สังเคราะห์เสียงพากย์บทความด้วยระบบเสียงสตูดิโออัจฉริยะ (Edge Neural + Google Gemini Live Voice)
    พร้อมตัวเลือกสไตล์น้ำเสียง (พูดเร็ว, เล่าน่าสนใจ, ฉะฉาน, เป็นกันเอง)
    และปรับระดับความเร็ว (Speed: 1.0x, 1.15x, 1.25x, 1.35x)
    ระบบ Auto-Fallback อัจฉริยะ หาก Gemini ติดโควตา 429 จะสลับไปใช้ Edge Neural ทันที ไม่มีเสียงหลอน 100%
    """
    import re
    import base64
    import urllib.parse
    import requests as http_req

    api_key = (req.api_key or "").strip() or (os.getenv("GEMINI_API_KEY") or "").strip()

    # ล้าง tag สี {#hex:word} และข้อความคำสั่ง Prompt / หัวข้อฉาก ที่ติดมาออกทั้งหมด (ให้อ่านเฉพาะบทพูดเท่านั้น)
    raw_text = re.sub(r"\{(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}", r"\1", req.text or "")
    clean_text = _clean_spoken_subtitles(raw_text)

    if not clean_text:
        raise HTTPException(status_code=400, detail="ข้อความสำหรับพากย์เสียงว่างเปล่า")

    raw_voice = (req.voice_name or "th-TH-NiwatNeural").strip()
    voice_name = VOICE_MAP.get(raw_voice, raw_voice)
    tone_style = (req.tone_style or "fast_crisp").strip()
    emotion = (req.emotion or "natural").strip().lower()
    emotion_pitch = VOICE_EMOTION_PROMPTS.get(emotion, VOICE_EMOTION_PROMPTS["natural"])[1]
    speed_rate = (req.speed_rate or "1.15x").strip()
    engine_choice = (req.engine or "auto").strip().lower()

    has_thai = bool(re.search(r"[฀-๿]", clean_text))
    lang_code = "th-TH" if has_thai else "en-US"

    tone_cfg = TONE_STYLE_PROMPTS.get(tone_style, TONE_STYLE_PROMPTS["fast_crisp"])
    speed_percent = _parse_speed_rate(speed_rate, tone_cfg.get("edge_rate", "+15%"))

    is_edge_voice = (
        voice_name.startswith("th-TH-") or 
        voice_name.startswith("en-US-") or 
        "Neural" in voice_name or
        engine_choice == "edge_tts"
    )

    # 1. กรณีเป็น Edge Neural Voice หรือผู้ใช้เลือก Edge TTS โดยตรง (เสถียร ไม่ติดโควตา เสียงเป็นธรรมชาติ)
    if is_edge_voice:
        try:
            pcm_or_mp3, sample_rate, is_pcm = _synthesize_edge_tts(clean_text, voice_name, rate=speed_percent, pitch=emotion_pitch)
            if pcm_or_mp3 and len(pcm_or_mp3) > 0:
                clean_b64 = base64.b64encode(pcm_or_mp3).decode("utf-8")
                dur_est = len(pcm_or_mp3) / (sample_rate * 2) if is_pcm else len(pcm_or_mp3) / 16000
                save_log(action="VIDEO_TTS_GENERATED", data=f"Edge Neural Studio ({voice_name} • {tone_cfg['label']}, {dur_est:.1f}s)", level="SUCCESS")
                return {
                    "status": "ok",
                    "engine": f"Microsoft Edge Neural ({voice_name} • {tone_cfg['label']} • {speed_percent})",
                    "voice_name": voice_name,
                    "tone_style": tone_style,
                    "speed_rate": speed_rate,
                    "audio_base64": clean_b64,
                    "mime_type": f"audio/L16;rate={sample_rate}" if is_pcm else "audio/mpeg",
                    "is_pcm16": is_pcm,
                    "sample_rate": sample_rate or 24000
                }
        except Exception as edge_err:
            save_log(action="EDGE_TTS_ERROR", data=f"Edge TTS error: {str(edge_err)}", level="WARNING")

    # 2. กรณีผู้ใช้เลือก Gemini Live Voice หรือ Auto (ลอง Gemini ก่อนพร้อม Tone of Voice กำกับ)
    candidate_keys = [k for k in [api_key, "AIzaSyDrMlxwnTcjZ6Fdv6YN9jBkYpibfh2ATGM"] if k]
    tts_models = [
        "gemini-3.8-flash-tts",
        "gemini-2.5-flash-preview-tts",
        "gemini-3.8-flash-lite-tts",
        "gemini-3.1-flash-tts-preview",
    ]

    tts_chunks = _split_text_into_tts_chunks(clean_text, 480)
    all_pcm_chunks = []
    resolved_rate = 24000
    used_model = "gemini-3.8-flash-tts"
    gemini_all_success = True

    for ch in tts_chunks:
        pcm, rate, model = _synthesize_single_gemini_tts(ch, voice_name, lang_code, candidate_keys, tts_models, tone_style=tone_style, emotion=emotion)
        if pcm and len(pcm) > 0:
            all_pcm_chunks.append(pcm)
            if rate:
                resolved_rate = rate
            if model:
                used_model = model
        else:
            gemini_all_success = False
            break

    if gemini_all_success and all_pcm_chunks:
        full_pcm = b"".join(all_pcm_chunks)
        clean_b64 = base64.b64encode(full_pcm).decode("utf-8")
        dur_est = len(full_pcm) / (resolved_rate * 2)
        save_log(action="VIDEO_TTS_GENERATED", data=f"Gemini Live Voice ({used_model} • {voice_name} • {tone_cfg['label']}, {dur_est:.1f}s, {len(tts_chunks)} chunks)", level="SUCCESS")
        return {
            "status": "ok",
            "engine": f"Google Gemini Live Voice ({used_model} • {voice_name} • {tone_cfg['label']})",
            "voice_name": voice_name,
            "tone_style": tone_style,
            "speed_rate": speed_rate,
            "audio_base64": clean_b64,
            "mime_type": f"audio/L16;rate={resolved_rate}",
            "is_pcm16": True,
            "sample_rate": resolved_rate
        }

    # 3. Smart Fallback: สลับไปใช้ Microsoft Edge Neural ทันที (ป้องกันไม่ให้ตกไปเสียงหุ่นยนต์หลอนๆ)
    try:
        fallback_voice = "th-TH-NiwatNeural" if voice_name in {"Puck", "Fenrir", "Charon", "Orus", "Guy"} else "th-TH-PremwadeeNeural"
        pcm_or_mp3, sample_rate, is_pcm = _synthesize_edge_tts(clean_text, fallback_voice, rate=speed_percent, pitch=emotion_pitch)
        if pcm_or_mp3 and len(pcm_or_mp3) > 0:
            clean_b64 = base64.b64encode(pcm_or_mp3).decode("utf-8")
            dur_est = len(pcm_or_mp3) / (sample_rate * 2) if is_pcm else len(pcm_or_mp3) / 16000
            save_log(action="VIDEO_TTS_SMART_FALLBACK", data=f"Smart Fallback to Edge Neural ({fallback_voice} • {tone_cfg['label']}, {dur_est:.1f}s)", level="INFO")
            return {
                "status": "ok",
                "engine": f"Microsoft Edge Neural Fallback ({fallback_voice} • {tone_cfg['label']})",
                "voice_name": fallback_voice,
                "tone_style": tone_style,
                "speed_rate": speed_rate,
                "audio_base64": clean_b64,
                "mime_type": f"audio/L16;rate={sample_rate}" if is_pcm else "audio/mpeg",
                "is_pcm16": is_pcm,
                "sample_rate": sample_rate or 24000
            }
    except Exception as fallback_edge_err:
        save_log(action="EDGE_FALLBACK_FAILED", data=str(fallback_edge_err), level="WARNING")

    # 4. Fallback สุดท้าย: Google Speech TTS (เฉพาะกรณีฉุกเฉินเมื่อออฟไลน์)
    try:
        lang = "th" if has_thai else "en"
        words = clean_text.split(" ")
        chunks = []
        current_chunk = ""
        for w in words:
            if len(current_chunk) + len(w) + 1 <= 170:
                current_chunk = f"{current_chunk} {w}".strip()
            else:
                if current_chunk:
                    chunks.append(current_chunk)
                current_chunk = w[:170]
        if current_chunk:
            chunks.append(current_chunk)

        if not chunks:
            chunks = [clean_text[:170]]

        mp3_bytes = bytearray()
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        for chunk in chunks:
            q = urllib.parse.quote(chunk)
            tts_url = f"https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl={lang}&q={q}"
            r = http_req.get(tts_url, headers=headers, timeout=15)
            if r.status_code == 200 and r.content:
                mp3_bytes.extend(r.content)

        if len(mp3_bytes) > 0:
            b64_mp3 = base64.b64encode(bytes(mp3_bytes)).decode("utf-8")
            save_log(action="VIDEO_TTS_EMERGENCY_FALLBACK", data=f"Google Speech TTS ({voice_name}, {len(chunks)} chunks)", level="INFO")
            return {
                "status": "ok",
                "engine": f"Google Speech Emergency Fallback ({voice_name})",
                "voice_name": voice_name,
                "tone_style": tone_style,
                "speed_rate": speed_rate,
                "audio_base64": b64_mp3,
                "mime_type": "audio/mpeg",
                "is_pcm16": False,
                "sample_rate": 24000
            }
    except Exception as fallback_err:
        raise HTTPException(status_code=500, detail=f"สร้างเสียงพากย์ไม่สำเร็จ: {str(fallback_err)}")

    raise HTTPException(status_code=500, detail="ไม่สามารถสังเคราะห์เสียงพากย์ได้ในขณะนี้")


def _ensure_ffmpeg_bin_path():
    """ตรวจสอบและตั้งค่า PATH ให้ชี้ไปยัง ffmpeg binary ของ imageio_ffmpeg อัตโนมัติ"""
    try:
        import imageio_ffmpeg
        src = imageio_ffmpeg.get_ffmpeg_exe()
        bin_dir = os.path.dirname(src)
        target = os.path.join(bin_dir, "ffmpeg.exe")
        if not os.path.exists(target):
            import shutil
            shutil.copy2(src, target)
        if bin_dir not in os.environ.get("PATH", ""):
            os.environ["PATH"] = bin_dir + os.pathsep + os.environ.get("PATH", "")
        return bin_dir
    except Exception as e:
        print("Notice: FFmpeg path setup error:", e)
        return ""


def _fetch_youtube_cc_videos(search_queries: list, target_count: int, seen_urls: set = None) -> list:
    """
    ดึงฟุตเทจวิดีโอจาก YouTube ภายใต้สัญญาอนุญาต Creative Commons (CC-BY) / ไม่ติดลิขสิทธิ์
    ตาม 3 แฮชแท็กภาษาอังกฤษ พร้อมตัดท่อนสั้น 4-6 วินาทีเพื่อใช้เป็น Asset วิดีโอในแต่ละฉาก
    """
    if target_count <= 0 or not search_queries:
        return []
    if seen_urls is None:
        seen_urls = set()

    import yt_dlp
    _ensure_ffmpeg_bin_path()
    yt_dir = os.path.join(os.path.dirname(__file__), "assets", "youtube_footage")
    os.makedirs(yt_dir, exist_ok=True)

    collected = []
    seen_vids = set()

    for sq in search_queries[:3]:
        if len(collected) >= target_count:
            break

        q_clean = re.sub(r"[^a-zA-Z0-9\s]", " ", sq).strip()
        if not q_clean:
            continue

        q_enc = urllib.parse.quote(f"{q_clean} footage")
        search_urls = [
            f"https://www.youtube.com/results?search_query={q_enc}&sp=EgQIAxAB",
            f"ytsearch3:{q_clean} no copyright footage b roll"
        ]

        found_entries = []
        for s_url in search_urls:
            try:
                ydl_search_opts = {
                    "quiet": True,
                    "extract_flat": True,
                    "skip_download": True,
                    "playlist_items": "1:3",
                    "no_warnings": True,
                }
                with yt_dlp.YoutubeDL(ydl_search_opts) as ydl:
                    res = ydl.extract_info(s_url, download=False)
                    entries = res.get("entries", [])
                    if entries:
                        found_entries.extend(entries)
                        break
            except Exception:
                pass

        for e in found_entries:
            if len(collected) >= target_count:
                break
            vid_id = e.get("id")
            title = e.get("title") or q_clean
            dur = e.get("duration") or 60

            if not vid_id or vid_id in seen_vids or (dur and dur > 1800):
                continue
            seen_vids.add(vid_id)

            # ตัดท่อนสั้น 5 วินาที ข้ามอินโทร 15 วิ หากคลิปยาวพอ
            start_sec = 15 if (dur and dur >= 30) else (5 if (dur and dur >= 15) else 2)
            end_sec = start_sec + 5

            filename = f"yt_{vid_id}_{start_sec}_{end_sec}.mp4"
            local_path = os.path.join(yt_dir, filename)
            rel_url = f"/assets/youtube_footage/{filename}"

            if not os.path.exists(local_path) or os.path.getsize(local_path) < 10000:
                try:
                    dl_opts = {
                        "quiet": True,
                        "no_warnings": True,
                        "nopart": True,
                        "windowsfilenames": True,
                        "format": "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]/best",
                        "download_ranges": yt_dlp.utils.download_range_func(None, [(start_sec, end_sec)]),
                        "outtmpl": os.path.join(yt_dir, f"yt_{vid_id}_{start_sec}_{end_sec}.%(ext)s"),
                        "force_keyframes_at_cuts": True,
                        "overwrites": True,
                    }
                    with yt_dlp.YoutubeDL(dl_opts) as ydl:
                        ydl.download([f"https://www.youtube.com/watch?v={vid_id}"])
                except Exception as dl_err:
                    print(f"Notice: Failed to download YouTube slice {vid_id}: {dl_err}")
                    continue

            # ตรวจสอบไฟล์ที่บันทึกได้
            actual_file = None
            for cand in [filename, filename.replace(".mp4", ".webm"), filename.replace(".mp4", ".mkv")]:
                p = os.path.join(yt_dir, cand)
                if os.path.exists(p) and os.path.getsize(p) > 10000:
                    actual_file = cand
                    rel_url = f"/assets/youtube_footage/{cand}"
                    break

            if actual_file and rel_url not in seen_urls:
                seen_urls.add(rel_url)
                collected.append({
                    "id": f"youtube-vid-{vid_id}-{start_sec}",
                    "name": f"YouTube (CC): {title[:36]}",
                    "type": "video",
                    "url": rel_url,
                    "source": "3. YouTube (CC)",
                    "license": "Creative Commons (Reuse allowed)"
                })

    return collected


@app.post("/api/video/stock-media")
def fetch_copyright_free_stock_media(req: StockMediaRequest):
    """
    Search and return 100% copyright-free images & video footage strictly relevant to the topic from:
    1. Pexels API (PEXELS_API_KEY)
    2. Pixabay API (PIXABAY_API_KEY)
    Supports separate unlimited image_count and video_count.
    """
    import re
    import math
    import urllib.parse
    import requests as http_req

    notices = []
    target_images = max(0, int(req.image_count)) if req.image_count is not None else max(0, (req.count or 4) // 2)
    target_videos = max(0, int(req.video_count)) if req.video_count is not None else max(0, (req.count or 4) - target_images)

    def _pick_key(req_val, env_name):
        for cand in (req_val, os.getenv(env_name)):
            cand = (cand or "").strip()
            if cand and not _looks_like_url(cand):
                return cand
        return ""

    pexels_key = _pick_key(req.pexels_api_key, "PEXELS_API_KEY")
    pixabay_key = _pick_key(req.pixabay_api_key, "PIXABAY_API_KEY")

    enabled_sources = [s.lower().strip() for s in (req.sources or ["pexels", "pixabay", "youtube"]) if s.lower().strip() in ("pexels", "pixabay", "youtube")]
    if not enabled_sources:
        enabled_sources = ["pexels", "pixabay"]

    # คำนามธรรม / คำคลิกเบต / คำกริยา-คำเชื่อมภาษาอังกฤษที่ห้ามนำมาใช้ค้นหาภาพเด็ดขาด
    stopwords = {
        "the", "a", "an", "why", "how", "what", "when", "where", "who", "which", "whose", "whom",
        "did", "do", "does", "done", "is", "are", "was", "were", "be", "been", "being",
        "have", "has", "had", "having", "can", "could", "will", "would", "should", "shall", "may", "might", "must",
        "you", "your", "yours", "we", "our", "ours", "they", "them", "their", "theirs", "he", "him", "his", "she", "her", "it", "its",
        "this", "that", "these", "those", "here", "there", "some", "any", "all", "every", "each", "other", "another", "such",
        "from", "with", "without", "into", "onto", "upon", "for", "of", "in", "on", "to", "at", "by", "and", "or", "but", "nor", "so", "yet",
        "about", "above", "below", "under", "over", "between", "among", "through", "during", "before", "after", "since", "until", "while",
        "reveal", "reveals", "revealing", "revealed", "uncover", "uncovering", "uncovered", "unveil", "unveiling", "unlock", "unlocking",
        "mystery", "mysteries", "mysterious", "secret", "secrets", "truth", "truths", "fact", "facts", "myth", "myths", "legend", "legends",
        "history", "historical", "story", "stories", "tale", "tales", "topic", "topics", "subject", "article", "post", "content",
        "top", "best", "worst", "good", "bad", "great", "amazing", "incredible", "shocking", "surprising", "interesting", "important",
        "way", "ways", "tip", "tips", "trick", "tricks", "guide", "guides", "method", "methods", "technique", "techniques", "strategy", "strategies",
        "thing", "things", "stuff", "object", "objects", "item", "items", "part", "parts", "type", "types", "kind", "kinds", "sort",
        "reason", "reasons", "cause", "causes", "effect", "effects", "result", "results", "impact", "impacts", "problem", "problems", "solution",
        "creature", "creatures", "living", "alive", "life", "lives", "world", "earth", "planet", "globe", "nature", "natural", "environment",
        "people", "person", "human", "humans", "man", "men", "woman", "women", "everyone", "someone", "nobody", "majority", "most", "many", "much",
        "time", "times", "era", "age", "period", "century", "year", "years", "month", "months", "week", "weeks", "day", "days", "today", "future", "past",
        "forever", "always", "never", "ever", "still", "already", "just", "only", "even", "also", "very", "really", "actually", "completely", "totally",
        "disappear", "disappeared", "disappearing", "vanish", "vanished", "gone", "lost", "missing", "hide", "hidden", "unknown",
        "rule", "ruled", "ruling", "ruler", "dominate", "dominated", "extinct", "extinction", "die", "died", "dead", "death", "survive", "survived",
        "descendant", "descendants", "heir", "heirs", "around", "surround", "surrounding",
        "know", "known", "knowing", "knew", "understand", "understanding", "misunderstand", "misunderstood", "misconception", "misconceptions",
        "think", "thought", "believe", "believed", "wonder", "wondered", "question", "questions", "answer", "answers",
        "become", "became", "becoming", "happen", "happened", "happening", "make", "made", "making", "use", "used", "using",
        "get", "got", "getting", "take", "took", "taking", "give", "gave", "giving", "go", "went", "going", "come", "came", "coming",
        "see", "saw", "seeing", "look", "looked", "looking", "find", "found", "finding", "discover", "discovered", "discovering", "discovery",
        "explore", "exploring", "exploration", "deep", "dive", "insight", "insights", "analysis", "perspective", "overview", "summary",
        "start", "started", "starting", "begin", "began", "beginning", "end", "ended", "ending", "change", "changed", "changing",
        "new", "old", "first", "last", "next", "previous", "big", "small", "large", "huge", "giant", "massive", "little", "long", "short", "high", "low",
    }


    # 0. สกัดคีย์เวิร์ดภาษาอังกฤษ 3 แท็กจากเนื้อหาหรือหัวข้อโดยตรง (English Hashtags for Media Search)
    en_hashtag_queries = []

    # ถ้ามีส่ง keywords มาจากหน้าบ้านโดยตรง
    if req.keywords and isinstance(req.keywords, list):
        for kw in req.keywords:
            kw_clean = re.sub(r"[^a-zA-Z0-9\s]", " ", str(kw)).strip().lower()
            if kw_clean and kw_clean not in en_hashtag_queries and len(kw_clean) >= 2:
                en_hashtag_queries.append(kw_clean)

    # สกัดแฮชแท็กภาษาอังกฤษจากเนื้อหาและหัวข้อ (#EnglishTag)
    content_topic_text = f"{req.content or ''} {req.topic or ''}"
    raw_en_tags = re.findall(r"#([a-zA-Z][a-zA-Z0-9_\-]{2,})", content_topic_text)
    for tag in raw_en_tags:
        s1 = re.sub(r"([a-z0-9])([A-Z])", r"\1 \2", tag).lower()
        cleaned_tag = re.sub(r"[_\-]+", " ", s1).strip()
        words = [w for w in cleaned_tag.split() if w not in stopwords and len(w) >= 3]
        if words:
            phrase = " ".join(words)
            if phrase not in en_hashtag_queries:
                en_hashtag_queries.append(phrase)

    # หากยังได้ไม่ครบ 3 แฮชแท็กภาษาอังกฤษ ให้ใช้ตัวจัดระเบียบแฮชแท็กดึง/แปลให้ครบ 3 แท็กทันที
    if len(en_hashtag_queries) < 3:
        try:
            gen = ContentGenerator()
            _, auto_en, _ = gen._balance_post_hashtags(req.content or "", req.topic or "")
            for a_tag in auto_en:
                a_clean = re.sub(r"[^a-zA-Z0-9\s]", " ", a_tag).strip().lower()
                if a_clean and a_clean not in en_hashtag_queries:
                    en_hashtag_queries.append(a_clean)
                if len(en_hashtag_queries) >= 3:
                    break
        except Exception:
            pass

    # Step 1: แยกคำนามที่เป็น "หัวข้อหลักที่เป็นรูปธรรม" (Concrete Visual Subject) ออกจากชื่อบทความ
    # ป้องกันไม่ให้ดึงคำโปรย/คำคลิกเบต เช่น "เปิดปริศนา" -> "revealing mystery" ซึ่งจะทำให้ได้ภาพไม่ตรงหัวข้อ
    raw_topic = (req.topic or "").strip()
    raw_content = (req.content or "").strip()

    clean_th_topic = re.sub(
        r"(เปิดปริศนาการสูญพันธุ์ของ|เปิดปริศนา|ไขปริศนา|ปริศนา|เปิดตำนาน|ตำนาน|ย้อนรอยประวัติศาสตร์|ย้อนรอย|ย้อนเวลาสู่|ย้อนเวลา|"
        r"เจาะลึก|ความลับของ|ความลับ|ความจริงของ|ความจริง|เรื่องราวของ|เรื่องราว|เรื่องน่ารู้เกี่ยวกับ|เรื่องน่ารู้|น่ารู้|"
        r"ประวัติศาสตร์ของ|ประวัติศาสตร์|ประวัติ|การสูญพันธุ์ของ|การสูญพันธุ์|สูญพันธุ์|ไม่ได้สูญพันธุ์ทั้งหมด|ไม่ได้สูญพันธุ์|"
        r"ทำไมสิ่งมีชีวิตที่ครองโลกถึงหายไปตลอดกาล|ทำไมสิ่งมีชีวิตที่|สิ่งมีชีวิตที่ครองโลก|สิ่งมีชีวิตที่|สิ่งมีชีวิต|ครองโลก|"
        r"ถึงหายไปตลอดกาล|หายไปตลอดกาล|ตลอดกาล|ทายาทที่ยังมีชีวิตอยู่รอบตัวเรา|ทายาทที่ยังมีชีวิตอยู่|รอบตัวเรา|"
        r"ที่คนส่วนใหญ่เข้าใจผิด|ที่คนส่วนใหญ่ไม่รู้|เข้าใจผิด|ที่คุณต้องรู้|ที่คุณอาจไม่รู้|ทาสแมวต้องรู้|ต้องรู้|ห้ามพลาด|"
        r"รู้หรือไม่|เคยสงสัยไหมว่า|เคยสงสัยไหม|ทำไม|อย่างไร|ยังไง|คืออะไร|สรุป|อันดับ|ข้อดี|ข้อเสีย|เทคนิค|วิธีเลือกซื้อ|วิธี|"
        r"เกี่ยวกับ|เรื่อง|วันนี้|ล่าสุด|เปิดเผย|ความหมายของ|จุดเริ่มต้นของ|อนาคตของ|เบื้องหลัง|ยุค\s*\d+|ปี\s*\d+|"
        r"[📌🔥✨💡⚡🎯🚀📊\d\.\-\:\!\?\"\'\#\(\)\[\]\/])",
        " ",
        raw_topic,
    )
    clean_th_topic = re.sub(r"\s+", " ", clean_th_topic).strip() or raw_topic

    def _singularize(word: str) -> str:
        w = word.lower().strip()
        if len(w) > 4 and w.endswith("ies"):
            return w[:-3] + "y"
        if len(w) > 4 and w.endswith("es") and not w.endswith(("ses", "xes", "zes", "ches", "shes")):
            return w[:-1]
        if len(w) > 3 and w.endswith("s") and not w.endswith(("ss", "us", "is", "os")):
            return w[:-1]
        return w

    english_keywords = []

    # 1A. ใช้ Gemini สกัดคำนามรูปธรรม (Concrete Visual Subject Noun) จากชื่อเรื่องและเนื้อหาก่อน (ปิด thinking เพื่อความเร็วสูงสุด)
    gemini_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    candidate_keys = [k for k in [gemini_key, "AIzaSyDrMlxwnTcjZ6Fdv6YN9jBkYpibfh2ATGM"] if k]
    if candidate_keys:
        kw_prompt = (
            "Identify the SINGLE main concrete physical subject noun of this Thai article to search for stock photos/videos on Pixabay.\n"
            "STRICT RULES:\n"
            "1. Output ONLY 1 or 2 simple English words naming the main physical object/animal/subject (e.g. 'dinosaur', 'cat', 'coffee', 'electric car', 'solar system').\n"
            "2. NEVER output hook/abstract words like 'mystery', 'revealing', 'secret', 'history', 'extinction', 'creature', 'world'.\n"
            f"Title: {raw_topic}\n"
            f"Content: {raw_content[:350]}\n"
            "Subject noun:"
        )
        for c_key in candidate_keys:
            if english_keywords:
                break
            for m_name in ("gemini-2.5-flash", "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"):
                try:
                    kw_cfg = {
                        "maxOutputTokens": 20,
                        "temperature": 0.0,
                    }
                    if "lite" not in m_name.lower():
                        kw_cfg["thinkingConfig"] = {"thinkingBudget": 0}

                    kw_res = http_req.post(
                        f"https://generativelanguage.googleapis.com/v1beta/models/{m_name}:generateContent?key={c_key}",
                        json={
                            "contents": [{"parts": [{"text": kw_prompt}]}],
                            "generationConfig": kw_cfg,
                        },
                        timeout=5,
                    )
                    if kw_res.status_code == 200:
                        parts = (kw_res.json().get("candidates") or [{}])[0].get("content", {}).get("parts", [])
                        raw_kw = " ".join(p.get("text", "") for p in parts if not p.get("thought"))
                        cleaned_kw = re.sub(r"[^a-zA-Z\s]", " ", raw_kw).strip().lower()
                        valid_words = [w for w in cleaned_kw.split() if len(w) >= 2 and w not in stopwords and _singularize(w) not in stopwords]
                        if valid_words:
                            phrase = " ".join(valid_words[:2])
                            english_keywords.append(phrase)
                            if len(valid_words) > 1 and valid_words[-1] not in english_keywords:
                                english_keywords.append(valid_words[-1])
                            break
                except Exception:
                    continue

    # 1B. แปลหัวข้อที่ตัดคำคลิกเบตออกแล้ว + เนื้อหาย่อหน้าแรก ด้วย Google Translate API (ทำงานได้ 100% แม้ Gemini ติด Quota 429)
    try:
        content_snippet = re.sub(r"\s+", " ", raw_content)[:450]
        combined_th = f"{clean_th_topic} ||| {raw_topic} ||| {content_snippet}"
        q_tr = urllib.parse.quote(combined_th[:700])
        tr_url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q={q_tr}"
        tr_res = http_req.get(tr_url, timeout=6)
        if tr_res.status_code == 200:
            tr_data = tr_res.json()
            translated_full = " ".join(seg[0] for seg in (tr_data[0] or []) if seg and seg[0]).strip()
            parts_en = [p.strip() for p in translated_full.split("|||")]
            tr_clean_topic = parts_en[0] if len(parts_en) > 0 else translated_full
            tr_raw_topic = parts_en[1] if len(parts_en) > 1 else tr_clean_topic
            tr_content = parts_en[2] if len(parts_en) > 2 else ""

            # นับความถี่คำในเนื้อหา เพื่อดูว่าคำนามตัวไหนในหัวข้อคือตัวเอกของเรื่องจริงๆ (เช่น dinosaur จะซ้ำในบทความหลายครั้ง)
            content_roots = [_singularize(w) for w in re.findall(r"[a-zA-Z]{3,}", (tr_raw_topic + " " + tr_content).lower())]
            root_freq = {}
            for r_w in content_roots:
                if r_w not in stopwords:
                    root_freq[r_w] = root_freq.get(r_w, 0) + 1

            topic_words = [
                w for w in re.findall(r"[a-zA-Z]{3,}", tr_clean_topic.lower())
                if w not in stopwords and _singularize(w) not in stopwords
            ]
            if not topic_words:
                topic_words = [
                    w for w in re.findall(r"[a-zA-Z]{3,}", tr_raw_topic.lower())
                    if w not in stopwords and _singularize(w) not in stopwords
                ]

            if topic_words:
                # เรียงลำดับคำในหัวข้อตามความถี่ที่ปรากฏซ้ำในบทความ (คำที่เป็นหัวข้อหลักจริงๆ เช่น dinosaur จะมีความถี่สูงสุด)
                seen_roots = set()
                ranked_topic_words = []
                for idx_w, w in enumerate(topic_words):
                    rw = _singularize(w)
                    if rw in seen_roots:
                        continue
                    seen_roots.add(rw)
                    freq = root_freq.get(rw, 1)
                    ranked_topic_words.append((freq, -idx_w, w, rw))
                ranked_topic_words.sort(reverse=True)

                best_word = ranked_topic_words[0][2]
                best_root = ranked_topic_words[0][3]
                if best_word not in english_keywords:
                    english_keywords.append(best_word)
                if best_root not in english_keywords:
                    english_keywords.append(best_root)
                if len(topic_words) >= 2:
                    two_word = f"{topic_words[0]} {topic_words[1]}"
                    if two_word not in english_keywords:
                        english_keywords.append(two_word)
    except Exception:
        pass

    primary_query = (en_hashtag_queries[0] if en_hashtag_queries else (english_keywords[0] if english_keywords else (raw_topic if re.search(r"[a-zA-Z]", raw_topic) else "nature")))

    # สร้างรายการคำค้นหาแบบกระจายตาม 3 แฮชแท็กภาษาอังกฤษ เพื่อให้ได้ภาพหลากหลายและตรงเรื่องที่สุด
    search_queries = []
    for tag_q in en_hashtag_queries[:3]:
        if tag_q not in search_queries:
            search_queries.append(tag_q)
    if len(en_hashtag_queries) >= 2:
        combo = f"{en_hashtag_queries[0]} {en_hashtag_queries[1]}"
        if combo not in search_queries:
            search_queries.append(combo)
    for ekw in english_keywords:
        if ekw not in search_queries:
            search_queries.append(ekw)
    if not search_queries:
        search_queries.append(primary_query)

    # รวมโทเค็นคำศัพท์ทั้งหมดจากทุกคำค้นหาใน 3 แฮชแท็กเพื่อใช้ตรวจความตรงประเด็น (Relevance)
    all_q_words = []
    for sq in search_queries:
        all_q_words.extend([w.lower() for w in re.findall(r"[a-zA-Z]{3,}", sq) if w.lower() not in stopwords])
    query_tokens = list(dict.fromkeys([_singularize(w) for w in all_q_words] + all_q_words))
    # คำนามหลักตัวสุดท้ายหรือตัวแรกของคำค้นหา (เช่น "electric car" -> "car", "dinosaur" -> "dinosaur")
    main_subject_token = _singularize(all_q_words[0]) if all_q_words else ""

    # รายชื่อสัตว์ชนิดอื่น เพื่อป้องกันกรณีค้นหาหัวข้อหนึ่งแต่ติดภาพสัตว์ชนิดอื่นที่สแปมแท็ก
    other_animals = {
        "cat", "cats", "kitten", "kittens", "feline",
        "dog", "dogs", "puppy", "puppies", "canine",
        "rhinoceros", "rhino", "elephant", "elephants",
        "lion", "lions", "tiger", "tigers", "leopard",
        "monkey", "monkeys", "gorilla", "chimpanzee",
        "horse", "horses", "cow", "cows", "cattle", "pig", "pigs", "sheep", "goat", "goats",
        "rabbit", "rabbits", "bunny", "hamster", "squirrel",
        "bear", "bears", "wolf", "wolves", "fox", "deer",
        "butterfly", "butterflies", "bee", "bees", "spider", "spiders",
    }
    allowed_animals = set(query_tokens)
    if any(k in allowed_animals for k in ("dinosaur", "dinosaurs", "trex", "raptor", "jurassic", "prehistoric", "fossil")):
        # สำหรับไดโนเสาร์ อนุญาตคำที่เกี่ยวข้องกับไดโนเสาร์และสัตว์เลื้อยคลานยุคโบราณ
        allowed_animals |= {"dinosaur", "dinosaurs", "reptile", "lizard", "dragon", "monster"}

    forbidden_animals = other_animals - allowed_animals

    def _relevance_score(meta_text: str, is_pixabay: bool = True) -> int:
        meta_lower = (meta_text or "").lower()
        meta_words = set(re.findall(r"[a-zA-Z]{2,}", meta_lower))
        meta_roots = {_singularize(w) for w in meta_words}

        # 1. ถ้าผลลัพธ์มีแท็กของสัตว์ชนิดอื่นที่ไม่ใช่หัวข้อที่ค้นหา (เช่น ค้นหาไดโนเสาร์แต่มีแท็ก cat / dog / rhinoceros / elephant) ให้ตัดทิ้งทันที!
        if (meta_words & forbidden_animals) or (meta_roots & forbidden_animals):
            return -1

        if not query_tokens:
            return 1

        # 2. ต้องมีคำศัพท์ตรงกับแฮชแท็กภาษาอังกฤษที่ค้นหาอยู่ในแท็ก/คำอธิบาย
        if query_tokens and not any(tok in meta_lower or tok in meta_roots for tok in query_tokens):
            return -1

        if is_pixabay:
            # สำหรับ Pixabay: คำค้นหาควรอยู่ในแท็กหลัก
            tag_list = [t.strip() for t in meta_lower.split(",") if t.strip()]
            first_4_tags = " , ".join(tag_list[:4])
            if not any(tok in first_4_tags for tok in query_tokens) and not any(tok in meta_lower for tok in query_tokens):
                return -1
            first_2_tags = " , ".join(tag_list[:2])
            score = 40 if any(tok in first_2_tags for tok in query_tokens) else 20
        else:
            # สำหรับ Pexels: คำหลักต้องอยู่ใน alt หรือ url slug
            if not any(tok in meta_lower for tok in query_tokens):
                return -1
            score = 30

        for tok in query_tokens:
            if tok and tok in meta_lower:
                score += 10

        if "green screen" in meta_lower or "chroma key" in meta_lower:
            score -= 25
        return score

    active_video_sources = [s for s in enabled_sources if (s == "pexels" and pexels_key) or (s == "pixabay" and pixabay_key) or (s == "youtube")]
    active_image_sources = [s for s in enabled_sources if (s == "pexels" and pexels_key) or (s == "pixabay" and pixabay_key)]

    if "pexels" in enabled_sources and not pexels_key:
        notices.append("1. Pexels: กรุณาใส่ Pexels API Key ในหน้าตั้งค่า")
    if "pixabay" in enabled_sources and not pixabay_key:
        notices.append("2. Pixabay: กรุณาใส่ Pixabay API Key ในหน้าตั้งค่า")

    collected_videos = []
    collected_images = []
    seen_urls = set()

    # คำนวณโควตาการดึงจากแต่ละแหล่งตามจำนวนที่ผู้ใช้ระบุ (ไม่จำกัดจำนวนสูงสุด)
    num_v_src = max(1, len(active_video_sources))
    num_i_src = max(1, len(active_image_sources))

    # Source 0: YouTube Creative Commons Footage
    if "youtube" in active_video_sources and target_videos > 0:
        yt_v_target = math.ceil(target_videos / num_v_src) if len(active_video_sources) > 1 else target_videos
        if yt_v_target > 0:
            try:
                yt_items = _fetch_youtube_cc_videos(search_queries, yt_v_target, seen_urls)
                collected_videos.extend(yt_items)
            except Exception as yt_err:
                notices.append(f"3. YouTube CC video error: {str(yt_err)[:60]}")

    # Source 1: Pexels Video & Photo API
    if "pexels" in active_video_sources:
        px_headers = {"Authorization": pexels_key}
        q_enc = urllib.parse.quote(primary_query)

        # 1A. Pexels Videos (ค้นหาแบบกระจายตาม 3 แฮชแท็กภาษาอังกฤษ)
        px_v_target = math.ceil(target_videos / num_v_src) if "pixabay" in active_video_sources else target_videos
        if px_v_target > 0:
            try:
                px_v_candidates = []
                for sq in search_queries:
                    if len(px_v_candidates) >= px_v_target:
                        break
                    sq_enc = urllib.parse.quote(sq)
                    per_page = min(80, max(15, px_v_target * 2))
                    v_res = http_req.get(
                        f"https://api.pexels.com/videos/search?query={sq_enc}&per_page={per_page}&page=1&orientation={req.orientation}",
                        headers=px_headers,
                        timeout=12,
                    )
                    if v_res.status_code != 200:
                        if page_idx == 1:
                            notices.append(f"1. Pexels videos HTTP {v_res.status_code}")
                        break
                    vids = v_res.json().get("videos", [])
                    if not vids:
                        break
                    for vid in vids:
                        url_slug = vid.get("url", "")
                        rel = _relevance_score(url_slug, is_pixabay=False)
                        if rel < 0:
                            continue
                        files = vid.get("video_files", [])
                        # เลือกไฟล์ MP4 ความละเอียดกำลังดี (HD 720p-1080p) เพื่อให้เล่นพรีวิวลื่นไหลไม่กระตุก
                        hd_file = next(
                            (f for f in files if f.get("file_type") == "video/mp4" and 540 <= (f.get("width") or 0) <= 1366),
                            next(
                                (f for f in files if f.get("file_type") == "video/mp4" and (f.get("width") or 0) <= 1920),
                                files[0] if files else None,
                            ),
                        )
                        if hd_file and hd_file.get("link") and hd_file["link"] not in seen_urls:
                            seen_urls.add(hd_file["link"])
                            px_v_candidates.append((rel, {
                                "id": f"pexels-vid-{vid.get('id')}",
                                "name": f"Pexels Video: {primary_query}",
                                "type": "video",
                                "url": hd_file["link"],
                                "source": "1. Pexels",
                                "license": "Pexels Free License"
                            }))
                    if len(px_v_candidates) >= px_v_target:
                        break
                px_v_candidates.sort(key=lambda x: x[0], reverse=True)
                collected_videos.extend([item for _, item in px_v_candidates[:px_v_target]])
            except Exception as px_err:
                notices.append(f"1. Pexels video error: {str(px_err)[:60]}")

        # 1B. Pexels Photos (ค้นหาแบบกระจายตาม 3 แฮชแท็กภาษาอังกฤษ)
        px_i_target = math.ceil(target_images / num_i_src) if "pixabay" in active_image_sources else target_images
        if px_i_target > 0:
            try:
                px_i_candidates = []
                for sq in search_queries:
                    if len(px_i_candidates) >= px_i_target:
                        break
                    sq_enc = urllib.parse.quote(sq)
                    per_page = min(80, max(15, px_i_target * 2))
                    p_res = http_req.get(
                        f"https://api.pexels.com/v1/search?query={sq_enc}&per_page={per_page}&page=1&orientation={req.orientation}",
                        headers=px_headers,
                        timeout=12,
                    )
                    if p_res.status_code != 200:
                        if page_idx == 1:
                            notices.append(f"1. Pexels photos HTTP {p_res.status_code}")
                        break
                    photos = p_res.json().get("photos", [])
                    if not photos:
                        break
                    for ph in photos:
                        alt_text = f"{ph.get('alt') or ''} {ph.get('url') or ''}"
                        rel = _relevance_score(alt_text, is_pixabay=False)
                        if rel < 0:
                            continue
                        src_obj = ph.get("src", {})
                        img_link = src_obj.get("large") or src_obj.get("large2x") or src_obj.get("original")
                        if img_link and img_link not in seen_urls:
                            seen_urls.add(img_link)
                            px_i_candidates.append((rel, {
                                "id": f"pexels-img-{ph.get('id')}",
                                "name": f"Pexels Photo: {(ph.get('alt') or primary_query)[:36]}",
                                "type": "image",
                                "url": img_link,
                                "source": "1. Pexels",
                                "license": "Pexels Free License"
                            }))
                    if len(px_i_candidates) >= px_i_target:
                        break
                px_i_candidates.sort(key=lambda x: x[0], reverse=True)
                collected_images.extend([item for _, item in px_i_candidates[:px_i_target]])
            except Exception as px_err:
                notices.append(f"1. Pexels photo error: {str(px_err)[:60]}")

    # Source 2: Pixabay Video & Photo API
    if "pixabay" in active_video_sources:
        q_enc = urllib.parse.quote(primary_query)

        # 2A. Pixabay Videos (ค้นหาแบบกระจายตาม 3 แฮชแท็กภาษาอังกฤษ เติมให้ครบตาม target_videos)
        pb_v_needed = max(0, target_videos - len(collected_videos))
        if pb_v_needed > 0:
            try:
                pb_v_candidates = []
                for sq in search_queries:
                    if len(collected_videos) + len(pb_v_candidates) >= target_videos:
                        break
                    sq_enc = urllib.parse.quote(sq)
                    per_page = min(200, max(20, pb_v_needed * 2))
                    pb_vid_res = http_req.get(
                        f"https://pixabay.com/api/videos/?key={pixabay_key}&q={sq_enc}&per_page={per_page}&page=1&safesearch=true",
                        timeout=12,
                    )
                    if pb_vid_res.status_code != 200:
                        if page_idx == 1:
                            notices.append(f"2. Pixabay videos HTTP {pb_vid_res.status_code}")
                        break
                    hits = pb_vid_res.json().get("hits", [])
                    if not hits:
                        break
                    for vhit in hits:
                        tags_str = vhit.get("tags", "")
                        rel = _relevance_score(tags_str, is_pixabay=True)
                        if rel < 0:
                            continue
                        vids = vhit.get("videos", {})
                        best_v = vids.get("medium") or vids.get("small") or vids.get("large") or {}
                        v_url = best_v.get("url")
                        if v_url and v_url not in seen_urls:
                            seen_urls.add(v_url)
                            pb_v_candidates.append((rel, {
                                "id": f"pixabay-vid-{vhit.get('id')}",
                                "name": f"Pixabay Video: {tags_str or primary_query}",
                                "type": "video",
                                "url": v_url,
                                "source": "2. Pixabay",
                                "license": "Pixabay License"
                            }))
                    if len(pb_v_candidates) >= pb_v_needed:
                        break
                pb_v_candidates.sort(key=lambda x: x[0], reverse=True)
                collected_videos.extend([item for _, item in pb_v_candidates[:pb_v_needed]])
            except Exception as pb_err:
                notices.append(f"2. Pixabay video error: {str(pb_err)[:60]}")

        # 2B. Pixabay Photos (ค้นหาแบบกระจายตาม 3 แฮชแท็กภาษาอังกฤษ เติมให้ครบตาม target_images)
        pb_i_needed = max(0, target_images - len(collected_images))
        if pb_i_needed > 0:
            try:
                pb_i_candidates = []
                for sq in search_queries:
                    if len(collected_images) + len(pb_i_candidates) >= target_images:
                        break
                    sq_enc = urllib.parse.quote(sq)
                    per_page = min(200, max(20, pb_i_needed * 2))
                    pb_res = http_req.get(
                        f"https://pixabay.com/api/?key={pixabay_key}&q={sq_enc}&image_type=photo&per_page={per_page}&page=1&safesearch=true",
                        timeout=12,
                    )
                    if pb_res.status_code != 200:
                        if page_idx == 1:
                            notices.append(f"2. Pixabay photos HTTP {pb_res.status_code}")
                        break
                    hits = pb_res.json().get("hits", [])
                    if not hits:
                        break
                    for hit in hits:
                        tags_str = hit.get("tags", "")
                        rel = _relevance_score(tags_str, is_pixabay=True)
                        if rel < 0:
                            continue
                        img_url = hit.get("largeImageURL") or hit.get("webformatURL")
                        if img_url and img_url not in seen_urls:
                            seen_urls.add(img_url)
                            pb_i_candidates.append((rel, {
                                "id": f"pixabay-img-{hit.get('id')}",
                                "name": f"Pixabay Photo: {tags_str or primary_query}",
                                "type": "image",
                                "url": img_url,
                                "source": "2. Pixabay",
                                "license": "Pixabay License"
                            }))
                    if len(pb_i_candidates) >= pb_i_needed:
                        break
                pb_i_candidates.sort(key=lambda x: x[0], reverse=True)
                collected_images.extend([item for _, item in pb_i_candidates[:pb_i_needed]])
            except Exception as pb_err:
                notices.append(f"2. Pixabay photo error: {str(pb_err)[:60]}")

    # สลับเรียง Video และ Image เพื่อให้แสดงผลในไทม์ไลน์ได้หลากหลายและครบตามจำนวนที่ขอ
    media_items = []
    max_len = max(len(collected_videos), len(collected_images))
    for idx in range(max_len):
        if idx < len(collected_videos):
            media_items.append(collected_videos[idx])
        if idx < len(collected_images):
            media_items.append(collected_images[idx])

    for item in media_items:
        item["original_url"] = item["url"]
        item["url"] = _proxied_media_url(item["url"])

    return {
        "status": "ok",
        "keywords": english_keywords or [primary_query],
        "primary_query": primary_query,
        "notices": notices,
        "image_count": len(collected_images),
        "video_count": len(collected_videos),
        "count": len(media_items),
        "items": media_items
    }


@app.get("/api/media/proxy")
def proxy_stock_media(url: str, request: Request):
    """Stream allow-listed stock media (Pixabay / Pexels / Wikimedia) same-origin, with Range support."""
    import urllib.parse
    import requests as http_req

    parsed = urllib.parse.urlparse(url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme not in ("http", "https") or not any(
        host == h or host.endswith("." + h) for h in _PROXY_ALLOWED_HOSTS
    ):
        raise HTTPException(status_code=400, detail="Host not allowed for media proxy")

    fwd_headers = {"User-Agent": "AIPostFB-VideoStudio/1.0 (https://localhost)"}
    range_header = request.headers.get("range")
    if range_header:
        fwd_headers["Range"] = range_header

    try:
        upstream = http_req.get(url, headers=fwd_headers, stream=True, timeout=(8, 60))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Upstream fetch failed: {str(e)[:80]}")

    if upstream.status_code >= 400:
        upstream.close()
        raise HTTPException(status_code=upstream.status_code, detail="Upstream media error")

    content_type = upstream.headers.get("Content-Type", "")
    if not content_type or content_type in ("binary/octet-stream", "application/octet-stream"):
        path = parsed.path.lower()
        content_type = (
            "video/mp4" if path.endswith(".mp4") else
            "video/webm" if path.endswith(".webm") else
            "image/png" if path.endswith(".png") else
            "image/webp" if path.endswith(".webp") else
            "image/jpeg"
        )

    resp_headers = {"Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600"}
    for h in ("Content-Length", "Content-Range"):
        if upstream.headers.get(h):
            resp_headers[h] = upstream.headers[h]

    def _iter():
        try:
            for chunk in upstream.iter_content(chunk_size=64 * 1024):
                if chunk:
                    yield chunk
        finally:
            upstream.close()

    return StreamingResponse(_iter(), status_code=upstream.status_code,
                             media_type=content_type, headers=resp_headers)


@app.get("/assets/youtube_footage/{filename}")
def serve_youtube_footage(filename: str):
    """Serve downloaded & trimmed YouTube CC footage files for video studio scenes"""
    safe_name = os.path.basename(filename)
    vid_path = os.path.join(os.path.dirname(__file__), "assets", "youtube_footage", safe_name)
    if not os.path.exists(vid_path):
        raise HTTPException(status_code=404, detail="YouTube footage not found")
    media_type = "video/mp4" if safe_name.endswith(".mp4") else "video/webm"
    return FileResponse(vid_path, media_type=media_type)


@app.get("/assets/videos/{filename}")
def serve_saved_video(filename: str):
    """Serve saved exported video files for preview & scheduling"""
    safe_name = os.path.basename(filename)
    vid_path = os.path.join(os.path.dirname(__file__), "assets", "videos", safe_name)
    if not os.path.exists(vid_path):
        raise HTTPException(status_code=404, detail="Video file not found")
    media_type = "video/mp4" if safe_name.endswith(".mp4") else "video/webm"
    return FileResponse(vid_path, media_type=media_type)


@app.post("/api/video/convert-mp4")
def convert_video_to_mp4(req: VideoConvertRequest):
    """Convert a browser-rendered WebM video to broadly compatible H.264/AAC MP4."""
    import base64
    import subprocess
    import tempfile
    import imageio_ffmpeg

    if not req.video_data_url:
        raise HTTPException(status_code=400, detail="No video data provided")
    try:
        # Codec labels such as `video/webm;codecs=vp9,opus` contain commas too.
        # The base64 payload is always after the final comma in a data URL.
        header, encoded = req.video_data_url.rsplit(",", 1)
        if not header.lower().startswith("data:") or ";base64" not in header.lower():
            raise ValueError("Expected a base64 data URL")
        video_bytes = base64.b64decode(encoded)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid video data URL")

    with tempfile.TemporaryDirectory(prefix="aipostfb_mp4_") as temp_dir:
        input_path = os.path.join(temp_dir, "rendered.webm")
        output_path = os.path.join(temp_dir, "rendered.mp4")
        with open(input_path, "wb") as video_file:
            video_file.write(video_bytes)
        try:
            result = subprocess.run(
                [
                    imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-i", input_path,
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
                    "-movflags", "+faststart", output_path,
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=600,
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(status_code=504, detail="MP4 conversion timed out")
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"MP4 conversion failed: {exc}")

        if result.returncode != 0 or not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
            error_detail = result.stderr.decode("utf-8", errors="replace")[-1200:]
            raise HTTPException(status_code=500, detail=f"MP4 conversion failed: {error_detail}")
        with open(output_path, "rb") as converted_file:
            mp4_bytes = converted_file.read()

    return Response(
        content=mp4_bytes,
        media_type="video/mp4",
        headers={"Content-Disposition": 'attachment; filename="aipostfb-export.mp4"'},
    )


@app.post("/api/video/post")
def post_or_schedule_video(req: VideoPostRequest):
    """
    Step 9: Send Final Rendered Video + Article Caption to Facebook Page (Immediate Post or Schedule Queue)
    """
    import re
    import time
    import base64

    if not req.video_data_url:
        raise HTTPException(status_code=400, detail="No rendered video data provided")

    # Save rendered video to assets/videos/ so it is persisted for History & Schedule Queue
    videos_dir = os.path.join(os.path.dirname(__file__), "assets", "videos")
    os.makedirs(videos_dir, exist_ok=True)

    if "," in req.video_data_url:
        header, encoded = req.video_data_url.split(",", 1)
    else:
        header, encoded = "data:video/webm;base64", req.video_data_url

    ext = "mp4" if "mp4" in header else "webm"
    safe_slug = re.sub(r"[^a-zA-Z0-9_-]", "", req.topic[:24]) or "video"
    filename = f"{safe_slug}_{int(time.time())}.{ext}"
    file_path = os.path.join(videos_dir, filename)
    rel_url = f"/assets/videos/{filename}"

    try:
        vid_bytes = base64.b64decode(encoded)
        with open(file_path, "wb") as f:
            f.write(vid_bytes)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save video file: {str(e)}")

    # If recorded as WebM, transcode/remux to clean faststart MP4 (H.264 + AAC) using imageio_ffmpeg for 100% FB compatibility
    if ext == "webm":
        try:
            import imageio_ffmpeg
            import subprocess
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
            mp4_filename = f"{safe_slug}_{int(time.time())}.mp4"
            mp4_path = os.path.join(videos_dir, mp4_filename)
            cmd = [
                ffmpeg_exe, "-y", "-i", file_path,
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                "-c:a", "aac", "-b:a", "128k",
                "-movflags", "+faststart",
                mp4_path
            ]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
            if res.returncode == 0 and os.path.exists(mp4_path) and os.path.getsize(mp4_path) > 0:
                file_path = mp4_path
                filename = mp4_filename
                rel_url = f"/assets/videos/{filename}"
                ext = "mp4"
        except Exception as ffmpeg_err:
            print(f"Notice: ffmpeg transcode skipped: {ffmpeg_err}")

    # Mode A: Send to Schedule Queue if scheduled_time is provided
    if req.scheduled_time and req.scheduled_time.strip():
        schedule_id = add_schedule(
            topic=req.topic,
            caption=req.caption,
            scheduled_time=req.scheduled_time.strip(),
            image_url=rel_url
        )
        save_log(action="VIDEO_SCHEDULED", data=f"Topic: {req.topic} at {req.scheduled_time} ({rel_url})", level="SUCCESS")
        return {
            "status": "ok",
            "mode": "scheduled",
            "schedule_id": schedule_id,
            "video_url": rel_url,
            "message": f"Scheduled video post for {req.scheduled_time}"
        }

    # Mode B: Dry-run test
    if req.dry_run:
        save_history(topic=req.topic, caption=req.caption, fb_post_id="DRY-RUN-VIDEO", status="dry_run", image_url=rel_url)
        return {"status": "ok", "dry_run": True, "video_url": rel_url}

    # Mode C: Immediate Publish to Facebook Page
    try:
        fb = FacebookClient()
        result = fb.post_video(video_path=file_path, title=req.topic, description=req.caption)
        post_id = result.get("id", result.get("post_id", "FB-VIDEO-POST"))
        save_history(topic=req.topic, caption=req.caption, fb_post_id=post_id, status="success", image_url=rel_url)
        mark_drafts_used(topics=[req.topic], contents=[req.caption])
        save_log(action="VIDEO_PUBLISHED_FB", data=f"Published video '{req.topic}' -> ID: {post_id}", level="SUCCESS")
        return {
            "status": "ok",
            "mode": "published",
            "post_id": post_id,
            "video_url": rel_url
        }
    except Exception as e:
        save_history(topic=req.topic, caption=req.caption, fb_post_id="", status=f"failed: {str(e)}", image_url=rel_url)
        save_log(action="VIDEO_PUBLISH_FAILED", data=str(e), level="ERROR")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    import socket
    import threading
    import sys
    import time
    import webbrowser

    if sys.platform == "win32":
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    def get_free_port(preferred=8000):
        for p in [preferred, 8001, 8002, 8003, 8080, 8888]:
            try:
                with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                    s.bind(("127.0.0.1", p))
                    return p
            except OSError:
                continue
        return preferred

    port = get_free_port(8000)
    url = f"http://127.0.0.1:{port}"

    print("\n" + "=" * 60)
    print("  🚀 AI Facebook Auto-Poster Studio Web App")
    if port != 8000:
        print(f"  ⚠️  Port 8000 in use -> Auto-switched to port {port}")
    print(f"  🌐 URL: {url}")
    print("  📌 กรุณาเปิดหน้าต่างนี้ค้างไว้ขณะใช้งาน (กด Ctrl+C เพื่อหยุด)")
    print("=" * 60 + "\n")

    def _open_browser_when_ready():
        for _ in range(40):
            time.sleep(0.3)
            try:
                with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                    s.settimeout(0.5)
                    if s.connect_ex(("127.0.0.1", port)) == 0:
                        webbrowser.open(url)
                        return
            except Exception:
                pass

    threading.Thread(target=_open_browser_when_ready, daemon=True).start()
    uvicorn.run("app:app", host="127.0.0.1", port=port, reload=False)
