# 🎨 UI/UX Redesign Specification & Architecture Brief
> **Project**: AI Facebook Auto-Poster & AI Video Studio (AIPostFB)  
> **Target Audience for this document**: Google Stitch / AI UI Designer / Front-End Architect  
> **Core Objective**: Redesign the entire application UI from a cluttered, complex multi-step layout into a clean, modern, intuitive, and cohesive SaaS Dashboard.

---

## 📌 1. Executive Summary & Product Vision

**AIPostFB** is an all-in-one content creation and social automation platform for Facebook Page creators and social media marketers. It combines 3 core engines into a single local web app:
1. **AI Content Studio**: Generates high-engaging Facebook posts (1 to 100 posts at a time) using Google Gemini, complete with text banners, draft management, and a live Facebook feed simulator.
2. **Auto-Pilot Scheduler & Daily Time Slots**: Organizes posts into daily peak-hour time slots (e.g. 5 times/day), batch-schedules posts across days/weeks, and automatically publishes them to Facebook.
3. **CodeVDO AI Video Studio**: Automatically turns articles and drafts into short-form videos (Reels, TikTok, Shorts 9:16 / 16:9) featuring 18 motion graphic templates, Google Gemini AI Live Voiceover, synchronized kinetic subtitles, royalty-free stock footage, and direct video publishing.

---

## ⚠️ 2. Current UX Pain Points (Why it feels cluttered & hard to use)

1. **Information Overload & Crammed Layout**:
   - The Video Studio tab currently has **9 numbered steps** stacked on a single screen with dozens of buttons, dropdowns, badges, and sliders.
   - Users are overwhelmed trying to understand which step to do first.
2. **Inconsistent Visual Themes**:
   - The Content Studio uses a light, gradient-heavy style with bright pastel badges.
   - The Video Player section switches abruptly to a dark cyber-slate style.
   - The UI lacks a unified design language, typography hierarchy, and spacing system.
3. **Scattered Actions & Workflow Friction**:
   - Buttons to "Send to Video Studio", "Send to Queue", "Save Draft", and "Export CSV" compete for attention simultaneously.
   - Switching between drafts, batches, and schedules requires opening multiple separate modals.
4. **Too Many Modals & Popups**:
   - Modals exist for Post Preview, Slot Allocation, Batch Scheduling, and Unposted Content Picker. Several modals have overlapping purposes.
5. **Lack of Progressive Disclosure**:
   - Advanced settings (API keys, Pexels/Pixabay image counts, timeline tracks, export scale) are always visible instead of being tucked away cleanly.

---

## 🗺️ 3. Information Architecture (Proposed Clean Structure)

The new design should adopt a modern **SaaS Dashboard Archetype** with a **Collapsible Left Sidebar** and a **Topbar with Live Status Badges**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ TOPBAR: Brand Logo | Active Page Name | AI Gemini Status 🟢 | FB Page 🟢 | Scheduler 🟢 │
├──────────────┬─────────────────────────────────────────────────────────────────────────┤
│ SIDEBAR      │ MAIN CONTENT AREA                                                       │
│              │                                                                         │
│ ✍️ Studio     │ [Dynamic View Based on Selected Navigation]                             │
│ 📅 Schedule  │                                                                         │
│ 🎬 Video Lab │                                                                         │
│ 📂 Library   │                                                                         │
│ ⚙️ Settings  │                                                                         │
│ 📋 Logs      │                                                                         │
└──────────────┴─────────────────────────────────────────────────────────────────────────┘
```

---

## 🖥️ 4. Detailed View-by-View Specifications

---

### View 1: ✍️ Content Studio (AI Generator & Editor)
> **Goal**: Rapidly generate, refine, and review batches of Facebook content.

#### 4.1 Input & Prompt Bar (Clean Card)
- **Topic Input**: Large, clean search-like input with placeholder and quick `🎲 Random Idea` pill button.
- **Batch Generator Controls (Grouped in single inline row or drawer)**:
  - **Count Preset**: Quick chips `[ 1 ]` `[ 3 ]` `[ 5 ]` `[ 10 ]` `[ 30 ]` `[ Custom ]`.
  - **Tone of Voice Dropdown**: Friendly / Authority / Storytelling / Viral Meme / Soft-sell.
  - **Niche Tag**: Quick text tag (e.g. "Personal Growth", "Business").
  - **Visual Mode**: Graphic Banner vs Image.
- **Primary CTA**: Big prominent button: `✨ Generate Content with AI`
- **Progressive Stream Bar**: Clean slim progress bar showing `Generating post 3 of 10...` with real-time feedback.

#### 4.2 Split View (50/50 or 60/40)
- **Left Column: Content Editor**:
  - **Batch Navigator Header**: Dropdown selector `#1 of 10: Topic Title` + `< Previous` / `Next >` buttons + Batch total counter.
  - **Topic Field**: Editable single-line headline input.
  - **Caption Editor**: Clean rich textarea with live character/word count.
  - **Editor Bottom Toolbar**:
    - `💾 Save Draft` (Primary secondary action)
    - `🎬 Send to Video Studio` (Rose accent)
    - `⏰ Schedule This Post` (Time badge)
    - `⚡ Allocate Batch into Daily Slots` (Batch action)
    - `📥 Export CSV`
