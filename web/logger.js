/**
 * logger.js - Universal Logger & Data Persistence Library for AI Social Auto-Pilot Studio
 * บันทึกประวัติและ Log ข้อมูลการกระทำทั้งหมด ทั้งบน Browser (LocalStorage) และส่งไปเก็บที่ Server (SQLite)
 */

class UniversalLogger {
  constructor(options = {}) {
    this.storageKey = options.storageKey || 'aipostfb_client_logs';
    this.maxLocalLogs = options.maxLocalLogs || 200;
    this.apiEndpoint = options.apiEndpoint || '/api/logs';
    this.enableServerSync = options.enableServerSync !== false;
    
    // Auto catch uncaught errors
    this._attachGlobalErrorHandlers();
  }

  /**
   * บันทึก Log ทั่วไป
   * @param {string} action - กิจกรรม เช่น 'GENERATE_CONTENT', 'PUBLISH_POST', 'SCHEDULE_POST'
   * @param {any} data - ข้อมูลประกอบ (Object, String, etc.)
   * @param {string} level - 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS'
   */
  async log(action, data = {}, level = 'INFO') {
    const timestamp = new Date().toISOString();
    const formattedData = typeof data === 'object' ? JSON.stringify(data) : String(data);

    const logEntry = {
      timestamp,
      level,
      action,
      data: formattedData,
      url: window.location.href,
      userAgent: navigator.userAgent
    };

    // 1. บันทึกลง LocalStorage
    this._saveToLocal(logEntry);

    // 2. แสดงใน Console สำหรับ Developer
    const style = this._getConsoleStyle(level);
    console.log(`%c[${level}] %c[${action}]`, style.badge, 'color: inherit; font-weight: bold;', data);

    // 3. ส่งไปบันทึกที่ Backend Server (SQLite)
    if (this.enableServerSync) {
      try {
        await fetch(this.apiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            level,
            action,
            data: formattedData
          })
        });
      } catch (err) {
        console.warn('[Logger] Server sync failed (offline or server restarting)', err);
      }
    }

    // แจ้งเตือน Event เผื่อหน้า UI มี Log Viewer อัปเดตแบบ Real-time
    window.dispatchEvent(new CustomEvent('app:log_added', { detail: logEntry }));

    return logEntry;
  }

  info(action, data) {
    return this.log(action, data, 'INFO');
  }

  success(action, data) {
    return this.log(action, data, 'SUCCESS');
  }

  warn(action, data) {
    return this.log(action, data, 'WARN');
  }

  error(action, data) {
    return this.log(action, data, 'ERROR');
  }

  /**
   * บันทึกสถานะหรือการเลือกของ UI (State Persistence) ข้ามหน้าและจำไว้ไม่เปลี่ยนกลับ
   * @param {string} key - ชื่อคีย์ของ State เช่น 'active_tab', 'content_studio_settings', 'unposted_filter'
   * @param {any} data - ข้อมูลที่จะบันทึก
   */
  saveState(key, data) {
    try {
      localStorage.setItem(`aipostfb_state_${key}`, JSON.stringify(data));
      this.info('STATE_SAVED', { key, data });
      return true;
    } catch (e) {
      console.warn(`[Logger] Failed to save state for ${key}`, e);
      return false;
    }
  }

  /**
   * ดึงสถานะหรือการเลือกของ UI ที่เคยบันทึกไว้กลับมา
   * @param {string} key - ชื่อคีย์ของ State
   * @param {any} defaultVal - ค่าเริ่มต้นหากยังไม่เคยมีบันทึก
   */
  getState(key, defaultVal = null) {
    try {
      const raw = localStorage.getItem(`aipostfb_state_${key}`);
      if (raw === null || raw === undefined) return defaultVal;
      return JSON.parse(raw);
    } catch (e) {
      return defaultVal;
    }
  }

  /**
   * ดึง Log จาก LocalStorage ทั้งหมด
   */
  getLocalLogs() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  /**
   * ดึง Log จาก Server (SQLite)
   */
  async getServerLogs(limit = 100) {
    try {
      const res = await fetch(`${this.apiEndpoint}?limit=${limit}`);
      if (!res.ok) throw new Error('Failed to fetch server logs');
      return await res.json();
    } catch (err) {
      console.error('[Logger] Cannot fetch server logs', err);
      return [];
    }
  }

  /**
   * ดาวน์โหลด Log ออกมาเป็นไฟล์ JSON
   */
  exportLogsJSON(filename = `app_logs_${new Date().toISOString().slice(0, 10)}.json`) {
    const logs = this.getLocalLogs();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    this.info('EXPORT_LOGS', { count: logs.length, format: 'json' });
  }

  /**
   * ดาวน์โหลด Log ออกมาเป็นไฟล์ CSV
   */
  exportLogsCSV(filename = `app_logs_${new Date().toISOString().slice(0, 10)}.csv`) {
    const logs = this.getLocalLogs();
    if (!logs.length) {
      alert("ไม่มี Log ให้ดาวน์โหลด");
      return;
    }

    const headers = ["timestamp", "level", "action", "data", "url"];
    const rows = logs.map(l => [
      `"${l.timestamp}"`,
      `"${l.level}"`,
      `"${l.action.replace(/"/g, '""')}"`,
      `"${(l.data || '').replace(/"/g, '""')}"`,
      `"${l.url}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    this.info('EXPORT_LOGS', { count: logs.length, format: 'csv' });
  }

  /**
   * ล้างประวัติ Log ทั้งบน Client และ Server
   */
  async clearAll() {
    localStorage.removeItem(this.storageKey);
    try {
      await fetch(this.apiEndpoint, { method: 'DELETE' });
    } catch (err) {
      console.warn('Cannot clear server logs', err);
    }
    window.dispatchEvent(new CustomEvent('app:logs_cleared'));
    console.info('[Logger] All logs cleared');
  }

  // --- Internal Helpers ---
  _saveToLocal(entry) {
    try {
      const logs = this.getLocalLogs();
      logs.unshift(entry);
      if (logs.length > this.maxLocalLogs) {
        logs.length = this.maxLocalLogs;
      }
      localStorage.setItem(this.storageKey, JSON.stringify(logs));
    } catch (err) {
      console.warn('LocalStorage save error', err);
    }
  }

  _attachGlobalErrorHandlers() {
    window.addEventListener('error', (event) => {
      this.error('UNCAUGHT_WINDOW_ERROR', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      this.error('UNHANDLED_PROMISE_REJECTION', {
        reason: String(event.reason)
      });
    });
  }

  _getConsoleStyle(level) {
    switch (level) {
      case 'SUCCESS':
        return { badge: 'background: #10B981; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;' };
      case 'WARN':
        return { badge: 'background: #F59E0B; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;' };
      case 'ERROR':
        return { badge: 'background: #EF4444; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;' };
      default:
        return { badge: 'background: #3B82F6; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;' };
    }
  }
}

// Global Singleton Instance
window.AppLogger = new UniversalLogger();
