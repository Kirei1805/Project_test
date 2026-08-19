// ============================================================
// BACKGROUND SERVICE WORKER
// Quản lý: session_id, gửi API, offline queue (Câu 5.6)
// ============================================================

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const tabSessions = {};
const API_URL = 'http://localhost:8000/api/events';

// ============================================================
// Offline Queue: Lưu event vào chrome.storage khi mất mạng
// ============================================================
async function saveToQueue(payload) {
  const result = await chrome.storage.local.get({ offlineQueue: [] });
  result.offlineQueue.push(payload);
  await chrome.storage.local.set({ offlineQueue: result.offlineQueue });
  console.log(`[Queue] Saved event to offline queue. Queue size: ${result.offlineQueue.length}`);
}

async function flushQueue() {
  const result = await chrome.storage.local.get({ offlineQueue: [] });
  const queue = result.offlineQueue;
  if (queue.length === 0) return;

  console.log(`[Queue] Flushing ${queue.length} offline events...`);
  const failed = [];
  for (const payload of queue) {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) failed.push(payload);
    } catch {
      failed.push(payload);
    }
  }
  await chrome.storage.local.set({ offlineQueue: failed });
  console.log(`[Queue] Flushed. ${failed.length} events still pending.`);
}

// Tự động flush khi có mạng trở lại
self.addEventListener('online', flushQueue);
// Flush khi Extension khởi động
flushQueue();

// ============================================================
// Gửi event lên server
// ============================================================
async function sendToServer(payload) {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { success: true };
  } catch (err) {
    console.warn(`[Network] Failed to send event, saving to queue:`, err.message);
    await saveToQueue(payload);
    return { success: false, queued: true };
  }
}

// ============================================================
// Listener chính: nhận message từ content.js
// ============================================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action !== 'SEND_EVENT') return;

  const tabId = sender.tab ? sender.tab.id : 'unknown';

  // Tạo session_id mới khi vào trang
  if (message.payload.event_type === 'PAGE_ENTER') {
    tabSessions[tabId] = generateUUID();
  }

  const sessionId = tabSessions[tabId] || 'unknown-session';
  message.payload.session_id = sessionId;

  console.log(`[Event] ${message.payload.event_type} → ${message.payload.url}`);

  sendToServer(message.payload).then((result) => {
    sendResponse(result);
  });

  // Xóa session khi rời trang
  if (message.payload.event_type === 'PAGE_LEAVE') {
    delete tabSessions[tabId];
  }

  return true; // async response
});

// ============================================================
// Listener: nhận config update từ popup
// ============================================================
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'UPDATE_SITES') {
    console.log('[Config] Updated allowed sites:', message.sites);
    // Lưu config mới vào storage để content.js đọc
    chrome.storage.local.set({ allowedSites: message.sites });
  }
});
