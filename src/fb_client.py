import os
import requests
from typing import Optional, Dict, Any

class FacebookClient:
    """
    คลาสสำหรับเชื่อมต่อและจัดการโพสต์บน Facebook Page ผ่าน Meta Graph API
    """
    BASE_URL = "https://graph.facebook.com/v21.0"

    def __init__(self, page_id: Optional[str] = None, access_token: Optional[str] = None):
        self.page_id = page_id or os.getenv("FB_PAGE_ID")
        self.access_token = access_token or os.getenv("FB_PAGE_ACCESS_TOKEN")

        if not self.page_id or not self.access_token:
            raise ValueError("ต้องระบุ FB_PAGE_ID และ FB_PAGE_ACCESS_TOKEN ใน .env หรือตอนสร้าง Object")

    def test_connection(self) -> Dict[str, Any]:
        """ตรวจสอบว่า Token และ Page ID ใช้งานได้จริงหรือไม่ พร้อมคืนชื่อเพจ"""
        url = f"{self.BASE_URL}/{self.page_id}"
        params = {
            "fields": "id,name",
            "access_token": self.access_token
        }
        response = requests.get(url, params=params)
        data = response.json()
        if response.status_code != 200:
            raise Exception(f"เชื่อมต่อ Facebook ล้มเหลว: {data.get('error', {}).get('message', data)}")
        return data

    def post_text(self, message: str) -> Dict[str, Any]:
        """
        โพสต์ข้อความล้วนลงบน Facebook Page
        """
        url = f"{self.BASE_URL}/{self.page_id}/feed"
        payload = {
            "message": message,
            "access_token": self.access_token
        }
        response = requests.post(url, data=payload)
        data = response.json()
        if response.status_code != 200:
            raise Exception(f"โพสต์ข้อความไม่สำเร็จ: {data.get('error', {}).get('message', data)}")
        return data

    def post_photo(self, image_path: str, caption: str) -> Dict[str, Any]:
        """
        โพสต์รูปภาพจากไฟล์ในเครื่องพร้อมแคปชันลงบน Facebook Page
        """
        if not os.path.exists(image_path):
            raise FileNotFoundError(f"ไม่พบไฟล์รูปภาพ: {image_path}")

        url = f"{self.BASE_URL}/{self.page_id}/photos"
        payload = {
            "caption": caption,
            "access_token": self.access_token
        }
        
        with open(image_path, "rb") as img_file:
            files = {"source": img_file}
            response = requests.post(url, data=payload, files=files)

        data = response.json()
        if response.status_code != 200:
            raise Exception(f"โพสต์รูปภาพไม่สำเร็จ: {data.get('error', {}).get('message', data)}")
        return data

    def post_photo_url(self, image_url: str, caption: str) -> Dict[str, Any]:
        """
        โพสต์รูปภาพจากลิงก์ URL หรือ Data URL (base64 จาก Canvas/อัปโหลด) พร้อมแคปชัน
        """
        url = f"{self.BASE_URL}/{self.page_id}/photos"

        # กรณีรูปภาพเป็น Data URL (Base64)
        if image_url.startswith("data:image/"):
            try:
                import base64
                header, encoded = image_url.split(",", 1)
                mime_type = header.split(";")[0].split(":")[1] if ":" in header else "image/jpeg"
                ext = "png" if "png" in mime_type else ("webp" if "webp" in mime_type else "jpg")
                img_bytes = base64.b64decode(encoded)
                files = {"source": (f"image.{ext}", img_bytes, mime_type)}
                payload = {
                    "caption": caption,
                    "access_token": self.access_token
                }
                response = requests.post(url, data=payload, files=files, timeout=60)
                data = response.json()
                if response.status_code != 200:
                    raise Exception(f"โพสต์รูปภาพ Base64 ไม่สำเร็จ: {data.get('error', {}).get('message', data)}")
                return data
            except Exception as e:
                raise Exception(f"ถอดรหัสและส่งรูปภาพ Data URL ล้มเหลว: {str(e)}")

        # กรณีรูปภาพเป็น HTTP/HTTPS URL
        payload = {
            "url": image_url,
            "caption": caption,
            "access_token": self.access_token
        }
        response = requests.post(url, data=payload, timeout=30)
        data = response.json()
        if response.status_code != 200:
            # Fallback: ลองดาวน์โหลดรูปภาพมาส่งเป็นไฟล์แทน
            try:
                img_res = requests.get(image_url, timeout=20)
                if img_res.status_code == 200:
                    files = {"source": ("image.jpg", img_res.content, "image/jpeg")}
                    res2 = requests.post(url, data={"caption": caption, "access_token": self.access_token}, files=files)
                    data2 = res2.json()
                    if res2.status_code == 200:
                        return data2
            except Exception:
                pass
            raise Exception(f"โพสต์รูปภาพ URL ไม่สำเร็จ: {data.get('error', {}).get('message', data)}")
        return data

    def post_video(self, video_path: str, title: str, description: str) -> Dict[str, Any]:
        """
        อัปโหลดและโพสต์ไฟล์วิดีโอพร้อมแคปชันบทความขึ้น Facebook Page
        """
        if not os.path.exists(video_path):
            raise FileNotFoundError(f"ไม่พบไฟล์วิดีโอ: {video_path}")

        url = f"https://graph-video.facebook.com/v21.0/{self.page_id}/videos"
        payload = {
            "title": title,
            "description": description,
            "access_token": self.access_token
        }
        ext = os.path.splitext(video_path)[1].lower()
        mime_type = "video/mp4" if ext == ".mp4" else "video/webm"

        with open(video_path, "rb") as vid_file:
            files = {"source": (os.path.basename(video_path), vid_file, mime_type)}
            response = requests.post(url, data=payload, files=files, timeout=180)

        data = response.json()
        if response.status_code != 200:
            raise Exception(f"โพสต์วิดีโอขึ้น Facebook ไม่สำเร็จ: {data.get('error', {}).get('message', data)}")
        return data

    def post_video_data_url(self, video_data_url: str, title: str, description: str) -> Dict[str, Any]:
        """
        อัปโหลดวิดีโอจาก Data URL (base64 จาก CodeVDO Exporter) ขึ้น Facebook Page
        """
        import base64
        url = f"https://graph-video.facebook.com/v21.0/{self.page_id}/videos"

        if "," in video_data_url:
            header, encoded = video_data_url.split(",", 1)
        else:
            header, encoded = "data:video/webm;base64", video_data_url

        mime_type = "video/mp4" if "mp4" in header else "video/webm"
        ext = "mp4" if "mp4" in mime_type else "webm"
        video_bytes = base64.b64decode(encoded)

        files = {"source": (f"video.{ext}", video_bytes, mime_type)}
        payload = {
            "title": title,
            "description": description,
            "access_token": self.access_token
        }
        response = requests.post(url, data=payload, files=files, timeout=180)
        data = response.json()
        if response.status_code != 200:
            raise Exception(f"โพสต์วิดีโอขึ้น Facebook ไม่สำเร็จ: {data.get('error', {}).get('message', data)}")
        return data

