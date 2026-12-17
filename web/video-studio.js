/**
 * ============================================================================
 * CodeVDO AI Video Studio Engine — Adapted for AIPostFB
 * ============================================================================
 * Features adapted from C:\Users\Betovenz\Documents\Test\CodeVDO:
 *  1. Select Resolution First (9:16 Vertical, 16:9 Widescreen, 1:1 Square, 4:5 Portrait)
 *  2. Random Template & 6 CodeVDO Style Presets (Shopee Promo, Flash Sale, Hormozi, Step-by-Step, Cinematic, Article Card)
 *  3. Google AI Live Voice (Gemini TTS: Kore, Aoede, Zephyr, Puck, Charon, Fenrir + Backend Fallback)
 *  4. Video Content Queue (Receive posts from Content Studio & Schedule Queue)
 *  5. HTML5 Canvas 2D Frame-Accurate Renderer + Multi-Track Timeline + WebM/MP4 Video Exporter with Audio Mixing
 */

(function () {
  const VIDEO_QUEUE_STORAGE_KEY = 'aipostfb_codevdo_queue_v1';

  // ---------------------------------------------------------------------------
  // 1. GOOGLE AI LIVE VOICES (Adapted with Gemini 3.1 & 3.8 Live Voice Engines)
  // ---------------------------------------------------------------------------
  const GOOGLE_AI_VOICES = [
    {
      id: 'th-TH-NiwatNeural',
      name: ' คุณนิวัฒน์ (ชาย: เสียงฉะฉาน คมชัด พูดเร็ว สไตล์ครีเอเตอร์/ผู้ประกาศ • แนะนำ)',
      gender: 'Male',
      type: 'Neural Studio',
      description: 'คมชัด ฉะฉาน เป็นธรรมชาติมากระดับมนุษย์ ไม่ติดโควตา',
    },
    {
      id: 'th-TH-PremwadeeNeural',
      name: ' คุณเปรมวดี (หญิง: เสียงนุ่มนวล สดใส ไพเราะ ชัดเจน • แนะนำ)',
      gender: 'Female',
      type: 'Neural Studio',
      description: 'นุ่มนวล สดใส เป็นมิตร ไร้เสียงหลอน 100%',
    },
    {
      id: 'Aoede',
      name: ' Aoede (หญิง: สดใส เล่าเรื่อง Storyteller / Reels)',
      gender: 'Female',
      type: 'Google Gemini Live',
      description: 'Bright, lively storytelling and viral Reels voice',
    },
    {
      id: 'Kore',
      name: ' Kore (หญิง: สุภาพ ชัดเจน เป็นกันเอง)',
      gender: 'Female',
      type: 'Google Gemini Live',
      description: 'Clear, polite and engaging narrator voice',
    },
    {
      id: 'Puck',
      name: ' Puck (ชาย: กระฉับกระเฉง มีพลัง ครีเอเตอร์สายเทค)',
      gender: 'Male',
      type: 'Google Gemini Live',
      description: 'Energetic, fast-paced creator and tech review voice',
    },
    {
      id: 'Fenrir',
      name: ' Fenrir (ชาย: หนักแน่น ฉะฉาน ทรงพลัง)',
      gender: 'Male',
      type: 'Google Gemini Live',
      description: 'Dynamic, bold and impactful announcer voice',
    },
    {
      id: 'Charon',
      name: ' Charon (ชาย: ทุ้มลึก สุขุม บรรยายสารคดี)',
      gender: 'Male',
      type: 'Google Gemini Live',
      description: 'Deep, calm authoritative documentary narrator',
    },
    {
      id: 'en-US-JennyNeural',
      name: ' Jenny (English US: Clear & Natural)',
      gender: 'Female',
      type: 'Neural Studio',
      description: 'Natural English female narrator',
    },
    {
      id: 'en-US-GuyNeural',
      name: ' Guy (English US: Confident & Energetic)',
      gender: 'Male',
      type: 'Neural Studio',
      description: 'Dynamic English male narrator',
    },
  ];

  // ---------------------------------------------------------------------------
  // 2. RESOLUTION PRESETS (Select Resolution First)
  // ---------------------------------------------------------------------------
  const RESOLUTION_PRESETS = [
    {
      id: '9:16',
      label: '9:16 Vertical (TikTok / Reels)',
      sublabel: '1080 × 1920 px (Full HD Vertical)',
      icon: '',
      width: 1080,
      height: 1920,
      aspect: '9:16',
    },
    {
      id: '16:9',
      label: '16:9 Widescreen (YouTube / FB)',
      sublabel: '1920 × 1080 px (Full HD Landscape)',
      icon: '',
      width: 1920,
      height: 1080,
      aspect: '16:9',
    },
    {
      id: '1:1',
      label: '1:1 Square (Facebook / IG Feed)',
      sublabel: '1080 × 1080 px (Square Feed)',
      icon: '',
      width: 1080,
      height: 1080,
      aspect: '1:1',
    },
    {
      id: '4:5',
      label: '4:5 Portrait (FB Mobile Feed)',
      sublabel: '1080 × 1350 px (Mobile Portrait)',
      icon: '',
      width: 1080,
      height: 1350,
      aspect: '4:5',
    },
  ];

  // ---------------------------------------------------------------------------
  // 3. VIDEO PRESENTATION TEMPLATES (Inspired by Remotion, Motion Canvas & Revideo)
  // ---------------------------------------------------------------------------
  const CONTENT_STYLE_PRESETS = [
    {
      id: 'slide-zoom',
      name: 'สไลด์ซูม (Slide Zoom Classic)',
      icon: '',
      badge: 'คลาสสิก • ซูมภาพ',
      category: 'Classic Ken Burns',
      templateLayout: 'slide-zoom',
      defaultTransition: 'cross-zoom',
      accentColor: '#fde047',
      secondaryColor: '#6366f1',
      description: 'เทมเพลตมาตรฐาน ซูมและแพนภาพเต็มจอแบบนุ่มนวล พร้อมพาร์ติเคิล คลื่นเสียง และซับไตเติลสีเหลืองขอบดำ',
      defaultAspect: '9:16',
      defaultCutDuration: 3.4,
      background: 'linear-gradient(180deg, #0f172a, #1e293b)',
      captionStyle: {
        fontSize: 64,
        color: '#fde047',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.45,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        'สรุปประเด็นสำคัญ\n{#fb923c:เข้าใจง่าย} {#ffffff:ในคลิปเดียว!}',
        '{#fde047:เคล็ดลับที่ 1}\n{#ffffff:เริ่มต้นอย่างถูกวิธี}',
        'ประหยัดเวลาทำงานขึ้น {#4ade80:10 เท่า!}',
        '{#38bdf8:นำไปปรับใช้}\n{#ffffff:เห็นผลลัพธ์ทันที}',
        '{#f87171:กดแชร์เก็บไว้}\n{#ffffff:ดูย้อนหลังได้เลย!}',
      ],
      defaultSubtitles: [
        'วันนี้เรามาสรุปประเด็นสำคัญจากบทความนี้ แบบเข้าใจง่ายในคลิปเดียว',
        'เคล็ดลับข้อแรก คือการวางโครงสร้างและเริ่มต้นอย่างถูกวิธีตั้งแต่ก้าวแรก',
        'ช่วยให้คุณประหยัดเวลาและเพิ่มประสิทธิภาพการทำงานได้มากกว่าสิบเท่า',
        'เป็นเทคนิคที่สามารถนำไปปรับใช้กับงานจริงและเห็นผลลัพธ์ได้ทันที',
        'ถ้าชอบความรู้ดีๆ แบบนี้ อย่าลืมกดไลก์และกดแชร์เก็บไว้ดูย้อนหลัง',
      ],
    },
    {
      id: 'podcast-audiogram',
      name: 'พอดแคสต์ ออดิโอแกรม (Podcast Audiogram 360°)',
      icon: '',
      badge: ' วงแหวนคลื่นเสียง',
      category: 'Remotion Audiogram',
      templateLayout: 'podcast-audiogram',
      defaultTransition: 'circle-iris',
      accentColor: '#38bdf8',
      secondaryColor: '#f43f5e',
      description: 'กรอบภาพวงกลมสไตล์แผ่นเสียง ล้อมด้วยกราฟิกคลื่นเสียง 360° เต้นตามเสียงพากย์ + ป้าย ON AIR และแถบเวลาพอดแคสต์',
      defaultAspect: '9:16',
      defaultCutDuration: 3.4,
      background: 'linear-gradient(180deg, #090d16, #1e1b4b)',
      captionStyle: {
        fontSize: 60,
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 14,
        yPositionRatio: 0.44,
        enterPresets: ['fade', 'slideUp'],
      },
      defaultCaptions: [
        'AI PODCAST {#38bdf8:สรุปเรื่องเด่น}',
        'ฟังเพลิน {#4ade80:เข้าใจแก่นแท้ใน 1 นาที}',
        'วิเคราะห์ลึก {#fde047:พร้อมนำไปใช้จริง}',
        'กดติดตาม {#f43f5e:ฟังสาระดีๆ ทุกวัน}',
      ],
      defaultSubtitles: [
        'ยินดีต้อนรับเข้าสู่ช่วงสรุปบทความพิเศษ ฟังเข้าใจง่ายในหนึ่งนาที',
        'ประเด็นสำคัญของเรื่องนี้เริ่มต้นจากสิ่งที่หลายคนอาจมองข้ามไปในชีวิตประจำวัน',
        'เมื่อเราเข้าใจกลไกหลักแล้ว จะสามารถนำไปปรับใช้ให้เกิดผลลัพธ์ได้ทันที',
        'ฝากกดติดตามเพจไว้ เพื่อไม่พลาดบทความและเสียงสรุปดีๆ แบบนี้ในทุกวัน',
      ],
    },
    {
      id: 'breaking-news-hud',
      name: 'ข่าวด่วน ทีวีบรอดแคสต์ (Breaking News & Ticker)',
      icon: '',
      badge: ' ป้ายข่าว + ตัววิ่ง',
      category: 'Broadcast Lower-Third',
      templateLayout: 'breaking-news-hud',
      defaultTransition: 'whip-slide',
      accentColor: '#ef4444',
      secondaryColor: '#f59e0b',
      description: 'กราฟิกรายการข่าวทีวี ป้ายไฟกะพริบ LIVE BREAKING + แถบพาดหัวข่าว Lower-Third + แถบตัววิ่งข่าวด้านล่างสุดตลอดคลิป',
      defaultAspect: '9:16',
      defaultCutDuration: 3.2,
      background: 'linear-gradient(180deg, #111827, #1f2937)',
      captionStyle: {
        fontSize: 62,
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.45,
        enterPresets: ['slideUp', 'scaleUp'],
      },
      defaultCaptions: [
        '{#ef4444:เกาะติดประเด็นร้อน}\nที่คุณต้องรู้วันนี้!',
        'เปิดข้อมูลจริง {#fde047:เจาะลึกทุกมุมมอง}',
        'ผลกระทบสำคัญ {#38bdf8:ที่กำลังจะเกิดขึ้น}',
        '{#4ade80:แชร์ด่วน!} ให้เพื่อนรู้ทันเทรนด์',
      ],
      defaultSubtitles: [
        'เกาะติดประเด็นสำคัญที่กำลังเป็นที่สนใจ สรุปครบจบในคลิปเดียว',
        'จากการตรวจสอบข้อมูลเชิงลึกพบจุดที่น่าสนใจและส่งผลโดยตรงต่อพวกเราทุกคน',
        'แนวโน้มนี้กำลังเปลี่ยนแปลงอย่างรวดเร็ว จึงควรเตรียมความพร้อมตั้งแต่วันนี้',
        'กดแชร์คลิปนี้เพื่อส่งต่อข้อมูลสำคัญให้เพื่อนและคนใกล้ตัวรู้ทันไปพร้อมกัน',
      ],
    },
    {
      id: 'creator-kinetic-pop',
      name: 'ครีเอเตอร์ ป๊อปการ์ด 3D (Creator Bento & Timer Ring)',
      icon: '',
      badge: ' การ์ดลอย + วงแหวนเวลา',
      category: 'Remotion Kinetic Scenes',
      templateLayout: 'creator-kinetic-pop',
      defaultTransition: 'flash-pop',
      accentColor: '#4ade80',
      secondaryColor: '#fde047',
      description: 'จัดวางภาพในกรอบการ์ดลอย 3D ขอบนีออน + วงแหวนนับเวลาแต่ละฉาก + กราฟิกรูปทรงเรขาคณิตลอยเคลื่อนไหวและซับเด้ง Pop-up',
      defaultAspect: '9:16',
      defaultCutDuration: 3.2,
      background: 'linear-gradient(160deg, #090d16, #131c31)',
      captionStyle: {
        fontSize: 64,
        color: '#4ade80',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        '3 ความลับ {#4ade80:ที่คนสำเร็จ}\nไม่เคยบอกคุณ!',
        '1. โฟกัสสิ่งที่ {#fde047:สร้างผลลัพธ์จริง}',
        '2. ใช้ระบบ {#38bdf8:AI อัตโนมัติ} ช่วยทำงาน',
        '3. ลงมือทำทันที {#f87171:อย่ารอให้พร้อม!}',
      ],
      defaultSubtitles: [
        'รู้ไหมว่ามีเคล็ดลับสำคัญที่ช่วยให้เราเข้าใจเรื่องนี้ได้เร็วขึ้นหลายเท่า',
        'ข้อแรก ให้โฟกัสเฉพาะแก่นสำคัญที่สร้างผลลัพธ์หลักและตัดสิ่งฟุ่มเฟือยออก',
        'ข้อสอง นำเทคนิคและข้อมูลที่ถูกต้องมาประยุกต์ใช้อย่างเป็นระบบ',
        'และข้อสุดท้าย คือการลงมือทำทันทีตั้งแต่วันนี้โดยไม่ต้องรอให้สมบูรณ์แบบ',
      ],
    },
    {
      id: 'cyberpunk-tech-hud',
      name: 'ไซเบอร์พังก์ สแกนเนอร์ HUD (Sci-Fi Scanner & Radar)',
      icon: '',
      badge: ' เลเซอร์สแกน + เรดาร์',
      category: 'Motion Canvas Sci-Fi',
      templateLayout: 'cyberpunk-tech-hud',
      defaultTransition: 'glitch-cut',
      accentColor: '#22d3ee',
      secondaryColor: '#e879f9',
      description: 'กราฟิก HUD อนาคต เส้นเลเซอร์สแกนภาพขึ้น-ลง + เรดาร์หมุนมุมจอ + กรอบเล็งเป้าหมาย และคลื่นเสียงดิจิทัลซ้าย-ขวา',
      defaultAspect: '9:16',
      defaultCutDuration: 3.2,
      background: 'linear-gradient(180deg, #020617, #0f172a)',
      captionStyle: {
        fontSize: 62,
        color: '#22d3ee',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.45,
        enterPresets: ['glitch', 'scaleUp'],
      },
      defaultCaptions: [
        '{#22d3ee:AI DATA SCAN}\nเจาะลึกข้อมูลอนาคต',
        'วิเคราะห์ระบบ {#e879f9:แม่นยำ 100%}',
        '{#4ade80:อัปเกรดความรู้} ก้าวทันโลกยุคใหม่',
        '{#fde047:กดเซฟไว้} ใช้เป็นคัมภีร์ได้เลย',
      ],
      defaultSubtitles: [
        'เจาะลึกข้อมูลเชิงเทคนิคและเรื่องน่ารู้ด้วยมุมมองใหม่ที่คุณอาจไม่เคยเห็นมาก่อน',
        'ระบบและกลไกเบื้องหลังเรื่องนี้มีความน่าทึ่งกว่าที่หลายคนคิดไว้มาก',
        'การเข้าใจหลักการที่แท้จริงจะช่วยให้เราก้าวทันการเปลี่ยนแปลงของโลกยุคใหม่',
        'กดบันทึกคลิปนี้เก็บไว้ดูทบทวนและแชร์ต่อให้เพื่อนที่สนใจเรื่องเดียวกันได้เลย',
      ],
    },
    {
      id: 'polaroid-film-showcase',
      name: 'โพลารอยด์ สตอรี่บอร์ด & แถบฟิล์ม (Polaroid & 35mm Film)',
      icon: '',
      badge: ' กรอบโพลารอยด์ + ฟิล์มวิ่ง',
      category: 'Scrapbook / Storyboard',
      templateLayout: 'polaroid-film-showcase',
      defaultTransition: 'card-flip-3d',
      accentColor: '#fbbf24',
      secondaryColor: '#fb7185',
      description: 'แสดงภาพและวิดีโอในกรอบรูปโพลารอยด์เอียงมีมิติพร้อมเทปแปะ + แถบหนามเตยฟิล์ม 35mm วิ่งด้านข้างซ้าย-ขวาสุดคลาสสิก',
      defaultAspect: '9:16',
      defaultCutDuration: 3.5,
      background: 'linear-gradient(160deg, #1c1917, #292524)',
      captionStyle: {
        fontSize: 60,
        color: '#fef08a',
        strokeColor: '#000000',
        strokeWidth: 15,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'fade'],
      },
      defaultCaptions: [
        'เปิดบันทึก {#fbbf24:เรื่องราวสุดทึ่ง}',
        'ภาพสะท้อน {#fb7185:ที่คุณไม่เคยรู้มาก่อน}',
        'เก็บตกทุกเกร็ดความรู้ {#4ade80:แบบเข้าใจง่าย}',
        'กดแชร์เรื่องราวดีๆ {#38bdf8:ส่งต่อแรงบันดาลใจ}',
      ],
      defaultSubtitles: [
        'พาเปิดบันทึกเรื่องราวน่ารู้และเกร็ดประวัติศาสตร์ที่น่าติดตามไปพร้อมกัน',
        'ทุกภาพและเหตุการณ์ล้วนมีที่มาที่ไปซึ่งซ่อนความลับที่น่าทึ่งเอาไว้',
        'เมื่อนำจิ๊กซอว์แต่ละชิ้นมาต่อกัน เราจะเห็นภาพรวมที่ชัดเจนและเข้าใจง่ายขึ้น',
        'หากชอบเรื่องราวสไตล์สตอรี่บอร์ดแบบนี้ ฝากกดไลก์และแชร์เป็นกำลังใจด้วยนะ',
      ],
    },
    {
      id: 'infographic-timeline',
      name: 'อินโฟกราฟิก สเต็ปไทม์ไลน์ (Step Timeline & Data Bars)',
      icon: '',
      badge: ' ไทม์ไลน์ขั้นตอน + กราฟ',
      category: 'Motion Canvas Explainer',
      templateLayout: 'infographic-timeline',
      defaultTransition: 'shutter-slices',
      accentColor: '#818cf8',
      secondaryColor: '#34d399',
      description: 'แสดงเส้นไทม์ไลน์จุดเชื่อมต่อ 1-2-3-4-5 ด้านบนที่วิ่งสว่างตามท่อนพูดจริง + กราฟแท่งอนิเมชัน และหน้าต่างสื่อแบบอินโฟกราฟิก',
      defaultAspect: '9:16',
      defaultCutDuration: 3.4,
      background: 'linear-gradient(180deg, #0f172a, #172554)',
      captionStyle: {
        fontSize: 58,
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 15,
        yPositionRatio: 0.44,
        enterPresets: ['slideUp', 'scaleUp'],
      },
      defaultCaptions: [
        '{#34d399:STEP 01} • เริ่มต้นทำความเข้าใจ',
        '{#818cf8:STEP 02} • วิเคราะห์โครงสร้างหลัก',
        '{#38bdf8:STEP 03} • เชื่อมโยงข้อมูลสำคัญ',
        '{#fde047:STEP 04} • สรุปผลลัพธ์นำไปใช้จริง',
      ],
      defaultSubtitles: [
        'มาไล่เรียงข้อมูลเรื่องนี้ทีละขั้นตอนแบบอินโฟกราฟิกเพื่อให้เห็นภาพชัดเจนที่สุด',
        'จุดเริ่มต้นสำคัญคือการเข้าใจโครงสร้างและปัจจัยหลักที่เกี่ยวข้องทั้งหมด',
        'จากนั้นนำข้อมูลแต่ละส่วนมาเชื่อมโยงกันเพื่อดูแนวโน้มและผลลัพธ์ที่เกิดขึ้น',
        'เพียงเท่านี้เราก็จะได้ข้อสรุปที่ครบถ้วนและนำไปใช้งานต่อได้ทันที',
      ],
    },
    {
      id: 'cinematic-letterbox',
      name: 'ซีเนมาติก ช่องมองกล้อง (Cinema Letterbox & Viewfinder)',
      icon: '',
      badge: ' กรอบกล้อง REC + แฟลร์',
      category: 'Documentary Viewfinder',
      templateLayout: 'cinematic-letterbox',
      defaultTransition: 'cross-zoom',
      accentColor: '#f59e0b',
      secondaryColor: '#ef4444',
      description: 'แถบดำภาพยนตร์จอกว้าง + กรอบช่องมองกล้อง Viewfinder [ + ] + ไฟกะพริบ ● REC 4K, แถบวัดเสียง dB, แสงแฟลร์ และซับสารคดีพรีเมียม',
      defaultAspect: '16:9',
      defaultCutDuration: 3.6,
      background: 'linear-gradient(135deg, #05070e, #131633)',
      captionStyle: {
        fontSize: 60,
        color: '#fde68a',
        strokeColor: '#000000',
        strokeWidth: 14,
        yPositionRatio: 0.44,
        enterPresets: ['fade', 'slideUp'],
      },
      defaultCaptions: [
        'สารคดีพิเศษ {#f59e0b:เจาะลึกเรื่องจริง}',
        'วิเคราะห์ทุกมิติ {#4ade80:อย่างตรงไปตรงมา}',
        'เปิดมุมมองใหม่ {#38bdf8:ที่คุณไม่เคยเห็น}',
        'แชร์ต่อสาระดีๆ {#fb923c:ให้คนที่คุณรัก}',
      ],
      defaultSubtitles: [
        'รับชมเรื่องราวเจาะลึกสไตล์สารคดีที่จะพาคุณไปเห็นมุมมองใหม่ของเรื่องนี้',
        'ทุกรายละเอียดถูกถ่ายทอดและวิเคราะห์อย่างตรงไปตรงมาเพื่อความเข้าใจที่แท้จริง',
        'สะท้อนให้เห็นถึงความสำคัญและเรื่องราวเบื้องหลังที่น่าค้นหาอย่างยิ่ง',
        'สามารถกดแชร์คลิปนี้เพื่อส่งต่อสาระความรู้ดีๆ ให้กับเพื่อนๆ ได้ทันที',
      ],
    },
    {
      id: 'tiktok-pop-sticker',
      name: 'ติ๊กต็อก ป๊อปสติ๊กเกอร์ & บับเบิ้ล (TikTok Pop Sticker & Tape)',
      icon: '',
      badge: ' สติ๊กเกอร์ LIKE! + เทปคาด',
      category: 'TikTok Promo Pop',
      templateLayout: 'tiktok-pop-sticker',
      defaultTransition: 'flash-pop',
      accentColor: '#f43f5e',
      secondaryColor: '#3b82f6',
      description: 'พื้นหลังคัลเลอร์บล็อกสดใส + กรอบภาพขอบมน + สติ๊กเกอร์ป๊อปอาร์ตตั๋ว LIKE!, หน้ายิ้ม, ดวงตา, หัวใจเด้งดึ๋ง และแถบเทปคาดเฉียง TIK-TOK PROMO',
      defaultAspect: '9:16',
      defaultCutDuration: 3.2,
      background: 'linear-gradient(135deg, #2563eb, #0f172a)',
      captionStyle: {
        fontSize: 62,
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 15,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        'เทรนด์มาแรง {#f43f5e:ห้ามพลาดเด็ดขาด!}',
        'รู้หรือไม่? {#fde047:เรื่องนี้มีคำตอบ}',
        'สรุปสั้นๆ {#4ade80:เข้าใจใน 30 วิ}',
        'กดหัวใจ {#f43f5e:แล้วแชร์ให้เพื่อนเลย!}',
      ],
      defaultSubtitles: [
        'พามาอัปเดตเรื่องราวสุดฮิตที่กำลังเป็นกระแสและหลายคนอยากรู้คำตอบ',
        'เบื้องหลังของเรื่องนี้มีจุดที่น่าสนใจและใกล้ตัวเรามากกว่าที่คิดไว้',
        'สรุปแก่นสำคัญแบบสั้นกระชับเพื่อให้เข้าใจภาพรวมทั้งหมดได้ในทันที',
        'ถ้าชอบคลิปสไตล์ป๊อปสดใสแบบนี้ อย่าลืมกดหัวใจและแชร์ต่อให้เพื่อนๆ ด้วยนะ',
      ],
    },
    {
      id: 'minimal-video-player',
      name: 'มินิมอล วิดีโอเพลเยอร์ (Minimal Floating Player UI)',
      icon: '▶',
      badge: ' หน้าต่างเครื่องเล่นมินิมอล',
      category: 'Minimal Player Window',
      templateLayout: 'minimal-video-player',
      defaultTransition: 'whip-slide',
      accentColor: '#ef4444',
      secondaryColor: '#ffffff',
      description: 'ฉากหลังสีแดงสดตัดกับหน้าต่างเครื่องเล่นวิดีโอสีขาวสะอาดตา + แถบเวลาสีแดงเลื่อนจริง + ปุ่มควบคุม Play/Next/Volume/Gear/Fullscreen ครบชุด',
      defaultAspect: '9:16',
      defaultCutDuration: 3.3,
      background: 'linear-gradient(160deg, #dc2626, #991b1b)',
      captionStyle: {
        fontSize: 60,
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 15,
        yPositionRatio: 0.44,
        enterPresets: ['slideUp', 'scaleUp'],
      },
      defaultCaptions: [
        'NOW PLAYING {#fde047:สาระดีๆ วันนี้}',
        'จุดเปลี่ยนสำคัญ {#ffffff:ที่คุณต้องดูให้จบ}',
        'เข้าใจง่าย {#4ade80:นำไปใช้ได้จริง}',
        'กด Replay {#fde047:หรือแชร์เก็บไว้เลย}',
      ],
      defaultSubtitles: [
        'กดเพลย์มารับชมเรื่องราวน่ารู้ที่เราคัดสรรมาย่อยให้เข้าใจง่ายที่สุด',
        'ทุกฉากจะพาคุณไปเห็นรายละเอียดสำคัญแบบชัดเจนเหมือนดูผ่านเครื่องเล่นส่วนตัว',
        'ช่วยให้จับประเด็นหลักได้อย่างรวดเร็วและนำไปต่อยอดได้ทันที',
        'สามารถกดแชร์คลิปนี้เก็บไว้ในเพลย์ลิสต์ส่วนตัวเพื่อดูย้อนหลังได้เลย',
      ],
    },
    {
      id: 'youtube-social-watch',
      name: 'โซเชียล วอทช์เพจ & ปุ่มซับสไครบ์ (Social Watch & Subscribe UI)',
      icon: '',
      badge: ' ปุ่ม SUBSCRIBE + ยอดวิวพุ่ง',
      category: 'Social Video Mockup',
      templateLayout: 'youtube-social-watch',
      defaultTransition: 'cross-zoom',
      accentColor: '#ff0033',
      secondaryColor: '#38bdf8',
      description: 'จำลองหน้าจอดูวิดีโอโซเชียลโหมดมืด พร้อมช่องค้นหาด้านบน, แถบเล่นวิดีโอ, ยอดวิวและยอดไลก์วิ่งขึ้นแบบเรียลไทม์ + ปุ่มแดง  SUBSCRIBE เด้งเร้าใจ',
      defaultAspect: '9:16',
      defaultCutDuration: 3.3,
      background: 'linear-gradient(180deg, #0f0f0f, #18181b)',
      captionStyle: {
        fontSize: 60,
        color: '#fde047',
        strokeColor: '#000000',
        strokeWidth: 15,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        'คลิปมาแรง {#ff0033:#1 ON TRENDING}',
        'เจาะลึกประเด็นเด็ด {#38bdf8:คนดูหลักแสน}',
        'ครบทุกข้อมูลจริง {#4ade80:แบบไม่มีกั๊ก}',
        'อย่าลืมกด {#ff0033:SUBSCRIBE & SHARE!}',
      ],
      defaultSubtitles: [
        'คลิปพิเศษมาแรงวันนี้ พาเจาะลึกเรื่องราวที่คนกำลังค้นหามากที่สุด',
        'รวบรวมข้อมูลจริงและมุมมองสำคัญมาให้ครบจบในที่เดียวแบบไม่ต้องไปหาเพิ่ม',
        'ดูจบแล้วเข้าใจที่มาที่ไปและเหตุผลเบื้องหลังทั้งหมดอย่างชัดเจน',
        'อย่าลืมกดไลก์ กดซับสไครบ์ และกดแชร์เพื่อไม่พลาดคลิปใหม่ๆ ของเรานะ',
      ],
    },
    {
      id: 'editorial-arch-lookbook',
      name: 'แมกกาซีน ซุ้มโค้งมินิมอล (Editorial Arch Lookbook)',
      icon: '',
      badge: ' กรอบซุ้มโค้ง Arch หรูหรา',
      category: 'Luxury Editorial Magazine',
      templateLayout: 'editorial-arch-lookbook',
      defaultTransition: 'circle-iris',
      accentColor: '#d97706',
      secondaryColor: '#78350f',
      description: 'ดีไซน์แมกกาซีนมินิมอลโทนครีมเอิร์ธโทนหรูหรา จัดแสดงภาพและวิดีโอในกรอบซุ้มโค้งสถาปัตยกรรม (Arch Frame) พร้อมเส้นสายบางเฉียบและป้าย NEW INSIGHT',
      defaultAspect: '9:16',
      defaultCutDuration: 3.5,
      background: 'linear-gradient(180deg, #f5f0e6, #e7dec8)',
      captionStyle: {
        fontSize: 58,
        color: '#fef3c7',
        strokeColor: '#000000',
        strokeWidth: 14,
        yPositionRatio: 0.44,
        enterPresets: ['fade', 'slideUp'],
      },
      defaultCaptions: [
        'EDITORIAL {#f59e0b:SPECIAL STORY}',
        'มุมมองละเมียดละไม {#fbbf24:ที่คุณควรรู้}',
        'คัดสรรเนื้อหาคุณภาพ {#34d399:ระดับพรีเมียม}',
        'บันทึกและแชร์ {#f59e0b:เรื่องราวดีๆ วันนี้}',
      ],
      defaultSubtitles: [
        'เปิดหน้าแมกกาซีนดิจิทัล พาไปสัมผัสเรื่องราวน่ารู้ในมุมมองที่เรียบหรูและชัดเจน',
        'ทุกรายละเอียดถูกคัดสรรมาอย่างพิถีพิถันเพื่อให้ได้สาระที่ถูกต้องและครบถ้วน',
        'สะท้อนทั้งความสวยงามของเรื่องราวและแก่นความรู้ที่นำไปใช้ได้จริง',
        'ฝากกดแชร์คอลัมน์พิเศษนี้เก็บไว้เป็นแรงบันดาลใจดีๆ ในทุกวัน',
      ],
    },
    {
      id: 'duotone-split-geometric',
      name: 'ดูโอโทน สปลิท & กราฟิกป๊อป (Duo-Tone Split & Starburst)',
      icon: '',
      badge: ' พื้นหลังตัดสลับ + ดาวแฉกหมุน',
      category: 'Creative Color-Block',
      templateLayout: 'duotone-split-geometric',
      defaultTransition: 'diagonal-wipe',
      accentColor: '#f472b6',
      secondaryColor: '#2563eb',
      description: 'ฉากหลังแบ่งครึ่งสองสีตัดกันสุดจี๊ด (ชมพูพาสเทล & น้ำเงินอิเล็กทริก) + เส้นคลื่นซิกแซกเคลื่อนไหว + ดาวแฉก Starburst หมุนได้ และป้าย UNIQUE INSIGHT',
      defaultAspect: '9:16',
      defaultCutDuration: 3.2,
      background: 'linear-gradient(90deg, #fbcfe8, #1d4ed8)',
      captionStyle: {
        fontSize: 62,
        color: '#fde047',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        'UNIQUE INSIGHT {#f472b6:มุมมองใหม่สุดจี๊ด}',
        'ฉีกกรอบเดิมๆ {#fde047:ด้วยความจริงข้อนี้}',
        'เข้าใจไว {#4ade80:จำง่ายในพริบตา}',
        'แชร์ต่อความเจ๋ง {#38bdf8:ให้เพื่อนดูเลย!}',
      ],
      defaultSubtitles: [
        'มาเปิดมุมมองใหม่ที่ไม่ซ้ำใคร กับความจริงของเรื่องนี้ที่หลายคนยังไม่เคยรู้',
        'การมองเห็นภาพทั้งสองด้านช่วยให้เราเข้าใจจุดเชื่อมโยงที่สำคัญได้อย่างชัดเจน',
        'ย่อยข้อมูลยากๆ ให้กลายเป็นเรื่องสนุกและจดจำได้ง่ายในพริบตาเดียว',
        'กดแชร์ไอเดียและสาระดีๆ แบบนี้ไปให้เพื่อนๆ ร่วมอัปเดตด้วยกันนะ',
      ],
    },
    {
      id: 'y2k-comic-speech',
      name: 'การ์ตูนป๊อป Y2K & สติ๊กเกอร์ (Y2K Comic Pop & WOW Bubbles)',
      icon: '',
      badge: ' บับเบิ้ล COOL / WOW! + ตาการ์ตูน',
      category: 'Y2K Comic Sticker',
      templateLayout: 'y2k-comic-speech',
      defaultTransition: 'card-flip-3d',
      accentColor: '#a855f7',
      secondaryColor: '#facc15',
      description: 'สไตล์ Y2K ป๊อปคอมิกสุดน่ารัก กรอบภาพขอบมนพร้อมบับเบิ้ลคำพูดการ์ตูน COOL! / WOW!, สติ๊กเกอร์ลูกตากลอกไปมา และประกายดาววิบวับ',
      defaultAspect: '9:16',
      defaultCutDuration: 3.2,
      background: 'linear-gradient(150deg, #f3e8ff, #fae8ff)',
      captionStyle: {
        fontSize: 62,
        color: '#fde047',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        'WOW! {#facc15:เรื่องจริงที่คุณคาดไม่ถึง}',
        'COOL FACT {#c084fc:รู้ไว้คุยกับเพื่อนได้}',
        'สนุกและได้สาระ {#4ade80:ครบในคลิปเดียว}',
        'กดไลก์ & แชร์ {#f472b6:เก็บไว้ดูกันเลย!}',
      ],
      defaultSubtitles: [
        'ว้าว! รู้ไหมว่าเรื่องใกล้ตัวเรื่องนี้มีความลับสุดเจ๋งซ่อนอยู่เพียบเลย',
        'แต่ละข้อบอกเลยว่าน่าทึ่งและสามารถนำไปเล่าต่อให้เพื่อนฟังได้สนุกแน่นอน',
        'ได้ทั้งความรู้ที่ถูกต้องและเข้าใจง่ายแบบไม่ต้องอ่านยาวๆ ให้ปวดหัว',
        'ถ้าชอบเกร็ดความรู้สนุกๆ แบบนี้ กดไลก์และกดแชร์ให้กำลังใจกันได้เลย',
      ],
    },
    {
      id: 'synthwave-retro-grid',
      name: 'เรโทร ซินธ์เวฟ ยุค 80 (80s Synthwave Sunset & Grid)',
      icon: '',
      badge: ' พระอาทิตย์นีออน + ตาราง 3D วิ่ง',
      category: '80s Retro Synthwave',
      templateLayout: 'synthwave-retro-grid',
      defaultTransition: 'glitch-cut',
      accentColor: '#f43f5e',
      secondaryColor: '#06b6d4',
      description: 'กราฟิกเรโทรยุค 80s พระอาทิตย์นีออนไล่เฉดสีชมพู-ส้มหลังเส้นตาราง 3D Perspective ที่วิ่งเข้าหาผู้ชม พร้อมกรอบไฟนีออนไซเบอร์และเอฟเฟกต์ VHS',
      defaultAspect: '9:16',
      defaultCutDuration: 3.3,
      background: 'linear-gradient(180deg, #090418, #2a0845)',
      captionStyle: {
        fontSize: 62,
        color: '#22d3ee',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.44,
        enterPresets: ['glitch', 'scaleUp'],
      },
      defaultCaptions: [
        'RETRO WAVE {#f43f5e:ย้อนรอยความจริง}',
        'เปิดแฟ้มข้อมูล {#22d3ee:ระดับตำนาน}',
        'วิเคราะห์เจาะลึก {#fde047:ทะลุมิติเวลา}',
        'กดแชร์ความคลาสสิก {#e879f9:ให้โลกรู้!}',
      ],
      defaultSubtitles: [
        'พาย้อนรอยและเจาะลึกเรื่องราวสุดคลาสสิกด้วยกราฟิกซินธ์เวฟสุดล้ำ',
        'ทุกข้อมูลสำคัญถูกรวบรวมและเรียงลำดับมาให้เห็นภาพชัดเจนตั้งแต่อดีตถึงปัจจุบัน',
        'เผยให้เห็นจุดเปลี่ยนสำคัญที่ส่งผลต่อเนื่องมาจนถึงยุคของพวกเรา',
        'กดแชร์คลิปนี้เพื่อส่งต่อเรื่องราวระดับตำนานให้เพื่อนๆ ได้รับชมกัน',
      ],
    },
    {
      id: 'bento-tilted-grid',
      name: 'เบนโตะ กริตเอียงมัลติการ์ด (Tilted Bento Card Wall)',
      icon: '',
      badge: ' กำแพงการ์ดเอียง + ป้ายเวลา',
      category: 'Tilted Multi-Card Bento',
      templateLayout: 'bento-tilted-grid',
      defaultTransition: 'whip-slide',
      accentColor: '#fb7185',
      secondaryColor: '#38bdf8',
      description: 'กำแพงการ์ดเบนโตะวางเรียงแนวทแยงสุดโมเดิร์น แสดงภาพฉากปัจจุบันในการ์ดหลักพร้อมการ์ดฉากข้างเคียงล้อมรอบ และป้ายเวลา 00:08 บนมุมการ์ดทุกใบ',
      defaultAspect: '9:16',
      defaultCutDuration: 3.3,
      background: 'linear-gradient(145deg, #18181b, #27272a)',
      captionStyle: {
        fontSize: 60,
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 15,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        'BENTO SHOWCASE {#fb7185:สรุปครบทุกมุม}',
        'การ์ดที่ 1 {#fde047:จุดเริ่มต้นของเรื่องราว}',
        'การ์ดที่ 2 {#38bdf8:ข้อมูลสำคัญที่ต้องรู้}',
        'กดเซฟคอลเลกชัน {#4ade80:แชร์เก็บไว้เลย}',
      ],
      defaultSubtitles: [
        'ชมสรุปเรื่องราวผ่านกำแพงการ์ดเบนโตะที่จะพาคุณสไลด์ดูข้อมูลสำคัญทีละใบ',
        'แต่ละการ์ดรวบรวมภาพและประเด็นเด็ดให้เห็นความเชื่อมโยงกันอย่างลงตัว',
        'ช่วยให้การรับชมเนื้อหามีมิติและน่าติดตามตั้งแต่ต้นจนจบคลิป',
        'กดบันทึกและแชร์คอลเลกชันความรู้นี้ไว้ดูย้อนหลังได้ทุกเมื่อเลย',
      ],
    },
    {
      id: 'ecommerce-wave-card',
      name: 'อีคอมเมิร์ซ การ์ดคลื่นโมเดิร์น (Modern Wave Story Card)',
      icon: '',
      badge: ' คลื่นพาสเทล + ป้ายแท็ก 01-04',
      category: 'Modern Wave Showcase',
      templateLayout: 'ecommerce-wave-card',
      defaultTransition: 'shutter-slices',
      accentColor: '#f43f5e',
      secondaryColor: '#fda4af',
      description: 'พื้นหลังเส้นคลื่นโค้งมนสีชมพูคอรัลตัดดำสุดหรู + การ์ดสีขาวคลีนตาตรงกลาง + ป้ายแท็กหมายเลขฉาก 01 • 02 • 03 • 04 สไตล์แคตตาล็อกยุคใหม่',
      defaultAspect: '9:16',
      defaultCutDuration: 3.3,
      background: 'linear-gradient(165deg, #111827, #31102f)',
      captionStyle: {
        fontSize: 60,
        color: '#fda4af',
        strokeColor: '#000000',
        strokeWidth: 15,
        yPositionRatio: 0.44,
        enterPresets: ['slideUp', 'scaleUp'],
      },
      defaultCaptions: [
        'HIGHLIGHT {#f43f5e:คัดพิเศษเพื่อคุณ}',
        'จุดเด่นสำคัญ {#fde047:ที่สร้างความแตกต่าง}',
        'รายละเอียดครบ {#4ade80:ชัดเจนทุกประเด็น}',
        'กดแชร์ต่อ {#fda4af:ให้เพื่อนที่กำลังมองหา}',
      ],
      defaultSubtitles: [
        'พบกับไฮไลต์สำคัญที่คัดสรรมาฝากกันในรูปแบบการ์ดพรีเซนต์สุดคลีนตา',
        'เจาะลึกจุดเด่นและข้อเท็จจริงแต่ละข้อเพื่อให้คุณเห็นภาพรวมได้ง่ายที่สุด',
        'เปรียบเทียบและสรุปทุกประเด็นสำคัญมาให้ครบถ้วนภายในคลิปเดียว',
        'หากข้อมูลนี้มีประโยชน์ ฝากกดไลก์และแชร์ต่อให้คนใกล้ตัวด้วยนะ',
      ],
    },
    {
      id: 'orbital-3d-promo',
      name: 'ออร์บิทัล 3D ริง & สตาร์ (3D Orbital Rings & Neon Promo)',
      icon: '',
      badge: ' วงแหวน 3D ล้อมภาพ + ดาวโคจร',
      category: '3D Orbital Motion',
      templateLayout: 'orbital-3d-promo',
      defaultTransition: 'circle-iris',
      accentColor: '#38bdf8',
      secondaryColor: '#f59e0b',
      description: 'กราฟิกวงแหวนออร์บิทัล 3 มิติหมุนโคจรล้อมรอบกรอบภาพ พร้อมดวงดาวเรืองแสงที่วิ่งตามแนววงโคจร และป้ายหัวข้อ 3D สไตล์โปรโมตสุดล้ำ',
      defaultAspect: '9:16',
      defaultCutDuration: 3.4,
      background: 'linear-gradient(180deg, #030712, #1e1b4b)',
      captionStyle: {
        fontSize: 62,
        color: '#38bdf8',
        strokeColor: '#000000',
        strokeWidth: 16,
        yPositionRatio: 0.44,
        enterPresets: ['scaleUp', 'slideUp'],
      },
      defaultCaptions: [
        'ORBITAL FOCUS {#38bdf8:เจาะลึกจักรวาลความรู้}',
        'เปิดมิติใหม่ {#f59e0b:ด้วยข้อมูลจริง}',
        'เชื่อมโยงทุกความลับ {#4ade80:ไว้ในที่เดียว}',
        'กดแชร์คลิปนี้ {#e879f9:ออกไปสู่จักรวาลโซเชียล!}',
      ],
      defaultSubtitles: [
        'พาคุณโคจรเข้าสู่ใจกลางของเรื่องนี้ด้วยมุมมองกราฟิกสามมิติสุดล้ำ',
        'ทุกประเด็นสำคัญหมุนรอบแก่นความรู้หลักที่เราสรุปมาให้แบบเข้าใจง่าย',
        'เปิดมิติใหม่ของการรับชมเรื่องราวน่ารู้ที่ไม่จำเจอีกต่อไป',
        'อย่าลืมกดไลก์และกดแชร์เพื่อส่งต่อความรู้ดีๆ ออกไปให้กว้างไกลนะ',
      ],
    },
    {
      id: 'horror-ghost-story',
      name: 'เรื่องสยองขวัญ หลอนระทึก (Horror & Ghost Stories)',
      icon: '',
      badge: ' หลอนระทึก • ขนหัวลุก',
      category: 'Horror Storytelling',
      templateLayout: 'slide-zoom',
      defaultTransition: 'fade-black',
      accentColor: '#ef4444',
      secondaryColor: '#7f1d1d',
      description: 'เทมเพลตเฉพาะเรื่องเล่าสยองขวัญและเรื่องผี โทนภาพมืดลึกลับ คลื่นเสียงสีแดงเลือด (จะทำงานเมื่อเลือกโหมดสยองขวัญเท่านั้น)',
      defaultAspect: '9:16',
      defaultCutDuration: 3.8,
      background: 'linear-gradient(180deg, #050505, #1a0505)',
      captionStyle: {
        fontSize: 62,
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 18,
        yPositionRatio: 0.45,
        enterPresets: ['fade', 'scaleUp'],
      },
      defaultCaptions: [
        '{#ef4444:เรื่องเล่าสยองขวัญ}\nที่คุณฟังแล้วต้องนอนไม่หลับ',
        'บรรยากาศกลางดึก {#ffffff:เริ่มมีบางอย่างผิดปกติ}',
        'เสียงฝีเท้าเบาๆ {#f87171:ดังมาจากมุมมืด}',
        '{#ef4444:สิ่งที่ไม่ควรเห็น} กำลังจ้องมองมา',
        '{#ffffff:กดติดตาม} ฟังเรื่องหลอนต่อในคลิปหน้า',
      ],
      defaultSubtitles: [
        'คืนนั้นเวลาประมาณตีสอง บรรยากาศรอบตัวเงียบสงัดจนได้ยินเสียงลมหายใจ',
        'แต่แล้วจู่ๆ ก็มีเสียงเคาะประตูดังขึ้นสามครั้ง ทั้งที่ไม่มีใครอยู่ในบ้าน',
        'เมื่อเดินไปดูที่หน้าต่าง กลับพบเงาตะคุ่มยืนนิ่งอยู่ใต้แสงจันทร์',
        'และนั่นคือจุดเริ่มต้นของเหตุการณ์สยองขวัญที่จำฝังใจไปตลอดชีวิต',
        'ถ้าชอบเรื่องเล่าสยองขวัญชวนขนลุกแบบนี้ อย่าลืมกดติดตามและแชร์ไว้นะ',
      ],
    },
  ];

  const MEDIA_TRANSITION_PRESETS = [
    { id: 'random-dynamic', name: ' สุ่มเปลี่ยนเรื่อยๆ ทุกสไลด์ (True Random Each Slide)', icon: '' },
    { id: 'auto', name: ' อัตโนมัติตามเทมเพลต (Template Signature)', icon: '' },
    { id: 'whip-slide', name: ' สไลด์ผลักความเร็วสูง (Whip Pan Slide)', icon: '' },
    { id: 'circle-iris', name: ' วงกลมขยายเปิดฉาก (Circular Iris Reveal)', icon: '' },
    { id: 'diagonal-wipe', name: ' ปาดแนวทแยงนีออน (Diagonal Slash Wipe)', icon: '' },
    { id: 'card-flip-3d', name: ' พลิกการ์ด 3 มิติ (3D Card Flip & Shine)', icon: '' },
    { id: 'flash-pop', name: ' แฟลชชัตเตอร์กล้อง + ซูมเด้ง (Camera Flash Pop)', icon: '' },
    { id: 'shutter-slices', name: ' บานเกล็ด 5 แถบสไลซ์ (5-Blade Shutter)', icon: '' },
    { id: 'glitch-cut', name: ' กลิตช์แยกแถบไซเบอร์ (Cyber RGB Glitch)', icon: '' },
    { id: 'cross-zoom', name: ' ซูมซ้อนภาพสมูท (Smooth Cross-Zoom)', icon: '' },
  ];

  const ALL_TRANSITIONS = [
    'whip-slide',
    'circle-iris',
    'diagonal-wipe',
    'card-flip-3d',
    'flash-pop',
    'shutter-slices',
    'glitch-cut',
    'cross-zoom',
  ];

  const TRANSITION_CYCLE_POOL = ALL_TRANSITIONS;

  const ZOOM_PRESETS = ['zoomIn', 'panUp', 'panLeft', 'panRight', 'zoomOut', 'kenBurns'];
  const UI_VARIANTS = ['article', 'dashboard', 'invoice', 'explorer', 'article'];

  // ---------------------------------------------------------------------------
  // 4. STATE
  // ---------------------------------------------------------------------------
  const state = {
    // Queue of posts sent from Studio / Schedule Queue
    queue: [],
    activeQueueId: null,

    // Step 1: Resolution First
    selectedResolutionId: '9:16',
    exportScale: 0.75, // Default to 720p HD (fast render, smooth 30fps without stutter)
    fps: 30,

    // Step 2: Template Selection ('random' or preset id) & Scene Transition Mode
    templateMode: 'random', // 'random' | preset.id
    resolvedStyleId: CONTENT_STYLE_PRESETS[0].id,
    transitionMode: 'random-dynamic', // 'random-dynamic' | 'auto' | specific transition id
    slideIntervalMode: 'default', // 'default' | 'custom'
    customSlideSeconds: 5.0, // seconds per slide when mode is 'custom'

    // Step 3: Studio & Live Voice, Tone & Speed, Story Duration & Typography
    enableAiVoice: true,
    voiceName: 'th-TH-NiwatNeural',
    voiceTone: 'fast_crisp',
    voiceEmotion: 'natural',
    voiceSpeed: '1.15x',
    narrationMode: 'continuous', // 'continuous' (พูดยาวทีเดียว) | 'scenes'
    continuousVoiceAsset: null,
    storyDuration: 20, // 15 | 20 | 30 | 45 | 60 | 90 seconds
    sceneCount: 5,
    language: 'th',
    selectedFont: 'Kanit', // Google Fonts for Thai (Kanit, Prompt, Sarabun, Mitr, etc.)
    cutDuration: 3.4,
    includeSubtitles: true,
    randomizeOrder: true,

    // Current Article & Scene Data
    topic: 'เทคนิคการตลาดออนไลน์ และจิตวิทยาการขาย ยุค 2026',
    articleContent: '',
    captionsText: CONTENT_STYLE_PRESETS[0].defaultCaptions.map((c) => c.replace(/\n/g, ' / ')).join('\n'),
    subtitlesText: CONTENT_STYLE_PRESETS[0].defaultSubtitles.join('\n'),

    // Media Assets & Voice Scenes
    assets: [], // { id, name, type: 'image'|'video'|'audio', url, duration }
    voiceScenes: [], // { asset, durationSec, voiceName, text, engine }

    // Generated VideoSpec & Playback
    spec: null,
    isPlaying: true,
    currentTime: 0,
    loop: true,
    playbackRate: 1,
    isMuted: false,

    // Cache for HTMLImageElement, HTMLVideoElement, HTMLAudioElement
    mediaCache: {
      images: new Map(),
      videos: new Map(),
      audios: new Map(),
    },

    // Busy states
    isGeneratingScript: false,
    isSynthesizingVoice: false,
    isExporting: false,
    abortExportController: null,
  };

  // ---------------------------------------------------------------------------
  // 5. QUEUE PERSISTENCE & EXTERNAL BRIDGE FUNCTIONS
  // ---------------------------------------------------------------------------
  function loadQueueFromStorage() {
    try {
      const raw = localStorage.getItem(VIDEO_QUEUE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.queue = parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load video queue from storage:', e);
    }
  }

  function saveQueueToStorage() {
    try {
      // Avoid storing huge base64 strings if exceeding quota; fallback to in-memory if quota exceeded
      localStorage.setItem(VIDEO_QUEUE_STORAGE_KEY, JSON.stringify(state.queue));
    } catch (e) {
      console.warn('Video queue storage quota notice (kept in memory):', e);
    }
    updateQueueCountBadge();
  }

  function updateQueueCountBadge() {
    const badge = document.getElementById('videoTabQueueBadge');
    if (badge) {
      badge.innerText = String(state.queue.length);
      if (state.queue.length > 0) {
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
    const countEl = document.getElementById('vdoQueueCountText');
    if (countEl) {
      countEl.innerText = `${state.queue.length} รายการ`;
    }
  }

  // ---------------------------------------------------------------------------
  // 5B. STUDIO SETTINGS PERSISTENCE & CENTRAL LOGGER
  // ---------------------------------------------------------------------------
  const CODEVDO_STUDIO_SETTINGS_KEY = 'codevdo_studio_settings_v2';

  function saveStudioSettings() {
    try {
      const autoStockEl = document.getElementById('vdoAutoStockMediaCheck');
      const payload = {
        selectedResolutionId: state.selectedResolutionId,
        templateMode: state.templateMode,
        resolvedStyleId: state.resolvedStyleId,
        transitionMode: state.transitionMode,
        slideIntervalMode: state.slideIntervalMode || 'default',
        customSlideSeconds: Number(state.customSlideSeconds) || 5.0,
        voiceName: state.voiceName,
        voiceTone: state.voiceTone,
        voiceEmotion: state.voiceEmotion,
        voiceSpeed: state.voiceSpeed,
        narrationMode: state.narrationMode,
        language: state.language,
        storyDuration: state.storyDuration,
        sceneCount: state.sceneCount,
        selectedFont: state.selectedFont,
        exportScale: state.exportScale,
        enableAiVoice: state.enableAiVoice,
        autoStockMedia: autoStockEl ? Boolean(autoStockEl.checked) : true,
      };
      localStorage.setItem(CODEVDO_STUDIO_SETTINGS_KEY, JSON.stringify(payload));
      if (window.AppLogger && typeof window.AppLogger.saveState === 'function') {
        window.AppLogger.saveState('video_studio_settings', payload);
      } else if (window.AppLogger && typeof window.AppLogger.info === 'function') {
        window.AppLogger.info('STUDIO_SETTINGS_SAVED', payload);
      }
    } catch (e) {
      console.warn('Failed to save studio settings:', e);
    }
  }

  function loadStudioSettings() {
    try {
      const raw = localStorage.getItem(CODEVDO_STUDIO_SETTINGS_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return;

      if (s.selectedResolutionId) state.selectedResolutionId = s.selectedResolutionId;
      if (s.templateMode) {
        state.templateMode = s.templateMode === 'horror-ghost-story' ? 'random' : s.templateMode;
      }
      if (s.voiceTone) {
        state.voiceTone = s.voiceTone === 'horror' ? 'fast_crisp' : s.voiceTone;
      }
      if (s.resolvedStyleId) {
        state.resolvedStyleId = (s.resolvedStyleId === 'horror-ghost-story' && state.voiceTone !== 'horror')
          ? 'slide-zoom'
          : s.resolvedStyleId;
      }
      if (s.transitionMode) state.transitionMode = s.transitionMode;
      if (s.slideIntervalMode) state.slideIntervalMode = s.slideIntervalMode;
      if (s.customSlideSeconds) state.customSlideSeconds = Number(s.customSlideSeconds) || 5.0;
      if (s.voiceName) {
        if (['Aoede', 'Charon', 'Orus', 'Puck'].includes(s.voiceName)) {
          state.voiceName = 'th-TH-NiwatNeural';
        } else {
          state.voiceName = s.voiceName;
        }
      } else {
        state.voiceName = 'th-TH-NiwatNeural';
      }
      if (s.voiceTone) state.voiceTone = s.voiceTone;
      if (s.voiceEmotion) state.voiceEmotion = s.voiceEmotion;
      if (s.voiceSpeed) state.voiceSpeed = s.voiceSpeed;
      if (s.narrationMode) state.narrationMode = s.narrationMode;
      if (s.language) state.language = s.language;
      if (s.storyDuration) state.storyDuration = Number(s.storyDuration) || 20;
      if (s.sceneCount) state.sceneCount = Number(s.sceneCount) || 5;
      if (s.selectedFont) state.selectedFont = s.selectedFont;
      if (s.exportScale) state.exportScale = Number(s.exportScale) || 0.75;
      if (typeof s.enableAiVoice === 'boolean') state.enableAiVoice = s.enableAiVoice;

      // Sync HTML UI Controls
      loadCustomDurations();
      const durSelect = document.getElementById('vdoStoryDurationSelect');
      if (durSelect && state.storyDuration) {
        ensureDurationOption(state.storyDuration);
        durSelect.value = String(state.storyDuration);
      }

      const fontSelect = document.getElementById('vdoFontSelect');
      if (fontSelect && state.selectedFont) fontSelect.value = state.selectedFont;

      const voiceSelect = document.getElementById('vdoVoiceSelect');
      if (voiceSelect && state.voiceName) voiceSelect.value = state.voiceName;

      const toneSelect = document.getElementById('vdoVoiceToneSelect');
      if (toneSelect && state.voiceTone) toneSelect.value = state.voiceTone;

      const speedSelect = document.getElementById('vdoVoiceSpeedSelect');
      if (speedSelect && state.voiceSpeed) speedSelect.value = state.voiceSpeed;

      const narrSelect = document.getElementById('vdoNarrationModeSelect');
      if (narrSelect && state.narrationMode) narrSelect.value = state.narrationMode;

      const langSelect = document.getElementById('vdoLanguageSelect');
      if (langSelect && state.language) langSelect.value = state.language;

      const scaleSelect = document.getElementById('vdoExportScaleSelect');
      if (scaleSelect && state.exportScale) scaleSelect.value = String(state.exportScale);

      const scaleSelect7 = document.getElementById('vdoExportScaleSelectStep7');
      if (scaleSelect7 && state.exportScale) scaleSelect7.value = String(state.exportScale);

      updateSlideIntervalUI();

      const autoStockEl = document.getElementById('vdoAutoStockMediaCheck');
      if (autoStockEl && typeof s.autoStockMedia === 'boolean') {
        autoStockEl.checked = s.autoStockMedia;
      }
      if (autoStockEl && !autoStockEl.__hasAutoStockSaveListener) {
        autoStockEl.__hasAutoStockSaveListener = true;
        autoStockEl.addEventListener('change', () => saveStudioSettings());
      }

      if (window.AppLogger && typeof window.AppLogger.info === 'function') {
        window.AppLogger.info('STUDIO_SETTINGS_RESTORED', s);
      }
    } catch (e) {
      console.warn('Failed to load studio settings:', e);
    }
  }

  function getStudioFontFamily(fallback = 'sans-serif') {
    const chosen = state.selectedFont || 'Kanit';
    return `"${chosen}", "Kanit", "Prompt", "Sarabun", ${fallback}`;
  }

  const BUILTIN_DURATIONS = [15, 20, 30, 45, 60, 90, 120, 180];

  function getCustomDurationsFromStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem('vdo_custom_durations') || '[]');
      return Array.isArray(saved) ? saved.map((n) => parseInt(n, 10)).filter((n) => n > 0) : [];
    } catch (_) {
      return [];
    }
  }

  function isCustomDuration(dur) {
    const num = parseInt(dur, 10);
    if (!num) return false;
    const customs = getCustomDurationsFromStorage();
    return customs.includes(num);
  }

  function updateDeleteButtonVisibility() {
    const btn = document.getElementById('btnVdoDeleteActiveDuration');
    if (!btn) return;
    const durSelect = document.getElementById('vdoStoryDurationSelect');
    const currentVal = durSelect ? parseInt(durSelect.value, 10) : state.storyDuration;
    if (isCustomDuration(currentVal)) {
      btn.classList.remove('hidden');
      btn.title = `ลบตัวเลือก ${formatDurationLabel(currentVal)} ออกจาก Selection`;
    } else {
      btn.classList.add('hidden');
    }
  }

  function renderCustomDurationsChips() {
    const container = document.getElementById('vdoCustomDurationsChipList');
    if (!container) return;
    const customs = getCustomDurationsFromStorage();
    if (customs.length === 0) {
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }

    container.classList.remove('hidden');
    container.innerHTML = `
      <span class="text-[10px] font-extrabold text-amber-900 mr-1 shrink-0">เวลาที่เพิ่มไว้:</span>
      ${customs
        .map(
          (sec) => `
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-amber-300 text-[11px] font-bold text-amber-950 shadow-2xs">
          <span>${formatDurationLabel(sec)}</span>
          <button type="button" onclick="window.CodeVDOStudio.removeCustomDuration(${sec})"
            class="w-3.5 h-3.5 rounded-full hover:bg-rose-100 text-rose-500 hover:text-rose-700 flex items-center justify-center text-[10px] font-black transition cursor-pointer"
            title="ลบ ${sec} วิ"></button>
        </span>
      `
        )
        .join('')}
    `;
  }

  function formatDurationLabel(sec) {
    const s = parseInt(sec, 10) || 20;
    if (s % 60 === 0) {
      const min = s / 60;
      return `${s} วินาที (${min} นาที)`;
    } else if (s > 60) {
      const min = (s / 60).toFixed(1).replace('.0', '');
      return `${s} วินาที (~${min} นาที)`;
    } else {
      return `${s} วินาที`;
    }
  }

  function ensureDurationOption(dur) {
    const durSelect = document.getElementById('vdoStoryDurationSelect');
    if (!durSelect) return;
    const durStr = String(dur);
    const existing = Array.from(durSelect.options).find((opt) => opt.value === durStr);
    if (existing) return;

    // Add before the "custom" option
    const customOpt = Array.from(durSelect.options).find((opt) => opt.value === 'custom');
    const newOpt = document.createElement('option');
    newOpt.value = durStr;
    const label = formatDurationLabel(dur);
    newOpt.textContent = ` ${label} (กำหนดเอง)`;

    if (customOpt) {
      durSelect.insertBefore(newOpt, customOpt);
    } else {
      durSelect.appendChild(newOpt);
    }
  }

  function loadCustomDurations() {
    const durSelect = document.getElementById('vdoStoryDurationSelect');
    if (!durSelect) return;
    try {
      const customs = getCustomDurationsFromStorage();
      customs.forEach((num) => {
        if (num > 0) ensureDurationOption(num);
      });
      renderCustomDurationsChips();
      updateDeleteButtonVisibility();
    } catch (_) {}
  }

  function saveCustomDurationToStorage(dur) {
    try {
      const saved = getCustomDurationsFromStorage();
      const num = parseInt(dur, 10);
      if (num > 0 && !saved.includes(num)) {
        saved.push(num);
        localStorage.setItem('vdo_custom_durations', JSON.stringify(saved));
      }
      renderCustomDurationsChips();
    } catch (_) {}
  }

  async function removeCustomDuration(sec) {
    const num = parseInt(sec, 10);
    if (!num) return;

    let customs = getCustomDurationsFromStorage();
    customs = customs.filter((n) => n !== num);
    localStorage.setItem('vdo_custom_durations', JSON.stringify(customs));

    const durSelect = document.getElementById('vdoStoryDurationSelect');
    if (durSelect) {
      const opt = Array.from(durSelect.options).find((o) => o.value === String(num));
      if (opt) opt.remove();
    }

    renderCustomDurationsChips();

    // If the active duration was the one just deleted, reset to default 20s
    if (state.storyDuration === num) {
      if (durSelect) durSelect.value = '20';
      await setStoryDuration(20, true);
    } else {
      updateDeleteButtonVisibility();
    }

    const pretty = formatDurationLabel(num);
    if (typeof window.showToast === 'function') {
      window.showToast(` ลบตัวเลือก ${pretty} ออกจากรายการแล้ว`, '');
    }
  }

  async function deleteCurrentCustomDuration() {
    const durSelect = document.getElementById('vdoStoryDurationSelect');
    const currentVal = durSelect ? parseInt(durSelect.value, 10) : state.storyDuration;
    if (!isCustomDuration(currentVal)) {
      if (typeof window.showToast === 'function') {
        window.showToast('ตัวเลือกนี้เป็นค่ามาตรฐาน ไม่สามารถลบได้ครับ', '');
      }
      return;
    }
    const label = formatDurationLabel(currentVal);
    if (confirm(`ต้องการลบตัวเลือก "${label}" ออกจาก Selection ใช่หรือไม่?`)) {
      await removeCustomDuration(currentVal);
    }
  }

  function onStoryDurationSelectChange(val) {
    if (val === 'custom') {
      toggleCustomDurationInput(true);
      return;
    }
    toggleCustomDurationInput(false);
    updateDeleteButtonVisibility();
    setStoryDuration(val, true);
  }

  function toggleCustomDurationInput(show) {
    const wrap = document.getElementById('vdoCustomDurationWrap');
    if (!wrap) return;
    const shouldShow = typeof show === 'boolean' ? show : wrap.classList.contains('hidden');
    if (shouldShow) {
      wrap.classList.remove('hidden');
      renderCustomDurationsChips();
      const valInput = document.getElementById('vdoCustomDurationVal');
      const unitSelect = document.getElementById('vdoCustomDurationUnit');
      if (valInput) {
        if (state.storyDuration >= 60 && state.storyDuration % 60 === 0) {
          valInput.value = state.storyDuration / 60;
          if (unitSelect) unitSelect.value = 'min';
        } else {
          valInput.value = state.storyDuration || 30;
          if (unitSelect) unitSelect.value = 'sec';
        }
        valInput.focus();
        valInput.select();
      }
    } else {
      wrap.classList.add('hidden');
      const durSelect = document.getElementById('vdoStoryDurationSelect');
      if (durSelect && durSelect.value === 'custom') {
        durSelect.value = String(state.storyDuration || 20);
      }
      updateDeleteButtonVisibility();
    }
  }

  async function applyCustomDurationFromInput() {
    const valInput = document.getElementById('vdoCustomDurationVal');
    const unitSelect = document.getElementById('vdoCustomDurationUnit');
    if (!valInput) return;

    let num = parseFloat(valInput.value) || 0;
    const unit = unitSelect ? unitSelect.value : 'sec';
    if (unit === 'min') {
      num = Math.round(num * 60);
    } else {
      num = Math.round(num);
    }

    if (num < 5 || num > 600) {
      alert('กรุณาระบุระยะเวลาระหว่าง 5 วินาที ถึง 600 วินาที (10 นาที)');
      return;
    }

    saveCustomDurationToStorage(num);
    ensureDurationOption(num);

    const durSelect = document.getElementById('vdoStoryDurationSelect');
    if (durSelect) durSelect.value = String(num);

    toggleCustomDurationInput(false);
    await setStoryDuration(num, true);

    const pretty = formatDurationLabel(num);
    if (typeof window.showToast === 'function') {
      window.showToast(` เพิ่มระยะเวลา ${pretty} เข้าใน Selection เรียบร้อยแล้ว!`, '');
    }
  }

  async function setStoryDuration(sec, autoFetch = true) {
    const dur = Math.max(5, parseInt(sec, 10) || 20);
    state.storyDuration = dur;

    // คำนวณจำนวนฉากให้พอดีกับความยาวคลิป (ประมาณ 3.6 - 4.8 วินาทีต่อฉาก)
    let targetScenes = 5;
    if (dur <= 15) targetScenes = 4;
    else if (dur <= 20) targetScenes = 5;
    else if (dur <= 30) targetScenes = 7;
    else if (dur <= 45) targetScenes = 10;
    else if (dur <= 60) targetScenes = 13;
    else if (dur <= 90) targetScenes = 18;
    else if (dur <= 120) targetScenes = 25; // 2 นาที
    else if (dur <= 180) targetScenes = 36; // 3 นาที
    else targetScenes = Math.max(4, Math.min(50, Math.round(dur / 4.6)));

    state.sceneCount = targetScenes;
    saveStudioSettings();

    ensureDurationOption(dur);
    const durSelect = document.getElementById('vdoStoryDurationSelect');
    if (durSelect) durSelect.value = String(dur);
    updateDeleteButtonVisibility();

    const prettyLabel = formatDurationLabel(dur);
    if (autoFetch) {
      if (typeof window.showToast === 'function') {
        window.showToast(` ตั้งค่าความยาว ${prettyLabel} (~${targetScenes} ฉาก) และกำลังดึงบทพูดอัตโนมัติ...`, '');
      }
      await refineArticleIntoShortScript(false);
    } else {
      rebuildVideoSpec();
      if (typeof window.showToast === 'function') {
        window.showToast(` ตั้งค่าความยาว: ${prettyLabel} (~${targetScenes} ฉาก)`, '');
      }
    }
  }

  function setSelectedFont(fontName) {
    state.selectedFont = fontName || 'Kanit';
    saveStudioSettings();
    const fontSelect = document.getElementById('vdoFontSelect');
    if (fontSelect) fontSelect.value = state.selectedFont;

    rebuildVideoSpec();
    renderCurrentFrame();

    if (typeof window.showToast === 'function') {
      window.showToast(` เปลี่ยนฟอนต์ภาษาไทยเป็น: ${state.selectedFont}`, '');
    }
  }

  // ---------------------------------------------------------------------------
  // AUTO HASHTAG BALANCER: อังกฤษ 3 + ไทย 2 ตลอดไป (CRITICAL RULE)
  // ---------------------------------------------------------------------------
  function balanceArticleHashtagsSync(content, topic) {
    if (!content || typeof content !== 'string') return content || '';
    const rawTags = (content.match(/#([a-zA-Z0-9_฀-๿]+)/g) || []).map((t) => t.replace(/^#/, '').trim());
    if (rawTags.length === 0) return content;

    const enTags = [];
    const thTags = [];
    const seen = new Set();

    rawTags.forEach((t) => {
      const lower = t.toLowerCase();
      if (seen.has(lower)) return;
      seen.add(lower);
      if (/^[a-zA-Z][a-zA-Z0-9_]*$/.test(t)) {
        enTags.push(t);
      } else if (/[฀-๿]/.test(t)) {
        thTags.push(t);
      }
    });

    if (enTags.length === 3 && thTags.length === 2) {
      return content;
    }

    // เติมภาษาอังกฤษให้ครบ 3 แท็ก โดยดึงจากคำภาษาอังกฤษในหัวข้อก่อน
    const topicEnglishWords = (topic || '').match(/[a-zA-Z]{3,}/g) || [];
    topicEnglishWords.forEach((w) => {
      const cap = w.charAt(0).toUpperCase() + w.slice(1);
      if (enTags.length < 3 && !seen.has(cap.toLowerCase())) {
        seen.add(cap.toLowerCase());
        enTags.push(cap);
      }
    });

    // คลังคำภาษาอังกฤษครอบคลุมธุรกิจ การตลาด สาระ ความรู้ ไลฟ์สไตล์ เทรนด์
    const fallbackEn = ['Marketing', 'Strategy', 'Business', 'Knowledge', 'Insight', 'Future', 'Trend', 'Viral'];
    fallbackEn.forEach((f) => {
      if (enTags.length < 3 && !seen.has(f.toLowerCase())) {
        seen.add(f.toLowerCase());
        enTags.push(f);
      }
    });

    const finalEn = enTags.slice(0, 3);
    const finalTh = thTags.length >= 2 ? thTags.slice(0, 2) : thTags.concat(['สาระน่ารู้', 'แชร์ต่อเป็นประโยชน์']).slice(0, 2);

    const cleanContent = content.replace(/(?:\s*#[a-zA-Z0-9_\u0e00-\u0e7f]+)+\s*$/, '').trim();
    const tagLine = finalEn.map((t) => '#' + t).join(' ') + ' ' + finalTh.map((t) => '#' + t).join(' ');
    return `${cleanContent}\n\n${tagLine}`;
  }

  function balanceArticleHashtagsAsync(content, topic, onDone) {
    if (!content || typeof content !== 'string') return;
    const rawTags = (content.match(/#([a-zA-Z0-9_฀-๿]+)/g) || []).map((t) => t.replace(/^#/, '').trim());
    if (rawTags.length === 0) return;

    fetch('/api/content/balance-hashtags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: topic || '', content: content }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.content && typeof onDone === 'function') {
          onDone(data.content, data.english_keywords || []);
        }
      })
      .catch((e) => console.warn('balanceArticleHashtagsAsync error:', e));
  }

  function addPostsToVideoQueue(postsArray, autoOpenTab = true) {
    if (!Array.isArray(postsArray) || postsArray.length === 0) return;

    let firstAddedId = null;
    postsArray.forEach((p, idx) => {
      const topic = (p.topic || 'บทความ AI').trim();
      let content = (p.content || p.caption || '').trim();
      content = balanceArticleHashtagsSync(content, topic);
      const imageUrl = p.image_url || '';
      const imagePrompt = p.image_prompt || topic;
      const tone = (p.tone || '').trim();

      const id = `vq-${Date.now()}-${Math.floor(Math.random() * 10000)}-${idx}`;
      if (!firstAddedId) firstAddedId = id;

      state.queue.unshift({
        id,
        topic,
        content,
        image_url: imageUrl,
        image_prompt: imagePrompt,
        tone: tone,
        status: 'pending', // 'pending' | 'ready'
        createdAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      });
    });

    saveQueueToStorage();
    renderVideoQueueList();

    if (firstAddedId) {
      selectVideoQueueItem(firstAddedId, false);
    }

    if (autoOpenTab && typeof window.switchTab === 'function') {
      window.switchTab('video');
    }
  }

  function selectVideoQueueItem(queueId, autoBuild = false) {
    const item = state.queue.find((q) => q.id === queueId);
    if (!item) return;

    state.activeQueueId = item.id;
    state.topic = item.topic;
    state.articleContent = balanceArticleHashtagsSync(item.content || '', state.topic);
    item.content = state.articleContent;
    saveQueueToStorage();

    const topicInput = document.getElementById('vdoTopicInput');
    const contentInput = document.getElementById('vdoArticleContentInput');
    if (topicInput) topicInput.value = state.topic;
    if (contentInput) contentInput.value = state.articleContent;
    syncStockKeywordInput(true);

    // Asynchronously refine with server translation if needed
    balanceArticleHashtagsAsync(state.articleContent, state.topic, (refined) => {
      if (state.activeQueueId === item.id && refined !== state.articleContent) {
        state.articleContent = refined;
        item.content = refined;
        if (contentInput) contentInput.value = refined;
        saveQueueToStorage();
      }
    });

    const rawTone = (item.tone || '').toLowerCase();
    if (rawTone.includes('สยอง') || rawTone.includes('ผี') || rawTone.includes('หลอน') || rawTone.includes('horror')) {
      state.voiceTone = 'horror';
    } else if (rawTone.includes('ตลก') || rawTone.includes('ฮา') || rawTone.includes('กวน') || rawTone.includes('มีม') || rawTone.includes('comedy')) {
      state.voiceTone = 'comedy';
    } else if (rawTone.includes('ผู้เชี่ยวชาญ') || rawTone.includes('วิชาการ') || rawTone.includes('authority') || rawTone.includes('น่าเชื่อถือ')) {
      state.voiceTone = 'articulate'; // โทนผู้เชี่ยวชาญ / วิชาการ ให้ความรู้ ชัดเจน น่าเชื่อถือ
    } else if (rawTone.includes('story') || rawTone.includes('เล่าเรื่อง') || rawTone.includes('นิทาน')) {
      state.voiceTone = 'storyteller'; // โทนเล่าเรื่องให้ความรู้
    } else if (rawTone.includes('เป็นกันเอง') || rawTone.includes('สดใส') || rawTone.includes('friendly') || rawTone.includes('ใกล้ชิด')) {
      state.voiceTone = 'friendly';
    } else if (rawTone.includes('สุขุม') || rawTone.includes('สารคดี') || rawTone.includes('calm')) {
      state.voiceTone = 'calm';
    } else if (rawTone.includes('เร็ว') || rawTone.includes('reels') || rawTone.includes('tiktok') || rawTone.includes('fast') || rawTone.includes('ป้ายยา')) {
      state.voiceTone = 'fast_crisp';
    } else {
      // Default: เล่าเรื่องให้ความรู้ สาระเน้นๆ กระชับ ฉะฉาน
      state.voiceTone = 'fast_crisp';
    }

    // กฎเหล็ก: ถ้าไม่ได้เลือกโหมดสยองขวัญ ต้องไม่มีทางใช้ horror-ghost-story เด็ดขาด!
    if (state.voiceTone !== 'horror') {
      if (state.resolvedStyleId === 'horror-ghost-story') {
        state.resolvedStyleId = 'slide-zoom';
      }
      if (state.templateMode === 'horror-ghost-story') {
        state.templateMode = 'random';
      }
    }

    const toneSelect = document.getElementById('vdoVoiceToneSelect');
    if (toneSelect && state.voiceTone) {
      toneSelect.value = state.voiceTone;
    }
    saveStudioSettings();

    // ล้างภาพ/วิดีโอสต็อกจากหัวข้อเก่าออกทันที เพื่อไม่ให้ภาพจากหัวข้อก่อนหน้า (เช่น แมว) ปนมาในหัวข้อใหม่ (เช่น ไดโนเสาร์)
    state.assets = state.assets.filter(
      (a) =>
        !String(a.id).startsWith('post-img-') &&
        !String(a.id).startsWith('ai-stock-') &&
        !String(a.id).startsWith('wikimedia-') &&
        !String(a.id).startsWith('pexels-') &&
        !String(a.id).startsWith('pixabay-')
    );

    if (item.image_url && item.image_url.trim()) {
      const assetId = `post-img-${item.id}`;
      state.assets.unshift({
        id: assetId,
        name: `ภาพปกโพสต์: ${item.topic.slice(0, 24)}`,
        type: 'image',
        url: item.image_url,
      });
    }
    syncMediaCache();
    renderAssetsList();

    // Extract initial scenes from article so preview updates immediately
    applyLocalArticleBreakdown(item.topic, item.content);
    renderVideoQueueList();

    if (autoBuild) {
      createFullAiVideoFromCurrentArticle();
    } else {
      rebuildVideoSpec();
      // Auto refine article into short video script in background
      refineArticleIntoShortScript(true);
      // Auto fetch stock images & videos matching this post's topic
      const autoStockCheck = document.getElementById('vdoAutoStockMediaCheck');
      if (!autoStockCheck || autoStockCheck.checked) {
        fetchCopyrightFreeMediaForArticle(true);
      }
    }
  }

  function removeVideoQueueItem(queueId, event) {
    if (event) event.stopPropagation();
    state.queue = state.queue.filter((q) => q.id !== queueId);
    if (state.activeQueueId === queueId) {
      state.activeQueueId = state.queue[0]?.id || null;
      if (state.activeQueueId) {
        selectVideoQueueItem(state.activeQueueId, false);
      }
    }
    saveQueueToStorage();
    renderVideoQueueList();
  }

  function clearVideoQueue() {
    if (!state.queue.length) return;
    if (!confirm('ต้องการล้างรายการในคิวสร้างวิดีโอทั้งหมดใช่หรือไม่?')) return;
    state.queue = [];
    state.activeQueueId = null;
    saveQueueToStorage();
    renderVideoQueueList();
    if (typeof window.showToast === 'function') {
      window.showToast('ล้างคิวสร้างวิดีโอเรียบร้อยแล้ว', '');
    }
  }

  function cleanSpokenSubtitles(text) {
    if (!text) return '';
    let cleaned = String(text);
    let prev = null;
    for (let i = 0; i < 5; i++) {
      if (prev === cleaned) break;
      prev = cleaned;
      cleaned = cleaned
        .replace(/^read the following.*?:\s*/i, '')
        .replace(/^จงอ่านออกเสียงข้อความต่อไปนี้.*?:\s*/i, '')
        .replace(/^อ่านออกเสียง.*?:\s*/i, '')
        .replace(/^นี่คือบทพูด.*?:\s*/i, '')
        .replace(/^target duration.*?:/i, '')
        .replace(/^(?:scene|ฉาก(?:ที่)?)\s*\d+\s*[:\-.]\s*/i, '')
        .replace(/^(?:subtitle|caption|บทพูด|บทพากย์)\s*[:\-.]\s*/i, '');
    }
    return cleaned
      .replace(/\[(?:ดนตรี|เสียง|bgm|sfx|sound|music|intro|outro).*?\]/gi, '')
      .replace(/\((?:ดนตรี|เสียง|bgm|sfx|sound|music|intro|outro).*?\)/gi, '')
      .replace(/\(NO\s*(?:ครับ|ค่ะ).*?\)/gi, '')
      .replace(/(?:นะ\s*)?(?:ครับ|ค่ะ)(?:\s*ผม)?/g, '')
      .replace(/(?:นะ|ล่ะ)?\s*คะ(?=[\s!?.,]|$)/g, '')
      .replace(/[#\*_`~]/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  const IDLE_REFINE_BTN_HTML = `<span></span> ให้ Google AI เกลาเป็นบทพูดคลิปสั้นทันที (TikTok/Reels)`;

  async function refineArticleIntoShortScript(silent = false) {
    if (state.isRefiningScript) {
      return null;
    }
    state.isRefiningScript = true;

    const topicInput = document.getElementById('vdoTopicInput');
    const contentInput = document.getElementById('vdoArticleContentInput');
    if (topicInput) state.topic = topicInput.value.trim() || state.topic;
    if (contentInput) state.articleContent = contentInput.value.trim() || state.articleContent;

    const btn = document.getElementById('btnVdoRefineScript');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="animate-spin inline-block"></span> กำลังเกลาเป็นบทพูดคลิปสั้น...`;
    }

    try {
      if (state.voiceTone !== 'horror') {
        if (state.resolvedStyleId === 'horror-ghost-story') {
          state.resolvedStyleId = 'slide-zoom';
        }
        if (state.templateMode === 'horror-ghost-story') {
          state.templateMode = 'random';
        }
      }

      const activeStyle =
        CONTENT_STYLE_PRESETS.find((s) => s.id === state.resolvedStyleId) ||
        CONTENT_STYLE_PRESETS[0];

      const res = await fetch('/api/video/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: state.topic,
          content: state.articleContent,
          style_name: activeStyle.name,
          scene_count: state.sceneCount || 5,
          target_duration: state.storyDuration || 20,
          language: state.language || 'th',
          mode: 'scenes',
          tone: state.voiceTone || 'fast_crisp',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.scenes) && data.scenes.length > 0) {
          const cleanLines = data.scenes
            .map((s) =>
              cleanSpokenSubtitles(String(s.subtitle || s.caption || ''))
                .replace(/\{(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}/g, '$1')
                .replace(/\s+/g, ' ')
                .trim()
            )
            .filter(Boolean);

          state.subtitlesText = cleanLines.join('\n');
          state.captionsText = state.subtitlesText;

          const capEl = document.getElementById('vdoCaptionsTextarea');
          const subEl = document.getElementById('vdoSubtitlesTextarea');
          if (capEl) capEl.value = state.captionsText;
          if (subEl) subEl.value = state.subtitlesText;
          rebuildVideoSpec();

          if (!silent && typeof window.showToast === 'function') {
            window.showToast(` Google AI เกลาบทความนี้เป็นบทพูดและซับไตเติลเรียบร้อย (${cleanLines.length} ประโยค)!`, '');
          }
          return data.scenes;
        }
      }
    } catch (e) {
      console.warn('Refine script error:', e);
    } finally {
      state.isRefiningScript = false;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = IDLE_REFINE_BTN_HTML;
      }
    }
    return null;
  }

  function applyLocalArticleBreakdown(topic, content) {
    const cleanTopic = (topic || 'สรุปบทความน่ารู้').replace(/[]/g, '').trim();
    const rawLines = (content || '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length >= 12 && !l.startsWith('#'));

    // ตัดคำเกริ่นเรียงความ เช่น สวัสดีครับเพื่อนๆ...
    const lines = rawLines.map((l) =>
      l.replace(/^(สวัสดีครับ|สวัสดีค่ะ|เพื่อนๆ\s*ชาวเพจ|วันนี้ผมมี|วันนี้เรามา).*?[!?,.]\s*/, '').trim()
    ).filter((l) => l.length >= 12);

    const targetCount = Math.max(3, Math.min(10, state.sceneCount || 5));
    const subtitles = [];

    subtitles.push(`รู้ไหมว่าความจริงของ ${cleanTopic.slice(0, 32)} คืออะไร มาดูกันเลย`);

    for (let i = 1; i < targetCount; i++) {
      const para = lines[i - 1] || lines[i % Math.max(1, lines.length)] || `จุดสำคัญที่ทำให้เห็นผลลัพธ์ชัดเจน`;
      const cleanPara = para.replace(/^[\-\*\•\d\.\)\s]+/, '').trim().slice(0, 75);
      if (i === targetCount - 1) {
        subtitles.push(`ถ้าชอบความรู้ดีๆ แบบนี้ อย่าลืมกดติดตามและแชร์เก็บไว้ดูนะ`);
      } else {
        subtitles.push(`${cleanPara}`);
      }
    }

    state.subtitlesText = subtitles.map(cleanSpokenSubtitles).join('\n');
    state.captionsText = state.subtitlesText;
    state.voiceScenes = [];
    state.continuousVoiceAsset = null;

    const capEl = document.getElementById('vdoCaptionsTextarea');
    const subEl = document.getElementById('vdoSubtitlesTextarea');
    if (capEl) capEl.value = state.captionsText;
    if (subEl) subEl.value = state.subtitlesText;
  }

  // ---------------------------------------------------------------------------
  // 6. STEP 1 & STEP 2: RESOLUTION & RANDOM TEMPLATE SELECTION
  // ---------------------------------------------------------------------------
  function selectResolution(resId) {
    const found = RESOLUTION_PRESETS.find((r) => r.id === resId);
    if (!found) return;
    state.selectedResolutionId = found.id;
    saveStudioSettings();
    renderResolutionCards();
    rebuildVideoSpec();
    if (typeof window.showToast === 'function') {
      window.showToast(`ตั้งค่าความละเอียดวิดีโอเป็น ${found.label} (${found.width}×${found.height})`, '');
    }
  }

  function selectTemplateMode(modeOrId) {
    state.templateMode = modeOrId;
    if (modeOrId === 'random') {
      pickRandomStylePreset(true);
      return;
    } else {
      state.resolvedStyleId = modeOrId;
    }
    saveStudioSettings();
    renderTemplateCards();
    rebuildVideoSpec();
    const chosen = CONTENT_STYLE_PRESETS.find((p) => p.id === state.resolvedStyleId);
    if (chosen && typeof window.showToast === 'function') {
      window.showToast(`${chosen.icon || ''} เปลี่ยนเทมเพลตการนำเสนอเป็น: ${chosen.name}`, '');
    }
  }

  function pickRandomStylePreset(notify = true) {
    // ไม่สุ่มเลือก horror-ghost-story อัตโนมัติ เพื่อไม่ให้คอนเทนต์ทั่วไปสุ่มไปโดนธีมผีหลอนๆ
    const pool = CONTENT_STYLE_PRESETS.filter((p) => p.id !== state.resolvedStyleId && p.id !== 'horror-ghost-story');
    const chosen = pool[Math.floor(Math.random() * pool.length)] || CONTENT_STYLE_PRESETS[0];
    state.templateMode = 'random';
    state.resolvedStyleId = chosen.id;
    saveStudioSettings();
    renderTemplateCards();
    rebuildVideoSpec();
    if (notify && typeof window.showToast === 'function') {
      window.showToast(` สุ่มได้เทมเพลต: ${chosen.name}`, '');
    }
    return chosen;
  }

  function selectTransitionMode(modeId) {
    state.transitionMode = modeId || 'random-dynamic';
    saveStudioSettings();
    renderTemplateCards();
    rebuildVideoSpec();
    // Jump playhead to the start of Scene 2 so the user immediately sees the transition effect in action!
    const secondClip = state.spec?.tracks?.[0]?.clips?.[1];
    if (secondClip && typeof secondClip.start === 'number') {
      state.currentTime = Math.max(0, secondClip.start - 0.05);
      state.isPlaying = true;
    }
    const found = MEDIA_TRANSITION_PRESETS.find((t) => t.id === state.transitionMode);
    if (found && typeof window.showToast === 'function') {
      window.showToast(`${found.icon} ตั้งค่าลูกเล่นตอนเปลี่ยนภาพ/วิดีโอเป็น: ${found.name}`, '');
    }
  }

  function setSlideIntervalMode(mode) {
    state.slideIntervalMode = mode === 'custom' ? 'custom' : 'default';
    saveStudioSettings();
    updateSlideIntervalUI();
    if (state.spec) {
      rebuildVideoSpec();
    }
    if (typeof window.showToast === 'function') {
      const msg = state.slideIntervalMode === 'custom'
        ? ` โหมดสไลด์: กำหนดเอง (${state.customSlideSeconds} วินาที/รูป)`
        : ' โหมดสไลด์: อัตโนมัติ (Default ~4.5 วินาที/รูป)';
      window.showToast(msg, '');
    }
  }

  function setCustomSlideInterval(sec) {
    const num = Math.max(1.5, Math.min(30, parseFloat(sec) || 5.0));
    state.customSlideSeconds = Math.round(num * 10) / 10;
    state.slideIntervalMode = 'custom';
    saveStudioSettings();
    updateSlideIntervalUI();
    if (state.spec) {
      rebuildVideoSpec();
    }
    if (typeof window.showToast === 'function') {
      window.showToast(` สลับภาพทุก ${state.customSlideSeconds} วินาที`, '');
    }
  }

  function updateSlideIntervalUI() {
    const btnDef = document.getElementById('btnSlideModeDefault');
    const btnCust = document.getElementById('btnSlideModeCustom');
    const wrapCust = document.getElementById('vdoCustomSlideSecondsWrap');
    const inputCust = document.getElementById('vdoCustomSlideSecInput');

    const isCustom = state.slideIntervalMode === 'custom';
    if (btnDef) {
      if (!isCustom) {
        btnDef.className = 'px-2.5 py-1 rounded-md text-xs font-bold transition-all bg-amber-500 text-slate-950 shadow-xs';
      } else {
        btnDef.className = 'px-2.5 py-1 rounded-md text-xs font-bold transition-all text-slate-600 hover:text-slate-900';
      }
    }
    if (btnCust) {
      if (isCustom) {
        btnCust.className = 'px-2.5 py-1 rounded-md text-xs font-bold transition-all bg-amber-500 text-slate-950 shadow-xs';
      } else {
        btnCust.className = 'px-2.5 py-1 rounded-md text-xs font-bold transition-all text-slate-600 hover:text-slate-900';
      }
    }
    if (wrapCust) {
      if (isCustom) wrapCust.classList.remove('hidden');
      else wrapCust.classList.add('hidden');
    }
    if (inputCust && state.customSlideSeconds) {
      inputCust.value = String(state.customSlideSeconds);
    }
  }

  // ---------------------------------------------------------------------------
  // 7. STEP 3: GOOGLE AI LIVE VOICE & PCM16-TO-WAV CONVERTER
  // ---------------------------------------------------------------------------
  function pcm16ToWavBlob(pcmBytes, sampleRate, numChannels) {
    const bytesPerSample = 2;
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = pcmBytes.length;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    function writeAscii(v, offset, str) {
      for (let i = 0; i < str.length; i++) {
        v.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeAscii(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeAscii(view, 8, 'WAVE');
    writeAscii(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeAscii(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    const outBytes = new Uint8Array(buffer, 44);
    outBytes.set(pcmBytes);

    return new Blob([buffer], { type: 'audio/wav' });
  }

  function decodeAudioDuration(blobUrl, fallbackSec) {
    return new Promise((resolve) => {
      const aud = new Audio();
      let resolved = false;
      const finish = (dur) => {
        if (resolved) return;
        resolved = true;
        resolve(Math.max(1.2, Math.round(dur * 100) / 100));
      };
      aud.onloadedmetadata = () => {
        if (aud.duration && isFinite(aud.duration) && aud.duration > 0) {
          finish(aud.duration);
        } else {
          finish(fallbackSec);
        }
      };
      aud.onerror = () => finish(fallbackSec);
      setTimeout(() => finish(fallbackSec), 3500);
      aud.src = blobUrl;
    });
  }

  function analyzePcm16SpeechEnvelope(pcmBytes, sampleRate) {
    const windowSec = 0.02; // 20ms windows
    const samplesPerWin = Math.max(1, Math.floor(sampleRate * windowSec));
    const totalSamples = Math.floor(pcmBytes.length / 2);
    const numWindows = Math.max(1, Math.ceil(totalSamples / samplesPerWin));
    const envelope = new Float32Array(numWindows);
    const view = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, pcmBytes.byteLength);

    let maxRms = 0;
    for (let w = 0; w < numWindows; w++) {
      const startSample = w * samplesPerWin;
      const endSample = Math.min(totalSamples, startSample + samplesPerWin);
      let sumSq = 0;
      const count = endSample - startSample;
      for (let s = startSample; s < endSample; s++) {
        const val = view.getInt16(s * 2, true) / 32768;
        sumSq += val * val;
      }
      const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
      envelope[w] = rms;
      if (rms > maxRms) maxRms = rms;
    }

    const threshold = Math.max(0.008, maxRms * 0.045);
    let firstActive = 0;
    let lastActive = numWindows - 1;
    for (let w = 0; w < numWindows; w++) {
      if (envelope[w] >= threshold) {
        firstActive = w;
        break;
      }
    }
    for (let w = numWindows - 1; w >= 0; w--) {
      if (envelope[w] >= threshold) {
        lastActive = w;
        break;
      }
    }

    const totalDur = totalSamples / sampleRate;
    const speechStartSec = Math.max(0, firstActive * windowSec - 0.03);
    const speechEndSec = Math.min(totalDur, (lastActive + 1) * windowSec + 0.05);

    return { envelope, windowSec, speechStartSec, speechEndSec };
  }

  function splitIntoSubtitlePhrases(rawTextOrLines) {
    const rawLines = Array.isArray(rawTextOrLines)
      ? rawTextOrLines
      : String(rawTextOrLines || '').split('\n');

    const result = [];
    for (const raw of rawLines) {
      let clean = String(raw || '')
        .replace(/\{(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}/g, '$1')
        .replace(/^read the following.*?:\s*/i, '')
        .replace(/\s*\/\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      clean = cleanSpokenSubtitles(clean);
      if (!clean) continue;

      if (clean.length <= 46) {
        result.push(clean);
      } else {
        // แบ่งประโยคยาวออกเป็นท่อนซับไตเติลที่อ่านง่าย (ประมาณ 24-44 ตัวอักษร) ตามช่องว่าง
        const tokens = clean.split(' ');
        if (tokens.length > 1) {
          let cur = '';
          for (const tk of tokens) {
            const candidate = cur ? `${cur} ${tk}` : tk;
            if (candidate.length > 42 && cur.length >= 14) {
              result.push(cur.trim());
              cur = tk;
            } else {
              cur = candidate;
            }
          }
          if (cur.trim()) result.push(cur.trim());
        } else {
          result.push(clean);
        }
      }
    }
    return result;
  }

  function computeSyncedSubtitleTimings(phrases, voiceAsset, totalDuration, baseCutDur) {
    const count = Math.max(1, phrases.length);
    if (!voiceAsset || !voiceAsset.durationSec) {
      return phrases.map((text, idx) => ({
        text,
        start: Math.round(idx * baseCutDur * 100) / 100,
        duration: Math.round(baseCutDur * 100) / 100,
      }));
    }

    // คำนวณน้ำหนักความยาวเสียงพูดของแต่ละท่อนซับไตเติล (ไม่นับวรรณยุกต์/สระบนล่างภาษาไทยที่ซ้อนกัน)
    const weights = phrases.map((p) => {
      const spokenChars = String(p || '')
        .replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '')
        .replace(/[^\u0E00-\u0E7Fa-zA-Z0-9]/g, '');
      return Math.max(2, spokenChars.length + 1.5);
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

    const speechStart = voiceAsset.speechStartSec ?? 0;
    const speechEnd = voiceAsset.speechEndSec ?? voiceAsset.durationSec;
    const activeSpan = Math.max(1.0, speechEnd - speechStart);

    const boundaries = new Array(count + 1);
    boundaries[0] = 0;
    boundaries[count] = totalDuration;

    let cumWeight = 0;
    const env = voiceAsset.envelope;
    const winSec = voiceAsset.windowSec || 0.02;

    for (let i = 1; i < count; i++) {
      cumWeight += weights[i - 1];
      const expectedSec = speechStart + activeSpan * (cumWeight / totalWeight);
      let snappedSec = expectedSec;

      // Snap จุดตัดซับไตเติลให้ตรงกับจังหวะเว้นหายใจจริง (Local minimum RMS energy) ในไฟล์เสียง
      if (env && env.length > 4) {
        const minAllowedSec = boundaries[i - 1] + 0.45;
        const maxAllowedSec = Math.min(speechEnd - (count - i) * 0.4, expectedSec + 0.36);
        const searchStartSec = Math.max(minAllowedSec, expectedSec - 0.36);

        if (maxAllowedSec > searchStartSec) {
          const startWin = Math.max(1, Math.floor(searchStartSec / winSec));
          const endWin = Math.min(env.length - 2, Math.ceil(maxAllowedSec / winSec));
          let bestWin = Math.round(expectedSec / winSec);
          let bestScore = Infinity;

          for (let w = startWin; w <= endWin; w++) {
            const localRms = (env[w - 1] + env[w] * 2 + env[w + 1]) / 4;
            const distPenalty = Math.abs(w * winSec - expectedSec) * 0.04;
            const score = localRms + distPenalty;
            if (score < bestScore) {
              bestScore = score;
              bestWin = w;
            }
          }
          snappedSec = bestWin * winSec;
        }
      }

      boundaries[i] = Math.max(boundaries[i - 1] + 0.4, Math.round(snappedSec * 100) / 100);
    }

    return phrases.map((text, idx) => {
      const start = boundaries[idx];
      const end = Math.max(start + 0.4, boundaries[idx + 1]);
      return {
        text,
        start: Math.round(start * 100) / 100,
        duration: Math.round((end - start) * 100) / 100,
      };
    });
  }

  async function synthesizeVoiceLine(text, voiceName) {
    const rawNoTags = String(text || '').replace(/\{(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}/g, '$1');
    const cleanSpokenText = cleanSpokenSubtitles(rawNoTags);

    const res = await fetch('/api/video/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanSpokenText,
        voice_name: voiceName || state.voiceName || 'th-TH-NiwatNeural',
        tone_style: state.voiceTone || 'fast_crisp',
        emotion: state.voiceEmotion || 'natural',
        speed_rate: state.voiceSpeed || '1.15x',
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || `TTS HTTP ${res.status}`);
    }

    const data = await res.json();
    const binaryStr = atob(data.audio_base64);
    const rawBytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      rawBytes[i] = binaryStr.charCodeAt(i);
    }

    let blob;
    let estimatedDur;
    let speechMeta = null;
    if (data.is_pcm16) {
      let sampleRate = data.sample_rate || 24000;
      let pcmBytes = rawBytes;

      // หากบัฟเฟอร์เริ่มต้นด้วย RIFF...WAVE ให้ดึงเฉพาะ PCM16 จาก data chunk (ตัด header ซ้ำและตัด C2PA ท้ายไฟล์ออก)
      if (
        rawBytes.length > 44 &&
        rawBytes[0] === 0x52 && // 'R'
        rawBytes[1] === 0x49 && // 'I'
        rawBytes[2] === 0x46 && // 'F'
        rawBytes[3] === 0x46    // 'F'
      ) {
        const wavView = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
        let pos = 12;
        while (pos + 8 <= rawBytes.length) {
          const id0 = rawBytes[pos];
          const id1 = rawBytes[pos + 1];
          const id2 = rawBytes[pos + 2];
          const id3 = rawBytes[pos + 3];
          const chunkSize = wavView.getUint32(pos + 4, true);
          const dataStart = pos + 8;
          // 'fmt '
          if (id0 === 0x66 && id1 === 0x6d && id2 === 0x74 && id3 === 0x20 && chunkSize >= 16) {
            sampleRate = wavView.getUint32(dataStart + 4, true) || sampleRate;
          }
          // 'data'
          if (id0 === 0x64 && id1 === 0x61 && id2 === 0x74 && id3 === 0x61) {
            const end = Math.min(rawBytes.length, dataStart + chunkSize);
            pcmBytes = rawBytes.subarray(dataStart, end);
            break;
          }
          pos = dataStart + chunkSize + (chunkSize % 2);
        }
      }

      blob = pcm16ToWavBlob(pcmBytes, sampleRate, 1);
      estimatedDur = Math.max(1.0, Math.round((pcmBytes.length / (sampleRate * 2)) * 100) / 100);
      speechMeta = analyzePcm16SpeechEnvelope(pcmBytes, sampleRate);
    } else {
      blob = new Blob([rawBytes], { type: data.mime_type || 'audio/mpeg' });
      estimatedDur = Math.max(1.5, Math.round((cleanSpokenText.length / 11) * 10) / 10);
    }

    const url = URL.createObjectURL(blob);
    const exactDur = data.is_pcm16 ? estimatedDur : await decodeAudioDuration(url, estimatedDur);

    return {
      url,
      blob,
      durationSec: exactDur,
      speechStartSec: speechMeta ? speechMeta.speechStartSec : 0,
      speechEndSec: speechMeta ? speechMeta.speechEndSec : exactDur,
      envelope: speechMeta ? speechMeta.envelope : null,
      windowSec: speechMeta ? speechMeta.windowSec : 0.02,
      engine: data.engine || `Google AI Voice (${voiceName})`,
    };
  }

  async function previewSelectedGoogleVoice() {
    const btn = document.getElementById('btnVdoPreviewVoice');
    const audioPlayer = document.getElementById('vdoVoicePreviewAudio');
    const statusEl = document.getElementById('vdoVoiceStatusText');

    const lines = (state.subtitlesText || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const firstLine = lines[0] || '';
    const sampleLine =
      firstLine && firstLine.length <= 110 && !firstLine.includes('เพื่อนๆ')
        ? firstLine
        : `รู้ไหมว่าความจริงของ ${(state.topic || 'เรื่องนี้').replace(/["']/g, '').slice(0, 32)} คืออะไร มาดูกันเลย!`;

    const IDLE_VOICE_BTN_HTML = `<span></span> Preview AI Voice`;
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="animate-spin inline-block"></span> กำลังสังเคราะห์เสียง...`;
    }
    if (statusEl) {
      statusEl.innerText = `กำลังสร้างเสียงตัวอย่าง (${state.voiceName})...`;
    }

    try {
      const tts = await synthesizeVoiceLine(sampleLine, state.voiceName);
      if (audioPlayer) {
        audioPlayer.src = tts.url;
        audioPlayer.classList.remove('hidden');
        audioPlayer.play().catch(() => {});
      }
      if (statusEl) {
        statusEl.innerText = ` พร้อมเล่น (${tts.engine} • ${tts.durationSec}s)`;
      }
      if (typeof window.showToast === 'function') {
        window.showToast(`สร้างเสียงพากย์ตัวอย่าง (${state.voiceName}) สำเร็จ!`, '');
      }
    } catch (err) {
      console.error('Preview voice error:', err);
      if (statusEl) statusEl.innerText = ` ข้อผิดพลาด: ${err.message}`;
      if (typeof window.showToast === 'function') {
        window.showToast(`เกิดข้อผิดพลาดในการสร้างเสียง: ${err.message}`, '');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = IDLE_VOICE_BTN_HTML;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 8. FULL ONE-CLICK PIPELINE: SCRIPT + RANDOM TEMPLATE + GOOGLE AI LIVE VOICE
  // ---------------------------------------------------------------------------
  async function createFullAiVideoFromCurrentArticle() {
    if (state.isGeneratingScript || state.isSynthesizingVoice) return;

    const topicInput = document.getElementById('vdoTopicInput');
    const contentInput = document.getElementById('vdoArticleContentInput');
    if (topicInput) state.topic = topicInput.value.trim() || state.topic;
    if (contentInput) state.articleContent = contentInput.value.trim();
    reportBatchStage('media');

    // Auto-balance hashtags if not already 3 English + 2 Thai
    const balancedPipe = balanceArticleHashtagsSync(state.articleContent, state.topic);
    if (balancedPipe !== state.articleContent) {
      state.articleContent = balancedPipe;
      if (contentInput) contentInput.value = balancedPipe;
      if (state.activeQueueId) {
        const curQ = state.queue.find((q) => q.id === state.activeQueueId);
        if (curQ) { curQ.content = balancedPipe; saveQueueToStorage(); }
      }
    }

    // Auto-refresh copyright-free stock media when the topic has changed or no visual media is loaded
    const autoStockCheck = document.getElementById('vdoAutoStockMediaCheck');
    const hasVisualMedia = state.assets.some((a) => a.type === 'image' || a.type === 'video');
    if (
      (!autoStockCheck || autoStockCheck.checked) &&
      (state.lastStockMediaTopic !== state.topic || !hasVisualMedia)
    ) {
      await fetchCopyrightFreeMediaForArticle(true);
    }

    if (state.voiceTone !== 'horror') {
      if (state.resolvedStyleId === 'horror-ghost-story') {
        state.resolvedStyleId = 'slide-zoom';
      }
      if (state.templateMode === 'horror-ghost-story') {
        state.templateMode = 'random';
      }
    }

    // 1. If templateMode is 'random', roll a fresh random template
    if (state.templateMode === 'random') {
      pickRandomStylePreset(false);
    }

    const activeStyle =
      CONTENT_STYLE_PRESETS.find((s) => s.id === state.resolvedStyleId) ||
      CONTENT_STYLE_PRESETS[0];

    const mainBtn = document.getElementById('btnVdoGenerateFull');
    const statusBanner = document.getElementById('vdoBuildProgressBanner');
    const statusText = document.getElementById('vdoBuildProgressText');
    const progressBar = document.getElementById('vdoBuildProgressBar');

    const origBtnHtml = mainBtn ? mainBtn.innerHTML : '';
    if (mainBtn) {
      mainBtn.disabled = true;
      mainBtn.innerHTML = `<span class="animate-spin inline-block"></span> Building Video Script + Google AI Voice...`;
    }
    if (statusBanner) statusBanner.classList.remove('hidden');
    if (progressBar) progressBar.style.width = '12%';
    if (statusText) {
      statusText.innerText = `Step 1/3: Converting article into video scenes (${activeStyle.name})...`;
    }

    state.isGeneratingScript = true;
    reportBatchStage('script', `เทมเพลต ${activeStyle.name}`);

    try {
      // Step A: Generate Scenes from Article via Backend Gemini API
      const scriptRes = await fetch('/api/video/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: state.topic,
          content: state.articleContent,
          style_name: activeStyle.name,
          scene_count: state.sceneCount,
          target_duration: state.storyDuration || 20,
          language: state.language,
          mode: state.narrationMode,
          tone: state.voiceTone || 'fast_crisp',
        }),
      });

      if (scriptRes.ok) {
        const scriptData = await scriptRes.json();
        if (Array.isArray(scriptData.scenes) && scriptData.scenes.length > 0) {
          const rawSpokenLines = scriptData.scenes.map((s) => cleanSpokenSubtitles(String(s.subtitle || s.caption || '')));
          const cleanPhrases = splitIntoSubtitlePhrases(rawSpokenLines);
          state.subtitlesText = cleanPhrases.join('\n');
          state.captionsText = state.subtitlesText;

          const capEl = document.getElementById('vdoCaptionsTextarea');
          const subEl = document.getElementById('vdoSubtitlesTextarea');
          if (capEl) capEl.value = state.captionsText;
          if (subEl) subEl.value = state.subtitlesText;
        }
      }
    } catch (scriptErr) {
      console.warn('Script API fallback:', scriptErr);
      applyLocalArticleBreakdown(state.topic, state.articleContent);
    } finally {
      state.isGeneratingScript = false;
    }

    // Step B: Synthesize Google AI Live Voice (Continuous Single-Take or Scene-by-Scene)
    const subtitlePhrases = splitIntoSubtitlePhrases(state.subtitlesText || state.captionsText);
    if (subtitlePhrases.length > 0) {
      state.subtitlesText = subtitlePhrases.join('\n');
      state.captionsText = state.subtitlesText;
      const capEl = document.getElementById('vdoCaptionsTextarea');
      const subEl = document.getElementById('vdoSubtitlesTextarea');
      if (capEl) capEl.value = state.captionsText;
      if (subEl) subEl.value = state.subtitlesText;
    }

    state.voiceScenes = [];
    state.continuousVoiceAsset = null;

    if (state.enableAiVoice && subtitlePhrases.length > 0) {
      state.isSynthesizingVoice = true;
      reportBatchStage('voice', `เสียง ${state.voiceName}`);
      try {
        if (state.narrationMode === 'continuous') {
          // Single-Take continuous voiceover (พูดยาวต่อเนื่องทีเดียว และซิงค์ซับไตเติลตรงกับเสียงพูด 100%)
          const fullStory = subtitlePhrases.join(' ').replace(/\s+/g, ' ').trim();

          if (fullStory) {
            if (progressBar) progressBar.style.width = '45%';
            if (statusText) {
              statusText.innerText = `Step 2/3: Synthesizing Google AI Live Voice (พูดยาวทีเดียว: ${state.voiceName})...`;
            }

            const tts = await synthesizeVoiceLine(fullStory, state.voiceName);
            state.continuousVoiceAsset = {
              id: `ai-voice-continuous-${Date.now()}`,
              name: `Full Story Narration (${state.voiceName})`,
              type: 'audio',
              url: tts.url,
              duration: tts.durationSec,
              durationSec: tts.durationSec,
              speechStartSec: tts.speechStartSec,
              speechEndSec: tts.speechEndSec,
              envelope: tts.envelope,
              windowSec: tts.windowSec,
              voiceName: state.voiceName,
              text: fullStory,
              engine: tts.engine,
            };
            if (progressBar) progressBar.style.width = '88%';
          }
        } else {
          // Scene-by-scene narration mode
          for (let i = 0; i < subtitlePhrases.length; i++) {
            const spokenLine = subtitlePhrases[i];
            const pct = Math.round(20 + ((i + 1) / subtitlePhrases.length) * 70);
            if (progressBar) progressBar.style.width = `${pct}%`;
            if (statusText) {
              statusText.innerText = `Step 2/3: Synthesizing Google AI Live Voice (${state.voiceName}) Line ${i + 1}/${subtitlePhrases.length}...`;
            }

            const tts = await synthesizeVoiceLine(spokenLine, state.voiceName);
            const audioAsset = {
              id: `ai-voice-${Date.now()}-${i + 1}`,
              name: `Voice Line ${i + 1} (${state.voiceName})`,
              type: 'audio',
              url: tts.url,
              duration: tts.durationSec,
            };

            state.voiceScenes.push({
              asset: audioAsset,
              durationSec: tts.durationSec,
              voiceName: state.voiceName,
              text: spokenLine,
              engine: tts.engine,
            });
          }
        }
      } catch (voiceErr) {
        console.error('Voice synthesis error:', voiceErr);
        if (typeof window.showToast === 'function') {
          window.showToast(`Voiceover Notice: ${voiceErr.message}`, '');
        }
      } finally {
        state.isSynthesizingVoice = false;
      }
    }

    // Step C: Build VideoSpec, Sync Media Cache, and Play!
    reportBatchStage('assemble', `กำลังรวมภาพ เสียง และซับไตเติล`);
    if (progressBar) progressBar.style.width = '100%';
    if (statusText) {
      statusText.innerText = ` Video Built Successfully! (${activeStyle.name} • ${state.selectedResolutionId})`;
    }

    rebuildVideoSpec();
    state.currentTime = 0;
    state.isPlaying = true;

    // Mark active queue item as ready
    if (state.activeQueueId) {
      const qItem = state.queue.find((q) => q.id === state.activeQueueId);
      if (qItem) {
        qItem.status = 'ready';
        saveQueueToStorage();
        renderVideoQueueList();
      }
    }

    if (mainBtn) {
      mainBtn.disabled = false;
      mainBtn.innerHTML = origBtnHtml;
    }

    if (typeof window.showToast === 'function') {
      window.showToast(
        ` Video built (${state.selectedResolutionId}) + ${state.voiceName} AI Voiceover ready!`,
        ''
      );
    }

    setTimeout(() => {
      if (statusBanner) statusBanner.classList.add('hidden');
    }, 4000);
  }

  // ---------------------------------------------------------------------------
  // 9. AUTO VIDEO SPEC GENERATOR (Adapted from CodeVDO/src/engine/autoGenerator.ts)
  // ---------------------------------------------------------------------------
  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function rebuildVideoSpec() {
    const capEl = document.getElementById('vdoCaptionsTextarea');
    const subEl = document.getElementById('vdoSubtitlesTextarea');
    if (subEl) {
      state.subtitlesText = subEl.value;
      state.captionsText = subEl.value;
      if (capEl && capEl.value !== subEl.value) {
        capEl.value = subEl.value;
      }
    } else if (capEl) {
      state.captionsText = capEl.value;
      state.subtitlesText = capEl.value;
    }

    const style =
      CONTENT_STYLE_PRESETS.find((s) => s.id === state.resolvedStyleId) ||
      CONTENT_STYLE_PRESETS[0];

    const resPreset =
      RESOLUTION_PRESETS.find((r) => r.id === state.selectedResolutionId) ||
      RESOLUTION_PRESETS[0];

    const width = resPreset.width;
    const height = resPreset.height;
    const cx = Math.round(width / 2);
    const cy = Math.round(height / 2);

    const parsedSubtitles = splitIntoSubtitlePhrases(
      state.subtitlesText && state.subtitlesText.trim()
        ? state.subtitlesText
        : style.defaultSubtitles
    );

    const subtitles = parsedSubtitles.length > 0 ? parsedSubtitles : style.defaultSubtitles;

    const visualClips = [];
    const subtitleClips = [];
    const audioClips = [];
    const overlayClips = [];

    const visualAssets = state.assets.filter((a) => a.type === 'image' || a.type === 'video');
    const mediaPool = [...visualAssets];

    const allAssets = [...visualAssets];
    let currentTime = 0;
    const videoTrimOffsets = {};

    const isContinuous = state.narrationMode === 'continuous' && !!state.continuousVoiceAsset;
    let targetDuration = 0;
    const numScenes = Math.max(1, subtitles.length);

    if (isContinuous) {
      allAssets.push(state.continuousVoiceAsset);
      targetDuration = Math.max(2.5, Math.round((state.continuousVoiceAsset.durationSec + 0.15) * 100) / 100);
      audioClips.push({
        id: 'voice-continuous',
        name: `AI Voice (Continuous - ${state.continuousVoiceAsset.voiceName})`,
        type: 'audio',
        assetId: state.continuousVoiceAsset.id,
        src: state.continuousVoiceAsset.url,
        url: state.continuousVoiceAsset.url,
        voiceName: state.continuousVoiceAsset.voiceName,
        voiceText: state.continuousVoiceAsset.text,
        volume: 1,
        start: 0,
        duration: state.continuousVoiceAsset.durationSec,
        x: cx,
        y: cy,
      });
    }

    const baseCutDur = isContinuous
      ? Math.round((targetDuration / numScenes) * 100) / 100
      : (Number(state.cutDuration) || style.defaultCutDuration || 3.2);

    const syncedTimings = isContinuous
      ? computeSyncedSubtitleTimings(subtitles, state.continuousVoiceAsset, targetDuration, baseCutDur)
      : null;

    const layout = style.templateLayout || 'slide-zoom';
    const accentColor = style.accentColor || '#fde047';
    const secondaryColor = style.secondaryColor || '#6366f1';

    // Determine media framing mode based on template layout (18 templates)
    const frameMode =
      layout === 'podcast-audiogram'
        ? 'circle-disc'
        : layout === 'creator-kinetic-pop'
        ? 'bento-3d'
        : layout === 'polaroid-film-showcase'
        ? 'polaroid'
        : layout === 'infographic-timeline'
        ? 'infographic-window'
        : layout === 'tiktok-pop-sticker' ||
          layout === 'y2k-comic-speech' ||
          layout === 'ecommerce-wave-card' ||
          layout === 'orbital-3d-promo' ||
          layout === 'duotone-split-geometric'
        ? 'pop-card'
        : layout === 'minimal-video-player' || layout === 'youtube-social-watch'
        ? 'player-window'
        : layout === 'editorial-arch-lookbook'
        ? 'arch-window'
        : layout === 'synthwave-retro-grid'
        ? 'synthwave-window'
        : layout === 'bento-tilted-grid'
        ? 'bento-wall'
        : 'full';

    // Optional background neural particles
    overlayClips.push({
      id: 'bg-ambient-particles',
      name: 'Ambient Particles',
      type: 'particles',
      start: 0,
      duration: 999, // clamped below
      x: cx,
      y: cy,
      width,
      height,
      bars: layout === 'cyberpunk-tech-hud' || layout === 'synthwave-retro-grid' ? 46 : 30,
      speed: layout === 'creator-kinetic-pop' || layout === 'tiktok-pop-sticker' ? 1.3 : 0.9,
      accentColor,
      opacity: layout === 'editorial-arch-lookbook' || layout === 'minimal-video-player' ? 0.14 : 0.26,
    });

    const sceneTimingsList = [];
    const mediaPoolSummary = mediaPool.map((a) => ({
      id: a.id,
      type: a.type === 'video' ? 'video' : 'image',
      name: a.name,
    }));

    subtitles.forEach((subText, idx) => {
      let clipStart;
      let clipDur;

      if (isContinuous && syncedTimings && syncedTimings[idx]) {
        clipStart = syncedTimings[idx].start;
        clipDur = syncedTimings[idx].duration;
      } else {
        clipStart = Math.round(currentTime * 100) / 100;
        const voiceScene = state.voiceScenes[idx] || null;
        if (voiceScene && voiceScene.asset) {
          allAssets.push(voiceScene.asset);
        }

        clipDur = voiceScene
          ? Math.max(1.2, Math.round((voiceScene.durationSec + 0.08) * 100) / 100)
          : Math.max(1.5, Math.round(baseCutDur * 100) / 100);
      }

      sceneTimingsList.push({
        index: idx,
        start: clipStart,
        duration: clipDur,
        text: subText,
      });

      // Synchronized AI Voice Subtitle Clip (ตัวหนังสือบนจอคือซับไตเติลของเสียงพูด AI 100%)
      if (subText && subText.trim()) {
        const subYRatio =
          layout === 'breaking-news-hud' || layout === 'tiktok-pop-sticker'
            ? 0.79
            : layout === 'cinematic-letterbox'
            ? 0.81
            : layout === 'minimal-video-player' || layout === 'youtube-social-watch'
            ? 0.82
            : 0.78;

        const subBg =
          layout === 'breaking-news-hud'
            ? 'rgba(15, 23, 42, 0.94)'
            : layout === 'cyberpunk-tech-hud' || layout === 'synthwave-retro-grid'
            ? 'rgba(2, 6, 23, 0.92)'
            : layout === 'polaroid-film-showcase' || layout === 'editorial-arch-lookbook'
            ? 'rgba(28, 25, 23, 0.92)'
            : layout === 'cinematic-letterbox'
            ? 'rgba(5, 7, 14, 0.82)'
            : layout === 'y2k-comic-speech'
            ? 'rgba(17, 24, 39, 0.93)'
            : 'rgba(9, 13, 22, 0.88)';

        const subEnter =
          layout === 'creator-kinetic-pop' ||
          layout === 'tiktok-pop-sticker' ||
          layout === 'y2k-comic-speech' ||
          layout === 'bento-tilted-grid'
            ? 'scaleUp'
            : layout === 'cyberpunk-tech-hud' || layout === 'synthwave-retro-grid'
            ? 'glitch'
            : layout === 'breaking-news-hud' ||
              layout === 'infographic-timeline' ||
              layout === 'minimal-video-player' ||
              layout === 'ecommerce-wave-card'
            ? 'slideUp'
            : 'fade';

        subtitleClips.push({
          id: `sub-${idx + 1}`,
          name: `AI Subtitle ${idx + 1}`,
          type: 'subtitle',
          text: subText.trim(),
          start: clipStart,
          duration: Math.max(0.35, Math.round((clipDur - 0.02) * 100) / 100),
          x: cx,
          y: Math.round(height * subYRatio),
          fontSize: width >= 1600 ? 42 : 44,
          fontWeight: 800,
          color: style.captionStyle?.color || accentColor,
          textStrokeColor: '#000000',
          textStrokeWidth: 10,
          background: subBg,
          borderColor: accentColor,
          borderWidth: layout === 'cinematic-letterbox' ? 1 : 2.5,
          borderRadius: layout === 'cyberpunk-tech-hud' ? 8 : 22,
          padding: 20,
          enter: subEnter,
          exit: 'fade',
          transitionDuration: 0.14,
        });
      }

      // Google AI Voice Audio Clip (Scene-by-scene mode)
      if (!isContinuous) {
        const voiceScene = state.voiceScenes[idx] || null;
        if (voiceScene && voiceScene.asset) {
          audioClips.push({
            id: `voice-${idx + 1}`,
            name: `AI Voice #${idx + 1} (${voiceScene.voiceName})`,
            type: 'audio',
            assetId: voiceScene.asset.id,
            src: voiceScene.asset.url,
            url: voiceScene.asset.url,
            voiceName: voiceScene.voiceName,
            voiceText: voiceScene.text,
            volume: 1,
            start: clipStart,
            duration: voiceScene.durationSec,
            x: cx,
            y: cy,
          });
        }
      }

      currentTime = Math.round((clipStart + clipDur) * 100) / 100;
    });

    const totalDuration = isContinuous
      ? targetDuration
      : Math.max(2, Math.round(currentTime * 10) / 10);
    overlayClips[0].duration = totalDuration;

    // Generate Visual Clips independently based on slide pacing (Slide Interval Mode)
    let slideIntervals = [];
    if (state.slideIntervalMode === 'custom') {
      const customSec = Math.max(1.5, Math.min(30, Number(state.customSlideSeconds) || 5.0));
      let t = 0;
      while (t < totalDuration - 0.2) {
        const remaining = totalDuration - t;
        if (remaining <= customSec * 1.35) {
          slideIntervals.push(Math.round(remaining * 100) / 100);
          break;
        } else {
          slideIntervals.push(customSec);
          t += customSec;
        }
      }
    } else {
      // Default: Comfortable ~4.5s pace evenly distributed across totalDuration
      const targetPace = 4.5;
      const numSlides = Math.max(1, Math.round(totalDuration / targetPace));
      const evenDur = Math.round((totalDuration / numSlides) * 100) / 100;
      let accumulated = 0;
      for (let sIdx = 0; sIdx < numSlides; sIdx++) {
        const dur = sIdx === numSlides - 1
          ? Math.max(1.0, Math.round((totalDuration - accumulated) * 100) / 100)
          : evenDur;
        slideIntervals.push(dur);
        accumulated += dur;
      }
    }
    if (slideIntervals.length === 0) {
      slideIntervals = [totalDuration];
    }

    let currentSlideTime = 0;
    const totalVisualSlides = slideIntervals.length;

    slideIntervals.forEach((clipDur, sIdx) => {
      const clipStart = Math.round(currentSlideTime * 100) / 100;
      const isDynamicRandom = state.transitionMode === 'random-dynamic' || state.transitionMode === 'random' || state.transitionMode === 'random-cycle';

      const zoom = isDynamicRandom || state.templateMode === 'random'
        ? ZOOM_PRESETS[Math.floor(Math.random() * ZOOM_PRESETS.length)]
        : ZOOM_PRESETS[sIdx % ZOOM_PRESETS.length];

      let resolvedTransition = 'none';
      if (sIdx > 0) {
        if (isDynamicRandom) {
          // True random transition per slide (สุ่มเปลี่ยนเรื่อยๆ อาจสุ่มซ้ำอันเดิมได้ตามหลักสุ่มจริง)
          resolvedTransition = ALL_TRANSITIONS[Math.floor(Math.random() * ALL_TRANSITIONS.length)];
        } else if (state.transitionMode && state.transitionMode !== 'auto') {
          resolvedTransition = state.transitionMode;
        } else {
          resolvedTransition = style.defaultTransition || ALL_TRANSITIONS[Math.floor(Math.random() * ALL_TRANSITIONS.length)];
        }
      }

      // Visual Media Cut OR Ambient Scene Backdrop
      if (mediaPool.length > 0) {
        const chosenAsset = mediaPool[sIdx % mediaPool.length];
        const prevAsset = sIdx > 0 ? mediaPool[(sIdx - 1) % mediaPool.length] : null;
        const prevTrim = videoTrimOffsets[chosenAsset.id] || 0;
        videoTrimOffsets[chosenAsset.id] = Math.round((prevTrim + clipDur) * 100) / 100;

        visualClips.push({
          id: `media-cut-${sIdx + 1}`,
          name: `${chosenAsset.name} (Slide ${sIdx + 1})`,
          type: chosenAsset.type === 'video' ? 'video' : 'image',
          assetId: chosenAsset.id,
          prevAssetId: prevAsset ? prevAsset.id : null,
          prevAssetType: prevAsset ? (prevAsset.type === 'video' ? 'video' : 'image') : null,
          mediaPoolList: mediaPoolSummary,
          mediaTransition: resolvedTransition,
          mediaTransitionDuration: sIdx > 0 ? 0.52 : 0,
          frameMode,
          templateLayout: layout,
          sceneIndex: sIdx + 1,
          totalScenes: totalVisualSlides,
          accentColor,
          secondaryColor,
          start: clipStart,
          duration: clipDur,
          x: cx,
          y: cy,
          width,
          height,
          trimStart: chosenAsset.type === 'video' ? prevTrim : 0,
          objectFit: 'cover',
          zoomEffect: frameMode === 'full' ? zoom : 'none',
          enter: 'none',
          transitionDuration: 0,
        });
      } else {
        const variant = UI_VARIANTS[sIdx % UI_VARIANTS.length];
        visualClips.push({
          id: `ui-card-${sIdx + 1}`,
          name: `Backdrop Slide #${sIdx + 1}`,
          type: 'ui-card',
          uiVariant: variant,
          mediaTransition: resolvedTransition,
          mediaTransitionDuration: sIdx > 0 ? 0.52 : 0,
          frameMode,
          templateLayout: layout,
          accentColor,
          secondaryColor,
          sceneIndex: sIdx + 1,
          totalScenes: totalVisualSlides,
          start: clipStart,
          duration: clipDur,
          x: cx,
          y: cy,
          width: Math.round(width * 0.9),
          height: Math.round(height * 0.78),
          borderRadius: 28,
          zoomEffect: frameMode === 'full' ? zoom : 'none',
          enter: 'none',
          transitionDuration: 0,
        });
      }

      currentSlideTime += clipDur;
    });

    // Template-Specific Dynamic Presentation Graphics Layer (HUD, Radial Spectrum, Lower-Thirds, Step Timeline, Film Strip, etc.)
    overlayClips.push({
      id: 'template-presentation-graphics',
      name: ` ${style.name} Graphics`,
      type: 'template-graphics',
      layout,
      accentColor,
      secondaryColor,
      topic: state.topic || style.name,
      totalDuration,
      totalScenes: totalVisualSlides,
      sceneTimings: sceneTimingsList,
      start: 0,
      duration: totalDuration,
      x: cx,
      y: cy,
      width,
      height,
    });


    // Bottom Beat Spectrum Waveform (for templates that don't replace bottom zone with ticker/cinema bar)
    if (layout !== 'breaking-news-hud' && layout !== 'cinematic-letterbox') {
      overlayClips.push({
        id: 'auto-waveform',
        name: 'AI Voice Spectrum',
        type: 'waveform',
        start: 0,
        duration: totalDuration,
        x: cx,
        y: Math.round(height * 0.94),
        width: Math.round(width * 0.62),
        height: 64,
        bars: 28,
        speed: 1.5,
        accentColor,
        opacity: 0.82,
      });
    }

    const tracks = [
      { id: 'track-visuals', name: ' Visual Cuts', clips: visualClips },
      { id: 'track-overlays', name: ' FX & Waveform', clips: overlayClips },
      ...(subtitleClips.length > 0
        ? [{ id: 'track-subtitles', name: ' AI Voice Subtitles', clips: subtitleClips }]
        : []),
      ...(audioClips.length > 0
        ? [{ id: 'track-voice', name: ` Google AI Voice (${state.voiceName})`, clips: audioClips }]
        : []),
    ];

    state.spec = {
      meta: {
        title: state.topic || style.name,
        width,
        height,
        fps: state.fps || 30,
        duration: totalDuration,
        background: style.background,
      },
      assets: allAssets,
      tracks,
    };

    syncMediaCache();
    updateCanvasDimensions();
    renderTimelineTracks();
    renderCurrentFrame();
  }

  // ---------------------------------------------------------------------------
  // 10. HTML5 CANVAS 2D RENDERER (Ported from CodeVDO/src/engine/renderer.ts)
  // ---------------------------------------------------------------------------
  function applyEasing(t, easing) {
    const clamped = Math.max(0, Math.min(1, t));
    switch (easing) {
      case 'linear':
        return clamped;
      case 'easeIn':
        return clamped * clamped * clamped;
      case 'easeOut':
        return 1 - Math.pow(1 - clamped, 3);
      case 'easeInOut':
        return clamped < 0.5
          ? 4 * clamped * clamped * clamped
          : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
      case 'spring': {
        const c4 = (2 * Math.PI) / 3;
        return clamped === 0
          ? 0
          : clamped === 1
          ? 1
          : Math.pow(2, -10 * clamped) * Math.sin((clamped * 10 - 0.75) * c4) + 1;
      }
      default:
        return 1 - Math.pow(1 - clamped, 3);
    }
  }

  function computeClipTransform(clip, localTime) {
    let x = clip.x;
    let y = clip.y;
    let scale = clip.scale ?? 1;
    let rotation = clip.rotation ?? 0;
    let opacity = clip.opacity ?? 1;
    let width = clip.width;
    let height = clip.height;
    let textProgress = 1;
    let glitchOffset = 0;

    if (clip.zoomEffect && clip.zoomEffect !== 'none') {
      const progress = applyEasing(localTime / Math.max(0.1, clip.duration), 'easeInOut');
      switch (clip.zoomEffect) {
        case 'zoomIn':
          scale *= 1 + 0.24 * progress;
          break;
        case 'zoomOut':
          scale *= 1.24 - 0.24 * progress;
          break;
        case 'panLeft':
          scale *= 1.18;
          x += (0.5 - progress) * 110;
          break;
        case 'panRight':
          scale *= 1.18;
          x += (progress - 0.5) * 110;
          break;
        case 'panUp':
          scale *= 1.18;
          y += (0.5 - progress) * 130;
          break;
        case 'kenBurns':
          scale *= 1.04 + 0.2 * progress;
          x += (0.5 - progress) * 60;
          y += (0.5 - progress) * 45;
          break;
      }
    }

    const transDur = Math.min(clip.transitionDuration ?? 0.3, clip.duration * 0.45);
    if (clip.enter && clip.enter !== 'none' && transDur > 0 && localTime < transDur) {
      const rawP = localTime / transDur;
      const p = applyEasing(rawP, clip.enter === 'scaleUp' ? 'spring' : 'easeOut');
      const inv = 1 - p;

      switch (clip.enter) {
        case 'fade':
          opacity *= p;
          break;
        case 'slideUp':
          opacity *= p;
          y += inv * 65;
          break;
        case 'slideDown':
          opacity *= p;
          y -= inv * 65;
          break;
        case 'scaleUp':
          opacity *= Math.min(1, rawP * 2.5);
          scale *= 0.48 + 0.52 * p;
          break;
        case 'glitch':
          opacity *= Math.min(1, rawP * 2.5);
          glitchOffset = Math.sin(localTime * 90) * inv * 16;
          break;
      }
    }

    const timeRemaining = clip.duration - localTime;
    if (clip.exit && clip.exit !== 'none' && transDur > 0 && timeRemaining < transDur) {
      const rawP = Math.max(0, timeRemaining / transDur);
      const p = applyEasing(rawP, 'easeIn');
      opacity *= p;
    }

    return {
      x,
      y,
      scale,
      rotation,
      opacity: Math.max(0, Math.min(1, opacity)),
      width,
      height,
      textProgress,
      glitchOffset,
    };
  }

  function fillStyleFromColorString(ctx, colorStr, x, y, w, h, fallback) {
    if (!colorStr) return fallback || '#0f172a';
    if (colorStr.startsWith('linear-gradient')) {
      const colors = colorStr.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g);
      if (colors && colors.length >= 2) {
        const grad = ctx.createLinearGradient(x, y, x + w, y + h);
        colors.forEach((c, idx) => {
          grad.addColorStop(idx / (colors.length - 1), c);
        });
        return grad;
      }
    }
    return colorStr;
  }

  function parseColoredSegments(line) {
    const segments = [];
    const regex = /\{(#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ text: line.slice(lastIndex, match.index) });
      }
      segments.push({ color: match[1], text: match[2] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) {
      segments.push({ text: line.slice(lastIndex) });
    }
    return segments.length > 0 ? segments : [{ text: line }];
  }

  function drawTextClip(ctx, clip, textProgress, maxWrapWidth) {
    const rawText = (clip.text ?? '').replace(/\\n/g, '\n');
    const fontSize = clip.fontSize ?? 60;
    const fontWeight = clip.fontWeight ?? 900;
    const fontFamily = getStudioFontFamily();
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'middle';

    // Wrap lines if needed
    const rawLines = rawText.split('\n');
    const lines = [];
    const wrapLimit = maxWrapWidth || 960;

    rawLines.forEach((rLine) => {
      const plain = rLine.replace(/\{(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}/g, '$1');
      if (ctx.measureText(plain).width <= wrapLimit || rLine.includes('{')) {
        lines.push(rLine);
      } else {
        const words = rLine.split(' ');
        if (words.length > 1) {
          let cur = '';
          words.forEach((w) => {
            const test = cur ? `${cur} ${w}` : w;
            if (ctx.measureText(test).width > wrapLimit && cur) {
              lines.push(cur);
              cur = w;
            } else {
              cur = test;
            }
          });
          if (cur) lines.push(cur);
        } else {
          const mid = Math.ceil(rLine.length / 2);
          lines.push(rLine.slice(0, mid), rLine.slice(mid));
        }
      }
    });

    const lineHeight = fontSize * 1.28;
    const parsedLines = lines.map((line) => {
      const segs = parseColoredSegments(line);
      const totalW = segs.reduce((acc, s) => acc + ctx.measureText(s.text).width, 0);
      return { segs, totalW };
    });

    const maxLineW = Math.max(40, ...parsedLines.map((l) => l.totalW));
    const padX = clip.padding !== undefined ? clip.padding * 1.4 : clip.background ? 30 : 14;
    const padY = clip.padding !== undefined ? clip.padding : clip.background ? 18 : 10;
    const boxW = clip.width ?? maxLineW + padX * 2;
    const boxH = clip.height ?? lines.length * lineHeight + padY * 2;

    if (clip.background) {
      ctx.save();
      ctx.fillStyle = fillStyleFromColorString(
        ctx,
        clip.background,
        -boxW / 2,
        -boxH / 2,
        boxW,
        boxH,
        '#0f172a'
      );
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, clip.borderRadius ?? 18);
      ctx.fill();

      if (clip.borderColor) {
        ctx.strokeStyle = clip.borderColor;
        ctx.lineWidth = clip.borderWidth ?? 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    const defaultColor = clip.color || '#ffffff';
    const strokeColor = clip.textStrokeColor;
    const strokeWidth =
      clip.textStrokeWidth ?? (strokeColor ? Math.max(8, Math.round(fontSize * 0.2)) : 0);

    const startY = -((lines.length - 1) * lineHeight) / 2;

    parsedLines.forEach(({ segs, totalW }, lineIdx) => {
      const y = startY + lineIdx * lineHeight;
      let startX = -totalW / 2;
      ctx.textAlign = 'left';

      if (strokeColor && strokeWidth > 0) {
        let cursorX = startX;
        ctx.save();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.miterLimit = 2;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;

        for (const seg of segs) {
          ctx.strokeText(seg.text, cursorX, y);
          cursorX += ctx.measureText(seg.text).width;
        }
        ctx.restore();
      }

      let cursorX = startX;
      for (const seg of segs) {
        ctx.fillStyle = seg.color || defaultColor;
        ctx.fillText(seg.text, cursorX, y);
        cursorX += ctx.measureText(seg.text).width;
      }
    });
  }

  function getTemplateFrameBox(frameMode, w, h) {
    if (frameMode === 'circle-disc') {
      const r = Math.round(Math.min(w, h) * 0.235);
      return { cx: 0, cy: -Math.round(h * 0.11), fw: r * 2, fh: r * 2, r, isCircle: true };
    }
    if (frameMode === 'bento-3d') {
      const fw = Math.round(w * 0.84);
      const fh = Math.round(h * 0.46);
      return { cx: 0, cy: -Math.round(h * 0.07), fw, fh, borderRadius: 34, isCircle: false };
    }
    if (frameMode === 'polaroid') {
      const fw = Math.round(w * 0.76);
      const fh = Math.round(h * 0.44);
      return { cx: 0, cy: -Math.round(h * 0.08), fw, fh, borderRadius: 8, isCircle: false, isPolaroid: true };
    }
    if (frameMode === 'infographic-window') {
      const fw = Math.round(w * 0.86);
      const fh = Math.round(h * 0.43);
      return { cx: 0, cy: -Math.round(h * 0.02), fw, fh, borderRadius: 26, isCircle: false };
    }
    if (frameMode === 'pop-card') {
      const fw = Math.round(w * 0.74);
      const fh = Math.round(h * 0.45);
      return { cx: 0, cy: -Math.round(h * 0.065), fw, fh, borderRadius: 34, isCircle: false, isPopCard: true };
    }
    if (frameMode === 'player-window') {
      const fw = Math.round(w * 0.80);
      const fh = Math.round(h * 0.40);
      return { cx: 0, cy: -Math.round(h * 0.085), fw, fh, borderRadius: 18, isCircle: false, isPlayerWindow: true };
    }
    if (frameMode === 'arch-window') {
      const fw = Math.round(w * 0.70);
      const fh = Math.round(h * 0.47);
      return { cx: 0, cy: -Math.round(h * 0.06), fw, fh, borderRadius: 16, isCircle: false, isArch: true };
    }
    if (frameMode === 'synthwave-window') {
      const fw = Math.round(w * 0.82);
      const fh = Math.round(h * 0.42);
      return { cx: 0, cy: -Math.round(h * 0.08), fw, fh, borderRadius: 20, isCircle: false, isSynthwave: true };
    }
    if (frameMode === 'bento-wall') {
      const fw = Math.round(w * 0.72);
      const fh = Math.round(h * 0.44);
      return { cx: 0, cy: -Math.round(h * 0.065), fw, fh, borderRadius: 28, isCircle: false, isBentoWall: true };
    }
    return { cx: 0, cy: 0, fw: w, fh: h, borderRadius: 0, isCircle: false, isFull: true };
  }

  function _traceFramePath(ctx, fBox, halfW, halfH, w, h) {
    ctx.beginPath();
    if (fBox.isCircle) {
      ctx.arc(fBox.cx, fBox.cy, fBox.r, 0, Math.PI * 2);
    } else if (fBox.isArch) {
      // Tall Architectural Arch Window (Semicircle top arch + flat bottom with soft corners)
      const x = fBox.cx - fBox.fw / 2;
      const y = fBox.cy - fBox.fh / 2;
      const archR = fBox.fw / 2;
      const botR = 16;
      ctx.moveTo(x, y + archR);
      ctx.arc(fBox.cx, y + archR, archR, Math.PI, 0, false);
      ctx.lineTo(x + fBox.fw, y + fBox.fh - botR);
      ctx.quadraticCurveTo(x + fBox.fw, y + fBox.fh, x + fBox.fw - botR, y + fBox.fh);
      ctx.lineTo(x + botR, y + fBox.fh);
      ctx.quadraticCurveTo(x, y + fBox.fh, x, y + fBox.fh - botR);
      ctx.closePath();
    } else if (!fBox.isFull) {
      ctx.roundRect(
        fBox.cx - fBox.fw / 2,
        fBox.cy - fBox.fh / 2,
        fBox.fw,
        fBox.fh,
        fBox.borderRadius || 24
      );
    } else {
      ctx.rect(-halfW, -halfH, w, h);
    }
  }

  function drawUiCardClip(ctx, clip, localTime, w, h) {
    const halfW = w / 2;
    const halfH = h / 2;
    const fBox = getTemplateFrameBox(clip.frameMode || 'full', w, h);

    ctx.save();
    _traceFramePath(ctx, fBox, halfW, halfH, w, h);
    ctx.clip();

    // Clean Ambient Gradient Backdrop
    const bgGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.5, '#1e1b4b');
    bgGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-halfW, -halfH, w, h);

    const glow = ctx.createRadialGradient(fBox.cx, fBox.cy, 20, fBox.cx, fBox.cy, Math.max(w, h) * 0.55);
    glow.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
    glow.addColorStop(0.6, 'rgba(56, 189, 248, 0.10)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-halfW, -halfH, w, h);

    ctx.restore();
  }

  function drawParticlesClip(ctx, clip, localTime, w, h) {
    const count = clip.bars ?? 34;
    const speed = clip.speed ?? 1;
    const accent = clip.accentColor || '#6366f1';
    const halfW = w / 2;
    const halfH = h / 2;

    const pts = [];
    for (let i = 0; i < count; i++) {
      const seed1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      const seed2 = Math.cos(i * 45.164 + 12.345) * 23421.6312;
      const fx = seed1 - Math.floor(seed1);
      const fy = seed2 - Math.floor(seed2);

      const px = (((fx * w + localTime * 36 * speed * (i % 2 === 0 ? 1 : -0.7)) % w) + w) % w - halfW;
      const py = (((fy * h - localTime * 26 * speed * (0.5 + (i % 5) * 0.2)) % h) + h) % h - halfH;
      const r = 2 + (i % 4) * 1.3;
      pts.push({ x: px, y: py, r });
    }

    ctx.fillStyle = accent;
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function getActiveVoiceAmplitude(timeSec, speed = 1.5) {
    const cAsset = state.continuousVoiceAsset;
    if (cAsset && Array.isArray(cAsset.envelope) && cAsset.envelope.length > 0 && cAsset.windowSec > 0) {
      const idx = Math.min(cAsset.envelope.length - 1, Math.max(0, Math.floor(timeSec / cAsset.windowSec)));
      let peak = 0;
      for (const v of cAsset.envelope) if (v > peak) peak = v;
      if (peak > 0.001) {
        return Math.max(0.12, Math.min(1, (cAsset.envelope[idx] / peak) * 1.15));
      }
    }
    const w1 = Math.sin(timeSec * 8.5 * speed);
    const w2 = Math.cos(timeSec * 5.7 * speed);
    return Math.max(0.18, Math.min(1, 0.52 + 0.28 * w1 + 0.2 * w2));
  }

  function drawWaveformClip(ctx, clip, timeSec, w, h) {
    const bars = clip.bars ?? 28;
    const speed = clip.speed ?? 1.5;
    const halfW = w / 2;
    const gap = 5;
    const barWidth = Math.max(3, (w - gap * (bars - 1)) / bars);
    const baseVoice = getActiveVoiceAmplitude(timeSec, speed);

    ctx.fillStyle = clip.accentColor || '#fde047';
    for (let i = 0; i < bars; i++) {
      const norm = i / bars;
      const centerWeight = 1 - Math.abs(norm - 0.5) * 1.4;
      const wave1 = Math.sin(timeSec * 8 * speed + i * 0.45);
      const wave2 = Math.cos(timeSec * 5.3 * speed - i * 0.7);
      const amp = Math.max(
        0.12,
        Math.min(1, baseVoice * (0.55 + 0.25 * wave1 + 0.2 * wave2) * Math.max(0.25, centerWeight))
      );
      const barH = amp * h;
      const x = -halfW + i * (barWidth + gap);
      ctx.beginPath();
      ctx.roundRect(x, -barH / 2, barWidth, barH, barWidth / 2);
      ctx.fill();
    }
  }

  function drawMediaWithFit(ctx, elem, srcW, srcH, dstX, dstY, dstW, dstH, fit) {
    if (!srcW || !srcH) {
      ctx.drawImage(elem, dstX, dstY, dstW, dstH);
      return;
    }
    const srcRatio = srcW / srcH;
    const dstRatio = dstW / dstH;
    let drawW = dstW;
    let drawH = dstH;

    if (fit !== 'contain') {
      if (srcRatio > dstRatio) {
        drawH = dstH;
        drawW = dstH * srcRatio;
      } else {
        drawW = dstW;
        drawH = dstW / srcRatio;
      }
    } else {
      if (srcRatio > dstRatio) {
        drawW = dstW;
        drawH = dstW / srcRatio;
      } else {
        drawH = dstH;
        drawW = dstH * srcRatio;
      }
    }
    const offsetX = dstX + (dstW - drawW) / 2;
    const offsetY = dstY + (dstH - drawH) / 2;
    ctx.drawImage(elem, offsetX, offsetY, drawW, drawH);
  }

  function _resolveMediaSourceById(key, type, w, h, mediaCache) {
    if (!key || !mediaCache) return null;
    if (type === 'image' && mediaCache.images.has(key)) {
      const img = mediaCache.images.get(key);
      if (img && img.complete && img.naturalWidth > 0) {
        return { elem: img, sw: img.naturalWidth, sh: img.naturalHeight };
      }
    } else if (type === 'video' && mediaCache.videos.has(key)) {
      const vid = mediaCache.videos.get(key);
      if (vid) {
        const vw = vid.videoWidth || w;
        const vh = vid.videoHeight || h;
        if (vid.readyState >= 2 && !vid.seeking && vid.videoWidth > 0) {
          try {
            if (!vid._frameCacheCanvas) {
              vid._frameCacheCanvas = document.createElement('canvas');
            }
            if (vid._frameCacheCanvas.width !== vw || vid._frameCacheCanvas.height !== vh) {
              vid._frameCacheCanvas.width = vw;
              vid._frameCacheCanvas.height = vh;
            }
            const cacheCtx = vid._frameCacheCanvas.getContext('2d');
            if (cacheCtx) {
              cacheCtx.drawImage(vid, 0, 0, vw, vh);
              vid._hasCachedFrame = true;
            }
          } catch (_) {}
          return { elem: vid, sw: vw, sh: vh };
        }
        if (vid._hasCachedFrame && vid._frameCacheCanvas) {
          return {
            elem: vid._frameCacheCanvas,
            sw: vid._frameCacheCanvas.width || vw,
            sh: vid._frameCacheCanvas.height || vh,
          };
        }
        if (vid.videoWidth > 0) {
          return { elem: vid, sw: vw, sh: vh };
        }
      }
    }
    return null;
  }

  function _resolveMediaSourceElement(clip, w, h, mediaCache) {
    return _resolveMediaSourceById(clip.assetId || clip.src || '', clip.type, w, h, mediaCache);
  }

  function _drawMediaInViewport(ctx, mediaObj, fBox, fit, zoomScale = 1, offsetX = 0, offsetY = 0) {
    ctx.save();
    ctx.translate(fBox.cx + offsetX, fBox.cy + offsetY);
    if (zoomScale !== 1) {
      ctx.scale(zoomScale, zoomScale);
    }
    ctx.translate(-fBox.cx, -fBox.cy);

    if (mediaObj && mediaObj.elem) {
      drawMediaWithFit(
        ctx,
        mediaObj.elem,
        mediaObj.sw,
        mediaObj.sh,
        fBox.cx - fBox.fw / 2,
        fBox.cy - fBox.fh / 2,
        fBox.fw,
        fBox.fh,
        fit || 'cover'
      );
    } else {
      const bgGrad = ctx.createLinearGradient(0, fBox.cy - fBox.fh / 2, 0, fBox.cy + fBox.fh / 2);
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(0.5, '#1e1b4b');
      bgGrad.addColorStop(1, '#020617');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(fBox.cx - fBox.fw / 2, fBox.cy - fBox.fh / 2, fBox.fw, fBox.fh);
    }
    ctx.restore();
  }

  function _drawTemplateCustomBackdrop(ctx, layout, fBox, clip, localTime, w, h, resolved, mediaCache) {
    const halfW = w / 2;
    const halfH = h / 2;
    const sceneIdx = clip.sceneIndex || 1;
    const accent = clip.accentColor || '#f43f5e';
    const secondary = clip.secondaryColor || '#38bdf8';

    if (layout === 'tiktok-pop-sticker') {
      // Bold Color-Block Background (Electric Blue + Deep Black + Hot Red/Pink geometric panels - Image 1)
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-halfW, -halfH, w, h);

      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.moveTo(0, -halfH);
      ctx.lineTo(halfW, -halfH);
      ctx.lineTo(halfW, halfH * 0.25);
      ctx.lineTo(-halfW * 0.15, halfH * 0.05);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(-halfW, halfH * 0.22);
      ctx.lineTo(halfW, -halfH * 0.05);
      ctx.lineTo(halfW, halfH);
      ctx.lineTo(-halfW, halfH);
      ctx.closePath();
      ctx.fill();

      // White sticker border backing around pop card
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2 - 12, fBox.cy - fBox.fh / 2 - 12, fBox.fw + 24, fBox.fh + 24, (fBox.borderRadius || 32) + 6);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (layout === 'minimal-video-player') {
      // Vibrant Studio Crimson Red Backdrop + Crisp Floating White Player Window (Image 2)
      const redGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
      redGrad.addColorStop(0, '#ef4444');
      redGrad.addColorStop(0.55, '#dc2626');
      redGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = redGrad;
      ctx.fillRect(-halfW, -halfH, w, h);

      // Floating White Media Player Container (extends below fBox for transport controls)
      const padX = Math.round(w * 0.032);
      const padTop = Math.round(w * 0.032);
      const padBot = Math.round(h * 0.125);
      const winX = fBox.cx - fBox.fw / 2 - padX;
      const winY = fBox.cy - fBox.fh / 2 - padTop;
      const winW = fBox.fw + padX * 2;
      const winH = fBox.fh + padTop + padBot;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(winX, winY, winW, winH, 28);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (layout === 'youtube-social-watch') {
      // Dark-Mode Social Watch Page Card (Image 3)
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-halfW, -halfH, w, h);

      const padX = Math.round(w * 0.035);
      const padTop = Math.round(h * 0.075);
      const padBot = Math.round(h * 0.145);
      const winX = fBox.cx - fBox.fw / 2 - padX;
      const winY = fBox.cy - fBox.fh / 2 - padTop;
      const winW = fBox.fw + padX * 2;
      const winH = fBox.fh + padTop + padBot;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = 36;
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(winX, winY, winW, winH, 26);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (layout === 'editorial-arch-lookbook') {
      // Warm Luxury Cream/Beige Editorial Paper Backdrop (Image 4 Top-Right)
      const creamGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      creamGrad.addColorStop(0, '#f7f3e9');
      creamGrad.addColorStop(0.6, '#ede5d2');
      creamGrad.addColorStop(1, '#dfd3b8');
      ctx.fillStyle = creamGrad;
      ctx.fillRect(-halfW, -halfH, w, h);

      // Soft warm shadow & white arch mat behind Arch Window
      ctx.save();
      ctx.shadowColor = 'rgba(120, 53, 15, 0.25)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#faf8f5';
      _traceFramePath(ctx, fBox, halfW, halfH, w, h);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (layout === 'duotone-split-geometric') {
      // 50/50 Split Duo-Tone Pastel Pink & Electric Royal Blue (Image 4 Middle-Left)
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(-halfW, -halfH, halfW, h);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, -halfH, halfW, h);

      // Subtle contrasting geometric circles in background corners
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(-halfW * 0.72, -halfH * 0.74, Math.round(w * 0.12), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(halfW * 0.75, halfH * 0.72, Math.round(w * 0.14), 0, Math.PI * 2);
      ctx.fill();

      // Crisp white frame backing
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2 - 10, fBox.cy - fBox.fh / 2 - 10, fBox.fw + 20, fBox.fh + 20, (fBox.borderRadius || 32) + 4);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (layout === 'y2k-comic-speech') {
      // Pastel Lilac/Pink Pop Grid + Neo-Brutalist Comic Offset Shadow (Image 4 Middle-Right)
      const y2kGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
      y2kGrad.addColorStop(0, '#f3e8ff');
      y2kGrad.addColorStop(0.5, '#fae8ff');
      y2kGrad.addColorStop(1, '#fce7f3');
      ctx.fillStyle = y2kGrad;
      ctx.fillRect(-halfW, -halfH, w, h);

      // Subtle Y2K notebook grid lines
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.12)';
      ctx.lineWidth = 2;
      const step = Math.round(w * 0.08);
      for (let gx = -halfW; gx < halfW; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, -halfH);
        ctx.lineTo(gx, halfH);
        ctx.stroke();
      }
      for (let gy = -halfH; gy < halfH; gy += step) {
        ctx.beginPath();
        ctx.moveTo(-halfW, gy);
        ctx.lineTo(halfW, gy);
        ctx.stroke();
      }

      // Solid black comic pop-art offset shadow + white frame
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2 + 14, fBox.cy - fBox.fh / 2 + 14, fBox.fw + 8, fBox.fh + 8, fBox.borderRadius || 34);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2 - 8, fBox.cy - fBox.fh / 2 - 8, fBox.fw + 16, fBox.fh + 16, fBox.borderRadius || 34);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (layout === 'synthwave-retro-grid') {
      // 80s Retro Synthwave Sunset & 3D Perspective Neon Floor Grid (Image 4 Bottom-Left)
      const skyGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      skyGrad.addColorStop(0, '#070312');
      skyGrad.addColorStop(0.48, '#2b0948');
      skyGrad.addColorStop(0.55, '#701a75');
      skyGrad.addColorStop(0.56, '#090418');
      skyGrad.addColorStop(1, '#030108');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-halfW, -halfH, w, h);

      const horizonY = Math.round(h * 0.05);
      // Glowing Segmented Neon Sun
      const sunR = Math.round(w * 0.34);
      const sunY = horizonY - Math.round(sunR * 0.25);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, sunY, sunR, 0, Math.PI * 2);
      ctx.clip();
      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sunGrad.addColorStop(0, '#fde047');
      sunGrad.addColorStop(0.45, '#f97316');
      sunGrad.addColorStop(1, '#ec4899');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(-sunR, sunY - sunR, sunR * 2, sunR * 2);
      // Cut horizontal retro stripes out of lower sun
      ctx.fillStyle = '#24073d';
      for (let s = 0; s < 6; s++) {
        const sy = sunY + s * (sunR * 0.14);
        ctx.fillRect(-sunR, sy, sunR * 2, 4 + s * 2.5);
      }
      ctx.restore();

      // 3D Perspective Wireframe Floor Grid below horizonY
      ctx.save();
      ctx.beginPath();
      ctx.rect(-halfW, horizonY, w, halfH - horizonY);
      ctx.clip();
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.55)';
      ctx.lineWidth = 2;
      // Converging perspective rays from (0, horizonY)
      for (let r = -10; r <= 10; r++) {
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(r * (w * 0.18), halfH);
        ctx.stroke();
      }
      // Scrolling horizontal perspective lines
      const gridPhase = (localTime * 0.65) % 1;
      for (let i = 0; i < 10; i++) {
        const norm = (i + gridPhase) / 10;
        const py = horizonY + Math.pow(norm, 2.1) * (halfH - horizonY);
        ctx.strokeStyle = `rgba(6, 182, 212, ${0.2 + norm * 0.65})`;
        ctx.beginPath();
        ctx.moveTo(-halfW, py);
        ctx.lineTo(halfW, py);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (layout === 'bento-tilted-grid') {
      // Tilted Diagonal Multi-Card Bento Wall (Image 5)
      ctx.fillStyle = '#121318';
      ctx.fillRect(-halfW, -halfH, w, h);

      const pool = Array.isArray(clip.mediaPoolList) ? clip.mediaPoolList : [];
      ctx.save();
      ctx.rotate((-8 * Math.PI) / 180);
      const cardW = Math.round(w * 0.46);
      const cardH = Math.round(h * 0.28);
      const gap = 22;
      for (let gx = -1; gx <= 1; gx++) {
        for (let gy = -2; gy <= 2; gy++) {
          if (gx === 0 && gy === 0) continue; // Center is our hero card
          const bx = gx * (cardW + gap);
          const by = gy * (cardH + gap) + Math.sin(localTime * 0.8 + gx) * 10;
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = '#27272a';
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(bx - cardW / 2, by - cardH / 2, cardW, cardH, 22);
          ctx.fill();
          ctx.stroke();
          ctx.clip();

          if (pool.length > 0) {
            const pItem = pool[Math.abs(gx * 3 + gy + sceneIdx) % pool.length];
            const pMedia = _resolveMediaSourceById(pItem.id, pItem.type, cardW, cardH, mediaCache) || resolved;
            if (pMedia && pMedia.elem) {
              drawMediaWithFit(ctx, pMedia.elem, pMedia.sw, pMedia.sh, bx - cardW / 2, by - cardH / 2, cardW, cardH, 'cover');
            }
          }
          // Mini timecode pill on surrounding Bento card
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.beginPath();
          ctx.roundRect(bx + cardW / 2 - 78, by + cardH / 2 - 36, 64, 24, 12);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 13px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`00:0${(( Math.abs(gx + gy) + 4) % 9) + 1}`, bx + cardW / 2 - 46, by + cardH / 2 - 24);
          ctx.restore();
        }
      }
      ctx.restore();

      // White showcase frame behind central hero Bento card
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 16;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2 - 10, fBox.cy - fBox.fh / 2 - 10, fBox.fw + 20, fBox.fh + 20, (fBox.borderRadius || 28) + 6);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (layout === 'ecommerce-wave-card') {
      // Smooth Organic Pastel Coral/Pink Waves over Deep Charcoal + White Showcase Card (Image 4 Top-Middle)
      ctx.fillStyle = '#0f1015';
      ctx.fillRect(-halfW, -halfH, w, h);

      const waveShift = Math.sin(localTime * 1.1) * 28;
      // Top-left & Bottom-right Pastel Coral Waves
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.moveTo(-halfW, -halfH);
      ctx.lineTo(halfW * 0.65, -halfH);
      ctx.bezierCurveTo(
        halfW * 0.25,
        -halfH * 0.2 + waveShift,
        -halfW * 0.4,
        -halfH * 0.1 - waveShift,
        -halfW,
        halfH * 0.45
      );
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(halfW, halfH);
      ctx.lineTo(-halfW * 0.55, halfH);
      ctx.bezierCurveTo(
        -halfW * 0.1,
        halfH * 0.25 - waveShift,
        halfW * 0.35,
        halfH * 0.15 + waveShift,
        halfW,
        -halfH * 0.35
      );
      ctx.closePath();
      ctx.fill();

      // Clean white vertical card container around fBox (extends below for size/step pills)
      const padSide = Math.round(w * 0.035);
      const padTop = Math.round(w * 0.035);
      const padBot = Math.round(h * 0.095);
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 38;
      ctx.shadowOffsetY = 16;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(
        fBox.cx - fBox.fw / 2 - padSide,
        fBox.cy - fBox.fh / 2 - padTop,
        fBox.fw + padSide * 2,
        fBox.fh + padTop + padBot,
        36
      );
      ctx.fill();
      ctx.restore();
      return;
    }

    if (layout === 'orbital-3d-promo') {
      // Deep Space Dark Backdrop + Back-Half of 3D Orbital Rings behind the media frame (Image 4 Bottom-Right)
      const spaceGrad = ctx.createRadialGradient(0, fBox.cy, 20, 0, 0, Math.max(w, h) * 0.75);
      spaceGrad.addColorStop(0, '#1e1b4b');
      spaceGrad.addColorStop(0.55, '#090d16');
      spaceGrad.addColorStop(1, '#02040a');
      ctx.fillStyle = spaceGrad;
      ctx.fillRect(-halfW, -halfH, w, h);

      // Draw back-arcs (PI to 2*PI) of two tilted 3D orbital rings behind the card
      const rx = Math.round(w * 0.46);
      const ry = Math.round(h * 0.09);
      [
        { tilt: -0.38, color: accent },
        { tilt: 0.42, color: secondary },
      ].forEach((orb) => {
        ctx.save();
        ctx.translate(fBox.cx, fBox.cy);
        ctx.rotate(orb.tilt);
        ctx.strokeStyle = orb.color;
        ctx.lineWidth = 6;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Default blurred ambient backdrop for other framed templates
    if (resolved) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      const ambScale = 1.15 + Math.sin(localTime * 0.6) * 0.04;
      ctx.scale(ambScale, ambScale);
      drawMediaWithFit(ctx, resolved.elem, resolved.sw, resolved.sh, -halfW, -halfH, w, h, 'cover');
      ctx.restore();
    }
    const darkOverlay = ctx.createLinearGradient(0, -halfH, 0, halfH);
    darkOverlay.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
    darkOverlay.addColorStop(0.5, 'rgba(15, 23, 42, 0.68)');
    darkOverlay.addColorStop(1, 'rgba(2, 6, 23, 0.90)');
    ctx.fillStyle = darkOverlay;
    ctx.fillRect(-halfW, -halfH, w, h);
  }

  function drawMediaClip(ctx, clip, localTime, w, h, spec, mediaCache) {
    const halfW = w / 2;
    const halfH = h / 2;
    const frameMode = clip.frameMode || 'full';
    const layout = clip.templateLayout || 'slide-zoom';
    const fBox = getTemplateFrameBox(frameMode, w, h);
    const resolved = _resolveMediaSourceElement(clip, w, h, mediaCache);
    const thaiFont = getStudioFontFamily();

    ctx.save();
    ctx.beginPath();
    ctx.rect(-halfW, -halfH, w, h);
    ctx.clip();

    // 1. If template uses a framed window, draw its custom themed backdrop first
    if (!fBox.isFull) {
      _drawTemplateCustomBackdrop(ctx, layout, fBox, clip, localTime, w, h, resolved, mediaCache);
    }

    // 2. Draw Polaroid paper card or frame drop shadow
    const sceneIdx = clip.sceneIndex || 1;
    const tiltRad = fBox.isPolaroid
      ? (((sceneIdx % 2 === 0 ? 2.2 : -2.2) + Math.sin(localTime * 1.3) * 0.6) * Math.PI) / 180
      : layout === 'bento-tilted-grid'
      ? ((-2.5 + Math.sin(localTime * 1.1) * 0.5) * Math.PI) / 180
      : 0;

    ctx.save();
    if (tiltRad !== 0) {
      ctx.translate(fBox.cx, fBox.cy);
      ctx.rotate(tiltRad);
      ctx.translate(-fBox.cx, -fBox.cy);
    }

    if (fBox.isPolaroid) {
      const padSide = Math.round(w * 0.032);
      const padBottom = Math.round(h * 0.055);
      const cardX = fBox.cx - fBox.fw / 2 - padSide;
      const cardY = fBox.cy - fBox.fh / 2 - padSide;
      const cardW = fBox.fw + padSide * 2;
      const cardH = fBox.fh + padSide + padBottom;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#fafaf9';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 12);
      ctx.fill();
      ctx.restore();

      // Top masking tape graphic on Polaroid
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.78)';
      ctx.translate(fBox.cx, cardY - 4);
      ctx.rotate(-0.04);
      ctx.fillRect(-Math.round(w * 0.11), -12, Math.round(w * 0.22), 26);
      ctx.restore();

      // Polaroid bottom handwritten-style stamp
      ctx.save();
      ctx.fillStyle = '#334155';
      ctx.font = `700 ${Math.max(18, Math.round(w * 0.022))}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.fillText(
        ` SCENE 0${sceneIdx} / 0${clip.totalScenes || 5}  •  AI STORYBOARD`,
        fBox.cx,
        fBox.cy + fBox.fh / 2 + Math.round(padBottom * 0.58)
      );
      ctx.restore();
    } else if (!fBox.isFull && layout !== 'y2k-comic-speech' && layout !== 'editorial-arch-lookbook') {
      // Soft drop shadow behind framed viewport
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#0f172a';
      _traceFramePath(ctx, fBox, halfW, halfH, w, h);
      ctx.fill();
      ctx.restore();
    }

    // 3. Clip to active media viewport and render Media + Scene Transition Effects
    ctx.save();
    _traceFramePath(ctx, fBox, halfW, halfH, w, h);
    ctx.clip();

    const innerZoom = !fBox.isFull
      ? 1.02 + Math.min(0.14, (localTime / Math.max(1, clip.duration || 3)) * 0.12)
      : 1;

    const transType = clip.mediaTransition || 'none';
    const transDur = clip.mediaTransitionDuration ?? 0.52;
    const isTransitioning = sceneIdx > 1 && transType !== 'none' && transDur > 0 && localTime < transDur;

    if (isTransitioning) {
      const rawP = Math.max(0, Math.min(1, localTime / transDur));
      const p = applyEasing(rawP, 'easeOut');
      const prevResolved = clip.prevAssetId
        ? _resolveMediaSourceById(clip.prevAssetId, clip.prevAssetType, w, h, mediaCache) || resolved
        : resolved;
      const accent = clip.accentColor || '#fde047';
      const secondary = clip.secondaryColor || '#38bdf8';

      if (transType === 'whip-slide') {
        const dir = sceneIdx % 2 === 0 ? 1 : -1;
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom, -dir * fBox.fw * p, 0);
        _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom, dir * fBox.fw * (1 - p), 0);
        // Glowing whip-pan seam streak
        const seamX = fBox.cx + dir * fBox.fw * (0.5 - p);
        ctx.fillStyle = accent;
        ctx.fillRect(seamX - 6, fBox.cy - fBox.fh / 2, 12, fBox.fh);
      } else if (transType === 'circle-iris') {
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom, 0, 0);
        const maxR = Math.hypot(fBox.fw, fBox.fh) * 0.65;
        const curR = Math.max(6, maxR * p);
        ctx.save();
        ctx.beginPath();
        ctx.arc(fBox.cx, fBox.cy, curR, 0, Math.PI * 2);
        ctx.clip();
        _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom * (1.15 - 0.15 * p), 0, 0);
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(3, (1 - rawP * 0.5) * 10);
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(fBox.cx, fBox.cy, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (transType === 'diagonal-wipe') {
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom, 0, 0);
        const x0 = fBox.cx - fBox.fw / 2;
        const y0 = fBox.cy - fBox.fh / 2;
        const slant = fBox.fw * 0.38;
        const edgeX = x0 - slant + (fBox.fw + slant * 2) * p;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x0 - slant, y0);
        ctx.lineTo(edgeX + slant, y0);
        ctx.lineTo(edgeX - slant, y0 + fBox.fh);
        ctx.lineTo(x0 - slant, y0 + fBox.fh);
        ctx.closePath();
        ctx.clip();
        _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom, 0, 0);
        ctx.restore();

        // Neon diagonal slash line
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 8;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(edgeX + slant, y0);
        ctx.lineTo(edgeX - slant, y0 + fBox.fh);
        ctx.stroke();
        ctx.restore();
      } else if (transType === 'card-flip-3d') {
        // Soft dimmed background so edges during 3D card flip are never black
        ctx.save();
        ctx.globalAlpha = 0.35;
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom * 1.08, 0, 0);
        ctx.restore();

        const flipScaleX = Math.max(0.04, Math.abs(Math.cos(rawP * Math.PI)));
        const activeMedia = rawP < 0.5 ? prevResolved : resolved;
        ctx.save();
        ctx.translate(fBox.cx, fBox.cy);
        ctx.scale(flipScaleX, 1 - Math.sin(rawP * Math.PI) * 0.08);
        ctx.translate(-fBox.cx, -fBox.cy);
        _drawMediaInViewport(ctx, activeMedia, fBox, clip.objectFit, innerZoom, 0, 0);
        // Specular shine sweep across flipping card
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - flipScaleX) * 0.55})`;
        ctx.fillRect(fBox.cx - fBox.fw / 2, fBox.cy - fBox.fh / 2, fBox.fw, fBox.fh);
        ctx.restore();
      } else if (transType === 'flash-pop') {
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom, 0, 0);
        const sp = applyEasing(rawP, 'spring');
        ctx.save();
        ctx.globalAlpha = Math.min(1, rawP * 2.8);
        _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom * (0.82 + 0.18 * sp), 0, 0);
        ctx.restore();
        // Camera shutter white/accent flash
        const flashAlpha = Math.pow(1 - rawP, 2.2) * 0.85;
        if (flashAlpha > 0.01) {
          ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
          ctx.fillRect(fBox.cx - fBox.fw / 2, fBox.cy - fBox.fh / 2, fBox.fw, fBox.fh);
        }
      } else if (transType === 'shutter-slices') {
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom, 0, 0);
        const numSlices = 5;
        const sliceH = fBox.fh / numSlices;
        const x0 = fBox.cx - fBox.fw / 2;
        const y0 = fBox.cy - fBox.fh / 2;
        for (let s = 0; s < numSlices; s++) {
          const sp = applyEasing(Math.max(0, Math.min(1, (rawP - s * 0.07) / 0.72)), 'easeOut');
          if (sp <= 0) continue;
          const dir = s % 2 === 0 ? 1 : -1;
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, y0 + s * sliceH, fBox.fw, sliceH + 1);
          ctx.clip();
          _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom, dir * fBox.fw * (1 - sp), 0);
          ctx.restore();
        }
      } else if (transType === 'glitch-cut') {
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom, 0, 0);
        const bands = 6;
        const bandH = fBox.fh / bands;
        const x0 = fBox.cx - fBox.fw / 2;
        const y0 = fBox.cy - fBox.fh / 2;
        for (let b = 0; b < bands; b++) {
          const jitter = Math.sin(rawP * 32 + b * 2.3) * (1 - p) * 68;
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, y0 + b * bandH, fBox.fw, bandH + 1);
          ctx.clip();
          _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom * (1 + (1 - p) * 0.08), jitter, 0);
          ctx.fillStyle = b % 2 === 0 ? accent : secondary;
          ctx.globalAlpha = (1 - p) * 0.45;
          ctx.fillRect(x0 + jitter, y0 + b * bandH, fBox.fw, 4);
          ctx.restore();
        }
      } else {
        // 'cross-zoom' default smooth overlap zoom
        _drawMediaInViewport(ctx, prevResolved, fBox, clip.objectFit, innerZoom * (1 + p * 0.16), 0, 0);
        ctx.save();
        ctx.globalAlpha = p;
        _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom * (1.26 - 0.26 * p), 0, 0);
        ctx.restore();
      }
    } else {
      _drawMediaInViewport(ctx, resolved, fBox, clip.objectFit, innerZoom, 0, 0);
    }

    ctx.restore();
    ctx.restore();

    // 4. Subtle bottom vignette so subtitles always pop clearly
    const vig = ctx.createLinearGradient(0, -halfH, 0, halfH);
    vig.addColorStop(0, fBox.isFull ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.06)');
    vig.addColorStop(0.58, 'rgba(0,0,0,0.05)');
    vig.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = vig;
    ctx.fillRect(-halfW, -halfH, w, h);

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 10B. TEMPLATE PRESENTATION GRAPHICS ENGINE (8 Distinct Visual Styles)
  // ---------------------------------------------------------------------------
  function _formatTimecodeMMSS(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function drawTemplateGraphicsClip(ctx, clip, timeSec, w, h) {
    const halfW = w / 2;
    const halfH = h / 2;
    const layout = clip.layout || 'slide-zoom';
    const accent = clip.accentColor || '#fde047';
    const secondary = clip.secondaryColor || '#6366f1';
    const totalDur = Math.max(1, clip.totalDuration || 15);
    const totalProg = Math.max(0, Math.min(1, timeSec / totalDur));
    const timings = Array.isArray(clip.sceneTimings) ? clip.sceneTimings : [];
    const totalScenes = Math.max(1, clip.totalScenes || timings.length || 5);

    let activeIdx = 0;
    let sceneProg = 0;
    for (let i = 0; i < timings.length; i++) {
      const t = timings[i];
      if (timeSec >= t.start && timeSec <= t.start + t.duration) {
        activeIdx = i;
        sceneProg = Math.max(0, Math.min(1, (timeSec - t.start) / Math.max(0.1, t.duration)));
        break;
      } else if (timeSec > t.start + t.duration) {
        activeIdx = i;
        sceneProg = 1;
      }
    }

    const voiceAmp = getActiveVoiceAmplitude(timeSec, 1.5);
    const cleanTopic = String(clip.topic || 'AI Story').replace(/\s+/g, ' ').trim();
    const shortTopic = cleanTopic.length > 38 ? cleanTopic.slice(0, 38) + '…' : cleanTopic;
    const thaiFont = getStudioFontFamily();

    ctx.save();

    if (layout === 'slide-zoom') {
      // 1. SLIDE ZOOM CLASSIC: Sleek top progress bar + top-right scene counter badge
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(-halfW, -halfH, w, 8);
      ctx.fillStyle = accent;
      ctx.fillRect(-halfW, -halfH, w * totalProg, 8);

      const pillW = Math.round(w * 0.22);
      const pillH = Math.round(Math.min(w, h) * 0.042);
      const px = halfW - pillW - Math.round(w * 0.04);
      const py = -halfH + Math.round(h * 0.032);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(pillH * 0.48)}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`SCENE 0${activeIdx + 1} / 0${totalScenes}`, px + pillW / 2, py + pillH / 2);
    } else if (layout === 'podcast-audiogram') {
      // 2. PODCAST AUDIOGRAM 360°: Radial Audio Spectrum around circular disc + ON AIR badge + Scrubber
      const fBox = getTemplateFrameBox('circle-disc', w, h);
      const numBars = 64;
      const baseR = fBox.r + 14;
      const maxBarLen = Math.round(Math.min(w, h) * 0.085);

      // Glowing outer rings
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.35 + voiceAmp * 0.35;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fBox.cx, fBox.cy, fBox.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 360-degree Radial Audio Frequency Bars
      for (let i = 0; i < numBars; i++) {
        const angle = (i / numBars) * Math.PI * 2 - Math.PI / 2;
        const harm1 = Math.sin(timeSec * 10 + i * 0.55);
        const harm2 = Math.cos(timeSec * 6.5 - i * 0.85);
        const barAmp = Math.max(0.12, Math.min(1, voiceAmp * (0.55 + 0.28 * harm1 + 0.22 * harm2)));
        const barLen = Math.max(6, barAmp * maxBarLen);

        const x1 = fBox.cx + Math.cos(angle) * baseR;
        const y1 = fBox.cy + Math.sin(angle) * baseR;
        const x2 = fBox.cx + Math.cos(angle) * (baseR + barLen);
        const y2 = fBox.cy + Math.sin(angle) * (baseR + barLen);

        ctx.strokeStyle = i % 2 === 0 ? accent : secondary;
        ctx.lineWidth = Math.max(4, Math.round(w * 0.006));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Top Podcast Live Badge
      const badgeW = Math.round(w * 0.46);
      const badgeH = Math.round(Math.min(w, h) * 0.048);
      const by = -halfH + Math.round(h * 0.055);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-badgeW / 2, by, badgeW, badgeH, badgeH / 2);
      ctx.fill();
      ctx.stroke();

      // Pulsing red ON AIR dot
      ctx.fillStyle = Math.floor(timeSec * 2.5) % 2 === 0 ? '#ef4444' : '#f87171';
      ctx.beginPath();
      ctx.arc(-badgeW / 2 + 28, by + badgeH / 2, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(badgeH * 0.45)}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`ON AIR • AI PODCAST EP.0${activeIdx + 1}`, 10, by + badgeH / 2);

      // Topic title & Audio Player Progress Scrubber below circle
      const scrubY = fBox.cy + fBox.r + maxBarLen + Math.round(h * 0.055);
      const scrubW = Math.round(w * 0.72);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `700 ${Math.max(22, Math.round(w * 0.026))}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.fillText(shortTopic, 0, scrubY - 28);

      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.roundRect(-scrubW / 2, scrubY, scrubW, 8, 4);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-scrubW / 2, scrubY, scrubW * totalProg, 8, 4);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-scrubW / 2 + scrubW * totalProg, scrubY + 4, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = `700 ${Math.max(18, Math.round(w * 0.02))}px monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(_formatTimecodeMMSS(timeSec), -scrubW / 2, scrubY + 28);
      ctx.textAlign = 'right';
      ctx.fillText(_formatTimecodeMMSS(totalDur), scrubW / 2, scrubY + 28);
    } else if (layout === 'breaking-news-hud') {
      // 3. BREAKING NEWS TV BROADCAST: Top LIVE badge + Lower-Third Banner + Bottom Scrolling News Ticker
      const padX = Math.round(w * 0.045);
      const topY = -halfH + Math.round(h * 0.042);
      const liveH = Math.round(Math.min(w, h) * 0.048);
      const liveW = Math.round(w * 0.34);

      // Top-left Red LIVE Box
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(-halfW + padX, topY, liveW, liveH, 10);
      ctx.fill();

      ctx.fillStyle = Math.floor(timeSec * 3) % 2 === 0 ? '#ffffff' : '#fde047';
      ctx.beginPath();
      ctx.arc(-halfW + padX + 24, topY + liveH / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(liveH * 0.48)}px ${thaiFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`LIVE • BREAKING`, -halfW + padX + 40, topY + liveH / 2);

      // Top-right Channel & Scene Counter
      const chW = Math.round(w * 0.26);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(halfW - padX - chW, topY, chW, liveH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(`REPORT 0${activeIdx + 1}/0${totalScenes}`, halfW - padX - chW / 2, topY + liveH / 2);

      // Lower-Third Headline Banner above subtitle
      const ltY = Math.round(heightRatioY(h, 0.655));
      const ltW = Math.round(w * 0.88);
      const ltH = Math.round(Math.min(w, h) * 0.052);
      const ltGrad = ctx.createLinearGradient(-ltW / 2, ltY, ltW / 2, ltY);
      ltGrad.addColorStop(0, '#dc2626');
      ltGrad.addColorStop(0.75, '#991b1b');
      ltGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = ltGrad;
      ctx.beginPath();
      ctx.roundRect(-ltW / 2, ltY, ltW, ltH, 10);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(ltH * 0.48)}px ${thaiFont}`;
      ctx.textAlign = 'left';
      ctx.fillText(` ${shortTopic}`, -ltW / 2 + 20, ltY + ltH / 2);

      // Bottom Scrolling News Ticker Tape
      const tickerH = Math.round(Math.min(w, h) * 0.055);
      const tickerY = halfH - tickerH;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(-halfW, tickerY, w, tickerH);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-halfW, tickerY, w, 4);

      const tickerText = ` BREAKING INSIGHT: ${cleanTopic}   •   สรุปประเด็นสำคัญที่ต้องรู้ (${activeIdx + 1}/${totalScenes})   •   `;
      ctx.font = `700 ${Math.round(tickerH * 0.46)}px ${thaiFont}`;
      const textW = Math.max(300, ctx.measureText(tickerText).width);
      const scrollOffset = -((timeSec * 140) % textW);

      ctx.save();
      ctx.beginPath();
      ctx.rect(-halfW, tickerY, w, tickerH);
      ctx.clip();
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let x = -halfW + scrollOffset; x < halfW + textW; x += textW) {
        ctx.fillText(tickerText, x, tickerY + tickerH / 2 + 2);
      }
      ctx.restore();
    } else if (layout === 'creator-kinetic-pop') {
      // 4. CREATOR KINETIC POP-CARD 3D: Glowing Bento Border + Floating Geometric Shapes + Circular Timer Ring
      const fBox = getTemplateFrameBox('bento-3d', w, h);

      // Floating Geometric Shapes around card
      const shapes = [
        { x: -halfW * 0.82, y: -halfH * 0.68, type: 'plus', c: accent },
        { x: halfW * 0.84, y: -halfH * 0.55, type: 'ring', c: secondary },
        { x: -halfW * 0.85, y: halfH * 0.25, type: 'tri', c: secondary },
        { x: halfW * 0.82, y: halfH * 0.32, type: 'plus', c: accent },
      ];
      shapes.forEach((sh, idx) => {
        ctx.save();
        ctx.translate(sh.x, sh.y + Math.sin(timeSec * 2.2 + idx) * 18);
        ctx.rotate(timeSec * (idx % 2 === 0 ? 0.9 : -0.9));
        ctx.strokeStyle = sh.c;
        ctx.lineWidth = 4;
        if (sh.type === 'plus') {
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(14, 0);
          ctx.moveTo(0, -14);
          ctx.lineTo(0, 14);
          ctx.stroke();
        } else if (sh.type === 'ring') {
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -15);
          ctx.lineTo(14, 12);
          ctx.lineTo(-14, 12);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      });

      // Glowing Neon Border around 3D Bento Media Card
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18 + voiceAmp * 14;
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2, fBox.cy - fBox.fh / 2, fBox.fw, fBox.fh, fBox.borderRadius);
      ctx.stroke();
      ctx.restore();

      // Top Circular Scene Timer Ring + POINT Badge
      const topBarY = fBox.cy - fBox.fh / 2 - Math.round(h * 0.065);
      const ringR = Math.round(Math.min(w, h) * 0.032);
      const ringX = -fBox.fw / 2 + ringR + 10;

      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(ringX, topBarY, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ringX, topBarY, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sceneProg);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(ringR * 0.85)}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${activeIdx + 1}`, ringX, topBarY);

      // Topic / Point Pill next to timer ring
      const badgeW = Math.round(fBox.fw - ringR * 2 - 28);
      const badgeH = ringR * 1.65;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(ringX + ringR + 18, topBarY - badgeH / 2, badgeW, badgeH, badgeH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = secondary;
      ctx.font = `800 ${Math.round(badgeH * 0.45)}px ${thaiFont}`;
      ctx.textAlign = 'left';
      ctx.fillText(` POINT 0${activeIdx + 1}/0${totalScenes} • ${shortTopic.slice(0, 26)}`, ringX + ringR + 38, topBarY);
    } else if (layout === 'cyberpunk-tech-hud') {
      // 5. CYBERPUNK TECH HUD: Laser Scanline + 4 Corner Reticles + Rotating Radar + Side Equalizers
      const margin = Math.round(w * 0.045);
      const bracketLen = Math.round(Math.min(w, h) * 0.065);

      // Sweeping Laser Scanline
      const scanY = -halfH * 0.75 + Math.sin(timeSec * 1.6) * (halfH * 0.65);
      const scanGrad = ctx.createLinearGradient(0, scanY - 35, 0, scanY + 6);
      scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      scanGrad.addColorStop(0.85, 'rgba(34, 211, 238, 0.18)');
      scanGrad.addColorStop(1, 'rgba(34, 211, 238, 0.85)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(-halfW + margin, scanY - 35, w - margin * 2, 41);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-halfW + margin, scanY);
      ctx.lineTo(halfW - margin, scanY);
      ctx.stroke();

      // 4 Cyber Corner Brackets
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      const corners = [
        [-halfW + margin, -halfH + margin, 1, 1],
        [halfW - margin, -halfH + margin, -1, 1],
        [-halfW + margin, halfH - margin, 1, -1],
        [halfW - margin, halfH - margin, -1, -1],
      ];
      corners.forEach(([cx0, cy0, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx0, cy0 + dy * bracketLen);
        ctx.lineTo(cx0, cy0);
        ctx.lineTo(cx0 + dx * bracketLen, cy0);
        ctx.stroke();
      });

      // Top-Right Rotating Radar HUD
      const radarR = Math.round(Math.min(w, h) * 0.048);
      const radarX = halfW - margin - radarR - 14;
      const radarY = -halfH + margin + radarR + 14;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(radarX, radarY, radarR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(radarX, radarY, radarR * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      const beamAngle = timeSec * 3.2;
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(radarX, radarY);
      ctx.lineTo(radarX + Math.cos(beamAngle) * radarR, radarY + Math.sin(beamAngle) * radarR);
      ctx.stroke();

      // Top-Left Telemetry Readout
      ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 2;
      const teleW = Math.round(w * 0.48);
      const teleH = Math.round(radarR * 1.4);
      ctx.beginPath();
      ctx.roundRect(-halfW + margin + 12, radarY - teleH / 2, teleW, teleH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = `800 ${Math.round(teleH * 0.42)}px monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `SYS.AI // SYNC ${Math.round(totalProg * 100)}% // N-0${activeIdx + 1}`,
        -halfW + margin + 28,
        radarY
      );

      // Left & Right Mirrored Digital Equalizer Bars
      const sideBars = 14;
      for (let i = 0; i < sideBars; i++) {
        const by = -halfH * 0.35 + i * 26;
        const amp = Math.max(0.15, Math.min(1, voiceAmp * (0.5 + 0.5 * Math.sin(timeSec * 9 + i * 0.6))));
        const bw = Math.round(amp * (w * 0.045));
        ctx.fillStyle = i % 2 === 0 ? accent : secondary;
        ctx.fillRect(-halfW + margin + 6, by, bw, 10);
        ctx.fillRect(halfW - margin - 6 - bw, by, bw, 10);
      }
    } else if (layout === 'polaroid-film-showcase') {
      // 6. POLAROID & 35MM FILM STRIP: Left & Right Scrolling Film Sprocket Strips + Vintage Header Stamp
      const stripW = Math.round(w * 0.055);
      ctx.fillStyle = 'rgba(12, 10, 9, 0.88)';
      ctx.fillRect(-halfW, -halfH, stripW, h);
      ctx.fillRect(halfW - stripW, -halfH, stripW, h);

      const holeW = Math.round(stripW * 0.48);
      const holeH = Math.round(holeW * 1.35);
      const holeStep = holeH * 2.1;
      const holeOffset = (timeSec * 90) % holeStep;

      ctx.fillStyle = 'rgba(250, 250, 249, 0.78)';
      for (let y = -halfH - holeStep + holeOffset; y < halfH + holeStep; y += holeStep) {
        ctx.beginPath();
        ctx.roundRect(-halfW + (stripW - holeW) / 2, y, holeW, holeH, 4);
        ctx.roundRect(halfW - stripW + (stripW - holeW) / 2, y, holeW, holeH, 4);
        ctx.fill();
      }

      // Top Vintage Film Stamp
      const stampW = Math.round(w * 0.66);
      const stampH = Math.round(Math.min(w, h) * 0.046);
      const stampY = -halfH + Math.round(h * 0.045);
      ctx.fillStyle = 'rgba(28, 25, 23, 0.9)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-stampW / 2, stampY, stampW, stampH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = `800 ${Math.round(stampH * 0.45)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        ` 35MM FILM • FRAME ${100 + Math.floor(timeSec * 24)} • ${shortTopic.slice(0, 22)}`,
        0,
        stampY + stampH / 2
      );
    } else if (layout === 'infographic-timeline') {
      // 7. INFOGRAPHIC STEP TIMELINE: Connected Step Nodes (1-2-3-4-5) + Header Card with Mini Bar Chart
      const fBox = getTemplateFrameBox('infographic-window', w, h);
      const tlY = -halfH + Math.round(h * 0.065);
      const tlSpan = Math.round(w * 0.72);
      const startX = -tlSpan / 2;
      const stepGap = totalScenes > 1 ? tlSpan / (totalScenes - 1) : 0;

      // Connecting baseline & active progress line
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(startX, tlY);
      ctx.lineTo(startX + tlSpan, tlY);
      ctx.stroke();

      const activeLineW = totalScenes > 1 ? Math.min(tlSpan, (activeIdx + sceneProg) * stepGap) : tlSpan * totalProg;
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(startX, tlY);
      ctx.lineTo(startX + activeLineW, tlY);
      ctx.stroke();

      // Step Nodes
      const nodeR = Math.round(Math.min(w, h) * 0.024);
      for (let i = 0; i < totalScenes; i++) {
        const nx = totalScenes > 1 ? startX + i * stepGap : 0;
        const isDone = i < activeIdx;
        const isCurrent = i === activeIdx;

        if (isCurrent) {
          ctx.save();
          ctx.strokeStyle = accent;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.55 + 0.4 * Math.sin(timeSec * 6);
          ctx.beginPath();
          ctx.arc(nx, tlY, nodeR + 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = isDone ? secondary : isCurrent ? accent : '#1e293b';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(nx, tlY, nodeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isDone || isCurrent ? '#090d16' : '#cbd5e1';
        ctx.font = `900 ${Math.round(nodeR * 0.95)}px ${thaiFont}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${i + 1}`, nx, tlY);
      }

      // Infographic Header Card above media viewport
      const cardW = fBox.fw;
      const cardH = Math.round(Math.min(w, h) * 0.068);
      const cardY = fBox.cy - fBox.fh / 2 - cardH - 18;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-cardW / 2, cardY, cardW, cardH, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = secondary;
      ctx.font = `800 ${Math.round(cardH * 0.36)}px ${thaiFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        ` ประเด็นที่ ${activeIdx + 1}/${totalScenes}: ${shortTopic.slice(0, 28)}`,
        -cardW / 2 + 24,
        cardY + cardH / 2
      );

      // Animated Mini Data Bars inside Header Card (Right side)
      for (let b = 0; b < 6; b++) {
        const bh = Math.max(8, (0.3 + 0.7 * Math.abs(Math.sin(timeSec * 4 + b * 0.9))) * (cardH * 0.62));
        const bx = cardW / 2 - 24 - (6 - b) * 14;
        const by = cardY + cardH * 0.8 - bh;
        ctx.fillStyle = b % 2 === 0 ? secondary : accent;
        ctx.beginPath();
        ctx.roundRect(bx, by, 9, bh, 3);
        ctx.fill();
      }

      // Frame border around Infographic Media Window
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2, fBox.cy - fBox.fh / 2, fBox.fw, fBox.fh, fBox.borderRadius);
      ctx.stroke();
    } else if (layout === 'cinematic-letterbox') {
      // 8. CINEMATIC LETTERBOX & VIEWFINDER: Cinema Bars + Warm Lens Flare + REC Viewfinder HUD + Gold Divider
      const barH = Math.round(h * 0.085);

      // Warm Golden Anamorphic Lens Flare
      const flareX = Math.sin(timeSec * 0.45) * (halfW * 0.45);
      const flareY = -halfH * 0.15;
      const flare = ctx.createRadialGradient(flareX, flareY, 10, flareX, flareY, Math.max(w, h) * 0.45);
      flare.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
      flare.addColorStop(0.5, 'rgba(217, 119, 6, 0.08)');
      flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(-halfW, -halfH, w, h);

      // Top & Bottom Cinema Matte Bars
      ctx.fillStyle = '#03050a';
      ctx.fillRect(-halfW, -halfH, w, barH);
      ctx.fillRect(-halfW, halfH - barH, w, barH);

      // Viewfinder Focus Frame & Center Crosshair
      const vfMarginX = Math.round(w * 0.06);
      const vfMarginY = barH + Math.round(h * 0.035);
      const vfLen = Math.round(Math.min(w, h) * 0.045);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2.5;
      [
        [-halfW + vfMarginX, -halfH + vfMarginY, 1, 1],
        [halfW - vfMarginX, -halfH + vfMarginY, -1, 1],
        [-halfW + vfMarginX, halfH - vfMarginY, 1, -1],
        [halfW - vfMarginX, halfH - vfMarginY, -1, -1],
      ].forEach(([x0, y0, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(x0, y0 + dy * vfLen);
        ctx.lineTo(x0, y0);
        ctx.lineTo(x0 + dx * vfLen, y0);
        ctx.stroke();
      });

      // Center Viewfinder Crosshair [ + ]
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, -halfH * 0.1);
      ctx.lineTo(16, -halfH * 0.1);
      ctx.moveTo(0, -halfH * 0.1 - 16);
      ctx.lineTo(0, -halfH * 0.1 + 16);
      ctx.stroke();

      // Top-left REC Indicator inside top letterbox bar
      const hudFont = Math.max(18, Math.round(barH * 0.34));
      ctx.font = `800 ${hudFont}px monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = Math.floor(timeSec * 2) % 2 === 0 ? '#ef4444' : '#7f1d1d';
      ctx.beginPath();
      ctx.arc(-halfW + vfMarginX + 10, -halfH + barH / 2, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.fillText(`REC  4K 30FPS  •  SLATE 0${activeIdx + 1}/0${totalScenes}`, -halfW + vfMarginX + 28, -halfH + barH / 2);

      // Bottom-right SMPTE Timecode inside bottom letterbox bar
      const frames = String(Math.floor((timeSec % 1) * 30)).padStart(2, '0');
      ctx.fillStyle = accent;
      ctx.textAlign = 'right';
      ctx.fillText(`TC 00:${_formatTimecodeMMSS(timeSec)}:${frames}`, halfW - vfMarginX, halfH - barH / 2);

      // Golden Ornamental Divider above Documentary Subtitle
      const divY = Math.round(heightRatioY(h, 0.72));
      const divW = Math.round(w * 0.38);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-divW / 2, divY);
      ctx.lineTo(divW / 2, divY);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, divY, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (layout === 'tiktok-pop-sticker') {
      // 9. TIKTOK POP STICKER & PROMO TAPE (Image 1)
      const fBox = getTemplateFrameBox('pop-card', w, h);

      // Top Speech Bubble Header
      const bubW = Math.round(w * 0.76);
      const bubH = Math.round(Math.min(w, h) * 0.056);
      const bubY = fBox.cy - fBox.fh / 2 - bubH - 34;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-bubW / 2, bubY, bubW, bubH, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090d16';
      ctx.font = `900 ${Math.round(bubH * 0.44)}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(` TREND 0${activeIdx + 1}/0${totalScenes} • ${shortTopic.slice(0, 26)}`, 0, bubY + bubH / 2);
      ctx.restore();

      // Top-Left Tilted Ticket Sticker "LIKE!"
      ctx.save();
      ctx.translate(fBox.cx - fBox.fw / 2 + 12, fBox.cy - fBox.fh / 2 + 10);
      ctx.rotate(-0.22 + Math.sin(timeSec * 3.5) * 0.06);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-78, -32, 156, 64, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090d16';
      ctx.font = `900 28px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(' LIKE!', 0, 0);
      ctx.restore();

      // Top-Right Bouncing Eye Badge Sticker
      ctx.save();
      const eyeBounce = Math.sin(timeSec * 4.2) * 8;
      ctx.translate(fBox.cx + fBox.fw / 2 - 10, fBox.cy - fBox.fh / 2 + 24 + eyeBounce);
      ctx.fillStyle = '#f43f5e';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('', 0, 2);
      ctx.restore();

      // Bottom-Left Smiley Sticker & Bottom-Right Heart Sticker
      ctx.save();
      ctx.translate(fBox.cx - fBox.fw / 2 + 16, fBox.cy + fBox.fh / 2 - 14);
      ctx.rotate(Math.sin(timeSec * 3) * 0.15);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('', 0, 2);
      ctx.restore();

      ctx.save();
      const heartScale = 1 + voiceAmp * 0.22;
      ctx.translate(fBox.cx + fBox.fw / 2 - 18, fBox.cy + fBox.fh / 2 - 14);
      ctx.scale(heartScale, heartScale);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-42, -32, 84, 64, 18);
      ctx.fill();
      ctx.stroke();
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('', 0, 2);
      ctx.restore();

      // Bottom Diagonal Promo Tape Strip ("TIK-TOK PROMO")
      ctx.save();
      ctx.translate(0, halfH - Math.round(h * 0.055));
      ctx.rotate(-0.045);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(-w, -24, w * 2, 48);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(18, Math.round(w * 0.022))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(' TIK-TOK PROMO  •  VIRAL STORY  •  TIK-TOK PROMO  •  VIRAL STORY ', 0, 0);
      ctx.restore();
    } else if (layout === 'minimal-video-player') {
      // 10. MINIMAL FLOATING VIDEO PLAYER UI (Image 2)
      const fBox = getTemplateFrameBox('player-window', w, h);

      // Top Minimal Header Pill above white player card
      const topPillW = Math.round(w * 0.68);
      const topPillH = Math.round(Math.min(w, h) * 0.046);
      const topPillY = fBox.cy - fBox.fh / 2 - Math.round(w * 0.032) - topPillH - 22;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.beginPath();
      ctx.roundRect(-topPillW / 2, topPillY, topPillW, topPillH, topPillH / 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.font = `900 ${Math.round(topPillH * 0.46)}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`▶ NOW PLAYING • 0${activeIdx + 1}/0${totalScenes} • ${shortTopic.slice(0, 22)}`, 0, topPillY + topPillH / 2);

      // Red Progress Scrubber & Transport Controls inside the white player card below fBox
      const scrubY = fBox.cy + fBox.fh / 2 + Math.round(h * 0.032);
      const barW = fBox.fw;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(-barW / 2, scrubY, barW, 8, 4);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-barW / 2, scrubY, barW * totalProg, 8, 4);
      ctx.fill();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(-barW / 2 + barW * totalProg, scrubY + 4, 11, 0, Math.PI * 2);
      ctx.fill();

      // Player Transport Icons Row
      const ctrlY = scrubY + Math.round(h * 0.048);
      ctx.fillStyle = '#1e293b';
      ctx.font = `800 ${Math.max(20, Math.round(w * 0.024))}px sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`         `, -barW / 2 + 4, ctrlY);

      ctx.fillStyle = '#64748b';
      ctx.font = `700 ${Math.max(18, Math.round(w * 0.02))}px monospace`;
      ctx.fillText(`${_formatTimecodeMMSS(timeSec)} / ${_formatTimecodeMMSS(totalDur)}`, -barW / 2 + Math.round(w * 0.28), ctrlY);

      ctx.fillStyle = '#334155';
      ctx.textAlign = 'right';
      ctx.font = `800 ${Math.max(20, Math.round(w * 0.024))}px sans-serif`;
      ctx.fillText(`   `, barW / 2 - 4, ctrlY);
    } else if (layout === 'youtube-social-watch') {
      // 11. YOUTUBE / SOCIAL WATCH PAGE MOCKUP UI (Image 3)
      const fBox = getTemplateFrameBox('player-window', w, h);

      // Top Search Bar inside Dark Watch Card
      const searchY = fBox.cy - fBox.fh / 2 - Math.round(h * 0.056);
      const searchW = Math.round(fBox.fw * 0.84);
      const searchH = Math.round(h * 0.038);
      ctx.fillStyle = '#27272a';
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-fBox.fw / 2, searchY, searchW, searchH, searchH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#a1a1aa';
      ctx.font = `600 ${Math.round(searchH * 0.45)}px ${thaiFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(` ${shortTopic.slice(0, 28)}`, -fBox.fw / 2 + 18, searchY + searchH / 2);

      // Notification Bell Badge on Top-Right
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(fBox.fw / 2 - 64, searchY + 2, 64, searchH - 4, (searchH - 4) / 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(searchH * 0.42)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(' 99+', fBox.fw / 2 - 32, searchY + searchH / 2);

      // Red Scrubber Bar directly at bottom of fBox
      const scrubY = fBox.cy + fBox.fh / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(-fBox.fw / 2, scrubY - 4, fBox.fw, 6);
      ctx.fillStyle = '#ff0033';
      ctx.fillRect(-fBox.fw / 2, scrubY - 4, fBox.fw * totalProg, 6);
      ctx.beginPath();
      ctx.arc(-fBox.fw / 2 + fBox.fw * totalProg, scrubY - 1, 9, 0, Math.PI * 2);
      ctx.fill();

      // Video Title + Live View Count + SUBSCRIBE Button below fBox
      const infoY = scrubY + Math.round(h * 0.035);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.max(20, Math.round(w * 0.025))}px ${thaiFont}`;
      ctx.textAlign = 'left';
      ctx.fillText(shortTopic.slice(0, 32), -fBox.fw / 2, infoY);

      const subRowY = infoY + Math.round(h * 0.052);
      const liveLikes = (12.4 + timeSec * 0.3).toFixed(1);
      ctx.fillStyle = '#a1a1aa';
      ctx.font = `700 ${Math.max(16, Math.round(w * 0.019))}px ${thaiFont}`;
      ctx.fillText(` 148K views  •   ${liveLikes}K  •  ↗ Share`, -fBox.fw / 2, subRowY);

      // Pulsing Red SUBSCRIBE Button
      const subBtnW = Math.round(w * 0.26);
      const subBtnH = Math.round(h * 0.042);
      const subPulse = 1 + Math.sin(timeSec * 5) * 0.035;
      ctx.save();
      ctx.translate(fBox.fw / 2 - subBtnW / 2, subRowY);
      ctx.scale(subPulse, subPulse);
      ctx.fillStyle = '#ff0033';
      ctx.beginPath();
      ctx.roundRect(-subBtnW / 2, -subBtnH / 2, subBtnW, subBtnH, subBtnH / 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(subBtnH * 0.44)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(' SUBSCRIBE', 0, 1);
      ctx.restore();
    } else if (layout === 'editorial-arch-lookbook') {
      // 12. EDITORIAL ARCH LOOKBOOK MAGAZINE (Image 4 Top-Right)
      const fBox = getTemplateFrameBox('arch-window', w, h);

      // Thin Architectural Border Around Arch Window
      ctx.save();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      _traceFramePath(ctx, fBox, halfW, halfH, w, h);
      ctx.stroke();
      ctx.restore();

      // Outer Thin Magazine Margin Frame
      const mX = Math.round(w * 0.05);
      const mY = Math.round(h * 0.035);
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-halfW + mX, -halfH + mY, w - mX * 2, h - mY * 2);

      // Top Editorial Masthead
      const mastY = -halfH + Math.round(h * 0.068);
      ctx.fillStyle = '#451a03';
      ctx.font = `800 ${Math.max(20, Math.round(w * 0.025))}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`N E W   I N S I G H T   •   I S S U E  0${activeIdx + 1} / 0${totalScenes}`, 0, mastY);

      // Bottom Arch Caption Tag
      const tagY = fBox.cy + fBox.fh / 2 + Math.round(h * 0.034);
      ctx.fillStyle = '#78350f';
      ctx.font = `700 ${Math.max(18, Math.round(w * 0.021))}px ${thaiFont}`;
      ctx.fillText(` ${shortTopic.slice(0, 32)} `, 0, tagY);
    } else if (layout === 'duotone-split-geometric') {
      // 13. DUO-TONE SPLIT & STARBURST (Image 4 Middle-Left)
      const fBox = getTemplateFrameBox('pop-card', w, h);

      // Rotating Multi-Point Starburst Badge on Top-Right of Frame
      ctx.save();
      ctx.translate(fBox.cx + fBox.fw / 2 - 14, fBox.cy - fBox.fh / 2 + 16);
      ctx.rotate(timeSec * 0.85);
      const pts = 12;
      const outerR = Math.round(w * 0.075);
      const innerR = Math.round(w * 0.052);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i < pts * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / pts;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(fBox.cx + fBox.fw / 2 - 14, fBox.cy - fBox.fh / 2 + 16);
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.max(18, Math.round(w * 0.022))}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${activeIdx + 1}/0${totalScenes}`, 0, 0);
      ctx.restore();

      // Geometric Zig-Zag Wave Lines on Left & Right Margins
      [-halfW * 0.86, halfW * 0.86].forEach((zx, sideIdx) => {
        ctx.save();
        ctx.strokeStyle = sideIdx === 0 ? '#1d4ed8' : '#fbcfe8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const zy = -halfH * 0.25 + i * 28 + Math.sin(timeSec * 3 + sideIdx) * 8;
          const ox = i % 2 === 0 ? -12 : 12;
          if (i === 0) ctx.moveTo(zx + ox, zy);
          else ctx.lineTo(zx + ox, zy);
        }
        ctx.stroke();
        ctx.restore();
      });

      // Top Duo-Tone Header Pill
      const pillW = Math.round(w * 0.68);
      const pillH = Math.round(Math.min(w, h) * 0.048);
      const pillY = -halfH + Math.round(h * 0.052);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, pillY, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(pillH * 0.45)}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(` UNIQUE STYLE • ${shortTopic.slice(0, 24)}`, 0, pillY + pillH / 2);
    } else if (layout === 'y2k-comic-speech') {
      // 14. Y2K COMIC POP & WOW SPEECH BUBBLES (Image 4 Middle-Right)
      const fBox = getTemplateFrameBox('pop-card', w, h);

      // Top-Left Comic Speech Bubble "COOL!"
      ctx.save();
      const bScale = 1 + Math.sin(timeSec * 4) * 0.05;
      ctx.translate(fBox.cx - fBox.fw / 2 + 24, fBox.cy - fBox.fh / 2 - 12);
      ctx.scale(bScale, bScale);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(-84, -36, 168, 68, 28);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = `900 28px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(` COOL #0${activeIdx + 1}`, 0, -2);
      ctx.restore();

      // Top-Right Googly Eyes Sticker Badge
      ctx.save();
      ctx.translate(fBox.cx + fBox.fw / 2 - 22, fBox.cy - fBox.fh / 2 + 8);
      const pupilShift = Math.sin(timeSec * 3.2) * 5;
      [-20, 20].forEach((ex) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(ex, 0, 20, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(ex + pupilShift, 2, 9, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Bottom-Right Comic Bubble "WOW!"
      ctx.save();
      ctx.translate(fBox.cx + fBox.fw / 2 - 20, fBox.cy + fBox.fh / 2 - 6);
      ctx.rotate(0.12);
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(-72, -32, 144, 60, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(' WOW!', 0, 0);
      ctx.restore();
    } else if (layout === 'synthwave-retro-grid') {
      // 15. 80S SYNTHWAVE SUNSET & GRID HUD (Image 4 Bottom-Left)
      const fBox = getTemplateFrameBox('synthwave-window', w, h);

      // Neon Cyan & Magenta Glowing Double Frame around fBox
      ctx.save();
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2, fBox.cy - fBox.fh / 2, fBox.fw, fBox.fh, fBox.borderRadius);
      ctx.stroke();

      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2 - 8, fBox.cy - fBox.fh / 2 - 8, fBox.fw + 16, fBox.fh + 16, fBox.borderRadius + 4);
      ctx.stroke();
      ctx.restore();

      // VCR / Retro Arcade Top OSD Header
      const osdY = -halfH + Math.round(h * 0.055);
      ctx.fillStyle = '#22d3ee';
      ctx.font = `900 ${Math.max(22, Math.round(w * 0.026))}px monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`▶ PLAY  SP 00:${_formatTimecodeMMSS(timeSec)}`, -fBox.fw / 2, osdY);

      ctx.fillStyle = '#f43f5e';
      ctx.textAlign = 'right';
      ctx.fillText(`STAGE 0${activeIdx + 1}/0${totalScenes}`, fBox.fw / 2, osdY);
    } else if (layout === 'bento-tilted-grid') {
      // 16. TILTED BENTO MULTI-CARD WALL (Image 5)
      const fBox = getTemplateFrameBox('bento-wall', w, h);
      const tiltRad = ((-2.5 + Math.sin(timeSec * 1.1) * 0.5) * Math.PI) / 180;

      ctx.save();
      ctx.translate(fBox.cx, fBox.cy);
      ctx.rotate(tiltRad);
      ctx.translate(-fBox.cx, -fBox.cy);

      // Top-left Category Tag inside Hero Bento Card
      const tagX = fBox.cx - fBox.fw / 2 + 18;
      const tagY = fBox.cy - fBox.fh / 2 + 18;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(tagX, tagY, 170, 42, 21);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.font = `800 20px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(` CARD 0${activeIdx + 1}/0${totalScenes}`, tagX + 85, tagY + 21);

      // Bottom-right Duration Pill inside Hero Bento Card (like 00:14 / 00:08 in Image 5)
      const durX = fBox.cx + fBox.fw / 2 - 118;
      const durY = fBox.cy + fBox.fh / 2 - 54;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(durX, durY, 100, 38, 19);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 19px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(_formatTimecodeMMSS(timeSec), durX + 50, durY + 19);
      ctx.restore();
    } else if (layout === 'ecommerce-wave-card') {
      // 17. MODERN WAVE PRODUCT / STORY CARD (Image 4 Top-Middle)
      const fBox = getTemplateFrameBox('pop-card', w, h);

      // Top-Right Floating Highlight Badge
      ctx.save();
      ctx.translate(fBox.cx + fBox.fw / 2 - 16, fBox.cy - fBox.fh / 2 + 16);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.roundRect(-86, -24, 172, 48, 24);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 20px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(` PICK 0${activeIdx + 1}/0${totalScenes}`, 0, 0);
      ctx.restore();

      // Row of Pill Selectors (01, 02, 03, 04...) inside Bottom of White Card (like XS S M L in Image 4)
      const pillRowY = fBox.cy + fBox.fh / 2 + Math.round(h * 0.048);
      const count = Math.min(6, totalScenes);
      const pillW = 64;
      const pillH = 38;
      const gap = 14;
      const startX = -((count * pillW + (count - 1) * gap) / 2);

      for (let i = 0; i < count; i++) {
        const px = startX + i * (pillW + gap);
        const isCur = i === activeIdx;
        ctx.fillStyle = isCur ? '#f43f5e' : '#f1f5f9';
        ctx.strokeStyle = isCur ? '#f43f5e' : '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px, pillRowY - pillH / 2, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isCur ? '#ffffff' : '#334155';
        ctx.font = '800 18px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`0${i + 1}`, px + pillW / 2, pillRowY);
      }
    } else if (layout === 'orbital-3d-promo') {
      // 18. 3D ORBITAL RINGS & NEON PROMO (Image 4 Bottom-Right)
      const fBox = getTemplateFrameBox('pop-card', w, h);

      // Glowing Neon Card Frame
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.roundRect(fBox.cx - fBox.fw / 2, fBox.cy - fBox.fh / 2, fBox.fw, fBox.fh, fBox.borderRadius);
      ctx.stroke();
      ctx.restore();

      // Draw Front-Half (0 to PI) of the two tilted 3D Orbital Rings OVER the media frame + Orbiting Stars!
      const rx = Math.round(w * 0.46);
      const ry = Math.round(h * 0.09);
      [
        { tilt: -0.38, color: accent, speed: 1.6, phase: 0 },
        { tilt: 0.42, color: secondary, speed: -1.3, phase: 2.1 },
      ].forEach((orb) => {
        ctx.save();
        ctx.translate(fBox.cx, fBox.cy);
        ctx.rotate(orb.tilt);
        ctx.strokeStyle = orb.color;
        ctx.lineWidth = 6.5;
        ctx.shadowColor = orb.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
        ctx.stroke();

        // Orbiting glowing star/sphere along the ring
        const angle = timeSec * orb.speed + orb.phase;
        const sx = Math.cos(angle) * rx;
        const sy = Math.sin(angle) * ry;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Top 3D Promo Pill
      const topY = -halfH + Math.round(h * 0.055);
      const badgeW = Math.round(w * 0.68);
      const badgeH = Math.round(Math.min(w, h) * 0.048);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-badgeW / 2, topY, badgeW, badgeH, badgeH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(badgeH * 0.45)}px ${thaiFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(` ORBITAL 0${activeIdx + 1}/0${totalScenes} • ${shortTopic.slice(0, 24)}`, 0, topY + badgeH / 2);
    }

    ctx.restore();
  }

  function heightRatioY(h, ratio) {
    return -h / 2 + h * ratio;
  }

  function renderFrame(ctx, spec, timeSec, mediaCache) {
    if (!spec) return;
    const { width, height, background } = spec.meta;

    ctx.save();
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = fillStyleFromColorString(ctx, background, 0, 0, width, height, '#090d16');
    ctx.fillRect(0, 0, width, height);

    for (const track of spec.tracks) {
      if (track.hidden) continue;
      for (const clip of track.clips) {
        if (timeSec < clip.start || timeSec > clip.start + clip.duration) continue;
        if (clip.type === 'audio') continue;

        const localTime = timeSec - clip.start;
        const tf = computeClipTransform(clip, localTime);
        if (tf.opacity <= 0.001) continue;

        ctx.save();
        ctx.globalAlpha = tf.opacity;
        ctx.translate(tf.x + tf.glitchOffset, tf.y);
        if (tf.rotation !== 0) {
          ctx.rotate((tf.rotation * Math.PI) / 180);
        }
        if (tf.scale !== 1) {
          ctx.scale(tf.scale, tf.scale);
        }

        const boxW = tf.width ?? width;
        const boxH = tf.height ?? height;

        switch (clip.type) {
          case 'particles':
            drawParticlesClip(ctx, clip, localTime, boxW, boxH);
            break;
          case 'template-graphics':
            drawTemplateGraphicsClip(ctx, clip, timeSec, boxW, boxH);
            break;
          case 'ui-card':
            drawUiCardClip(ctx, clip, localTime, boxW, boxH);
            break;
          case 'text':
            drawTextClip(ctx, clip, tf.textProgress, width * 0.86);
            break;
          case 'subtitle':
            drawTextClip(ctx, clip, tf.textProgress, width * 0.84);
            break;
          case 'waveform':
            drawWaveformClip(ctx, clip, timeSec, boxW, boxH);
            break;
          case 'image':
          case 'video':
            drawMediaClip(ctx, clip, localTime, boxW, boxH, spec, mediaCache);
            break;
        }

        ctx.restore();
      }
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 11. MEDIA CACHE & PLAYBACK LOOP
  // ---------------------------------------------------------------------------
  function syncMediaCache() {
    if (!state.spec) return;
    const cache = state.mediaCache;
    for (const asset of state.spec.assets || []) {
      if (asset.type === 'image' && !cache.images.has(asset.id)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => renderCurrentFrame();
        img.src = asset.url;
        cache.images.set(asset.id, img);
      } else if (asset.type === 'video' && !cache.videos.has(asset.id)) {
        const vid = document.createElement('video');
        vid.crossOrigin = 'anonymous';
        vid.src = asset.url;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = 'auto';
        vid.onloadeddata = () => renderCurrentFrame();
        vid.load();
        cache.videos.set(asset.id, vid);
      } else if (asset.type === 'audio' && !cache.audios.has(asset.id)) {
        const aud = new Audio();
        aud.crossOrigin = 'anonymous';
        aud.src = asset.url;
        aud.preload = 'auto';
        aud.load();
        cache.audios.set(asset.id, aud);
      }
    }
  }

  function updateCanvasDimensions() {
    const canvas = document.getElementById('codevdoCanvas');
    if (!canvas || !state.spec) return;
    canvas.width = state.spec.meta.width;
    canvas.height = state.spec.meta.height;

    const badge = document.getElementById('vdoCanvasResBadge');
    if (badge) {
      badge.innerText = `${state.selectedResolutionId} • ${state.spec.meta.width}×${state.spec.meta.height} • ${state.spec.meta.fps}fps`;
    }
  }

  function renderCurrentFrame() {
    const canvas = document.getElementById('codevdoCanvas');
    if (!canvas || !state.spec) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sync playing video & audio clips
    const activeAudioIds = new Set();
    const activeVideoIds = new Set();
    const isVideoTabVisible = !document.getElementById('view-video')?.classList.contains('hidden');

    for (const track of state.spec.tracks) {
      if (track.hidden) continue;
      for (const clip of track.clips) {
        if (
          (clip.type === 'video' || clip.prevAssetType === 'video') &&
          state.currentTime >= clip.start &&
          state.currentTime <= clip.start + clip.duration
        ) {
          if (clip.prevAssetType === 'video' && clip.prevAssetId && state.currentTime - clip.start < 0.6) {
            activeVideoIds.add(clip.prevAssetId);
          }
          if (clip.type === 'video') {
            const vKey = clip.assetId || '';
            activeVideoIds.add(vKey);
            const vid = state.mediaCache.videos.get(vKey);
            if (vid && vid.readyState >= 1) {
              const dur = Math.max(1, Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 10);
              const target = ((clip.trimStart || 0) + (state.currentTime - clip.start)) % dur;
              vid.playbackRate = state.playbackRate || 1;

              if (state.isPlaying && isVideoTabVisible && !state.isExporting) {
                // Let browser play video natively and only seek on large drift so readyState never drops
                if (!vid.seeking && Math.abs(vid.currentTime - target) > 0.85) {
                  try {
                    vid.currentTime = target;
                  } catch (_) {}
                }
                if (vid.paused && vid.readyState >= 2) {
                  vid.play().catch(() => {});
                }
              } else {
                if (!vid.paused) vid.pause();
                if (!vid.seeking && Math.abs(vid.currentTime - target) > 0.2) {
                  try {
                    vid.currentTime = target;
                  } catch (_) {}
                }
              }
            }
          }
        } else if (
          clip.type === 'audio' &&
          state.currentTime >= clip.start &&
          state.currentTime < clip.start + clip.duration
        ) {
          const key = clip.assetId || '';
          activeAudioIds.add(key);
          const aud = state.mediaCache.audios.get(key);
          if (aud) {
            aud.volume = state.isMuted ? 0 : Math.max(0, Math.min(1, clip.volume ?? 1));
            aud.playbackRate = state.playbackRate;
            const target = (clip.trimStart || 0) + (state.currentTime - clip.start);
            if (state.isPlaying && isVideoTabVisible && !state.isExporting) {
              if (Math.abs(aud.currentTime - target) > 0.3) {
                aud.currentTime = target;
              }
              if (aud.paused) {
                aud.play().catch(() => {});
              }
            } else {
              if (!aud.paused) aud.pause();
            }
          }
        }
      }
    }

    state.mediaCache.videos.forEach((vid, key) => {
      if (!activeVideoIds.has(key) && !vid.paused) {
        vid.pause();
      }
    });

    state.mediaCache.audios.forEach((aud, key) => {
      if (!activeAudioIds.has(key) && !aud.paused) {
        aud.pause();
      }
    });

    renderFrame(ctx, state.spec, state.currentTime, state.mediaCache);
    updatePlayerHud();
  }

  function updatePlayerHud() {
    if (!state.spec) return;
    const dur = state.spec.meta.duration || 10;
    const cur = Math.min(dur, Math.max(0, state.currentTime));

    const timeEl = document.getElementById('vdoTimecodeText');
    if (timeEl) {
      timeEl.innerText = `${cur.toFixed(1)}s / ${dur.toFixed(1)}s`;
    }

    const scrubber = document.getElementById('vdoTimelineScrubber');
    if (scrubber) {
      scrubber.max = String(dur);
      scrubber.value = String(cur);
    }

    const playhead = document.getElementById('vdoTimelinePlayhead');
    if (playhead) {
      const pct = Math.min(100, Math.max(0, (cur / dur) * 100));
      playhead.style.left = `${pct}%`;
    }

    const playBtn = document.getElementById('btnVdoPlayPause');
    if (playBtn) {
      playBtn.innerHTML = state.isPlaying ? ' Pause' : '▶ Play';
    }
  }

  let lastFrameTs = performance.now();
  function startAnimationLoop() {
    function tick(now) {
      const dt = ((now - lastFrameTs) / 1000) * state.playbackRate;
      lastFrameTs = now;

      const isVideoTabVisible = !document.getElementById('view-video')?.classList.contains('hidden');
      if (isVideoTabVisible && state.spec && !state.isExporting) {
        if (state.isPlaying) {
          let next = state.currentTime + dt;
          if (next >= state.spec.meta.duration) {
            if (state.loop) {
              next = next % state.spec.meta.duration;
            } else {
              next = state.spec.meta.duration;
              state.isPlaying = false;
            }
          }
          state.currentTime = next;
        }
        renderCurrentFrame();
      } else {
        // Pause all audio if user switched away from video tab
        state.mediaCache.audios.forEach((aud) => {
          if (!aud.paused) aud.pause();
        });
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------------------------
  // 12. MEDIA UPLOAD
  // ---------------------------------------------------------------------------
  function handleUploadMediaFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    Array.from(fileList).forEach((file, idx) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) return;
      const url = URL.createObjectURL(file);
      state.assets.push({
        id: `upload-${Date.now()}-${idx}`,
        name: file.name,
        type: isVideo ? 'video' : 'image',
        url,
      });
    });
    syncMediaCache();
    renderAssetsList();
    rebuildVideoSpec();
    if (typeof window.showToast === 'function') {
      window.showToast(`Added media files to video (${fileList.length} files)`, '');
    }
  }

  function removeVideoAsset(assetId) {
    state.assets = state.assets.filter((a) => a.id !== assetId);
    renderAssetsList();
    rebuildVideoSpec();
  }

  function _cleanApiKey(k) {
    if (!k) return '';
    const s = String(k).trim();
    return (s.startsWith('http://') || s.startsWith('https://') || s.includes('://')) ? '' : s;
  }

  async function loadStockApiKeys() {
    const pxInput = document.getElementById('vdoPexelsApiKeyInput');
    const pbInput = document.getElementById('vdoPixabayApiKeyInput');

    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const cfg = await res.json();
        const serverPx = _cleanApiKey(cfg.pexels_api_key);
        const serverPb = _cleanApiKey(cfg.pixabay_api_key);
        if (pxInput) pxInput.value = serverPx;
        if (pbInput) pbInput.value = serverPb;
        if (serverPx) localStorage.setItem('codevdo_pexels_api_key', serverPx);
        else localStorage.removeItem('codevdo_pexels_api_key');
        if (serverPb) localStorage.setItem('codevdo_pixabay_api_key', serverPb);
        else localStorage.removeItem('codevdo_pixabay_api_key');
        return;
      }
    } catch (e) {
      // Ignore offline fetch
    }

    const localPx = _cleanApiKey(localStorage.getItem('codevdo_pexels_api_key') || '');
    const localPb = _cleanApiKey(localStorage.getItem('codevdo_pixabay_api_key') || '');
    if (pxInput && !pxInput.value) pxInput.value = localPx;
    if (pbInput && !pbInput.value) pbInput.value = localPb;
  }

  // ---------------------------------------------------------------------------
  // 12. STOCK MEDIA (PEXELS & PIXABAY) INTEGRATION & DEFAULT SETTINGS
  // ---------------------------------------------------------------------------
  const CODEVDO_STOCK_DEFAULTS_KEY = 'codevdo_stock_media_defaults';

  function saveStockMediaDefaults(silent = false) {
    try {
      const imgCountEl = document.getElementById('vdoStockImageCountInput');
      const vidCountEl = document.getElementById('vdoStockVideoCountInput');
      const pexelsEl = document.getElementById('vdoSrcPexels');
      const pixabayEl = document.getElementById('vdoSrcPixabay');
      const youtubeEl = document.getElementById('vdoSrcYoutube');

      const rawImg = imgCountEl ? parseInt(imgCountEl.value, 10) : 10;
      const rawVid = vidCountEl ? parseInt(vidCountEl.value, 10) : 10;
      const imageCount = Number.isFinite(rawImg) && rawImg >= 0 ? rawImg : 10;
      const videoCount = Number.isFinite(rawVid) && rawVid >= 0 ? rawVid : 10;
      const usePexels = pexelsEl ? Boolean(pexelsEl.checked) : true;
      const usePixabay = pixabayEl ? Boolean(pixabayEl.checked) : true;
      const useYoutube = youtubeEl ? Boolean(youtubeEl.checked) : true;

      const payload = {
        imageCount,
        videoCount,
        usePexels,
        usePixabay,
        useYoutube,
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem(CODEVDO_STOCK_DEFAULTS_KEY, JSON.stringify(payload));

      if (window.AppLogger && typeof window.AppLogger.info === 'function') {
        window.AppLogger.info('STOCK_MEDIA_DEFAULTS_SAVED', payload);
      }

      const saveBtn = document.getElementById('btnSaveStockMediaDefaults');
      if (saveBtn) {
        const origText = saveBtn.innerHTML;
        saveBtn.innerHTML = ' บันทึกสำเร็จ!';
        saveBtn.classList.remove('bg-emerald-600', 'hover:bg-emerald-500');
        saveBtn.classList.add('bg-emerald-500');
        setTimeout(() => {
          saveBtn.innerHTML = origText;
          saveBtn.classList.remove('bg-emerald-500');
          saveBtn.classList.add('bg-emerald-600', 'hover:bg-emerald-500');
        }, 1800);
      }

      if (!silent && typeof window.showToast === 'function') {
        window.showToast(` บันทึกค่าเริ่มต้น: รูปภาพ ${imageCount} รูป / วิดีโอ ${videoCount} คลิป เรียบร้อยแล้ว`, '');
      }
      return payload;
    } catch (e) {
      console.warn('Failed to save stock media defaults:', e);
    }
  }

  function loadStockMediaDefaults() {
    try {
      const raw = localStorage.getItem(CODEVDO_STOCK_DEFAULTS_KEY);
      let data = null;
      if (raw) {
        data = JSON.parse(raw);
      }
      // ค่าเริ่มต้นถ้ายังไม่เคยบันทึก: 10 รูป และ 10 วิดีโอ ตามที่ผู้ใช้งานต้องการ
      const imageCount = data && Number.isFinite(Number(data.imageCount)) ? Number(data.imageCount) : 10;
      const videoCount = data && Number.isFinite(Number(data.videoCount)) ? Number(data.videoCount) : 10;
      const usePexels = data && typeof data.usePexels === 'boolean' ? data.usePexels : true;
      const usePixabay = data && typeof data.usePixabay === 'boolean' ? data.usePixabay : true;
      const useYoutube = data && typeof data.useYoutube === 'boolean' ? data.useYoutube : true;

      const imgCountEl = document.getElementById('vdoStockImageCountInput');
      const vidCountEl = document.getElementById('vdoStockVideoCountInput');
      const pexelsEl = document.getElementById('vdoSrcPexels');
      const pixabayEl = document.getElementById('vdoSrcPixabay');
      const youtubeEl = document.getElementById('vdoSrcYoutube');

      if (imgCountEl) imgCountEl.value = String(imageCount);
      if (vidCountEl) vidCountEl.value = String(videoCount);
      if (pexelsEl) pexelsEl.checked = usePexels;
      if (pixabayEl) pixabayEl.checked = usePixabay;
      if (youtubeEl) youtubeEl.checked = useYoutube;

      // Auto-save silently on input changes so manual typing is also remembered
      if (imgCountEl && !imgCountEl.__hasStockSaveListener) {
        imgCountEl.__hasStockSaveListener = true;
        imgCountEl.addEventListener('change', () => saveStockMediaDefaults(true));
      }
      if (vidCountEl && !vidCountEl.__hasStockSaveListener) {
        vidCountEl.__hasStockSaveListener = true;
        vidCountEl.addEventListener('change', () => saveStockMediaDefaults(true));
      }
      if (pexelsEl && !pexelsEl.__hasStockSaveListener) {
        pexelsEl.__hasStockSaveListener = true;
        pexelsEl.addEventListener('change', () => saveStockMediaDefaults(true));
      }
      if (pixabayEl && !pixabayEl.__hasStockSaveListener) {
        pixabayEl.__hasStockSaveListener = true;
        pixabayEl.addEventListener('change', () => saveStockMediaDefaults(true));
      }
      if (youtubeEl && !youtubeEl.__hasStockSaveListener) {
        youtubeEl.__hasStockSaveListener = true;
        youtubeEl.addEventListener('change', () => saveStockMediaDefaults(true));
      }

      if (window.AppLogger && typeof window.AppLogger.info === 'function') {
        window.AppLogger.info('STOCK_MEDIA_DEFAULTS_LOADED', { imageCount, videoCount, usePexels, usePixabay, useYoutube });
      }
    } catch (e) {
      console.warn('Failed to load stock media defaults:', e);
    }
  }

  function saveStockApiKeysToLocal() {
    const pxInput = document.getElementById('vdoPexelsApiKeyInput');
    const pbInput = document.getElementById('vdoPixabayApiKeyInput');
    const px = _cleanApiKey(pxInput?.value);
    const pb = _cleanApiKey(pbInput?.value);
    if (px) localStorage.setItem('codevdo_pexels_api_key', px); else localStorage.removeItem('codevdo_pexels_api_key');
    if (pb) localStorage.setItem('codevdo_pixabay_api_key', pb); else localStorage.removeItem('codevdo_pixabay_api_key');
  }

  async function saveStockApiKeysToServer() {
    saveStockApiKeysToLocal();
    const pxKey = _cleanApiKey(document.getElementById('vdoPexelsApiKeyInput')?.value);
    const pbKey = _cleanApiKey(document.getElementById('vdoPixabayApiKeyInput')?.value);
    try {
      const cfgRes = await fetch('/api/config');
      const currentCfg = cfgRes.ok ? await cfgRes.json() : {};
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gemini_api_key: currentCfg.gemini_api_key || '',
          fb_page_id: currentCfg.fb_page_id || '',
          fb_page_access_token: currentCfg.fb_page_access_token || '',
          pexels_api_key: pxKey,
          pixabay_api_key: pbKey,
        }),
      });
      if (res.ok && typeof window.showToast === 'function') {
        window.showToast(' Saved Pexels & Pixabay API keys to .env!', '');
      }
    } catch (err) {
      if (typeof window.showToast === 'function') {
        window.showToast(`Failed to save API keys: ${err.message}`, '');
      }
    }
  }

  function syncStockKeywordInput(resetFromArticle = false) {
    const input = document.getElementById('vdoStockKeywordsInput');
    const button = document.getElementById('btnVdoStockMedia');
    if (!input) return;
    if (resetFromArticle) {
      input.value = ((state.articleContent || '').match(/#[a-zA-Z][a-zA-Z0-9_\-]{2,}/g) || []).slice(0, 3).join(' ');
      input.dataset.userEdited = 'false';
    }
    const sourceTags = input.dataset.userEdited === 'true'
      ? input.value.match(/#?[a-zA-Z][a-zA-Z0-9_\-]{2,}/g) || []
      : input.value.match(/#?[a-zA-Z][a-zA-Z0-9_\-]{2,}/g) ||
        (state.articleContent || '').match(/#[a-zA-Z][a-zA-Z0-9_\-]{2,}/g) || [];
    const tags = sourceTags.slice(0, 3).map((tag) => tag.startsWith('#') ? tag : `#${tag}`);
    if (button) {
      const imageCount = document.getElementById('vdoStockImageCountInput')?.value ?? 10;
      const videoCount = document.getElementById('vdoStockVideoCountInput')?.value ?? 10;
      button.innerHTML = `<span class="material-symbols-outlined text-[14px]">travel_explore</span> ดึงสื่อ${tags.length ? ` (${tags.join(' ')})` : ''} (${imageCount} รูป / ${videoCount} วิดีโอ)`;
    }
  }

  async function fetchCopyrightFreeMediaForArticle(silent = false) {
    const topicEl = document.getElementById('vdoTopicInput');
    const contentEl = document.getElementById('vdoArticleContentInput');
    if (topicEl) state.topic = topicEl.value.trim() || state.topic;
    if (contentEl) state.articleContent = contentEl.value.trim();

    // Auto-balance hashtags if not already 3 English + 2 Thai
    const balancedMedia = balanceArticleHashtagsSync(state.articleContent, state.topic);
    if (balancedMedia !== state.articleContent) {
      state.articleContent = balancedMedia;
      if (contentEl) contentEl.value = balancedMedia;
      if (state.activeQueueId) {
        const curQ = state.queue.find((q) => q.id === state.activeQueueId);
        if (curQ) { curQ.content = balancedMedia; saveQueueToStorage(); }
      }
    }

    const usePexels = document.getElementById('vdoSrcPexels')?.checked ?? true;
    const usePixabay = document.getElementById('vdoSrcPixabay')?.checked ?? true;
    const useYoutube = document.getElementById('vdoSrcYoutube')?.checked ?? true;

    const pexelsKey = _cleanApiKey(document.getElementById('vdoPexelsApiKeyInput')?.value);
    const pixabayKey = _cleanApiKey(document.getElementById('vdoPixabayApiKeyInput')?.value);

    const imgCountEl = document.getElementById('vdoStockImageCountInput');
    const vidCountEl = document.getElementById('vdoStockVideoCountInput');
    const rawImgCount = imgCountEl ? parseInt(imgCountEl.value, 10) : 10;
    const rawVidCount = vidCountEl ? parseInt(vidCountEl.value, 10) : 10;
    const imageCount = Number.isFinite(rawImgCount) && rawImgCount >= 0 ? rawImgCount : 10;
    const videoCount = Number.isFinite(rawVidCount) && rawVidCount >= 0 ? rawVidCount : 10;

    const sources = [];
    if (usePexels) sources.push('pexels');
    if (usePixabay) sources.push('pixabay');
    if (useYoutube) sources.push('youtube');

    if (sources.length === 0) {
      sources.push('pexels', 'pixabay', 'youtube');
    }

    // Allow custom stock-media hashtags; fall back to tags found in the article.
    const keywordInput = document.getElementById('vdoStockKeywordsInput');
    const customTags = keywordInput ? (keywordInput.value.match(/#?([a-zA-Z][a-zA-Z0-9_\-]{2,})/g) || []) : [];
    const articleTags = (state.articleContent || '').match(/#([a-zA-Z][a-zA-Z0-9_\-]{2,})/g) || [];
    const useCustomKeywords = keywordInput?.dataset.userEdited === 'true';
    const englishKeywords = (useCustomKeywords ? customTags : (customTags.length ? customTags : articleTags))
      .map((tag) => tag.replace(/^#/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\-]+/g, ' ').trim().toLowerCase())
      .filter(Boolean);

    const btn = document.getElementById('btnVdoStockMedia');
    const orig = btn ? btn.innerHTML : '';
    const kwDisplay = englishKeywords.slice(0, 3).map((k) => '#' + k).join(' ');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="animate-spin inline-block"></span> ดึงสื่อ${kwDisplay ? ' (' + kwDisplay + ')' : ''} (${imageCount} รูป / ${videoCount} วิดีโอ)...`;
    }

    const orientation =
      state.selectedResolutionId === '16:9'
        ? 'landscape'
        : state.selectedResolutionId === '1:1'
        ? 'square'
        : 'portrait';

    try {
      const res = await fetch('/api/video/stock-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: state.topic,
          content: state.articleContent,
          keywords: englishKeywords,
          count: Math.max(1, imageCount + videoCount),
          image_count: imageCount,
          video_count: videoCount,
          orientation,
          sources,
          pexels_api_key: pexelsKey,
          pixabay_api_key: pixabayKey,
        }),
      });
      if (!res.ok) throw new Error('Stock media request failed');
      const data = await res.json();
      const items = Array.isArray(data.items) ? data.items : [];

      // Keep only manual user uploads; always clear old stock/topic media so unrelated old media never lingers
      const kept = state.assets.filter(
        (a) =>
          !String(a.id).startsWith('ai-stock-') &&
          !String(a.id).startsWith('wikimedia-') &&
          !String(a.id).startsWith('pexels-') &&
          !String(a.id).startsWith('pixabay-') &&
          !String(a.id).startsWith('youtube-') &&
          !String(a.id).startsWith('post-img-')
      );

      if (items.length > 0) {
        items.forEach((item) => {
          kept.push({
            id: item.id,
            name: item.name,
            type: item.type === 'video' ? 'video' : 'image',
            url: item.url,
            license: item.license,
          });
        });
      }
      state.assets = kept;
      state.lastStockMediaTopic = state.topic;
      syncMediaCache();
      renderAssetsList();
      rebuildVideoSpec();

      if (!silent && typeof window.showToast === 'function') {
        const loadedImgs = items.filter((i) => i.type === 'image').length;
        const loadedVids = items.filter((i) => i.type === 'video').length;
        if (items.length > 0) {
          window.showToast(
            ` ดึงสื่อสำเร็จ: รูปภาพ ${loadedImgs} รูป, วิดีโอ ${loadedVids} คลิป (คีย์เวิร์ด: ${(data.keywords || []).slice(0, 2).join(', ')})`,
            ''
          );
        } else {
          window.showToast(
            ` ไม่พบรูป/วิดีโอจาก Pexels หรือ Pixabay (กรุณาตรวจสอบ API Key หรือจำนวนที่ระบุ)`,
            ''
          );
        }
      }
      return items;
    } catch (err) {
      console.warn('Copyright-free stock fetch notice:', err);
      if (!silent && typeof window.showToast === 'function') {
        window.showToast(`Could not fetch stock media: ${err.message}`, '');
      }
      return [];
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = orig;
      }
      syncStockKeywordInput();
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function downloadLastRenderedVideo() {
    if (!state.lastRenderedBlobUrl) {
      exportCurrentVideo(true);
      return;
    }
    const a = document.createElement('a');
    const safeName = (state.topic || 'ai-video').replace(/[^a-zA-Z0-9ก-๙-_]+/g, '_').slice(0, 40);
    a.href = state.lastRenderedBlobUrl;
    a.download = `${safeName}_${state.selectedResolutionId.replace(':', 'x')}.${state.lastRenderedExt || 'webm'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // ---------------------------------------------------------------------------
  // 13. VIDEO EXPORTER (Adapted from CodeVDO/src/engine/exporter.ts)
  // ---------------------------------------------------------------------------
  async function mixTimelineAudio(spec) {
    const audioClips = [];
    if (spec && Array.isArray(spec.tracks)) {
      for (const track of spec.tracks) {
        if (track.hidden) continue;
        for (const clip of track.clips) {
          if (clip.type === 'audio') {
            const asset = (spec.assets || []).find((a) => a.id === clip.assetId);
            const url = clip.url || clip.src || asset?.url;
            if (url) {
              audioClips.push({ clip, url });
            }
          }
        }
      }
    }

    // Direct fallback from state if not found in spec.tracks
    if (audioClips.length === 0 && state.continuousVoiceAsset?.url) {
      audioClips.push({
        clip: { start: 0, duration: state.continuousVoiceAsset.durationSec, volume: 1 },
        url: state.continuousVoiceAsset.url,
      });
    } else if (audioClips.length === 0 && Array.isArray(state.voiceScenes) && state.voiceScenes.length > 0) {
      let cur = 0;
      state.voiceScenes.forEach((vs) => {
        if (vs.asset?.url) {
          audioClips.push({
            clip: { start: cur, duration: vs.durationSec, volume: 1 },
            url: vs.asset.url,
          });
        }
        cur += (vs.durationSec || 3);
      });
    }

    if (audioClips.length === 0) {
      console.warn('mixTimelineAudio: No audio clips found in spec or state.');
      return null;
    }

    const sampleRate = 48000;
    const totalSamples = Math.ceil(Math.max(1, spec.meta.duration) * sampleRate);
    const offlineCtx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, totalSamples, sampleRate);

    let decodedCount = 0;
    for (const { clip, url } of audioClips) {
      try {
        const res = await fetch(url);
        const arrayBuf = await res.arrayBuffer();
        const decoded = await offlineCtx.decodeAudioData(arrayBuf);
        const source = offlineCtx.createBufferSource();
        source.buffer = decoded;

        const gain = offlineCtx.createGain();
        gain.gain.value = clip.volume ?? 1;
        source.connect(gain);
        gain.connect(offlineCtx.destination);

        const startWhen = Math.max(0, Number(clip.start) || 0);
        const trimOffset = Math.max(0, Number(clip.trimStart) || 0);
        const maxAvail = Math.max(0, decoded.duration - trimOffset);
        if (clip.duration && clip.duration < maxAvail) {
          source.start(startWhen, trimOffset, clip.duration);
        } else {
          source.start(startWhen, trimOffset);
        }
        decodedCount++;
      } catch (e) {
        console.warn('Audio decode notice during export:', e);
      }
    }

    if (decodedCount === 0) {
      console.warn('mixTimelineAudio: Failed to decode any audio clips.');
      return null;
    }

    const rendered = await offlineCtx.startRendering();
    console.log(`[AudioMix] Rendered mixed audio: ${rendered.duration.toFixed(2)}s, ${rendered.numberOfChannels}ch, ${rendered.sampleRate}Hz`);
    return rendered;
  }

  async function exportCurrentVideo(autoDownload = false) {
    if (!state.spec || state.isExporting) return null;

    state.lastExportError = '';
    reportBatchStage('export');

    state.isExporting = true;
    state.isPlaying = false;
    state.mediaCache.audios.forEach((a) => a.pause());

    const btn = document.getElementById('btnVdoExportVideo');
    const progWrap = document.getElementById('vdoExportProgressWrap');
    const progBar = document.getElementById('vdoExportProgressBar');
    const progText = document.getElementById('vdoExportProgressText');

    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="animate-spin inline-block"></span> Step 7: Rendering Final Video...`;
    }
    if (progWrap) progWrap.classList.remove('hidden');

    try {
      const spec = state.spec;
      const fps = spec.meta.fps || 30;
      const duration = spec.meta.duration || 10;
      const totalFrames = Math.max(1, Math.ceil(duration * fps));

      const scale = Number(state.exportScale) || 0.75;
      const rawW = Math.round(spec.meta.width * scale);
      const rawH = Math.round(spec.meta.height * scale);
      const width = rawW % 2 === 0 ? rawW : rawW + 1;
      const height = rawH % 2 === 0 ? rawH : rawH + 1;

      const offCanvas = document.createElement('canvas');
      offCanvas.width = width;
      offCanvas.height = height;
      const ctx = offCanvas.getContext('2d', { alpha: false });

      // Prefer WebM with Opus for 100% audio guarantee in Chromium MediaRecorder
      const mimeCandidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4',
      ];
      let chosenMime = 'video/webm';
      for (const m of mimeCandidates) {
        if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) {
          chosenMime = m;
          break;
        }
      }

      const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';
      const canvasStream = offCanvas.captureStream(fps);
      const videoTrack = canvasStream && canvasStream.getVideoTracks ? canvasStream.getVideoTracks()[0] : null;

      // Mix Google AI Voiceover audio tracks into the exported video stream
      const mixedAudio = await mixTimelineAudio(spec);
      let audioCtx = null;
      let audioSource = null;
      let dest = null;

      if (mixedAudio) {
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)({
            sampleRate: mixedAudio.sampleRate || 48000
          });
          if (audioCtx.state === 'suspended') {
            await audioCtx.resume();
          }
          dest = audioCtx.createMediaStreamDestination();
          audioSource = audioCtx.createBufferSource();
          audioSource.buffer = mixedAudio;
          audioSource.connect(dest);
        } catch (e) {
          console.warn('Could not attach audio stream to recorder:', e);
        }
      }

      const audioTracks = (dest && dest.stream) ? dest.stream.getAudioTracks() : [];
      console.log(`[Export] Video tracks: ${canvasStream.getVideoTracks().length}, Audio tracks: ${audioTracks.length}, MIME: ${chosenMime}`);

      // Create unified MediaStream with both video and audio tracks upfront
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioTracks
      ]);

      let videoBitrate = 3_500_000; // 3.5 Mbps for 720p HD (smooth 30fps)
      if (scale >= 1.0) {
        videoBitrate = 6_000_000; // 6 Mbps for 1080p Full HD
      } else if (scale <= 0.5) {
        videoBitrate = 1_800_000; // 1.8 Mbps for 540p / 360p
      }

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: chosenMime,
        videoBitsPerSecond: videoBitrate,
        audioBitsPerSecond: 192_000,
      });

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const stopPromise = new Promise((resolve, reject) => {
        recorder.onstop = () => {
          if (audioCtx) audioCtx.close().catch(() => {});
          resolve(new Blob(chunks, { type: chosenMime }));
        };
        recorder.onerror = (e) => reject(e);
      });

      const targetDuration = Math.max(1, Number(spec.meta.duration) || 10);
      const scaleX = width / spec.meta.width;
      const scaleY = height / spec.meta.height;

      // Start recorder and voice audio simultaneously at exact T=0
      recorder.start(100);
      if (audioSource) {
        audioSource.start(0);
      }
      const startTime = performance.now();

      await new Promise((resolve) => {
        let isDone = false;
        let animId = null;
        let timerId = null;
        let lastRenderTime = -1;
        let lastRafTime = performance.now();
        const minFrameDelta = 0.85 / fps;

        function recordTick(isRaf = true) {
          if (isDone) return;
          if (isRaf) lastRafTime = performance.now();
          const now = performance.now();
          const elapsed = (now - startTime) / 1000;

          if (elapsed >= targetDuration) {
            isDone = true;
            if (animId) cancelAnimationFrame(animId);
            if (timerId) clearInterval(timerId);

            // Draw final frame at exact target duration
            ctx.save();
            ctx.scale(scaleX, scaleY);
            renderFrame(ctx, spec, targetDuration, state.mediaCache);
            ctx.restore();

            if (videoTrack && typeof videoTrack.requestFrame === 'function') {
              try { videoTrack.requestFrame(); } catch (_) {}
            }

            if (progBar) progBar.style.width = '100%';
            if (progText) {
              progText.innerText = `Step 7: Render Complete! (${targetDuration.toFixed(1)}s / ${targetDuration.toFixed(1)}s)`;
            }
            resolve();
            return;
          }

          // Throttle rendering to ~fps frequency
          if (elapsed - lastRenderTime < minFrameDelta) {
            animId = requestAnimationFrame(recordTick);
            return;
          }
          lastRenderTime = elapsed;

          // Sync active video elements cleanly during export
          for (const track of spec.tracks) {
            if (track.hidden) continue;
            for (const clip of track.clips) {
              if (clip.type === 'video' && elapsed >= clip.start && elapsed <= clip.start + clip.duration) {
                const vid = state.mediaCache.videos.get(clip.assetId || '');
                if (vid && vid.readyState >= 1) {
                  const dur = Math.max(1, Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 10);
                  const target = ((clip.trimStart || 0) + (elapsed - clip.start)) % dur;
                  if (!vid.seeking && Math.abs(vid.currentTime - target) > 0.85) {
                    try {
                      vid.currentTime = target;
                    } catch (_) {}
                  }
                  if (vid.paused && vid.readyState >= 2) {
                    vid.play().catch(() => {});
                  }
                }
              }
            }
          }

          ctx.save();
          ctx.scale(scaleX, scaleY);
          renderFrame(ctx, spec, elapsed, state.mediaCache);
          ctx.restore();

          if (videoTrack && typeof videoTrack.requestFrame === 'function') {
            try { videoTrack.requestFrame(); } catch (_) {}
          }

          const pct = Math.min(100, Math.round((elapsed / targetDuration) * 100));
          if (progBar) progBar.style.width = `${pct}%`;
          if (progText) {
            progText.innerText = `Step 7: Recording ${elapsed.toFixed(1)}s / ${targetDuration.toFixed(1)}s (${pct}%) • ${width}×${height}`;
          }

          animId = requestAnimationFrame(recordTick);
        }

        // Backup timer in case the browser tab is unfocused or throttled
        timerId = setInterval(() => {
          if (!isDone && performance.now() - lastRafTime > 80) {
            recordTick(false);
          }
        }, Math.max(25, Math.floor(1000 / fps)));

        animId = requestAnimationFrame(recordTick);
      });

      state.mediaCache.videos.forEach((v) => {
        if (!v.paused) v.pause();
      });

      recorder.stop();
      const videoBlob = await stopPromise;

      let finalBlob = videoBlob;
      let finalExt = ext;
      if (finalExt !== 'mp4') {
        if (progText) progText.innerText = 'Converting rendered video to MP4…';
        const sourceDataUrl = await blobToDataUrl(videoBlob);
        // MediaRecorder may include commas inside codec parameters, e.g. `codecs=vp9,opus`.
        // Normalize the data URL before sending it to the converter endpoint.
        const videoBase64 = sourceDataUrl.slice(sourceDataUrl.lastIndexOf(',') + 1);
        if (!sourceDataUrl.startsWith('data:') || !videoBase64) throw new Error('ข้อมูลวิดีโอที่ส่งออกไม่สมบูรณ์');
        const normalizedVideoDataUrl = `data:video/webm;base64,${videoBase64}`;
        const convertResponse = await fetch('/api/video/convert-mp4', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ video_data_url: normalizedVideoDataUrl }),
        });
        if (!convertResponse.ok) {
          let detail = 'MP4 conversion failed';
          try { detail = (await convertResponse.json()).detail || detail; } catch (_) {}
          if (convertResponse.status === 404) {
            detail = 'เซิร์ฟเวอร์ยังไม่โหลด API แปลง MP4 รุ่นล่าสุด กรุณาปิดแล้วเปิด start.bat ใหม่';
          }
          throw new Error(detail);
        }
        finalBlob = await convertResponse.blob();
        if (!finalBlob.size || finalBlob.type !== 'video/mp4') throw new Error('MP4 conversion returned an invalid file');
        finalExt = 'mp4';
      }
      const url = URL.createObjectURL(finalBlob);
      const dataUrl = await blobToDataUrl(finalBlob);
      state.lastRenderedBlob = finalBlob;
      state.lastRenderedBlobUrl = url;
      state.lastRenderedDataUrl = dataUrl;
      state.lastRenderedExt = finalExt;

      // STEP 8: Show Final Video Preview Player
      const finalCard = document.getElementById('vdoFinalVideoPreviewCard');
      const finalPlayer = document.getElementById('vdoFinalVideoPlayer');
      const postStatus = document.getElementById('vdoPostStatusBadge');
      if (finalCard) finalCard.classList.remove('hidden');
      if (finalPlayer) {
        finalPlayer.muted = false;
        finalPlayer.volume = 1.0;
        finalPlayer.src = url;
        finalPlayer.load();
        finalPlayer.play().catch(() => {});
      }
      if (postStatus) {
        postStatus.innerText = ` Video Ready (${width}×${height})`;
      }

      if (autoDownload) {
        downloadLastRenderedVideo();
      }

      if (typeof window.showToast === 'function') {
        window.showToast(` Step 8 Ready: Final video (${width}×${height}) rendered for preview & posting!`, '');
      }
      return dataUrl;
    } catch (err) {
      state.lastExportError = err.message || String(err);
      console.error('Export video error:', err);
      if (typeof window.showToast === 'function') {
        window.showToast(`Video render failed: ${err.message}`, '');
      }
      return null;
    } finally {
      state.isExporting = false;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origBtnHtml;
      }
      setTimeout(() => {
        if (progWrap) progWrap.classList.add('hidden');
      }, 3000);
    }
  }

  // ---------------------------------------------------------------------------
  // 13B. AUTOMATED PIPELINE (STEP 4 START -> STEPS 5, 6, 7, 8 -> STEP 9 SEND TO POST)
  // ---------------------------------------------------------------------------
  async function runAutomatedPipelineSteps4To8() {
    const startBtn = document.getElementById('btnVdoStartAutoPipeline');
    const origHtml = startBtn ? startBtn.innerHTML : '';
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.innerHTML = `<span class="animate-spin inline-block"></span> Running Automated Steps 5 → 8...`;
    }

    try {
      // Force Random Template mode & Full Article Voiceover mode
      state.templateMode = 'random';
      state.enableAiVoice = true;
      // Pick a random Google AI voice if user wants full random automation
      const randomVoice = GOOGLE_AI_VOICES[Math.floor(Math.random() * GOOGLE_AI_VOICES.length)];
      if (randomVoice) {
        state.voiceName = randomVoice.id;
        renderVoiceOptions();
      }

      // Step 5A: Auto-fetch copyright-free stock media relevant to article topic
      const autoStockCheck = document.getElementById('vdoAutoStockMediaCheck');
      if (!autoStockCheck || autoStockCheck.checked) {
        await fetchCopyrightFreeMediaForArticle(true);
      }

      // Step 5B & Step 6: Random Template + Generate Voiceover from Article's Post
      await createFullAiVideoFromCurrentArticle();

      // Pause live canvas playback so Step 7 can render cleanly into Step 8 Final Video Player
      state.isPlaying = false;
      state.mediaCache.audios.forEach((a) => a.pause());

      // Step 7 & Step 8: Render Final Video and open Step 8 Final Video Preview Player
      await exportCurrentVideo(false);
    } finally {
      if (startBtn) {
        startBtn.disabled = false;
        startBtn.innerHTML = origHtml;
      }
    }
  }

  const BATCH_VIDEO_STAGES = [
    ['template', 'สุ่มเทมเพลต'], ['media', 'โหลดภาพและวิดีโอ'], ['script', 'เจนบท'],
    ['voice', 'เจนเสียงพากย์'], ['assemble', 'รวมคลิป'], ['export', 'Export']
  ];
  let batchDashboardItems = [];
  let batchOutputDirectoryHandle = null;

  async function chooseBatchOutputDirectory() {
    if (typeof window.showDirectoryPicker !== 'function') {
      window.showToast?.('เบราว์เซอร์นี้เลือกโฟลเดอร์โดยตรงไม่ได้ กรุณาใช้ Chrome หรือ Edge');
      return false;
    }
    try {
      batchOutputDirectoryHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
      const label = document.getElementById('batchClipOutputDirectoryName');
      if (label) label.textContent = `โฟลเดอร์ปลายทาง: ${batchOutputDirectoryHandle.name}`;
      window.showToast?.(`เลือกโฟลเดอร์ ${batchOutputDirectoryHandle.name} แล้ว`);
      return true;
    } catch (error) {
      if (error?.name !== 'AbortError') window.showToast?.(`เลือกโฟลเดอร์ไม่สำเร็จ: ${error.message}`);
      return false;
    }
  }

  function renderBatchDashboard() {
    const rows = document.getElementById('batchDashboardRows');
    const summary = document.getElementById('batchDashboardSummary');
    if (!rows) return;
    const done = batchDashboardItems.filter((item) => item.status === 'done').length;
    const failed = batchDashboardItems.filter((item) => item.status === 'failed').length;
    const active = batchDashboardItems.find((item) => item.status === 'active');
    if (summary) summary.textContent = active
      ? `คลิป ${active.index + 1}/${batchDashboardItems.length} · ${active.stageLabel}`
      : `${done} เสร็จ${failed ? ` · ${failed} ผิดพลาด` : ''} / ${batchDashboardItems.length} คลิป`;
    rows.innerHTML = batchDashboardItems.map((item) => {
      const currentStageIndex = BATCH_VIDEO_STAGES.findIndex(([key]) => key === item.stage);
      const stages = BATCH_VIDEO_STAGES.map(([key, label], index) => {
        const isDone = item.status === 'done' || (currentStageIndex >= 0 && index < currentStageIndex);
        const isCurrent = item.status === 'active' && key === item.stage;
        const className = isDone ? 'bg-emerald-100 text-emerald-800' : isCurrent ? 'bg-blue-600 text-white animate-pulse' : 'bg-slate-100 text-slate-500';
        return `<span class="rounded-md px-2 py-1 text-[10px] font-semibold ${className}">${isDone ? '✓ ' : ''}${label}</span>`;
      }).join('');
      const badgeClass = item.status === 'done' ? 'bg-emerald-100 text-emerald-800' : item.status === 'failed' ? 'bg-rose-100 text-rose-800' : item.status === 'active' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600';
      const badgeText = item.status === 'done' ? 'เสร็จแล้ว' : item.status === 'failed' ? 'ผิดพลาด' : item.status === 'active' ? `กำลัง${item.stageLabel}` : 'รอคิว';
      return `<article class="rounded-xl border border-slate-200 p-3 space-y-2.5"><div class="flex items-start justify-between gap-2"><div class="min-w-0"><h4 class="text-sm font-bold text-slate-900 truncate">${escapeHtml(item.topic)}</h4><p class="text-[11px] text-slate-500">${escapeHtml(item.detail || item.voice || '')}</p></div><span class="shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${badgeClass}">${badgeText}</span></div><div class="flex flex-wrap gap-1.5">${stages}</div>${item.error ? `<p class="text-xs text-rose-700">${escapeHtml(item.error)}</p>` : ''}</article>`;
    }).join('');
  }

  function setBatchDashboardStage(index, stage, detail = '') {
    const item = batchDashboardItems[index];
    if (!item) return;
    item.stage = stage;
    item.stageLabel = BATCH_VIDEO_STAGES.find(([key]) => key === stage)?.[1] || stage;
    item.detail = detail || item.detail;
    item.status = stage === 'done' ? 'done' : stage === 'failed' ? 'failed' : 'active';
    renderBatchDashboard();
  }

  function reportBatchStage(stage, detail = '') {
    if (state.batchRun) setBatchDashboardStage(state.batchRun.index, stage, detail);
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  async function createBatchVideos(items, options = {}) {
    const button = document.getElementById('btnStartBatchClipCreation');
    const progress = document.getElementById('batchClipProgress');
    const styles = CONTENT_STYLE_PRESETS.filter((preset) => preset.id !== 'horror-ghost-story');
    const transitions = ALL_TRANSITIONS.slice();
    if (items.length > styles.length || items.length > transitions.length) {
      window.showToast?.(`สร้างได้ไม่เกิน ${Math.min(styles.length, transitions.length)} คลิปต่อชุด เพื่อให้เทมเพลตและทรานซิชันไม่ซ้ำกัน`);
      return;
    }
    const sourceIds = ['pexels', 'pixabay', 'youtube'];
    if (!sourceIds.some((source) => options.sources?.[source])) {
      window.showToast?.('เลือกแหล่งสื่ออย่างน้อย 1 แหล่งก่อนเริ่ม');
      return;
    }
    const shuffle = (list) => list.map((value) => ({ value, sort: Math.random() })).sort((a, b) => a.sort - b.sort).map((entry) => entry.value);
    const styleBag = shuffle(styles).slice(0, items.length);
    const transitionBag = shuffle(transitions).slice(0, items.length);
    const voiceBag = shuffle(options.voices?.length ? options.voices : [options.primaryVoice || state.voiceName]);
    if (!voiceBag.length) return;
    const voiceCycle = items.map((_, index) => voiceBag[index % voiceBag.length]);
    const outputs = [];
    batchDashboardItems = items.map((item, index) => ({ index, topic: item.topic || `คลิป ${index + 1}`, status: 'pending', stage: '', stageLabel: '', detail: '' }));
    renderBatchDashboard();
    if (button) { button.disabled = true; button.textContent = 'กำลังเตรียมชุดวิดีโอ…'; }
    if (progress) { progress.classList.remove('hidden'); progress.innerHTML = '<div class="font-semibold">เตรียมเริ่มสร้างคลิป…</div><button type="button" class="hidden mt-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white" id="btnDownloadAllBatchClips" onclick="downloadAllBatchClips()">ดาวน์โหลดคลิปที่สร้างทั้งหมด</button><div class="mt-2 space-y-1" id="batchClipOutputLinks"></div>'; }
    const outputLinks = document.getElementById('batchClipOutputLinks');
    try {
      state.templateMode = 'preset';
      state.enableAiVoice = options.enableVoice !== false;
      state.voiceTone = options.voiceTone || state.voiceTone;
      state.voiceEmotion = options.emotion || 'natural';
      state.voiceSpeed = options.voiceSpeed || state.voiceSpeed;
      state.narrationMode = options.narrationMode || state.narrationMode;
      state.selectedFont = options.font || state.selectedFont;
      state.language = options.language || state.language;
      const voiceControls = [
        ['vdoVoiceToneSelect', state.voiceTone], ['vdoVoiceSpeedSelect', state.voiceSpeed],
        ['vdoNarrationModeSelect', state.narrationMode], ['vdoFontSelect', state.selectedFont],
        ['vdoLanguageSelect', state.language], ['vdoEnableAiVoice', state.enableAiVoice],
      ];
      voiceControls.forEach(([id, value]) => {
        const control = document.getElementById(id);
        if (!control) return;
        if (control.type === 'checkbox') control.checked = Boolean(value);
        else control.value = String(value);
      });
      await setStoryDuration(options.duration || 20, false);
      state.exportScale = Number(options.quality) || 0.75;
      const qualitySelects = [document.getElementById('vdoExportScaleSelect'), document.getElementById('vdoExportScaleSelectStep7')];
      qualitySelects.forEach((select) => { if (select) select.value = String(state.exportScale); });
      const imageCount = document.getElementById('vdoStockImageCountInput');
      const videoCount = document.getElementById('vdoStockVideoCountInput');
      if (imageCount) imageCount.value = String(Math.max(0, options.imageCount ?? 10));
      if (videoCount) videoCount.value = String(Math.max(0, options.videoCount ?? 10));
      [['vdoSrcPexels', 'pexels'], ['vdoSrcPixabay', 'pixabay'], ['vdoSrcYoutube', 'youtube']].forEach(([id, key]) => {
        const input = document.getElementById(id);
        if (input) input.checked = Boolean(options.sources?.[key]);
      });
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        state.batchRun = { index, total: items.length };
        state.activeQueueId = null;
        state.topic = item.topic || `คลิป ${index + 1}`;
        state.articleContent = item.content || state.topic;
        state.assets = state.assets.filter((asset) => !/^(ai-stock-|wikimedia-|pexels-|pixabay-|youtube-|post-img-)/.test(String(asset.id)));
        state.lastStockMediaTopic = '';
        const topicInput = document.getElementById('vdoTopicInput');
        const contentInput = document.getElementById('vdoArticleContentInput');
        if (topicInput) topicInput.value = state.topic;
        if (contentInput) contentInput.value = state.articleContent;
        const keywordInput = document.getElementById('vdoStockKeywordsInput');
        if (keywordInput) { keywordInput.dataset.userEdited = 'false'; syncStockKeywordInput(true); }
        const voice = voiceCycle[index];
        state.voiceName = voice;
        const voiceSelect = document.getElementById('vdoVoiceSelect');
        if (voiceSelect) voiceSelect.value = voice;
        state.resolvedStyleId = styleBag[index].id;
        state.transitionMode = transitionBag[index];
        setBatchDashboardStage(index, 'template', `${styleBag[index].name} · ${transitionBag[index]} · เสียง ${voice}`);
        renderTemplateCards();
        saveStudioSettings();
        rebuildVideoSpec();
        if (progress) progress.firstElementChild.textContent = `กำลังสร้างคลิป ${index + 1}/${items.length}: ${state.topic} · ${styleBag[index].name} · ${transitionBag[index]}`;
        if (button) button.textContent = `กำลังสร้างคลิป ${index + 1}/${items.length}…`;
        setBatchDashboardStage(index, 'media');
        await fetchCopyrightFreeMediaForArticle(true);
        await createFullAiVideoFromCurrentArticle();
        setBatchDashboardStage(index, 'export');
        const rendered = await exportCurrentVideo(false);
        if (!rendered || !state.lastRenderedBlobUrl) throw new Error(`ส่งออกคลิปไม่สำเร็จ: ${state.lastExportError || state.topic}`);
        const safeName = state.topic.replace(/[^a-zA-Z0-9ก-๙-_]+/g, '_').slice(0, 50) || `clip_${index + 1}`;
        const filename = `${safeName}_clip${index + 1}_${state.selectedResolutionId.replace(':', 'x')}.mp4`;
        let savedFolderName = '';
        if (batchOutputDirectoryHandle) {
          const permission = await batchOutputDirectoryHandle.queryPermission({ mode: 'readwrite' });
          if (permission !== 'granted' && await batchOutputDirectoryHandle.requestPermission({ mode: 'readwrite' }) !== 'granted') {
            throw new Error('ไม่ได้รับอนุญาตให้เขียนไฟล์ลงโฟลเดอร์ที่เลือก');
          }
          const fileHandle = await batchOutputDirectoryHandle.getFileHandle(filename, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(state.lastRenderedBlob);
          await writable.close();
          savedFolderName = batchOutputDirectoryHandle.name;
        }
        outputs.push({ title: state.topic, url: state.lastRenderedBlobUrl, filename, savedFolderName });
        setBatchDashboardStage(index, 'done', `เทมเพลต ${styleBag[index].name} · ทรานซิชัน ${transitionBag[index]} · เสียง ${voice}`);
        if (outputLinks) {
          const link = document.createElement('a');
          link.href = state.lastRenderedBlobUrl;
          link.download = outputs[outputs.length - 1].filename;
          link.className = 'inline-flex mr-2 mb-1 rounded-lg bg-white border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700';
          link.classList.add('batch-clip-download-link');
          link.textContent = savedFolderName ? `บันทึกแล้ว · คลิป ${index + 1}: ${state.topic}` : `ดาวน์โหลด MP4 คลิป ${index + 1}: ${state.topic}`;
          outputLinks.appendChild(link);
          const downloadAllButton = document.getElementById('btnDownloadAllBatchClips');
          if (downloadAllButton) downloadAllButton.classList.remove('hidden');
        }
      }
      if (progress) progress.firstElementChild.textContent = `สร้างเสร็จ ${outputs.length} คลิป ดาวน์โหลดแยกได้จากปุ่มด้านล่าง`;
      state.batchRun = null;
      renderBatchDashboard();
      window.showToast?.(`สร้างวิดีโอเสร็จ ${outputs.length} คลิปแล้ว`);
      return outputs;
    } catch (error) {
      console.error('Batch video creation failed:', error);
      if (progress) progress.firstElementChild.textContent = `หยุดที่คลิป ${outputs.length + 1}: ${error.message}`;
      if (state.batchRun) setBatchDashboardStage(state.batchRun.index, 'failed', error.message);
      state.batchRun = null;
      renderBatchDashboard();
      window.showToast?.(`สร้างชุดวิดีโอไม่สำเร็จ: ${error.message}`);
      return outputs;
    } finally {
      if (button) { button.disabled = false; button.textContent = 'สร้างและ Export MP4 ที่เลือก'; }
    }
  }

  async function sendRenderedVideoToFacebookPost(toScheduleQueue = false) {
    const topicEl = document.getElementById('vdoTopicInput');
    const contentEl = document.getElementById('vdoArticleContentInput');
    const topic = (topicEl ? topicEl.value.trim() : state.topic) || 'AI Video Post';
    const caption =
      (contentEl && contentEl.value.trim()) ||
      state.subtitlesText ||
      topic;

    // Ensure final video is rendered before sending to post
    if (!state.lastRenderedDataUrl) {
      if (typeof window.showToast === 'function') {
        window.showToast(' Rendering final video first before sending to post...', '');
      }
      const rendered = await exportCurrentVideo(false);
      if (!rendered) return;
    }

    const btnNow = document.getElementById('btnVdoSendToPostNow');
    const btnSched = document.getElementById('btnVdoSendToScheduleQueue');
    const statusBadge = document.getElementById('vdoPostStatusBadge');
    const activeBtn = toScheduleQueue ? btnSched : btnNow;
    const origHtml = activeBtn ? activeBtn.innerHTML : '';

    if (activeBtn) {
      activeBtn.disabled = true;
      activeBtn.innerHTML = `<span class="animate-spin inline-block"></span> ${
        toScheduleQueue ? 'Scheduling...' : 'Publishing to FB...'
      }`;
    }

    try {
      let scheduledTime = null;
      if (toScheduleQueue) {
        if (typeof window.getNextAvailableSlotTime === 'function') {
          scheduledTime = await window.getNextAvailableSlotTime();
        } else {
          const d = new Date(Date.now() + 3600 * 1000);
          scheduledTime = d.toISOString().slice(0, 16);
        }
      }

      const res = await fetch('/api/video/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          caption,
          video_data_url: state.lastRenderedDataUrl,
          scheduled_time: scheduledTime,
          dry_run: false,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to send video post');
      }

      if (toScheduleQueue) {
        if (statusBadge) statusBadge.innerText = ` Scheduled (${scheduledTime})`;
        if (typeof window.showToast === 'function') {
          window.showToast(` Added Final Video + Article to Schedule Queue (${scheduledTime})!`, '');
        }
        if (typeof window.loadSchedules === 'function') {
          window.loadSchedules();
        }
      } else {
        if (statusBadge) statusBadge.innerText = ` Published (ID: ${data.post_id})`;
        if (typeof window.showToast === 'function') {
          window.showToast(` Published Video + Article to Facebook Page! (ID: ${data.post_id})`, '');
        }
        if (typeof window.loadHistory === 'function') {
          window.loadHistory();
        }
      }
    } catch (err) {
      console.error('Send video to post error:', err);
      if (typeof window.showToast === 'function') {
        window.showToast(`Step 9 Notice: ${err.message}`, '');
      }
    } finally {
      if (activeBtn) {
        activeBtn.disabled = false;
        activeBtn.innerHTML = origHtml;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 14. UI RENDERERS FOR CREATE VIDEO PAGE
  // ---------------------------------------------------------------------------
  function renderResolutionCards() {
    const containers = [document.getElementById('vdoResolutionGrid'), document.getElementById('vdoBatchResolutionGrid')].filter(Boolean);
    if (!containers.length) return;

    const cardsHtml = RESOLUTION_PRESETS.map((res) => {
      const active = state.selectedResolutionId === res.id;
      return `
        <button type="button" onclick="window.CodeVDOStudio.selectResolution('${res.id}')"
          class="text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
            active
              ? 'bg-blue-600/15 border-blue-500 ring-2 ring-blue-500/30 text-slate-900 shadow-xs'
              : 'bg-slate-50 border-slate-200 hover:border-blue-300 text-slate-700'
          }">
          <span class="text-xl leading-none mt-0.5">${res.icon}</span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="font-bold text-xs ${active ? 'text-blue-700' : 'text-slate-800'}">${res.label}</span>
              ${active ? '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-600 text-white">Selected</span>' : ''}
            </div>
            <p class="text-[11px] text-slate-500 mt-0.5">${res.sublabel}</p>
          </div>
        </button>
      `;
    }).join('');
    containers.forEach((container) => { container.innerHTML = cardsHtml; });
  }

  function renderTemplateCards() {
    const container = document.getElementById('vdoTemplateGrid');
    if (!container) return;

    const isRandom = state.templateMode === 'random';
    const currentResolved =
      CONTENT_STYLE_PRESETS.find((p) => p.id === state.resolvedStyleId) ||
      CONTENT_STYLE_PRESETS[0];

    const transitionButtons = MEDIA_TRANSITION_PRESETS.map((tr) => {
      const active = (state.transitionMode || 'random-dynamic') === tr.id;
      return `
        <button type="button" onclick="window.CodeVDOStudio.selectTransitionMode('${tr.id}')"
          class="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 ${
            active
              ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-xs ring-2 ring-fuchsia-400/30'
              : 'bg-white text-slate-700 border-slate-200 hover:border-fuchsia-300 hover:bg-fuchsia-50/40'
          }">
          <span>${tr.name}</span>
        </button>
      `;
    }).join('');

    const transitionBar = `
      <div class="p-3 rounded-xl bg-gradient-to-r from-fuchsia-50/80 via-indigo-50/60 to-cyan-50/80 border border-fuchsia-200/80 mb-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap mb-2">
          <div class="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <span> ลูกเล่นตอนเปลี่ยนรูปหรือวิดีโอ (Scene Transition Effects — คลิกเพื่อดูตัวอย่างทันที)</span>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-100 text-fuchsia-800">สมูท 100% ไม่กระพริบดำ</span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${transitionButtons}
        </div>
      </div>
    `;

    const randomCard = `
      <div onclick="window.CodeVDOStudio.selectTemplateMode('random')"
        class="cursor-pointer p-3 rounded-xl border transition-all ${
          isRandom
            ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-400 ring-2 ring-amber-400/30 shadow-xs'
            : 'bg-slate-50 border-slate-200 hover:border-amber-300'
        }">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-1.5">
            <span class="text-base"></span>
            <span class="font-bold text-xs text-slate-900">โหมดสุ่มเทมเพลตอัตโนมัติ (Random Presentation Template จาก 18 สไตล์)</span>
          </div>
          <button type="button" onclick="event.stopPropagation(); window.CodeVDOStudio.pickRandomStylePreset(true);"
            class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] shadow-2xs transition">
             สุ่มเทมเพลตใหม่
          </button>
        </div>
        <p class="text-[11px] text-slate-600 mt-1">
          เทมเพลตที่ใช้อยู่ตอนนี้: <strong class="text-amber-900">${currentResolved.icon || ''} ${currentResolved.name}</strong> <span class="px-1.5 py-0.5 rounded bg-amber-200/70 text-amber-900 font-semibold text-[10px]">${currentResolved.badge}</span>
        </p>
      </div>
    `;

    const presetCards = CONTENT_STYLE_PRESETS.map((preset, idx) => {
      const isDirectlySelected = state.templateMode === preset.id;
      const isRandomlyActive = isRandom && state.resolvedStyleId === preset.id;
      const active = isDirectlySelected || isRandomlyActive;
      const transInfo =
        MEDIA_TRANSITION_PRESETS.find((t) => t.id === preset.defaultTransition) ||
        MEDIA_TRANSITION_PRESETS[0];
      return `
        <button type="button" onclick="window.CodeVDOStudio.selectTemplateMode('${preset.id}')"
          class="text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-1.5 ${
            active
              ? 'bg-indigo-50/95 border-indigo-500 ring-2 ring-indigo-500/30 shadow-xs'
              : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/60'
          }">
          <div>
            <div class="flex items-center justify-between gap-1.5 mb-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="text-base shrink-0">${preset.icon || ''}</span>
                <span class="font-bold text-xs ${active ? 'text-indigo-950' : 'text-slate-800'} truncate">${idx + 1}. ${preset.name}</span>
              </div>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${
                active ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-800'
              } shrink-0">${preset.badge}</span>
            </div>
            <p class="text-[11px] text-slate-600 leading-snug line-clamp-2">${preset.description}</p>
          </div>
          <div class="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-400">
            <span class="truncate">Transition: ${transInfo.icon} ${preset.defaultTransition || 'cross-zoom'}</span>
            ${
              isDirectlySelected
                ? '<span class="text-indigo-700 font-bold shrink-0"> เลือกใช้งานอยู่</span>'
                : isRandomlyActive
                ? '<span class="text-amber-700 font-bold shrink-0"> สุ่มได้เทมเพลตนี้</span>'
                : '<span class="text-slate-400 shrink-0">คลิกดูพรีวิว</span>'
            }
          </div>
        </button>
      `;
    }).join('');

    container.innerHTML =
      transitionBar +
      randomCard +
      `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2.5 max-h-[520px] overflow-y-auto pr-1">${presetCards}</div>`;
  }

  function renderVoiceOptions() {
    const select = document.getElementById('vdoVoiceSelect');
    if (!select) return;

    const studioVoices = GOOGLE_AI_VOICES.filter((v) => v.type === 'Neural Studio');
    const liveVoices = GOOGLE_AI_VOICES.filter((v) => v.type !== 'Neural Studio');

    let html = '';
    html += '<optgroup label=" Microsoft Edge Neural (เสียงธรรมชาติระดับสตูดิโอ ไม่ติดโควตา - แนะนำ)">';
    html += studioVoices
      .map((v) => `<option value="${v.id}" ${v.id === state.voiceName ? 'selected' : ''}>${v.name}</option>`)
      .join('');
    html += '</optgroup>';

    html += '<optgroup label=" Google Gemini Live Voice (AI Multimodal Live)">';
    html += liveVoices
      .map((v) => `<option value="${v.id}" ${v.id === state.voiceName ? 'selected' : ''}>${v.name}</option>`)
      .join('');
    html += '</optgroup>';

    select.innerHTML = html;
  }

  function renderVideoQueueList() {
    updateQueueCountBadge();
    const container = document.getElementById('vdoQueueListContainer');
    if (!container) return;

    if (state.queue.length === 0) {
      container.innerHTML = `
        <div class="p-5 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-400 space-y-2">
          <div class="text-2xl"></div>
          <div class="font-semibold text-slate-600">No articles in Video Queue yet</div>
          <p class="text-slate-500">ยังไม่มีบทความในคิววิดีโอ สามารถกดเลือกเนื้อหาที่เคยทำไว้แต่ยังไม่ได้โพสต์มาลงคิวได้ทันที</p>
          <div class="pt-1">
            <button type="button" onclick="if (typeof openUnpostedContentPickerModal === 'function') openUnpostedContentPickerModal();"
              class="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm inline-flex items-center gap-1.5 transition-all">
              <span></span> เลือกเนื้อหาที่ทำไว้ (ยังไม่ได้โพสต์)
            </button>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = state.queue
      .map((item, idx) => {
        const active = item.id === state.activeQueueId;
        const statusBadge =
          item.status === 'ready'
            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]"> Video Ready</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]"> Queued</span>`;

        return `
          <div onclick="window.CodeVDOStudio.selectVideoQueueItem('${item.id}', false)"
            class="cursor-pointer p-3 rounded-xl border transition-all flex items-start justify-between gap-2.5 ${
              active
                ? 'bg-blue-50/90 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                : 'bg-white border-slate-200 hover:border-blue-300'
            }">
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-1.5 py-0.5 rounded bg-slate-800 text-white font-bold text-[10px]">#${idx + 1}</span>
                ${statusBadge}
                <span class="text-[10px] text-slate-400">${item.createdAt || ''}</span>
              </div>
              <div class="font-bold text-xs text-slate-900 truncate">${item.topic}</div>
              <div class="text-[11px] text-slate-500 line-clamp-1">${(item.content || '').slice(0, 90)}</div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" onclick="event.stopPropagation(); window.CodeVDOStudio.selectVideoQueueItem('${item.id}', true)"
                class="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-[11px] shadow-xs"
                title="Generate Video + Google AI Voiceover immediately">
                 Build Now
              </button>
              <button type="button" onclick="window.CodeVDOStudio.removeVideoQueueItem('${item.id}', event)"
                class="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 text-xs"
                title="Remove from queue">
                
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderAssetsList() {
    const container = document.getElementById('vdoAssetsList');
    if (!container) return;

    const visualAssets = state.assets.filter((a) => a.type === 'image' || a.type === 'video');
    const imgCount = visualAssets.filter((a) => a.type === 'image').length;
    const vidCount = visualAssets.filter((a) => a.type === 'video').length;

    // Update live badge counters if present
    const countBadge = document.getElementById('vdoAssetCountBadge');
    if (countBadge) {
      countBadge.innerHTML = `<span class="text-cyan-400 font-bold">${imgCount} รูป</span><span class="text-slate-500">•</span><span class="text-amber-400 font-bold">${vidCount} คลิป</span>`;
    }

    if (visualAssets.length === 0) {
      container.innerHTML = `<div class="w-full py-2.5 px-4 text-center text-xs text-slate-400 font-medium bg-slate-900/50 rounded-xl border border-dashed border-slate-800 flex items-center justify-center gap-1.5"><span class="text-sm"></span> ยังไม่มีสื่อในคลัง (กด <b>ดึงสื่ออัตโนมัติ</b> หรือ <b>อัปโหลดไฟล์</b>)</div>`;
      return;
    }

    container.innerHTML = visualAssets
      .map((a) => {
        const isVid = a.type === 'video';
        const srcText = String(a.id).startsWith('pixabay-')
          ? 'Pixabay'
          : String(a.id).startsWith('pexels-')
          ? 'Pexels'
          : 'Upload';

        const badgeColor = String(a.id).startsWith('pixabay-')
          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30'
          : String(a.id).startsWith('pexels-')
          ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/30'
          : 'bg-purple-950/80 text-purple-300 border-purple-500/30';

        const thumb = isVid
          ? `<video src="${a.url}" class="w-full h-full object-cover rounded-lg bg-black" muted playsinline preload="metadata"></video>`
          : `<img src="${a.url}" class="w-full h-full object-cover rounded-lg bg-slate-800" alt="${a.name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2260%22 height=%2240%22><rect fill=%22%23334155%22 width=%2260%22 height=%2240%22/></svg>'">`;

        return `
          <div class="relative group shrink-0 w-16 h-14 rounded-xl overflow-hidden border border-slate-700 hover:border-cyan-400 transition-all bg-slate-800 shadow-sm" title="${a.name}">
            ${thumb}
            ${isVid ? `<span class="absolute inset-0 flex items-center justify-center pointer-events-none text-white text-[10px] bg-black/30 font-bold">▶</span>` : ''}
            <span class="absolute bottom-1 left-1 px-1 py-0.2 rounded border ${badgeColor} font-bold text-[8px] leading-tight">${srcText}</span>
            <button type="button" onclick="window.CodeVDOStudio.removeVideoAsset('${a.id}')"
              class="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-600/95 hover:bg-rose-500 text-white text-[9px] items-center justify-center hidden group-hover:flex transition shadow-sm"
              title="ลบสื่อนี้"></button>
          </div>
        `;
      })
      .join('');
  }

  function renderTimelineTracks() {
    const container = document.getElementById('vdoTimelineTracksContainer');
    if (!container || !state.spec) return;

    const dur = Math.max(1, state.spec.meta.duration);

    container.innerHTML = state.spec.tracks
      .map((track) => {
        const clipsHtml = track.clips
          .map((clip) => {
            const leftPct = Math.min(100, Math.max(0, (clip.start / dur) * 100));
            const widthPct = Math.min(100 - leftPct, Math.max(2, (clip.duration / dur) * 100));
            let colorClass = 'bg-blue-600/80 border-blue-400';
            if (clip.type === 'text') colorClass = 'bg-amber-500/85 border-amber-300 text-slate-950';
            if (clip.type === 'subtitle') colorClass = 'bg-emerald-600/80 border-emerald-400';
            if (clip.type === 'audio') colorClass = 'bg-purple-600/85 border-purple-400';
            if (clip.type === 'waveform' || clip.type === 'particles')
              colorClass = 'bg-indigo-600/70 border-indigo-400';

            const label = clip.text || clip.voiceText || clip.name || clip.type;
            return `
              <div style="left: ${leftPct}%; width: ${widthPct}%;"
                onclick="window.CodeVDOStudio.seekTo(${clip.start})"
                class="absolute top-1 bottom-1 rounded-md border px-1.5 flex items-center overflow-hidden cursor-pointer text-[10px] font-semibold truncate ${colorClass}"
                title="${String(label).replace(/"/g, '&quot;')} (${clip.start}s - ${(clip.start + clip.duration).toFixed(1)}s)">
                ${String(label).replace(/\n/g, ' ')}
              </div>
            `;
          })
          .join('');

        return `
          <div class="flex items-center gap-2 text-xs">
            <div class="w-36 shrink-0 font-semibold text-slate-300 truncate text-[11px]">${track.name}</div>
            <div class="relative flex-1 h-7 bg-slate-800/90 rounded-lg overflow-hidden border border-slate-700/80">
              ${clipsHtml}
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ---------------------------------------------------------------------------
  // 15. INITIALIZATION & GLOBAL EXPORT
  // ---------------------------------------------------------------------------
  function initVideoStudio() {
    const refineBtn = document.getElementById('btnVdoRefineScript');
    if (refineBtn) {
      refineBtn.disabled = false;
      refineBtn.innerHTML = `<span></span> ให้ Google AI เกลาเป็นบทพูดคลิปสั้นทันที (TikTok/Reels)`;
    }
    loadQueueFromStorage();
    loadStockApiKeys();
    loadStockMediaDefaults();
    loadStudioSettings();
    if (state.voiceTone !== 'horror') {
      if (state.resolvedStyleId === 'horror-ghost-story') {
        state.resolvedStyleId = 'slide-zoom';
      }
      if (state.templateMode === 'horror-ghost-story') {
        state.templateMode = 'random';
      }
    }
    updateSlideIntervalUI();
    renderResolutionCards();
    renderTemplateCards();
    renderVoiceOptions();

    // Auto-balance existing queue items in localStorage
    if (Array.isArray(state.queue)) {
      state.queue.forEach((q) => {
        if (q && q.content) {
          q.content = balanceArticleHashtagsSync(q.content, q.topic);
        }
      });
      saveQueueToStorage();
    }
    const curContentEl = document.getElementById('vdoArticleContentInput');
    const curTopicEl = document.getElementById('vdoTopicInput');
    if (curContentEl && curContentEl.value) {
      const balanced = balanceArticleHashtagsSync(curContentEl.value, curTopicEl ? curTopicEl.value : state.topic);
      if (balanced !== curContentEl.value) {
        curContentEl.value = balanced;
        state.articleContent = balanced;
      }
    }

    const stockKeywordsInput = document.getElementById('vdoStockKeywordsInput');
    if (stockKeywordsInput) {
      syncStockKeywordInput(true);
      stockKeywordsInput.addEventListener('input', () => {
        stockKeywordsInput.dataset.userEdited = 'true';
        syncStockKeywordInput();
      });
    }
    ['vdoStockImageCountInput', 'vdoStockVideoCountInput'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', () => syncStockKeywordInput());
    });

    if (curContentEl && !curContentEl.__hasHashtagBalanceListener) {
      curContentEl.__hasHashtagBalanceListener = true;
      curContentEl.addEventListener('blur', () => {
        const balanced = balanceArticleHashtagsSync(curContentEl.value, state.topic);
        if (balanced !== curContentEl.value) {
          curContentEl.value = balanced;
          state.articleContent = balanced;
          if (state.activeQueueId) {
            const item = state.queue.find((q) => q.id === state.activeQueueId);
            if (item) {
              item.content = balanced;
              saveQueueToStorage();
            }
          }
        }
      });
    }

    if (state.queue.length > 0 && state.queue[0]?.id) {
      selectVideoQueueItem(state.queue[0].id, false);
    } else {
      renderVideoQueueList();
      renderAssetsList();
      rebuildVideoSpec();
    }
    startAnimationLoop();
  }

  window.CodeVDOStudio = {
    state,
    init: initVideoStudio,
    selectResolution,
    selectTemplateMode,
    selectTransitionMode,
    setStoryDuration,
    onStoryDurationSelectChange,
    toggleCustomDurationInput,
    applyCustomDurationFromInput,
    ensureDurationOption,
    removeCustomDuration,
    deleteCurrentCustomDuration,
    setSelectedFont,
    saveStudioSettings,
    loadStudioSettings,
    saveStockMediaDefaults,
    loadStockMediaDefaults,
    pickRandomStylePreset,
    balanceArticleHashtagsSync,
    addPostsToVideoQueue,
    selectVideoQueueItem,
    removeVideoQueueItem,
    clearVideoQueue,
    refineArticleIntoShortScript,
    previewSelectedGoogleVoice,
    createFullAiVideoFromCurrentArticle,
    rebuildVideoSpec,
    handleUploadMediaFiles,
    fetchCopyrightFreeMediaForArticle,
    saveStockApiKeysToLocal,
    saveStockApiKeysToServer,
    removeVideoAsset,
    exportCurrentVideo,
    downloadLastRenderedVideo,
    runAutomatedPipelineSteps4To8,
    createBatchVideos,
    chooseBatchOutputDirectory,
    sendRenderedVideoToFacebookPost,
    togglePlay() {
      state.isPlaying = !state.isPlaying;
      renderCurrentFrame();
    },
    restart() {
      state.currentTime = 0;
      state.isPlaying = true;
      renderCurrentFrame();
    },
    seekTo(sec) {
      state.currentTime = Math.max(0, Number(sec) || 0);
      renderCurrentFrame();
    },
    setVoiceName(v) {
      state.voiceName = v;
      saveStudioSettings();
    },
    setVoiceTone(tone) {
      state.voiceTone = tone;
      saveStudioSettings();
    },
    setVoiceSpeed(speed) {
      state.voiceSpeed = speed;
      saveStudioSettings();
    },
    setEnableAiVoice(checked) {
      state.enableAiVoice = Boolean(checked);
      saveStudioSettings();
    },
    setNarrationMode(mode) {
      state.narrationMode = mode;
      saveStudioSettings();
      if (state.spec) {
        rebuildVideoSpec();
      }
    },
    setLanguage(lang) {
      state.language = lang === 'en' ? 'en' : 'th';
      saveStudioSettings();
    },
    setSceneCount(n) {
      state.sceneCount = Math.max(3, Math.min(25, parseInt(n, 10) || 5));
      saveStudioSettings();
    },
    setExportScale(s) {
      const scale = Number(s) || 0.75;
      state.exportScale = scale;
      const s1 = document.getElementById('vdoExportScaleSelect');
      const s7 = document.getElementById('vdoExportScaleSelectStep7');
      if (s1 && s1.value !== String(scale)) s1.value = String(scale);
      if (s7 && s7.value !== String(scale)) s7.value = String(scale);
      saveStudioSettings();
      if (typeof window.showToast === 'function') {
        const label = scale >= 1.0 ? '1080p Full HD' : scale >= 0.75 ? '720p HD' : scale >= 0.5 ? '540p SD' : '360p Draft';
        window.showToast(`ตั้งค่าความชัด Export: ${label}`, '');
      }
    },
    setSlideIntervalMode,
    setCustomSlideInterval,
    updateSlideIntervalUI,
  };

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initVideoStudio, 150);
  });
})();
