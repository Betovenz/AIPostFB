import os
import sys
from dotenv import load_dotenv

# โหลดค่าจากไฟล์ .env
load_dotenv()

from src.content_generator import ContentGenerator
from src.fb_client import FacebookClient

def run_workflow(topic: str, dry_run: bool = False, image_path: str = None):
    """
    ขั้นตอนการทำงาน:
    1. คิดคอนเทนต์ด้วย AI (Gemini)
    2. แสดงพรีวิวให้ดู
    3. ยิงโพสต์ขึ้น Facebook (หากไม่ได้เปิด dry_run)
    """
    print("=" * 60)
    print(f"🤖 กำลังสร้างคอนเทนต์ในหัวข้อ: '{topic}'...")
    print("=" * 60)

    try:
        generator = ContentGenerator()
        post_data = generator.generate_post(topic=topic)
        content = post_data["content"]
        
        print("\n--- [พรีวิวเนื้อหาที่ AI สร้าง] ---")
        print(content)
        print("-" * 60)

        if dry_run:
            print("\n💡 โหมด Dry Run (ทดสอบ): ไม่ได้ทำการโพสต์ขึ้น Facebook จริง")
            return

        # ตรวจสอบการเชื่อมต่อ Facebook และโพสต์
        fb = FacebookClient()
        print("\n🔍 กำลังตรวจสอบการเชื่อมต่อ Facebook Page...")
        page_info = fb.test_connection()
        print(f"✅ เชื่อมต่อสำเร็จกับเพจ: {page_info.get('name')} (ID: {page_info.get('id')})")

        print("🚀 กำลังส่งโพสต์ขึ้น Facebook...")
        if image_path and os.path.exists(image_path):
            result = fb.post_photo(image_path=image_path, caption=content)
            post_id = result.get("post_id", result.get("id"))
            print(f"🎉 โพสต์รูปภาพสำเร็จเรียบร้อย! (Post ID: {post_id})")
        else:
            result = fb.post_text(message=content)
            post_id = result.get("id")
            print(f"🎉 โพสต์ข้อความสำเร็จเรียบร้อย! (Post ID: {post_id})")

    except Exception as e:
        print(f"\n❌ เกิดข้อผิดพลาด: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        # รับหัวข้อจาก Command Line Argument
        input_topic = " ".join(sys.argv[1:])
        run_workflow(topic=input_topic, dry_run=False)
    else:
        # โหมด Interactive
        print("=== ระบบ AI คิดคอนเทนต์และโพสต์ Facebook อัตโนมัติ ===")
        topic = input("ระบุหัวข้อคอนเทนต์ที่ต้องการ (หรือกด Enter เพื่อใช้หัวข้อตัวอย่าง): ").strip()
        if not topic:
            topic = "5 เทคนิคการใช้ AI เพิ่มผลผลิตในการทำงานปี 2026"

        dry_choice = input("ต้องการทดสอบก่อนโดยยังไม่โพสต์จริงหรือไม่? (y/n, ค่าเริ่มต้น y): ").strip().lower()
        is_dry_run = dry_choice != "n"

        run_workflow(topic=topic, dry_run=is_dry_run)
