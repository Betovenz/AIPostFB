import os
import time
import random
from datetime import datetime
from dotenv import load_dotenv
from apscheduler.schedulers.blocking import BlockingScheduler

load_dotenv()

from src.content_generator import ContentGenerator
from src.fb_client import FacebookClient

# รายการหัวข้อไอเดียตัวอย่าง (สามารถดึงมาจาก Google Sheets หรือฐานข้อมูลได้)
CONTENT_TOPIC_POOL = [
    "เคล็ดลับการบริหารเวลาสำหรับคนทำงานยุคใหม่",
    "เทรนด์เทคโนโลยี AI ที่น่าจับตามองในปัจจุบัน",
    "วิธีสร้างแรงบันดาลใจเมื่อหมดไฟในการทำงาน",
    "ข้อคิดดีๆ เพื่อเริ่มต้นวันใหม่อย่างมีพลัง",
    "เครื่องมือดิจิทัลที่ช่วยให้การทำงานเป็นทีมง่ายขึ้น"
]

def scheduled_job():
    """ฟังก์ชันที่จะทำงานอัตโนมัติตามเวลาที่ตั้งไว้"""
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"\n[{now_str}] ⏰ เริ่มกระบวนการโพสต์อัตโนมัติตามเวลา...")

    topic = random.choice(CONTENT_TOPIC_POOL)
    print(f"🎯 สุ่มหัวข้อได้: '{topic}'")

    try:
        generator = ContentGenerator()
        post_data = generator.generate_post(topic=topic)
        content = post_data["content"]

        fb = FacebookClient()
        result = fb.post_text(message=content)
        print(f"✅ โพสต์สำเร็จตามรอบเวลา! Post ID: {result.get('id')}")

    except Exception as e:
        print(f"❌ เกิดข้อผิดพลาดในรอบนี้: {e}")

if __name__ == "__main__":
    scheduler = BlockingScheduler()

    # ตัวอย่าง: ตั้งเวลาโพสต์ทุกวัน เวลา 09:00 น. และ 18:30 น.
    # scheduler.add_job(scheduled_job, 'cron', hour='9,18', minute=30)

    # สำหรับทดสอบ: รันทุกๆ 1 ชั่วโมง
    scheduler.add_job(scheduled_job, 'interval', hours=1)

    print("🚀 ระบบ Scheduler เริ่มทำงานแล้ว (กด Ctrl+C เพื่อหยุด)...")
    try:
        scheduler.start()
    except (KeyboardInterrupt, SystemExit):
        print("\n🛑 หยุดการทำงานของ Scheduler เรียบร้อย")