- **Right Column: Live Facebook Feed Simulator**:
  - Pixel-perfect Facebook feed card mockup (Profile picture, Page Name, timestamp "Just now · 🌐").
  - Bold post headline + formatted caption with line breaks.
  - Visual container: Graphic text banner or AI image preview with 1-click `Copy Prompt` button.
  - Interactive Action Bar at bottom:
    - `🚀 Publish to Facebook Page Now` (With "Dry-Run" test checkbox toggle)

---

### View 2: 📅 Schedule & Queue (Auto-Pilot Calendar)
> **Goal**: Effortlessly plan posting schedules and visualize post distribution across daily slots.

#### 4.1 Daily Posting Slots Strip (Top Section)
- Visual row of active posting slots (e.g., 5 cards per day):
  - Card 1: `08:30` — Morning Kickoff
  - Card 2: `11:45` — Lunch Break
  - Card 3: `14:00` — Afternoon Focus
  - Card 4: `17:30` — Commute / Evening
  - Card 5: `20:00` — Prime Time Chill
- Quick action: `➕ Add Slot` or edit existing times inline.
- Smart allocation badge: "10 posts will automatically fill Today (5) and Tomorrow (5)".

#### 4.2 Queue List & Calendar View (Bottom Section)
- **View Switcher Tabs**: `📋 Table View` | `🗂️ Kanban / Card View` | `📆 Monthly Calendar View`.
- **Batch Action Bar**:
  - `Select All` checkbox
  - `🗑️ Delete Selected (X)`
  - `🎬 Send Selected to Video Studio`
  - `🧹 Clear Entire Queue`
  - `🔄 Refresh Queue`
- **Queue Item Card / Row**:
  - Scheduled time badge (`Today 20:00` / `Tomorrow 08:30`)
  - Topic & caption snippet
  - Media thumbnail (if image or video is attached)
  - Status badge: `⏳ Pending` | `✅ Published` | `⚠️ Failed`
  - 1-Click Actions: `Preview Post`, `Publish Now`, `Delete`.

---

### View 3: 🎬 AI Video Studio (CodeVDO Studio)
> **Goal**: Turn written articles into high-retention short-form videos (Reels/TikTok/Shorts) with zero video editing experience.

