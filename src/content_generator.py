import os
import re
import urllib.parse
import requests
from typing import Optional, Dict, List, Any
from concurrent.futures import ThreadPoolExecutor, as_completed

class ContentGenerator:
    """
    คลาสสำหรับสร้างคอนเทนต์ด้วย Google Gemini API 
    1 คอนเทนต์ ประกอบด้วย:
      - topic: หัวข้อของโพสต์
      - content: เนื้อหาแคปชันพร้อมโพสต์ (Hook, วรรคตอน, CTA, แฮชแท็ก) สะอาด 100% ไม่มี syntax JSON
      - image_prompt: คำอธิบายภาพภาษาอังกฤษ
      - image_url: ลิงก์รูปภาพประกอบ (ว่างไว้ ใช้แบนเนอร์กราฟิกหรืออัปโหลดเอง)
    """
    def __init__(self, api_key: Optional[str] = None, model: str = "gemini-flash-lite-latest"):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY")
        self.model = model
        # รายการโมเดลสำรอง ลำดับโมเดลที่เร็วและเสถียรที่สุดขึ้นก่อน
        self.fallback_models = [model, "gemini-flash-lite-latest", "gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-flash-latest"]

        if not self.api_key:
            raise ValueError("ต้องระบุ GEMINI_API_KEY ใน .env หรือตอนสร้าง Object")

    def _call_gemini(self, prompt: str, max_tokens: int = 4000) -> str:
        """ฟังก์ชันกลางในการเรียก Gemini API พร้อมระบบสลับโมเดลสำรองอัตโนมัติหากติด Quota"""
        last_error = ""

        # ลองเรียกตามลำดับโมเดลที่มี
        tried_models = []
        for m in self.fallback_models:
            if m in tried_models:
                continue
            tried_models.append(m)

            endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={self.api_key}"
            base_config = {
                "temperature": 0.75,
                "maxOutputTokens": max_tokens
            }
            # ปิด "thinking" เพื่อไม่ให้กิน maxOutputTokens (เฉพาะรุ่นที่รองรับ เช่น gemini-2.5-*)
            # รุ่น lite-latest ไม่รองรับ thinkingConfig (จะส่งผลให้ติด HTTP 400 Invalid Argument)
            if "lite" in m.lower():
                configs = [base_config]
            else:
                configs = [
                    {**base_config, "thinkingConfig": {"thinkingBudget": 0}},
                    base_config,
                ]

            for gen_config in configs:
                payload = {
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": gen_config
                }
                try:
                    response = requests.post(endpoint, json=payload, headers={"Content-Type": "application/json"}, timeout=(10, 45))
                    try:
                        data = response.json()
                    except ValueError:
                        data = {"error": {"message": response.text[:300]}}

                    if response.status_code == 200:
                        candidates = data.get("candidates") or []
                        parts = (candidates[0].get("content", {}).get("parts") if candidates else None) or []
                        text = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
                        if text:
                            return text
                        reason = candidates[0].get("finishReason") if candidates else data.get("promptFeedback")
                        last_error = f"Model {m}: empty response ({reason})"
                        print(f"[Gemini] {last_error}")
                        break  # ลองโมเดลถัดไป

                    error_msg = data.get("error", {}).get("message", str(data))
                    last_error = f"Model {m} (HTTP {response.status_code}): {error_msg}"
                    print(f"[Gemini] {last_error}")

                    # API Key ผิด/ไม่มีสิทธิ์ -> ไม่ต้องลองโมเดลอื่น แจ้งผู้ใช้ทันที
                    if response.status_code in (401, 403) or "API key" in error_msg or "API_KEY" in error_msg:
                        raise PermissionError(f"Gemini API Key ไม่ถูกต้องหรือไม่มีสิทธิ์: {error_msg}")

                    # ถ้า HTTP 400 (เช่น invalid argument จาก thinkingConfig) และมี thinkingConfig อยู่ ให้ลองใหม่ทันทีด้วย base_config
                    if response.status_code == 400 and "thinkingConfig" in gen_config:
                        print(f"[Gemini] Model {m} returned HTTP 400 with thinkingConfig, retrying without thinkingConfig...")
                        continue

                    break  # 429 / 503 / 404 -> ลองโมเดลถัดไป
                except PermissionError:
                    raise
                except Exception as e:
                    last_error = f"Model {m} exception: {str(e)}"
                    print(f"[Gemini] {last_error}")
                    break

        raise Exception(f"Gemini API Error: {last_error}")

    def generate_post(self, topic: str, tone: str = "น่าสนใจ เป็นกันเอง และให้ความรู้", page_niche: str = "ทั่วไป") -> Dict[str, Any]:
        """
        สร้างคอนเทนต์ 1 โพสต์เดี่ยว แยกหัวข้อและเนื้อหาออกจากกันอย่างชัดเจน
        """
        results = self.generate_posts(topic=topic, count=1, tone=tone, page_niche=page_niche)
        return results[0] if results else {
            "index": 1,
            "topic": topic,
            "content": "",
            "image_prompt": "professional business banner",
            "image_url": ""
        }

    def generate_posts(self, topic: str, count: int = 1, tone: str = "น่าสนใจ เป็นกันเอง และให้ความรู้", page_niche: str = "ทั่วไป") -> List[Dict[str, Any]]:
        """
        สร้างคอนเทนต์ตามจำนวนที่ระบุ (1 ถึง 100 คอนเทนต์)
        ทุกโพสต์จะได้เนื้อหาบทความเชิงลึกเต็มเรื่อง (> 800-1,500 ตัวอักษร) ไม่มีตกหล่นแน่นอน
        """
        count = max(1, min(100, int(count)))

        # -------------------------------------------------------------
        # ขั้นที่ 1: วางแผน/สุ่มหัวข้อย่อยที่ไม่ซ้ำกันก่อน (แม้จะสร้าง 1 โพสต์ ก็ต้องสุ่มหัวข้อย่อยที่น่าสนใจ ไม่ใช้คำสั้นๆ)
        # -------------------------------------------------------------
        unique_topics = self._generate_unique_topics(theme=topic, count=count, page_niche=page_niche, tone=tone)

        # -------------------------------------------------------------
        # กรณี 1 คอนเทนต์เดี่ยว
        # -------------------------------------------------------------
        if count == 1:
            target_topic = unique_topics[0] if unique_topics else topic
            return [self._generate_single_article(topic=target_topic, index=1, tone=tone, page_niche=page_niche)]

        # -------------------------------------------------------------
        # ขั้นที่ 2: สร้างบทความแบบ Parallel เธรด (ได้เนื้อหาเชิงลึกเต็มทุกโพสต์ ไม่มีหลุด Token)
        # -------------------------------------------------------------
        def _worker(item):
            idx, t = item
            return self._generate_single_article(topic=t, index=idx, tone=tone, page_niche=page_niche)

        max_workers = min(len(unique_topics), 5)
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            all_posts = list(executor.map(_worker, list(enumerate(unique_topics, 1))))

        return all_posts[:count]

    def generate_posts_stream(self, topic: str, count: int = 1, tone: str = "น่าสนใจ เป็นกันเอง และให้ความรู้", page_niche: str = "ทั่วไป"):
        """
        สร้างคอนเทนต์แบบ Yield ทีละโพสต์เพื่อให้ Frontend แสดงความคืบหน้าแบบ Real-time
        (เช่น คิดเสร็จแล้ว 1/10, 2/10, 3/10 ... หรือ 1/100, 10/100, 19/100)
        """
        count = max(1, min(100, int(count)))

        if count == 1:
            yield {
                "event": "start",
                "total": 1,
                "completed": 0,
                "message": f"Gemini กำลังสุ่มหัวข้อและวางแผนบทความจาก '{topic}'..."
            }
            # สุ่มหัวข้อย่อยที่น่าสนใจและดึงดูดสายตา ไม่ใช้คำสั้นๆ ที่พิมพ์ลงไปตรงๆ
            unique_topics = self._generate_unique_topics(theme=topic, count=1, page_niche=page_niche, tone=tone)
            target_topic = unique_topics[0] if (unique_topics and unique_topics[0]) else topic

            yield {
                "event": "topics_ready",
                "total": 1,
                "completed": 0,
                "topics": [target_topic],
                "message": f"สุ่มหัวข้อ: {target_topic}"
            }

            post = self._generate_single_article(topic=target_topic, index=1, tone=tone, page_niche=page_niche, raise_on_error=True)
            yield {
                "event": "progress",
                "total": 1,
                "completed": 1,
                "post": post,
                "message": "คิดเสร็จแล้ว 1/1"
            }
            yield {
                "event": "done",
                "total": 1,
                "completed": 1,
                "posts": [post],
                "message": "คิดเสร็จเรียบร้อยแล้ว!"
            }
            return

        yield {
            "event": "start",
            "total": count,
            "completed": 0,
            "message": f"กำลังสุ่มวางแผน {count} หัวข้อที่ไม่ซ้ำกันจาก '{topic}'..."
        }

        unique_topics = self._generate_unique_topics(theme=topic, count=count, page_niche=page_niche, tone=tone)

        yield {
            "event": "topics_ready",
            "total": count,
            "completed": 0,
            "topics": unique_topics,
            "message": f"วางแผน {len(unique_topics)} หัวข้อสำเร็จ กำลังเริ่มเขียนบทความ..."
        }

        all_posts = []
        completed_count = 0
        max_workers = min(len(unique_topics), 5)

        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            future_to_item = {
                executor.submit(self._generate_single_article, t, idx, tone, page_niche): (idx, t)
                for idx, t in enumerate(unique_topics, 1)
            }

            for future in as_completed(future_to_item):
                post = future.result()
                all_posts.append(post)
                completed_count += 1
                yield {
                    "event": "progress",
                    "total": count,
                    "completed": completed_count,
                    "post": post,
                    "message": f"คิดเสร็จแล้ว {completed_count}/{count}"
                }

        # เรียงตาม index 1..count เพื่อความเป็นระเบียบ
        all_posts.sort(key=lambda x: x.get("index", 0))

        yield {
            "event": "done",
            "total": count,
            "completed": completed_count,
            "posts": all_posts,
            "message": f"คิดเสร็จสมบูรณ์ครบทั้ง {count} คอนเทนต์แล้ว!"
        }

    def _generate_single_article(self, topic: str, index: int, tone: str, page_niche: str, raise_on_error: bool = False) -> Dict[str, Any]:
        """สร้างบทความเชิงลึก 1 เรื่องแบบเต็มคุณภาพ (ความยาว 800 - 1,800 ตัวอักษร) พร้อมรูปภาพ"""
        tone_lower = (tone or "").lower()
        topic_lower = (topic or "").lower()
        niche_lower = (page_niche or "").lower()

        # เป็น Horror ได้เฉพาะเมื่อผู้ใช้เลือกโทน Horror โดยตรง หรือไม่ระบุโทนแต่หัวข้อระบุว่าเป็นเรื่องผี/สยองขวัญ
        is_horror = any(k in tone_lower for k in ["สยองขวัญ", "เรื่องผี", "horror", "ghost story"]) or (
            not tone_lower and any(k in topic_lower for k in ["เรื่องผี", "เรื่องสยองขวัญ", "the ghost radio"])
        )
        # เป็น Comedy เมื่อเลือกโทน ตลก/ฮา/กวน/มีม/comedy (โดยไม่ได้เลือกโทน horror)
        is_comedy = not is_horror and (
            any(k in tone_lower for k in ["ตลก", "เฮฮา", "กวน", "มีม", "comedy", "humor", "ขำ"]) or
            any(k in f"{topic_lower} {niche_lower}" for k in ["ตลก", "มีม", "ฮาๆ", "ขำๆ"])
        )
        # เป็น Storytelling เมื่อเลือกโทน Storytelling หรือมีคำว่าเล่าเรื่อง/การ์ตูน/นิทาน (โดยไม่ได้เลือกโทน horror/comedy)
        is_story = not is_horror and not is_comedy and (
            any(k in tone_lower for k in ["storytelling", "เล่าเรื่อง", "เรื่องเล่า", "story"]) or
            any(k in f"{topic_lower} {niche_lower}" for k in ["การ์ตูน", "นิทาน", "นิยาย", "อนิเมะ", "ซีรีส์", "ภาพยนตร์"])
        )

        if is_horror:
            prompt = f"""คุณคือนักเล่าเรื่องผีและคอลัมนิสต์เรื่องสยองขวัญชั้นนำ (เชี่ยวชาญการเล่าเรื่องสไตล์ The Ghost Radio / คืนหลอนระทึก / ตำนานสยองขวัญ)
ภารกิจ: เขียนเรื่องเล่าสยองขวัญหรือเรื่องผีชวนขนหัวลุก จากประเด็น/หัวข้อ: "{topic}"
โทนเสียง: {tone} (น่ากลัว ระทึกขวัญ วังเวง ลุ้นระทึก ดำเนินเรื่องไปเรื่อยๆ ชวนติดตามตั้งแต่ต้นจนจบ)
หมวดหมู่/ตัวตนเพจ: {page_niche}

กฎเหล็กสำคัญที่สุด (CRITICAL HORROR STORYTELLING RULES):
1. **ห้ามโยงเข้าวิทยาศาสตร์ หรือหาเหตุผลทางตรรกะ/วิทยาศาสตร์มาหักล้างเด็ดขาด!**
   - ห้ามบอกว่า "ตาฝาด", "คิดไปเอง", "เป็นภาพลวงตา", "สารเคมีในสมอง", "วิทยาศาสตร์อธิบายว่า..." เด็ดขาด!
   - ให้คงความลี้ลับ ขนหัวลุก ความสยองขวัญ และอาถรรพ์ที่หาคำตอบไม่ได้ไว้ 100%
2. **รูปแบบการดำเนินเรื่อง (เล่าเรื่องไปเรื่อยๆ ชวนติดตาม บรรยายบรรยากาศละเอียดสมจริง)**:
   - **ความยาวต้องไม่ต่ำกว่า 800 - 1,800 ตัวอักษร** (4 - 6 ย่อหน้าเต็มๆ ห้ามเขียนสั้นเด็ดขาด!)
   - **ย่อหน้า 1 (The Eerie Opening)**: เปิดเรื่องด้วยบรรยากาศเงียบสงัด ความวังเวง เวลา สถานที่ หรือจุดเริ่มต้นที่ดูเหมือนปกติแต่มีบางอย่างผิดปกติ
   - **ย่อหน้า 2 (Subtle Signs & Unnatural Dread)**: เริ่มมีสัญญาณประหลาด เช่น เสียงกึกกัก กลิ่นเหม็นสาบ ความเย็นยะเยือก หรือสิ่งที่ไม่ควรอยู่ตรงนั้น
   - **ย่อหน้า 3 (Escalation & Creepy Encounter)**: เหตุการณ์เริ่มทวีความรุนแรงและหลอนยิ่งขึ้น ตัวละครเริ่มตระหนักว่าไม่ได้อยู่คนเดียว หรือเผชิญหน้ากับสิ่งที่มองไม่เห็น
   - **ย่อหน้า 4 (The Chilling Climax)**: จุดพีคสุดสยองขวัญ เผชิญหน้ากับสิ่งที่น่ากลัวที่สุดแบบประชิดตัว
   - **ย่อหน้า 5 (Unresolved Mystery & Lingering Fear)**: บทสรุปที่ทิ้งความหลอน ปริศนาที่ไม่มีคำตอบ หรือคำเตือนชวนขนลุกให้คนอ่านรู้สึกระแวงรอบตัว
   - **ท้ายบทความ (กฎเหล็กแฮชแท็ก 5 แท็ก: อังกฤษ 3 + ไทย 2)**: ต้องลงท้ายบทความด้วยแฮชแท็กทั้งหมด 5 แฮชแท็กพอดี แบ่งเป็น ภาษาอังกฤษ 3 แฮชแท็กแรก (เป็นคีย์เวิร์ดภาษาอังกฤษที่เป็นรูปธรรมตรงกับเรื่องสำหรับค้นหารูปภาพสต็อก เช่น #GhostStory #HauntedHouse #Spooky) และภาษาไทย 2 แฮชแท็กหลัง (เช่น #เรื่องผี #เรื่องสยองขวัญ)
3. ห้ามตอบกลับเป็น JSON หรือโค้ดใดๆ ทั้งสิ้น

ให้ตอบกลับโดยใช้รูปแบบ Tag ดังนี้เท่านั้น:

===TOPIC===
(เขียนชื่อเรื่องสยองขวัญที่ชวนขนหัวลุก น่าคลิกอ่าน มีมนต์ขลัง จากประเด็น "{topic}" ห้ามตอบแค่คำสั้นๆ)
===CONTENT===
(เขียนเนื้อหาเรื่องเล่าสยองขวัญความยาว 800 - 1,800 ตัวอักษร แบ่งเป็น 4-6 ย่อหน้า เล่าเรื่องไปเรื่อยๆ ไหลลื่น ชวนขนลุก ห้ามโยงวิทยาศาสตร์ ปิดท้ายบรรทัดสุดท้ายด้วยแฮชแท็ก 5 แท็กพอดี: อังกฤษ 3 แท็กแรก ตามด้วยไทย 2 แท็กหลัง เช่น #GhostStory #HauntedHouse #Spooky #เรื่องผี #เรื่องสยองขวัญ)
===IMAGE_PROMPT===
(English prompt 1 บรรทัด สำหรับสร้างภาพประกอบบรรยากาศสยองขวัญ มืด มนตร์ขลัง เช่น dark cinematic horror photography of {topic}, foggy dark night, eerie silhouette, atmospheric volumetric lighting, highly detailed 8k)"""

        elif is_story:
            prompt = f"""คุณคือนักเล่าเรื่อง (Master Storyteller) มืออาชีพชั้นนำ
ภารกิจ: เขียนบทความสไตล์เล่าเรื่อง Storytelling สนุก ดำเนินเรื่องไปเรื่อยๆ จากหัวข้อ: "{topic}"
โทนเสียง: {tone}
หมวดหมู่/ตัวตนเพจ: {page_niche}

กฎเหล็กการเล่าเรื่อง (CRITICAL STORYTELLING RULES):
1. **เล่าเรื่องดำเนินไปเรื่อยๆ อย่างมีเสน่ห์ น่าติดตาม ชวนเพลิดเพลินตั้งแต่ต้นจนจบ**:
   - เน้นเล่าเรื่องราว ตัวละคร ฉาก บรรยากาศ เหตุการณ์ที่เกิดขึ้น อารมณ์ความรู้สึก และการเดินทางของพล็อตเรื่อง
   - **ห้ามพยายามโยงเข้าวิทยาศาสตร์ ทฤษฎีวิชาการ กลไกเทคนิค หรือสถิติตัวเลขโดยไม่จำเป็นเด็ดขาด!**
   - ถ้าเป็นการ์ตูน ภาพยนตร์ หรือเรื่องเล่า ให้เล่าเรื่องราว ความสนุก เสน่ห์ของตัวละคร และพล็อตเรื่องอย่างเต็มอิ่ม ไม่ใช่บทวิเคราะห์ทางวิทยาศาสตร์
2. **ความยาวและโครงสร้าง (ความยาว 800 - 1,800 ตัวอักษร แบ่ง 4 - 6 ย่อหน้าเต็มๆ ห้ามเขียนสั้น)**:
   - **ย่อหน้า 1 (The Hook & Setup)**: เปิดเรื่องชวนสะกดสายตา แนะนำตัวละคร สถานการณ์ หรือจุดเริ่มต้นที่น่าสนใจ
   - **ย่อหน้า 2 (The Journey / Rising Action)**: ดำเนินเรื่องราวต่อเนื่อง บรรยายฉากและเหตุการณ์ที่น่าติดตาม
   - **ย่อหน้า 3 (The Conflict / Turning Point)**: จุดเปลี่ยนสำคัญ อุปสรรค หรือเหตุการณ์ไม่คาดฝันที่ทำให้เรื่องเข้มข้นขึ้น
   - **ย่อหน้า 4 (The Resolution & Climax)**: การคลี่คลายเหตุการณ์ หรือจุดพีคของเรื่องราวที่น่าประทับใจ
   - **ย่อหน้า 5 (Reflection & Soul of the Story)**: ข้อคิดอบอุ่นใจ ความประทับใจ หรือความรู้สึกดีๆ ที่เรื่องราวมอบให้
   - **ท้ายบทความ (กฎเหล็กแฮชแท็ก 5 แท็ก: อังกฤษ 3 + ไทย 2)**: ต้องลงท้ายบทความด้วยแฮชแท็กทั้งหมด 5 แฮชแท็กพอดี แบ่งเป็น ภาษาอังกฤษ 3 แฮชแท็กแรก (เป็นคีย์เวิร์ดภาษาอังกฤษที่เป็นรูปธรรมตรงกับเรื่องสำหรับค้นหารูปภาพสต็อก เช่น #Storytelling #AncientLegend #Mythology) และภาษาไทย 2 แฮชแท็กหลัง (เช่น #เรื่องเล่า #ตำนาน)
3. ห้ามตอบกลับเป็น JSON หรือโค้ดใดๆ ทั้งสิ้น

ให้ตอบกลับโดยใช้รูปแบบ Tag ดังนี้เท่านั้น:

===TOPIC===
(เขียนชื่อหัวข้อบทความ Facebook ที่ดึงดูดสายตา น่าคลิกอ่าน มีมุมมองการเล่าเรื่องที่น่าติดตาม จากประเด็น "{topic}")
===CONTENT===
(เขียนเนื้อหาเรื่องเล่าเต็มความยาว 800 - 1,800 ตัวอักษร แบ่งเป็น 4-6 ย่อหน้า เล่าเรื่องเพลินๆ ไหลลื่น ไม่โยงวิทยาศาสตร์ ปิดท้ายบรรทัดสุดท้ายด้วยแฮชแท็ก 5 แท็กพอดี: อังกฤษ 3 แท็กแรก ตามด้วยไทย 2 แท็กหลัง เช่น #Storytelling #AncientLegend #Mythology #เรื่องเล่า #ตำนาน)
===IMAGE_PROMPT===
(English prompt 1 บรรทัด สำหรับสร้างภาพประกอบเรื่องเล่า เช่น colorful cinematic anime illustration representing {topic}, expressive characters, storytelling composition, 4k)"""

        elif is_comedy:
            prompt = f"""คุณคือนักเขียนคอนเทนต์สายฮา ครีเอเตอร์เพจสายตลก กวนๆ มีม และบันเทิงระดับแนวหน้า
ภารกิจ: เขียนบทความหรือเรื่องเล่าตลก เฮฮา กวนๆ สนุกสนาน จากหัวข้อ: \"{topic}\"
โทนเสียง: {tone} (ตลก ขำขัน เฮฮา กวนๆ มีม สนุกสนาน ไวรัล ชวนขำจนน้ำตาไหล)
หมวดหมู่/ตัวตนเพจ: {page_niche}

กฎเหล็กคอนเทนต์สายฮา (CRITICAL COMEDY & VIRAL RULES):
1. **เน้นความตลก เฮฮา ขำขัน กวนโอ๊ย และจังหวะคอมเมดี้แบบโบ๊ะบ๊ะ**:
   - ห้ามเขียนเป็นเรื่องผี ห้ามหลอน ห้ามวังเวง ห้ามมีบรรยากาศน่ากลัวเด็ดขาด!
   - ห้ามเขียนเป็นวิชาการน่าเบื่อ หรือบทความเครียดๆ
   - ใช้ภาษาพูดที่สนุกสนาน มีการเปรียบเทียบที่เห็นภาพจนต้องขำ มีมุกตลก และจังหวะตบมุกที่ฮาโดนใจ
2. **ความยาวและโครงสร้าง (ความยาว 800 - 1,800 ตัวอักษร แบ่ง 4 - 6 ย่อหน้าเต็มๆ ห้ามเขียนสั้น)**:
   - **ย่อหน้า 1 (Funny Hook & Relatable Opening)**: เปิดด้วยคำถามกวนๆ หรือสถานการณ์ชวนปวดหัวที่ทุกคนเคยเจอ
   - **ย่อหน้า 2 (The Escalating Chaos)**: ขยี้เหตุการณ์ให้เห็นความฮา ความวายป่วง หรือตรรกะสุดพิลึก
   - **ย่อหน้า 3 (The Punchline & Climax)**: จังหวะตบมุกสุดพีค หรือจุดหักมุมที่ทำให้คนอ่านหลุดขำ
   - **ย่อหน้า 4 (Meme Reality & Life Lesson)**: สรุปบทเรียนแบบกวนๆ หรือสัจธรรมชีวิตฉบับคนตลก
   - **ย่อหน้า 5 (Call to Tag / Share)**: ปิดท้ายด้วยประโยคชวนแท็กเพื่อนมาเผา หรือคอมเมนต์แลกเปลี่ยนความฮา
   - **ท้ายบทความ (กฎเหล็กแฮชแท็ก 5 แท็ก: อังกฤษ 3 + ไทย 2)**: ต้องลงท้ายบทความด้วยแฮชแท็กทั้งหมด 5 แฮชแท็กพอดี แบ่งเป็น ภาษาอังกฤษ 3 แฮชแท็กแรก (เป็นคีย์เวิร์ดภาษาอังกฤษที่เป็นรูปธรรมตรงกับเรื่องสำหรับค้นหารูปภาพสต็อก เช่น #Funny #Comedy #RelatableMeme) และภาษาไทย 2 แฮชแท็กหลัง (เช่น #ขำๆ #เรื่องตลก)
3. ห้ามตอบกลับเป็น JSON หรือโค้ดใดๆ ทั้งสิ้น

ให้ตอบกลับโดยใช้รูปแบบ Tag ดังนี้เท่านั้น:

===TOPIC===
(เขียนชื่อหัวข้อตลกๆ กวนๆ น่าคลิกอ่าน ชวนแท็กเพื่อน จากประเด็น \"{topic}\" ห้ามตอบแค่คำสั้นๆ)
===CONTENT===
(เขียนเนื้อหาบทความตลก เฮฮา ความยาว 800 - 1,800 ตัวอักษร แบ่ง 4-6 ย่อหน้า จังหวะคอมเมดี้สนุกสนาน ปิดท้ายบรรทัดสุดท้ายด้วยแฮชแท็ก 5 แท็กพอดี: อังกฤษ 3 แท็กแรก ตามด้วยไทย 2 แท็กหลัง เช่น #Funny #Comedy #RelatableMeme #ขำๆ #เรื่องตลก)
===IMAGE_PROMPT===
(English prompt 1 บรรทัด สำหรับสร้างภาพตลก สนุกสนาน มีม เช่น hilarious funny 3d character expressing shock and laughter representing {topic}, vivid bright colors, comical atmosphere, 4k)"""

        else:
            prompt = f"""คุณคือนักเขียนบทความและคอลัมนิสต์มืออาชีพชั้นนำสำหรับเพจ Facebook ด้าน: {page_niche}
ภารกิจ: เขียนบทความ Facebook คุณภาพสูง เชิงลึก มีสาระเข้มข้น จากหัวข้อ: "{topic}"
โทนเสียง: {tone}

กฎเหล็กโครงสร้างบทความ (ต้องเขียนเป็น "บทความยาวที่มีเนื้อหาลึกซึ้ง" สไตล์ In-depth Column / Insightful Article):
1. **ความยาวต้องไม่ต่ำกว่า 800 - 1,800 ตัวอักษร** (ความยาวระดับ 4 - 6 ย่อหน้าเต็มๆ ห้ามเขียนสั้นเด็ดขาด!)
2. **รูปแบบการเขียนแบบบทความคุณภาพ (ไม่ใช่แค่ลิสต์ Bullet สั้นๆ)**:
   - **ย่อหน้า 1 (Hook & Context)**: เล่าเปิดเรื่อง เกริ่นประเด็น หรือสิ่งที่เกิดขึ้น ให้คนอ่านเห็นภาพทันที
   - **ย่อหน้า 2 (Deep Dive & Mechanism)**: เจาะลึกกระบวนการ กลไก หรือขั้นตอนว่าสิ่งนี้ทำงานอย่างไร มีรายละเอียดที่ชัดเจน
   - **ย่อหน้า 3 (Real-world Examples & Insights)**: ยกตัวอย่างเคสจริง มุมมองเปรียบเทียบ หรือกรณีศึกษาที่จับต้องได้
   - **ย่อหน้า 4 (Analysis & Perspective)**: วิเคราะห์มุมมองส่วนตัว ว่าเรื่องนี้ส่งผลต่ออนาคตอย่างไร มีนัยสำคัญต่อผู้อ่านอย่างไร
   - **ย่อหน้า 5 (Takeaway & Actionable Tips)**: ข้อควรรู้ หรือคำแนะนำจริงก่อนนำไปปฏิบัติ
   - **ท้ายบทความ (กฎเหล็กแฮชแท็ก 5 แท็ก: อังกฤษ 3 + ไทย 2)**: ต้องลงท้ายบทความด้วยแฮชแท็กทั้งหมด 5 แฮชแท็กพอดี แบ่งเป็น ภาษาอังกฤษ 3 แฮชแท็กแรก (เป็นคีย์เวิร์ดภาษาอังกฤษที่เป็นรูปธรรมตรงกับเรื่องสำหรับค้นหารูปภาพสต็อก เช่น #Dinosaur #Evolution #Paleontology หรือ #Space #Astronomy #Galaxy) และภาษาไทย 2 แฮชแท็กหลัง (เช่น #ไดโนเสาร์ #วิวัฒนาการ)
3. ห้ามตอบกลับเป็น JSON หรือโค้ดใดๆ ทั้งสิ้น

ให้ตอบกลับโดยใช้รูปแบบ Tag ดังนี้เท่านั้น:

===TOPIC===
(เขียนชื่อหัวข้อบทความ Facebook ที่ดึงดูดสายตา น่าคลิกอ่าน มีมุมมองที่น่าติดตาม จากประเด็น "{topic}" ห้ามตอบแค่คำสั้นๆ คำเดียว)
===CONTENT===
(เขียนเนื้อหาบทความเต็มความยาว 800 - 1,800 ตัวอักษร แบ่งเป็น 4-6 ย่อหน้าคุณภาพตามโครงสร้างด้านบน ปิดท้ายบรรทัดสุดท้ายด้วยแฮชแท็ก 5 แท็กพอดี: ภาษาอังกฤษ 3 แท็กแรก ตามด้วยภาษาไทย 2 แท็กหลัง เช่น #Marketing #Business #Strategy #การตลาด #จิตวิทยา)
===IMAGE_PROMPT===
(English prompt 1 บรรทัด สำหรับสร้างภาพกราฟิกหรือแบนเนอร์ประกอบบทความนี้ เช่น clean modern 3d illustration representing {topic}, professional banner, 4k)"""

        prompt += f"""

ข้อมูลโปรไฟล์เพจสำหรับวิเคราะห์ก่อนเขียน:
{page_niche}
ใช้หมวดหมู่เพจ ตัวตน/จุดยืน กลุ่มผู้อ่าน และน้ำเสียงประจำเพจข้างต้น เพื่อเลือกมุมเล่า ระดับความรู้ ตัวอย่าง คำศัพท์ และคำชวนมีส่วนร่วมให้ตรงเพจและผู้อ่าน ห้ามเขียนเป็นเนื้อหาทั่วไปที่ละเลยข้อมูลโปรไฟล์นี้ ส่วนโทนโพสต์ที่ผู้ใช้เลือกให้ใช้ร่วมกับน้ำเสียงประจำเพจ
"""

        try:
            raw_text = self._call_gemini(prompt, max_tokens=3500)
            parsed = self._parse_tagged_post(raw_text, fallback_topic=topic)
            parsed["index"] = index
            parsed["image_url"] = ""
            return parsed
        except Exception as e:
            print(f"[ContentGenerator] Article generation failed for '{topic}': {e}")
            if raise_on_error:
                raise
            img_prompt = f"professional illustration of {topic}"
            return {
                "index": index,
                "topic": topic,
                "content": f"📌 {topic}\n\nการตัดสินใจและการวางแผนในเรื่องนี้ถือเป็นหัวใจสำคัญที่มีผลต่อความสำเร็จในระยะยาว ไม่ว่าคุณจะอยู่ในขั้นตอนเริ่มต้นหรือกำลังพิจารณาทางเลือกต่างๆ การมีความรู้และเข้าใจปัจจัยรอบด้านจะช่วยลดความเสี่ยงได้อย่างมหาศาล\n\nหัวใจสำคัญที่ต้องตระหนักไว้เสมอคือ การตรวจสอบข้อมูลอย่างละเอียด และไม่ด่วนตัดสินใจเพียงเพราะข้อเสนอระยะสั้น\n\n#Knowledge #Strategy #Future #สาระความรู้ #แชร์ต่อเป็นประโยชน์",
                "image_prompt": img_prompt,
                "image_url": ""
            }

    def _generate_unique_topics(self, theme: str, count: int, page_niche: str, tone: str = "") -> List[str]:
        """ระดมคิดและสุ่มหัวข้อที่น่าสนใจ หลากหลาย ไม่ซ้ำกัน (ห้ามตอบแค่คำสั้นๆ ที่ผู้ใช้ป้อนเข้ามา)"""
        tone_lower = (tone or "").lower()
        theme_lower = (theme or "").lower()
        niche_lower = (page_niche or "").lower()

        is_horror = any(k in tone_lower for k in ["สยองขวัญ", "เรื่องผี", "horror", "ghost story"]) or (
            not tone_lower and any(k in theme_lower for k in ["เรื่องผี", "เรื่องสยองขวัญ", "the ghost radio"])
        )
        is_comedy = not is_horror and (
            any(k in tone_lower for k in ["ตลก", "เฮฮา", "กวน", "มีม", "comedy", "humor", "ขำ"]) or
            any(k in f"{theme_lower} {niche_lower}" for k in ["ตลก", "มีม", "ฮาๆ", "ขำๆ"])
        )
        is_story = not is_horror and not is_comedy and (
            any(k in tone_lower for k in ["storytelling", "เล่าเรื่อง", "เรื่องเล่า", "story"]) or
            any(k in f"{theme_lower} {niche_lower}" for k in ["การ์ตูน", "นิทาน", "นิยาย", "อนิเมะ", "ซีรีส์", "ภาพยนตร์"])
        )

        if is_horror:
            prompt = f"""คุณคือนักคิดหัวข้อคอนเทนต์แนวเรื่องสยองขวัญและเรื่องผีชั้นนำ (สไตล์ The Ghost Radio / ตำนานเมือง / เรื่องลี้ลับ)
ภารกิจ: จากคำสำคัญ: "{theme}"
จงคิดและสุ่มชื่อเรื่องสยองขวัญ/เรื่องผีที่ชวนขนหัวลุก น่าคลิกอ่าน มีมนต์ขลัง จำนวน {count} เรื่อง
กฎเหล็ก:
1. ทุกหัวข้อต้องเป็นชื่อเรื่องเล่าที่ให้ความรู้สึกหลอน ระทึกขวัญ ลึกลับ น่าติดตาม ชวนให้กดอ่าน (ห้ามตอบแค่คำสั้นๆ)
2. ห้ามตั้งชื่อแนววิทยาศาสตร์หรือสารคดีวิชาการเด็ดขาด!
3. ห้ามพิมพ์คำนำ คำทักทาย หรือสรุปใดๆ ให้เริ่มบรรทัดแรกที่ข้อ 1. ทันที

รูปแบบคำตอบ:
1. [หัวข้อที่ 1]
2. [หัวข้อที่ 2]
...(จนครบ {count} ข้อ)"""
        elif is_story:
            prompt = f"""คุณคือ Chief Content Strategist เพจ Facebook ด้านการเล่าเรื่อง (Storytelling / เรื่องเล่า / การ์ตูนและบันเทิง)
ภารกิจ: จากแนวทางคอนเทนต์/คำสำคัญ: "{theme}"
จงคิดและสุ่มหัวข้อเรื่องเล่า/บทความสนุกๆ ชวนติดตาม จำนวน {count} หัวข้อ
กฎเหล็ก:
1. เน้นหัวข้อที่เล่าเรื่อง ชวนติดตาม มีเสน่ห์ น่าสนุก (ห้ามตอบแค่คำสั้นๆ)
2. ห้ามตั้งชื่อแนวรายงานวิชาการหรือวิจัยวิทยาศาสตร์เด็ดขาด!
3. ห้ามพิมพ์คำนำ คำทักทาย หรือสรุปใดๆ ให้เริ่มบรรทัดแรกที่ข้อ 1. ทันที

รูปแบบคำตอบ:
1. [หัวข้อที่ 1]
2. [หัวข้อที่ 2]
...(จนครบ {count} ข้อ)"""
        elif is_comedy:
            prompt = f"""คุณคือ Chief Content Strategist และ Viral Meme Creator เพจสายฮา สายบันเทิง และมีมตลก
ภารกิจ: จากแนวทางคอนเทนต์/คำสำคัญ: \"{theme}\"
จงคิดและสุ่มหัวข้อเรื่องเล่า/บทความตลก เฮฮา กวนๆ ขำๆ ไวรัล จำนวน {count} หัวข้อ
กฎเหล็ก:
1. ทุกหัวข้อต้องตลก ขำ กวนโอ๊ย ชวนหัวเราะ ชวนแท็กเพื่อนมาดู (ห้ามตอบแค่คำสั้นๆ)
2. ห้ามตั้งชื่อน่ากลัว ห้ามตั้งชื่อเรื่องผี หรือหลอนๆ เด็ดขาด! ห้ามเป็นวิชาการเครียดๆ!
3. ห้ามพิมพ์คำนำ คำทักทาย หรือสรุปใดๆ ให้เริ่มบรรทัดแรกที่ข้อ 1. ทันที

รูปแบบคำตอบ:
1. [หัวข้อที่ 1]
2. [หัวข้อที่ 2]
...(จนครบ {count} ข้อ)"""

        else:
            prompt = f"""คุณคือ Chief Content Strategist เพจ Facebook ด้าน: {page_niche}
ภารกิจ: จากแนวทางคอนเทนต์/คำสำคัญ: "{theme}"
จงคิดและสุ่มหัวข้อบทความ Facebook จำนวน {count} หัวข้อ โดยมีกฎเหล็ก:
1. ห้ามตอบแค่คำสั้นๆ ที่ให้ไปเด็ดขาด (เช่น ถ้าโจทย์คือ "ไดโนเสาร์" ห้ามตอบแค่ "ไดโนเสาร์" แต่ให้คิดเป็นชื่อบทความที่มีประเด็นน่าสนใจ เช่น "เปิดปริศนาการสูญพันธุ์ของไดโนเสาร์: ทำไมสิ่งมีชีวิตที่ครองโลกถึงหายไปตลอดกาล", "5 ความลับของไดโนเสาร์ที่คนส่วนใหญ่เข้าใจผิด", "ไดโนเสาร์ไม่ได้สูญพันธุ์ทั้งหมด? ทายาทที่ยังมีชีวิตอยู่รอบตัวเรา")
2. ทุกหัวข้อจะต้องเป็นชื่อบทความที่ดึงดูด น่าคลิกอ่าน มีมุมมองที่ชัดเจน น่าติดตาม และไม่ซ้ำกัน
3. ห้ามพิมพ์คำนำ คำทักทาย หรือสรุปใดๆ ทั้งสิ้น ให้เริ่มบรรทัดแรกที่ข้อ 1. ทันที

รูปแบบคำตอบ:
1. [หัวข้อที่ 1]
2. [หัวข้อที่ 2]
...(จนครบ {count} ข้อ)"""

        prompt += f"""

บริบทเพจสำหรับวิเคราะห์ก่อนเลือกหัวข้อ:
{page_niche}
เลือกประเด็นและมุมหัวข้อให้ตรงหมวดหมู่ ตัวตนของเพจ และผู้อ่านหลัก ห้ามออกนอกแนวทางเพจ
"""

        try:
            raw = self._call_gemini(prompt, max_tokens=3000)
            lines = raw.strip().split("\n")
            topics = []
            for line in lines:
                line_str = line.strip()
                # ต้องขึ้นต้นด้วยตัวเลขข้อเท่านั้น เช่น 1. หรือ 1)
                if not re.match(r'^\s*(?:\d+[\.\)\-]|•|\*)\s*', line_str):
                    continue
                cleaned = re.sub(r'^\s*(?:\d+[\.\)\-]|•|\*)\s*', '', line_str).strip()
                cleaned = cleaned.replace('**', '').replace('"', '').strip()
                # กรองคำทักทายที่อาจติดมา
                if any(bad in cleaned for bad in ['นี่คือ', 'หัวข้อคอนเทนต์สำหรับ', 'ต่อไปนี้คือ', 'ข้อคิดเห็น']):
                    continue
                if cleaned and len(cleaned) > 5:
                    topics.append(cleaned)

            if len(topics) >= count:
                return topics[:count]
            elif len(topics) > 0:
                while len(topics) < count:
                    topics.append(f"{theme}: ประเด็นน่ารู้ที่ {len(topics)+1}")
                return topics
        except Exception:
            pass

        return [f"{theme}: ตอนที่ {i+1}" for i in range(count)]

    def balance_hashtags(self, content: str, topic: str = "", image_prompt: str = ""):
        """Public helper to ensure 3 English + 2 Thai hashtags (5 total) 100% of the time"""
        return self._balance_post_hashtags(content, topic, image_prompt)

    def _balance_post_hashtags(self, content: str, topic: str, image_prompt: str = ""):
        """
        ตรวจและจัดระเบียบแฮชแท็กท้ายบทความให้เป็น:
        อังกฤษ 3 แฮชแท็กแรก + ไทย 2 แฮชแท็กหลัง (รวม 5 แฮชแท็กพอดี)
        เพื่อให้ได้ 3 แฮชแท็กภาษาอังกฤษตรงประเด็นสำหรับใช้ค้นหารูปภาพและวิดีโอสต็อก 100%
        """
        import urllib.parse
        import requests

        raw_tags = re.findall(r"#([\w฀-๿]+)", content)
        en_tags = []
        th_tags = []
        seen = set()

        for t in raw_tags:
            t_clean = t.strip()
            if not t_clean or t_clean.lower() in seen:
                continue
            seen.add(t_clean.lower())
            if re.match(r"^[a-zA-Z][a-zA-Z0-9_]*$", t_clean):
                en_tags.append(t_clean)
            elif re.search(r"[฀-๿]", t_clean):
                th_tags.append(t_clean)

        prompt_stopwords = {
            "and", "the", "a", "an", "of", "in", "on", "at", "to", "for", "with", "without", "from",
            "into", "onto", "upon", "by", "or", "but", "as", "is", "are", "was", "were", "be", "been",
            "minimalist", "illustration", "about", "representing", "clean", "modern", "3d", "4k", "8k",
            "cinematic", "photo", "photography", "highly", "detailed", "realistic", "vivid", "bright",
            "background", "professional", "banner", "expressive", "characters", "storytelling", "composition",
            "dark", "foggy", "night", "eerie", "silhouette", "atmospheric", "volumetric", "lighting",
            "hilarious", "funny", "character", "shock", "laughter", "colors", "comical", "atmosphere",
            "expressing", "such", "anime", "style", "digital", "art", "concept", "shot",
            "view", "close", "up", "rendered", "octane", "unreal", "engine"
        }

        # 1. เติมแฮชแท็กภาษาอังกฤษให้ครบ 3 แท็ก (ดึงจาก image_prompt ก่อน)
        if len(en_tags) < 3 and image_prompt:
            for w in re.findall(r"[a-zA-Z]{3,}", image_prompt):
                w_lower = w.lower()
                if w_lower not in prompt_stopwords and w_lower not in seen:
                    seen.add(w_lower)
                    en_tags.append(w.capitalize())
                    if len(en_tags) >= 3:
                        break

        # ถ้ายังไม่ครบ 3 ดึงคำแปลภาษาอังกฤษจากแฮชแท็กภาษาไทยที่มีอยู่
        if len(en_tags) < 3 and th_tags:
            try:
                th_text = " ".join(th_tags[:5])
                q = urllib.parse.quote(th_text[:200])
                tr_url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q={q}"
                resp = requests.get(tr_url, timeout=5)
                if resp.status_code == 200:
                    tr_text = " ".join(seg[0] for seg in (resp.json()[0] or []) if seg and seg[0])
                    for w in re.findall(r"[a-zA-Z]{3,}", tr_text):
                        w_lower = w.lower()
                        if w_lower not in prompt_stopwords and w_lower not in seen:
                            seen.add(w_lower)
                            en_tags.append(w.capitalize())
                            if len(en_tags) >= 3:
                                break
            except Exception:
                pass

        # ถ้ายังไม่ครบ 3 ดึงคำแปลภาษาอังกฤษของหัวข้อ
        if len(en_tags) < 3 and topic:
            try:
                q = urllib.parse.quote(topic[:200])
                tr_url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q={q}"
                resp = requests.get(tr_url, timeout=5)
                if resp.status_code == 200:
                    tr_text = " ".join(seg[0] for seg in (resp.json()[0] or []) if seg and seg[0])
                    for w in re.findall(r"[a-zA-Z]{3,}", tr_text):
                        w_lower = w.lower()
                        if w_lower not in prompt_stopwords and w_lower not in seen:
                            seen.add(w_lower)
                            en_tags.append(w.capitalize())
                            if len(en_tags) >= 3:
                                break
            except Exception:
                pass

        default_en = ["Trend", "Viral", "Knowledge", "DailyLife", "Future"]
        for d in default_en:
            if len(en_tags) >= 3:
                break
            if d.lower() not in seen:
                seen.add(d.lower())
                en_tags.append(d)

        final_en = en_tags[:3]

        # 2. เติมแฮชแท็กภาษาไทยให้ครบ 2 แท็ก
        if len(th_tags) < 2 and topic:
            clean_th = re.sub(r"""[📌🔥✨💡⚡🎯🚀📊\d\.\-\:\!\?"'\#\(\)\[\]\/]""", " ", topic)
            clean_th = re.sub(
                r"(เปิดปริศนา|ไขปริศนา|ปริศนา|ความลับ|ความจริง|เรื่องราว|เรื่องน่ารู้|ประวัติศาสตร์|ทำไม|อย่างไร|ยังไง|คืออะไร|รู้หรือไม่)",
                " ",
                clean_th
            )
            for w in clean_th.split():
                w_clean = w.strip()
                if len(w_clean) >= 3 and re.search(r"[฀-๿]", w_clean) and w_clean.lower() not in seen:
                    seen.add(w_clean.lower())
                    th_tags.append(w_clean)
                    if len(th_tags) >= 2:
                        break

        default_th = ["สาระความรู้", "แชร์ต่อเป็นประโยชน์", "เรื่องน่ารู้"]
        for d in default_th:
            if len(th_tags) >= 2:
                break
            if d not in seen:
                seen.add(d)
                th_tags.append(d)

        final_th = th_tags[:2]

        clean_content = re.sub(r"(\s*#[\w฀-๿]+)+\s*$", "", content).strip()
        tag_line = " ".join(f"#{t}" for t in final_en) + " " + " ".join(f"#{t}" for t in final_th)
        new_content = f"{clean_content}\n\n{tag_line}"
        return new_content, final_en, final_th

    def _parse_tagged_post(self, text: str, fallback_topic: str) -> Dict[str, str]:
        """แกะ Topic, Content, Image Prompt ออกมาจาก Tag Delimiters อย่างหมดจด"""
        topic = fallback_topic
        content = text.strip()
        image_prompt = f"minimalist illustration about {fallback_topic}"

        # 1. แกะ Topic
        topic_match = re.search(r'===TOPIC===\s*(.*?)\s*(?====CONTENT===|$)', text, re.DOTALL)
        if topic_match:
            topic = topic_match.group(1).strip()

        # 2. แกะ Content
        content_match = re.search(r'===CONTENT===\s*(.*?)\s*(?====IMAGE_PROMPT===|===ENDPOST===|$)', text, re.DOTALL)
        if content_match:
            content = content_match.group(1).strip()
        else:
            # ถ้าไม่มีแท็ก content ให้ลบแท็กอื่นๆ ออกให้หมด
            clean_c = re.sub(r'===[A-Z_]+===', '', text).strip()
            # และตัด JSON markdown block ออกหากหลงเหลือ
            clean_c = re.sub(r'```(?:json)?\s*\{.*?\}\s*```', '', clean_c, flags=re.DOTALL)
            if clean_c:
                content = clean_c

        # ล้างการ์ด JSON หรือ backticks ที่อาจหลุดมา
        if content.startswith("```json") or content.startswith("{"):
            # พยายามดึง "content": "..." ด้านใน
            inner_match = re.search(r'"content"\s*:\s*"(.*?)(?:"\s*,\s*"\w+"|\s*"\}|\s*$)', content, re.DOTALL)
            if inner_match:
                content = inner_match.group(1).encode().decode('unicode_escape', errors='ignore').strip()
            else:
                content = re.sub(r'^```(?:json)?\s*', '', content)
                content = re.sub(r'\s*```$', '', content)

        # 3. แกะ Image Prompt
        img_match = re.search(r'===IMAGE_PROMPT===\s*(.*?)\s*(?====ENDPOST===|$)', text, re.DOTALL)
        if img_match:
            image_prompt = img_match.group(1).strip()

        content, en_tags, th_tags = self._balance_post_hashtags(content, topic, image_prompt)
        return {
            "topic": topic,
            "content": content,
            "image_prompt": image_prompt,
            "english_keywords": en_tags,
            "hashtags": [f"#{t}" for t in en_tags + th_tags]
        }
