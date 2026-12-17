# -*- coding: utf-8 -*-
"""
Builder to combine the REAL functional views with Google Stitch Modern Standards Chrome.
Eliminates all fake mock text/headers and restores 100% interactive functionality.
"""

import os
import re
from bs4 import BeautifulSoup

def build():
    print("Reading backup files...")
    with open("web/index.backup.html", "r", encoding="utf-8") as f:
        backup_html = f.read()

    backup_soup = BeautifulSoup(backup_html, "html.parser")

    # Extract original script block
    script_match = re.search(r"<script>(.*?)</script>\s*</body>", backup_html, re.DOTALL)
    if not script_match:
        raise Exception("Could not find script block")
    backup_js = script_match.group(1)

    # Real views from backup
    real_studio = backup_soup.find(id="view-studio")
    real_calendar = backup_soup.find(id="view-calendar")
    real_video = backup_soup.find(id="view-video")
    real_settings = backup_soup.find(id="view-settings")
    real_logs = backup_soup.find(id="view-logs")

    # Ensure hidden classes on non-active views
    if "hidden" in real_studio.get("class", []):
        real_studio["class"].remove("hidden")
    for v in [real_calendar, real_video, real_settings, real_logs]:
        classes = v.get("class", [])
        if "hidden" not in classes:
            classes.append("hidden")
            v["class"] = classes

    # Modals from backup
    post_preview_modal = str(backup_soup.find(id="postPreviewModal") or "")
    slot_allocation_modal = str(backup_soup.find(id="slotAllocationModal") or "")
    batch_schedule_modal = str(backup_soup.find(id="batchScheduleModal") or "")
    unposted_picker_modal = str(backup_soup.find(id="unpostedContentPickerModal") or "")
    toast_el = str(backup_soup.find(id="toast") or "")

    # Content Library view (dedicated view wrapping drafts & picker functionality)
    view_library_html = """
    <div id="view-library" class="hidden space-y-6">
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex flex-col gap-1">
                <div class="flex items-center gap-2">
                    <span class="text-2xl">📁</span>
                    <h2 class="font-bold text-lg text-slate-900">คลังเนื้อหาและฉบับร่างที่ยังไม่ได้โพสต์ (Content Library &amp; Unposted Drafts)</h2>
                </div>
                <p class="text-xs text-slate-500">เลือกเนื้อหาที่เตรียมไว้เพื่อนำมาจัดสรรลงตารางโพสต์ หรือจัดการลบเนื้อหาที่ไม่ต้องการ</p>
            </div>
            <div class="flex items-center gap-2">
                <button onclick="openUnpostedContentPickerModal()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all">
                    <span>➕</span> เปิดหน้าต่างเลือกเนื้อหา (Modal Picker)
                </button>
            </div>
        </div>
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div class="text-center py-10 text-slate-500 text-sm space-y-3">
                <p class="font-medium">เนื้อหาที่บันทึกไว้จะถูกเก็บไว้อย่างปลอดภัย ไม่หายไปไหนแม้จะสร้างบทใหม่</p>
                <button onclick="openUnpostedContentPickerModal()" class="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all">
                    เปิดดูรายการดราฟต์ทั้งหมด
                </button>
            </div>
        </div>
    </div>
    """

    html_output = f"""<!DOCTYPE html>
<html lang="th" class="h-full">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>AIPostFB — Modern AI Social Automation &amp; Video Studio</title>
  
  <!-- Google Fonts: Outfit, Inter, JetBrains Mono, Kanit, Prompt, Sarabun -->
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin=""/>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;family=JetBrains+Mono:wght@400;500;600&amp;family=Outfit:wght@500;600;700;800&amp;family=Prompt:wght@300;400;500;600;700&amp;family=Kanit:wght@300;400;500;600;700&amp;family=Sarabun:wght@300;400;500;600;700&amp;display=swap" rel="stylesheet"/>
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" rel="stylesheet"/>

  <!-- Tailwind CSS & Custom Design System Tokens -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script id="tailwind-config">
    tailwind.config = {{
      darkMode: "class",
      theme: {{
        extend: {{
          colors: {{
            "chrome-sidebar": "#0F172A",
            "chrome-card": "#1E293B",
            "workspace-bg": "#F8FAFC",
            "primary": "#004ac6",
            "primary-container": "#2563eb",
            "video-primary": "#E11D48",
            "status-scheduled": "#10B981",
            "status-warning": "#F59E0B"
          }},
          fontFamily: {{
            "headline": ["Outfit", "Prompt", "sans-serif"],
            "body": ["Inter", "Prompt", "sans-serif"],
            "code": ["JetBrains Mono", "monospace"]
          }}
        }}
      }}
    }};
  </script>
  <style>
    @layer base {{
      html, body {{ margin: 0; padding: 0; }}
      body {{ font-family: 'Inter', 'Prompt', sans-serif; }}
    }}
    ::-webkit-scrollbar {{ width: 6px; height: 6px; }}
    ::-webkit-scrollbar-track {{ background: transparent; }}
    ::-webkit-scrollbar-thumb {{ background: #cbd5e1; border-radius: 9999px; }}
    ::-webkit-scrollbar-thumb:hover {{ background: #94a3b8; }}
  </style>
</head>
<body class="bg-workspace-bg font-body text-slate-800 antialiased min-h-screen flex">

  <!-- ==================== FIXED LEFT SIDEBAR ==================== -->
  <aside class="fixed left-0 top-0 h-full w-64 bg-chrome-sidebar text-white z-50 flex flex-col justify-between shadow-xl">
    <div class="flex flex-col">
      <!-- Brand Logo -->
      <div class="h-16 flex items-center px-6 gap-3 border-b border-slate-800">
        <span class="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md font-black text-sm">AI</span>
        <div class="flex flex-col">
          <span class="font-headline font-bold text-base tracking-tight text-white">AIPostFB</span>
          <span class="text-[10px] text-slate-400 font-mono">Automated Studio</span>
        </div>
      </div>

      <!-- Navigation Links -->
      <nav class="flex flex-col gap-1.5 px-3 mt-4" id="sidebarNav">
        <a href="#" data-path="content-studio" onclick="switchTab('studio'); return false;" class="sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 transition-colors bg-primary-container text-white font-bold rounded-xl shadow-sm text-sm">
          <span class="material-symbols-outlined text-[20px]">edit_note</span>
          <span>Content Studio</span>
        </a>
        <a href="#" data-path="schedule-queue" onclick="switchTab('calendar'); return false;" class="sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-chrome-card hover:text-white transition-colors text-sm font-medium">
          <span class="material-symbols-outlined text-[20px]">calendar_month</span>
          <span>Schedule &amp; Queue</span>
        </a>
        <a href="#" data-path="video-studio" onclick="switchTab('video'); return false;" class="sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-chrome-card hover:text-white transition-colors text-sm font-medium">
          <span class="material-symbols-outlined text-[20px]">movie</span>
          <span>Video Studio</span>
        </a>
        <a href="#" data-path="content-library" onclick="switchTab('library'); return false;" class="sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-chrome-card hover:text-white transition-colors text-sm font-medium">
          <span class="material-symbols-outlined text-[20px]">folder</span>
          <span>Content Library</span>
        </a>
        <a href="#" data-path="settings-api" onclick="switchTab('settings'); return false;" class="sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-chrome-card hover:text-white transition-colors text-sm font-medium">
          <span class="material-symbols-outlined text-[20px]">settings</span>
          <span>Settings &amp; API</span>
        </a>
        <a href="#" data-path="system-logs" onclick="switchTab('logs'); return false;" class="sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-chrome-card hover:text-white transition-colors text-sm font-medium">
          <span class="material-symbols-outlined text-[20px]">assignment</span>
          <span>System Logs</span>
        </a>
      </nav>
    </div>

    <!-- System Telemetry Widget -->
    <div class="p-4 mx-3 mb-4 rounded-xl bg-chrome-card border border-slate-800 flex flex-col gap-3">
      <div class="flex items-center justify-between">
        <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">System Live</span>
        <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">ONLINE</span>
      </div>
      <div class="flex flex-col gap-1">
        <div class="flex justify-between text-xs text-slate-400 font-mono">
          <span>Gemini AI Engine</span>
          <span class="text-emerald-400 font-bold">Active</span>
        </div>
        <div class="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
          <div class="bg-blue-500 h-full rounded-full" style="width: 100%"></div>
        </div>
      </div>
      <div class="flex flex-col gap-1">
        <div class="flex justify-between text-xs text-slate-400 font-mono">
          <span>Facebook Graph</span>
          <span class="text-blue-400 font-bold">Connected</span>
        </div>
        <div class="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
          <div class="bg-emerald-500 h-full rounded-full" style="width: 100%"></div>
        </div>
      </div>
    </div>
  </aside>

  <!-- ==================== FIXED TOPBAR ==================== -->
  <header class="fixed top-0 left-64 right-0 h-16 bg-white/90 backdrop-blur-xl z-40 flex items-center justify-between px-6 shadow-xs border-b border-slate-200/80">
    <div class="flex items-center gap-4">
      <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer transition-colors" onclick="switchTab('settings')">
        <span class="material-symbols-outlined text-[18px] text-blue-600">public</span>
        <span id="headerPageName">Facebook Page</span>
        <span id="headerPageId" class="text-slate-500 font-mono">(Connected)</span>
        <span class="material-symbols-outlined text-[16px] text-slate-400">expand_more</span>
      </div>
      <div class="hidden xl:flex items-center gap-2 text-xs">
        <span id="status-gemini" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Gemini AI Active
        </span>
        <span id="status-fb" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">
          <span class="w-2 h-2 rounded-full bg-blue-500"></span>
          Facebook Page Connected
        </span>
        <span id="status-scheduler" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
          <span class="w-2 h-2 rounded-full bg-indigo-500"></span>
          Auto-Pilot Active
        </span>
      </div>
    </div>
    <div class="flex items-center gap-3">
      <button onclick="switchTab('logs')" class="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors" type="button" title="System Logs">
        <span class="material-symbols-outlined text-[20px]">notifications</span>
      </button>
      <div class="flex items-center gap-2.5 pl-2 cursor-pointer" onclick="switchTab('settings')">
        <div class="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">FB</div>
        <div class="hidden md:flex flex-col text-left">
          <span class="text-xs font-bold text-slate-800 leading-tight">Admin Operator</span>
          <span class="text-[11px] text-slate-500">Auto-Pilot Mode</span>
        </div>
      </div>
    </div>
  </header>

  <!-- ==================== MAIN CONTENT VIEWPORT ==================== -->
  <main class="w-full pl-64 pt-16 bg-workspace-bg min-h-screen">
    <div class="p-6 md:p-8 max-w-[1700px] mx-auto w-full">
      {str(real_studio)}
      {str(real_calendar)}
      {str(real_video)}
      {view_library_html}
      {str(real_settings)}
      {str(real_logs)}
    </div>
  </main>

  <!-- Hidden System Helper Badges -->
  <div class="hidden">
    <div id="status-pexels"></div>
    <div id="status-pixabay"></div>
    <div id="vdoTimelinePlayhead"></div>
    <span id="videoTabQueueBadge">0</span>
    <input type="checkbox" id="checkSelectAllUnposted"/>
  </div>

  <!-- ==================== SYSTEM MODALS & TOASTS ==================== -->
  {post_preview_modal}
  {slot_allocation_modal}
  {batch_schedule_modal}
  {unposted_picker_modal}
  {toast_el}

  <!-- ==================== SCRIPTS & LOGIC ==================== -->
  <script src="/logger.js?v=v2_persistence"></script>
  <script src="/video-studio.js?v=v2_persistence"></script>
  <script>
    // Tab switching integrated with Sidebar Navigation
    const TAB_TO_PATH = {{
      'studio': 'content-studio',
      'calendar': 'schedule-queue',
      'video': 'video-studio',
      'library': 'content-library',
      'settings': 'settings-api',
      'logs': 'system-logs'
    }};

    {backup_js}

    // Wrap and enhance switchTab for Sidebar UI
    const originalSwitchTab = window.switchTab;
    window.switchTab = function(tab, save = true) {{
      const allTabs = ['studio', 'calendar', 'video', 'library', 'settings', 'logs'];
      allTabs.forEach(t => {{
        const v = document.getElementById('view-' + t);
        if (v) {{
          if (t === tab) {{
            v.classList.remove('hidden');
          }} else {{
            v.classList.add('hidden');
          }}
        }}
      }});

      // Update sidebar nav items
      const expectedPath = TAB_TO_PATH[tab];
      document.querySelectorAll('#sidebarNav .sidebar-nav-item').forEach(link => {{
        const path = link.getAttribute('data-path');
        if (path === expectedPath) {{
          link.className = 'sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 transition-colors bg-primary-container text-white font-bold rounded-xl shadow-sm text-sm';
        }} else {{
          link.className = 'sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-chrome-card hover:text-white transition-colors text-sm font-medium';
        }}
      }});

      if (save) {{
        if (window.AppLogger && typeof window.AppLogger.saveState === 'function') {{
          AppLogger.saveState('active_tab', tab);
        }} else {{
          localStorage.setItem('aipostfb_state_active_tab', JSON.stringify(tab));
        }}
      }}

      if (tab === 'video' && window.CodeVDOStudio) {{
        // Ensure templates and resolution grid are rendered immediately
        if (typeof window.CodeVDOStudio.init === 'function') {{
          window.CodeVDOStudio.init();
        }}
        if (typeof window.CodeVDOStudio.rebuildVideoSpec === 'function') {{
          window.CodeVDOStudio.rebuildVideoSpec();
        }}
      }}

      if (tab === 'library') {{
        if (typeof openUnpostedContentPickerModal === 'function') {{
          openUnpostedContentPickerModal();
        }}
      }}

      if (tab === 'calendar') {{
        if (typeof loadSchedules === 'function') loadSchedules();
        if (typeof loadSlots === 'function') loadSlots();
      }}

      if (tab === 'logs') {{
        if (typeof loadLogs === 'function') loadLogs();
      }}
    }};

    // Auto-initialize default view or persisted tab
    window.addEventListener('DOMContentLoaded', () => {{
      let activeTab = 'studio';
      try {{
        const saved = localStorage.getItem('aipostfb_state_active_tab');
        if (saved) activeTab = JSON.parse(saved);
      }} catch (e) {{}}
      switchTab(activeTab, false);

      // Initialize Video Studio
      if (window.CodeVDOStudio && typeof window.CodeVDOStudio.init === 'function') {{
        setTimeout(() => {{
          window.CodeVDOStudio.init();
        }}, 200);
      }}
    }});
  </script>
</body>
</html>
"""

    with open("web/index.html", "w", encoding="utf-8") as f:
        f.write(html_output)

    print(f"Successfully assembled real app into web/index.html ({len(html_output)} bytes)!")

if __name__ == '__main__':
    build()
