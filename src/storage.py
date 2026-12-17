import sqlite3
import os
from datetime import datetime
from typing import List, Dict, Any, Optional

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "storage", "posts.db")

def init_db():
    """สร้างตารางในฐานข้อมูลหากยังไม่มี"""
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        # ตารางประวัติโพสต์
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS post_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                topic TEXT,
                caption TEXT,
                image_url TEXT,
                fb_post_id TEXT,
                status TEXT, -- 'success', 'failed', 'draft'
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        # ตารางคิวตั้งเวลา (Queue / Schedule)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS post_schedules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                topic TEXT,
                caption TEXT,
                scheduled_time TEXT,
                image_url TEXT DEFAULT '',
                status TEXT DEFAULT 'pending', -- 'pending', 'published', 'cancelled'
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        # ตารางฉบับร่างบทความ AI (AI Content Drafts)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS post_drafts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                topic TEXT NOT NULL,
                content TEXT NOT NULL,
                image_url TEXT DEFAULT '',
                image_prompt TEXT DEFAULT '',
                status TEXT DEFAULT 'draft', -- 'draft', 'used', 'deleted'
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        # ตรวจสอบและเพิ่มคอลัมน์ image_url หากยังไม่มีในฐานข้อมูลเดิม
        cursor.execute("PRAGMA table_info(post_schedules)")
        sched_cols = [row[1] for row in cursor.fetchall()]
        if "image_url" not in sched_cols:
            cursor.execute("ALTER TABLE post_schedules ADD COLUMN image_url TEXT DEFAULT ''")
        # ตารางเก็บบันทึก Log กิจกรรมทั้งหมด
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS app_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                level TEXT DEFAULT 'INFO',
                action TEXT,
                data TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        # ตารางการ์ดช่วงเวลาโพสต์ประจำวัน (Daily Posting Slots)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS posting_slots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                time_str TEXT NOT NULL, -- เช่น '08:30', '19:30'
                label TEXT DEFAULT '', -- เช่น 'รอบเช้า', 'รอบค่ำ'
                is_active INTEGER DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # ใส่ตัวอย่าง 5 ช่วงเวลาเริ่มต้น (ถ้ายังไม่มีการ์ดใดๆ)
        cursor.execute("SELECT COUNT(*) FROM posting_slots")
        if cursor.fetchone()[0] == 0:
            default_slots = [
                ('08:30', 'รอบเช้า (ก่อนเริ่มงาน)'),
                ('11:45', 'รอบพักเที่ยง'),
                ('14:00', 'รอบบ่าย'),
                ('17:30', 'รอบเลิกงาน'),
                ('20:00', 'รอบค่ำ (Prime Time)')
            ]
            cursor.executemany("INSERT INTO posting_slots (time_str, label) VALUES (?, ?)", default_slots)

        conn.commit()

def save_history(topic: str, caption: str, fb_post_id: str, status: str = "success", image_url: Optional[str] = None):
    """บันทึกประวัติการโพสต์"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO post_history (topic, caption, image_url, fb_post_id, status)
            VALUES (?, ?, ?, ?, ?)
        """, (topic, caption, image_url, fb_post_id, status))
        conn.commit()

def get_history(limit: int = 20) -> List[Dict[str, Any]]:
    """ดึงประวัติโพสต์ล่าสุด"""
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM post_history ORDER BY id DESC LIMIT ?", (limit,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

def add_schedule(topic: str, caption: str, scheduled_time: str, image_url: Optional[str] = None) -> int:
    """เพิ่มคิวโพสต์ล่วงหน้า พร้อมลิงก์รูปภาพประกอบ"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO post_schedules (topic, caption, scheduled_time, image_url)
            VALUES (?, ?, ?, ?)
        """, (topic, caption, scheduled_time, image_url or ""))
        conn.commit()
        return cursor.lastrowid

def get_schedules() -> List[Dict[str, Any]]:
    """ดึงคิวโพสต์ที่รอทำงาน"""
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM post_schedules ORDER BY id DESC")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

def delete_schedule(schedule_id: int):
    """ลบคิวโพสต์เดี่ยว"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM post_schedules WHERE id = ?", (schedule_id,))
        conn.commit()

def delete_schedules_batch(ids: List[int]):
    """ลบคิวโพสต์หลายรายการพร้อมกัน"""
    if not ids:
        return
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        placeholders = ",".join("?" for _ in ids)
        cursor.execute(f"DELETE FROM post_schedules WHERE id IN ({placeholders})", ids)
        conn.commit()

def clear_schedules():
    """ล้างคิวโพสต์ทั้งหมด"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM post_schedules")
        conn.commit()

def save_log(action: str, data: str = "", level: str = "INFO") -> int:
    """บันทึก Event Log"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO app_logs (level, action, data)
            VALUES (?, ?, ?)
        """, (level, action, data))
        conn.commit()
        return cursor.lastrowid

def get_logs(limit: int = 100) -> List[Dict[str, Any]]:
    """ดึง Log ย้อนหลัง"""
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM app_logs ORDER BY id DESC LIMIT ?", (limit,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

