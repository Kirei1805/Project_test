// ============================================================
// CONTENT SCRIPT - Chạy trên mỗi trang báo
// Thu thập nội dung, đo thời gian đọc thực sự
// ============================================================

let activeTimeMs = 0;
let lastActiveTime = Date.now();
let isActive = !document.hidden;
let idleTimer = null;
const IDLE_TIMEOUT_MS = 30000; // 30 giây không tương tác = INACTIVE
const SYNC_INTERVAL_MS = 15000; // Gửi sync mỗi 15 giây (Câu 5.4: chống mất data khi crash)

// ============================================================
// Trích xuất nội dung bài báo (Câu 7: không phụ thuộc class cụ thể)
// ============================================================
function extractContent() {
  // Lọc các thẻ <p> có nội dung đủ dài
  const paragraphs = Array.from(document.querySelectorAll('article p, .article p, .content p, main p, p'))
    .map((p) => p.innerText.trim())
    .filter((p) => p.length > 50);
  return paragraphs.join('\n').substring(0, 10000); // Giới hạn 10000 ký tự
}

function extractTitle() {
  const h1 = document.querySelector('h1');
  return h1 ? h1.innerText.trim() : document.title;
}

// ============================================================
// Gửi event lên background.js để chuyển tới server
// ============================================================
function sendEvent(eventType, additionalData = {}) {
  const payload = {
    event_type: eventType,
    url: window.location.href,
    domain: window.location.hostname,
    title: extractTitle(),
    timestamp: new Date().toISOString(),
    session_id: '', // Sẽ được điền bởi background.js
    data: additionalData,
  };
  chrome.runtime.sendMessage({ action: 'SEND_EVENT', payload });
}

// ============================================================
// Cập nhật thời gian active
// ============================================================
function updateActiveTime() {
  if (isActive) {
    const now = Date.now();
    activeTimeMs += now - lastActiveTime;
    lastActiveTime = now;
  }
}

// ============================================================
// Xử lý sự kiện Idle (Câu 5.3: người dùng không thao tác)
// ============================================================
function resetIdleTimer() {
  clearTimeout(idleTimer);
  if (!isActive) {
    // Người dùng quay lại sau khi idle
    isActive = true;
    lastActiveTime = Date.now();
    sendEvent('PAGE_ACTIVE');
  }
  idleTimer = setTimeout(() => {
    updateActiveTime();
    isActive = false;
    sendEvent('PAGE_INACTIVE', { active_time_ms: activeTimeMs });
  }, IDLE_TIMEOUT_MS);
}

// ============================================================
// Khởi động: gửi PAGE_ENTER
// ============================================================
const pageContent = extractContent();
sendEvent('PAGE_ENTER', { content: pageContent });
resetIdleTimer(); // Bắt đầu timer idle

// ============================================================
// Lắng nghe tương tác người dùng (Câu 1: thời gian đọc thực)
// ============================================================
['mousemove', 'scroll', 'keydown', 'click', 'touchstart'].forEach((evt) => {
  window.addEventListener(evt, resetIdleTimer, { passive: true });
});

// ============================================================
// Xử lý chuyển tab / minimize (Câu 5.2)
// ============================================================
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    updateActiveTime();
    clearTimeout(idleTimer);
    isActive = false;
    sendEvent('PAGE_INACTIVE', { active_time_ms: activeTimeMs });
  } else {
    isActive = true;
    lastActiveTime = Date.now();
    sendEvent('PAGE_ACTIVE');
    resetIdleTimer();
  }
});

// ============================================================
// Periodic Sync (Câu 5.4: chống mất data khi đóng tab đột ngột)
// ============================================================
const syncInterval = setInterval(() => {
  updateActiveTime();
  if (isActive) lastActiveTime = Date.now(); // reset mốc cho interval kế
  sendEvent('PAGE_SYNC', { active_time_ms: activeTimeMs });
}, SYNC_INTERVAL_MS);

// ============================================================
// Rời trang: gửi PAGE_LEAVE
// ============================================================
window.addEventListener('beforeunload', () => {
  clearInterval(syncInterval);
  clearTimeout(idleTimer);
  updateActiveTime();
  sendEvent('PAGE_LEAVE', { active_time_ms: activeTimeMs });
});