#### 3.1 Step Simplification (Combine 9 steps into 3 logical phases)

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: Content & Script  │ Phase 2: Style & Voice  │ Phase 3: Preview & Export │
└────────────────────────────────────────────────────────────────────────┘
```

#### Phase 1: Content & Script (Source Selection)
- **Import Drawer / Selector**:
  - `📂 Select Unposted Draft / Article` (Opens quick picker)
  - Or type/paste new Topic & Article text directly.
- **Script Refinement Button**:
  - `✨ AI Polish into Short-Form Voiceover Script (TikTok/Reels style, no polite filler particles)`
- **Synced Subtitles Box**: Editable lines where 1 line = 1 spoken subtitle cue matching voiceover 100%.

#### Phase 2: Style, Voice & Duration
- **Aspect Ratio Selector (Visual Pill Cards)**:
  - `9:16 Vertical` (TikTok / Reels / Shorts - 1080×1920)
  - `16:9 Landscape` (YouTube / Facebook Feed - 1920×1080)
  - `1:1 Square` (Instagram / FB - 1080×1080)
- **Template Carousel / Grid (18 Modern Presets)**:
  - Clean card gallery with style names, color accent previews, and animated transition types (Flip, Zoom, Iris, Whip Slide, Glitch, etc.).
- **Voiceover & Speech Configuration**:
  - **Google Gemini Live Voice**: Dropdown with sound test preview button `🔊 Preview Voice`.
  - **Story Duration**: Quick chips `15s` | `20s` | `30s` | `45s` | `60s`.
  - **Thai Typography (Google Fonts)**: Kanit, Prompt, Sarabun, Mitr, Chakra Petch, etc.
- **Stock Media Settings (Accordion / Collapsible)**:
  - Checkboxes for Pexels / Pixabay sources.
  - Image & Video counts inputs with `💾 Save Defaults` button.

#### Phase 3: Preview Stage & Render Output
- **Live Canvas Player**:
  - Responsive video player container with real-time motion preview.
  - Play / Pause / Restart controls and interactive timeline scrubber.
- **Primary Render Actions**:
  - `🚀 1-Click Auto Pipeline`: Runs auto stock search → voice synthesis → final render.
  - `🎬 Render MP4 File`
  - `🚀 Publish Video to Facebook Page`
  - `📅 Add Video to Schedule Queue`
  - `📥 Download MP4`

---

### View 4: 📂 Drafts & Content Library (All Unposted Items)
> **Goal**: Central repository for all articles, drafts, and ideas that have not yet been posted or converted to video.

- **Filter Tabs**:
  - `All Unposted` (Total count)
  - `⏳ Schedule Queue`
  - `🤖 AI Drafts`
  - `📝 Editor In-Progress`
- **Search Bar**: Real-time filter by keyword/topic.
- **Bulk Actions**:
  - Select All checkbox
  - `📥 Send Selected to Video Studio Queue`
  - `🗑️ Delete Selected`
- **Draft Cards**:
  - Card shows topic, caption preview, character count, creation date, and origin tag.
  - Quick buttons on each card: `Use in Editor`, `Build Video`, `Delete`.

---

### View 5: ⚙️ System Settings & API Connections
> **Goal**: Painless setup of credentials without editing raw config files.

- Card-based layout with real-time status badges:
  1. **Google Gemini API Key**: Input with show/hide password, "Get Free Key ↗" link, and live validation status (`🟢 Connected`).
  2. **Facebook Page Configuration**:
     - Facebook Page ID input
     - Facebook Page Access Token (Never-expiring token recommendation & Graph API Explorer link)
     - Connection status indicator (`🟢 Ready to Post` / `🔴 Token Expired`).
  3. **Pexels & Pixabay API Keys**: Optional stock media credentials.
- **Bottom Save Bar**: Sticky save button `💾 Save Settings to .env (Instant Live Reload)`.

---

### View 6: 📋 Activity & Audit Logs
> **Goal**: Transparent logs for troubleshooting and tracking Facebook API calls.

- Filter chips: `All` | `INFO` | `SUCCESS` | `ERROR`.
- Actions: `🔄 Refresh`, `📥 Export JSON`, `📊 Export CSV`, `🧹 Clear Logs`.
- Clean tabular data: Timestamp, Level Badge, Action Name, Payload/Message snippet.

---

## 🎨 5. Design System Recommendations for Google Stitch

### 5.1 Color Palette
- **Brand Primary**: Deep Indigo / Electric Blue (`#3B82F6` / `#2563EB`)
- **Video Accent**: Rose / Fuchsia (`#E11D48` / `#EC4899`)
- **Success / Scheduled**: Emerald Green (`#10B981` / `#059669`)
- **Warning / Pending**: Amber / Gold (`#F59E0B` / `#D97706`)
- **Neutral Dark (Sidebar & Canvas)**: Slate 900 (`#0F172A`), Slate 800 (`#1E293B`)
- **Neutral Light (App Background)**: Cool Gray 50 (`#F8FAFC`), Pure White (`#FFFFFF`)

### 5.2 Typography
- **UI Headers & Titles**: `Kanit` or `Prompt` (Thai & English support, modern sans-serif)
- **Body & Captions**: `Sarabun` or `Inter` (High legibility at small sizes)
- **Timecodes & IDs**: `JetBrains Mono` or standard `monospace`

### 5.3 Component Guidelines
- **Corners**: Rounded-2xl (`16px`) for primary cards, Rounded-xl (`12px`) for buttons and inputs.
- **Elevation**: Subtle soft shadows (`shadow-sm`, `shadow-md`), avoiding harsh borders.
- **Micro-interactions**: Subtle hover state transitions (`transition-all duration-200`), spinner states for all AI network calls.
- **Responsive Behavior**:
  - Desktop (>1200px): 2-column split view (Controls + Live Preview).
  - Tablet/Mobile (<1024px): Stacked tabbed view with sticky bottom action bar.

---

## 🚀 6. Next Steps for Implementation

1. **Provide this file (`UI_DESIGN_SPEC.md`) to Google Stitch** to generate the modern Figma/HTML/Tailwind layout.
2. **Review Stitch's proposed design** for component modularity.
3. **Plug existing JS hooks & API endpoints** into the new UI elements cleanly.