def clear_logs():
    """ล้างประวัติ Log ทั้งหมด"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM app_logs")
        conn.commit()

def get_posting_slots() -> List[Dict[str, Any]]:
    """ดึงรายการการ์ดช่วงเวลาโพสต์ประจำวัน (เรียงตามเวลา)"""
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM posting_slots WHERE is_active = 1 ORDER BY time_str ASC")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

def add_posting_slot(time_str: str, label: str = "") -> int:
    """เพิ่มการ์ดช่วงเวลาใหม่ เช่น '09:00', 'โพสต์ช่วงสาย'"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("INSERT INTO posting_slots (time_str, label) VALUES (?, ?)", (time_str, label))
        conn.commit()
        return cursor.lastrowid

def delete_posting_slot(slot_id: int):
    """ลบการ์ดช่วงเวลา"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM posting_slots WHERE id = ?", (slot_id,))
        conn.commit()


# =====================================================================
# AI Content Drafts (บทความฉบับร่างที่ยังไม่ได้โพสต์)
# =====================================================================

def save_draft(topic: str, content: str, image_url: Optional[str] = "", image_prompt: Optional[str] = "", draft_id: Optional[int] = None) -> int:
    """บันทึกหรืออัปเดตฉบับร่างบทความ (ถ้ามีอยู่แล้วจะอัปเดต ถ้ายังไม่มีจะสร้างใหม่)"""
    topic = (topic or "").strip()
    content = (content or "").strip()
    if not topic and not content:
        return 0

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        if draft_id:
            cursor.execute("""
                UPDATE post_drafts 
                SET topic = ?, content = ?, image_url = ?, image_prompt = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (topic, content, image_url or "", image_prompt or "", draft_id))
            conn.commit()
            return draft_id
        else:
            # เช็คว่ามีฉบับร่างเนื้อหาเดียวกันที่ยังเป็น draft อยู่แล้วหรือไม่
            cursor.execute("""
                SELECT id FROM post_drafts 
                WHERE topic = ? AND content = ? AND status = 'draft'
                ORDER BY id DESC LIMIT 1
            """, (topic, content))
            row = cursor.fetchone()
            if row:
                return row[0]

            cursor.execute("""
                INSERT INTO post_drafts (topic, content, image_url, image_prompt, status)
                VALUES (?, ?, ?, ?, 'draft')
            """, (topic, content, image_url or "", image_prompt or ""))
            conn.commit()
            return cursor.lastrowid


def save_drafts_batch(items: List[Dict[str, Any]]) -> List[int]:
    """บันทึกชุดฉบับร่างบทความ AI หลายรายการพร้อมกัน"""
    ids = []
    for it in items:
        topic = it.get("topic", "")
        content = it.get("content", "") or it.get("caption", "")
        img_url = it.get("image_url", "")
        img_prompt = it.get("image_prompt", "")
        did = it.get("id")
        if topic or content:
            new_id = save_draft(topic, content, img_url, img_prompt, draft_id=did if isinstance(did, int) else None)
            if new_id:
                ids.append(new_id)
    return ids


def get_drafts(status: str = "draft", limit: int = 200) -> List[Dict[str, Any]]:
    """ดึงรายการฉบับร่างบทความ AI ที่ยังไม่ได้นำไปใช้"""
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        if status:
            cursor.execute("""
                SELECT * FROM post_drafts 
                WHERE status = ? 
                ORDER BY id DESC LIMIT ?
            """, (status, limit))
        else:
            cursor.execute("SELECT * FROM post_drafts ORDER BY id DESC LIMIT ?", (limit,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def delete_draft(draft_id: int):
    """ลบฉบับร่างเดี่ยว"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM post_drafts WHERE id = ?", (draft_id,))
        conn.commit()


def delete_drafts_batch(ids: List[int]):
    """ลบฉบับร่างหลายรายการพร้อมกัน"""
    if not ids:
        return
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        placeholders = ",".join("?" for _ in ids)
        cursor.execute(f"DELETE FROM post_drafts WHERE id IN ({placeholders})", ids)
        conn.commit()


def mark_drafts_used(ids: Optional[List[int]] = None, topics: Optional[List[str]] = None, contents: Optional[List[str]] = None):
    """ทำเครื่องหมายว่าบทความถูกนำไปใช้แล้ว (เช่น โพสต์ขึ้น Facebook แล้ว หรือบันทึกเข้าคิวโพสต์แล้ว)"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        if ids:
            placeholders = ",".join("?" for _ in ids)
            cursor.execute(f"UPDATE post_drafts SET status = 'used', updated_at = CURRENT_TIMESTAMP WHERE id IN ({placeholders})", ids)
        if topics:
            for t in topics:
                if t:
                    cursor.execute("UPDATE post_drafts SET status = 'used', updated_at = CURRENT_TIMESTAMP WHERE topic = ? AND status = 'draft'", (t,))
        if contents:
            for c in contents:
                if c:
                    cursor.execute("UPDATE post_drafts SET status = 'used', updated_at = CURRENT_TIMESTAMP WHERE content = ? AND status = 'draft'", (c,))
        conn.commit()


def clear_drafts():
    """ล้างฉบับร่างทั้งหมด"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM post_drafts")
        conn.commit()



