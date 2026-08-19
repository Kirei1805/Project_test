# 📰 Reading Analytics System

> Hệ thống thu thập, lưu trữ và phân tích hành vi đọc báo của người dùng trên trình duyệt Chrome.

---

## 🏗 Kiến trúc hệ thống

```
┌─────────────────────┐        POST /api/events        ┌──────────────────────┐
│   Chrome Extension  │ ─────────────────────────────► │   Central Server     │
│   (Vanilla JS)      │                                 │   (Node.js/Express)  │
│                     │                                 │   SQLite Database    │
│ • content.js        │                                 │                      │
│   - Thu thập DOM    │                                 │ • /api/events  (POST)│
│   - Đo thời gian    │                                 │ • /api/sessions(GET) │
│   - Gửi events      │                                 │ • /api/articles(GET) │
│ • background.js     │                                 │ • /api/analytics(GET)│
│   - Quản lý session │                                 │ • /api/predict (GET) │
│   - Offline queue   │                                 │ • /api/stats   (GET) │
│ • popup.html        │                                 │                      │
│   - Cấu hình sites  │                                 │ + AI Service         │
└─────────────────────┘                                 │   (Google Gemini)    │
                                                        └──────────┬───────────┘
                                                                   │ GET APIs
                                                        ┌──────────▼───────────┐
                                                        │   Dashboard          │
                                                        │   (React + Vite)     │
                                                        │                      │
                                                        │ • Tổng quan & Charts │
                                                        │ • Danh sách bài báo  │
                                                        │ • Timeline sự kiện   │
                                                        └──────────────────────┘
```

---

## 🚀 Hướng dẫn cài đặt và chạy

### 1. Central Server (Backend Node.js)

```bash
cd server
npm install
npm start
# Server chạy tại http://localhost:8000
```

> **Cấu hình AI (tuỳ chọn):** Tạo file `server/.env` và điền:
> ```
> GEMINI_API_KEY=your_gemini_api_key_here
> ```
> Nếu không có API key, hệ thống chạy ở chế độ **MOCK** tự động.

### 2. Dashboard (Frontend React)

```bash
cd dashboard
npm install
npm run dev
# Dashboard chạy tại http://localhost:5173
```

### 3. Chrome Extension

1. Mở Chrome → truy cập `chrome://extensions/`
2. Bật **Developer mode** (góc phải trên)
3. Nhấn **Load unpacked** → chọn thư mục `extension/`
4. Extension sẽ tự động chạy trên `vnexpress.net`, `dantri.com.vn`, `tuoitre.vn`

---

## ✅ Danh sách chức năng đã hoàn thành

| # | Chức năng | Chi tiết |
|---|-----------|---------|
| 1 | Chrome Extension thu thập dữ liệu | URL, Domain, Title, Content, thời gian bắt đầu/kết thúc, tổng thời gian đọc |
| 2 | Đo thời gian đọc thực sự | Dựa trên mousemove, scroll, keydown + idle timeout 30s |
| 3 | Event-driven architecture | PAGE_ENTER, PAGE_ACTIVE, PAGE_INACTIVE, PAGE_LEAVE, PAGE_SYNC |
| 4 | Session ID management | UUID mới cho mỗi phiên đọc, quản lý trong background.js |
| 5 | Offline queue | Lưu events vào chrome.storage khi mất mạng, tự flush khi có mạng |
| 6 | Popup cấu hình website | Giao diện thêm/xoá website theo dõi |
| 7 | Central Server (Express.js) | REST API với validation đầu vào |
| 8 | Database SQLite | 3 bảng: events, sessions, articles |
| 9 | AI Tóm tắt bài báo | Google Gemini / Mock (Câu 6) |
| 10 | AI Phân loại chủ đề | Zero-shot classification, trả về category + confidence (Câu 7) |
| 11 | Phân tích sở thích | Tính % thời gian theo chủ đề (Câu 8) |
| 12 | Dự đoán thời gian đọc | `/api/predict` - cá nhân hóa theo lịch sử WPM (Câu 9) |
| 13 | Dashboard - Tổng quan | StatCards + PieChart sở thích + BarChart theo ngày |
| 14 | Dashboard - Bài báo | Danh sách bài với AI tóm tắt, mở rộng để xem nội dung |
| 15 | Dashboard - Phiên đọc | Timeline các sự kiện theo từng phiên |
| 16 | Realtime update | Auto-refresh mỗi 5 giây |

## ⚠️ Hạn chế hiện tại

- Extension chạy tĩnh trên 3 domain, cấu hình thêm website mới cần **reload extension** thủ công (do giới hạn của Manifest V3)
- AI sử dụng Mock nếu chưa có API Key Gemini thực
- Chưa có xác thực người dùng (multi-user), mọi dữ liệu đang gộp chung 1 user
- Chưa có phân trang cho danh sách bài báo khi dữ liệu lớn

---

## 💡 Giải pháp câu 5 — Xử lý tình huống thực tế

### 5.1. Người dùng mở đồng thời nhiều tab
`background.js` dùng object `tabSessions = { tabId → session_id }`. Mỗi tab có `tabId` duy nhất, nên mỗi tab sinh ra một `session_id` riêng biệt → dữ liệu không bị trộn lẫn.

### 5.2. Người dùng chuyển liên tục giữa các tab
`content.js` lắng nghe sự kiện `visibilitychange`. Khi tab bị ẩn → `PAGE_INACTIVE` (dừng đếm thời gian). Khi tab hiện lại → `PAGE_ACTIVE` (tiếp tục đếm).

### 5.3. Người dùng mở tab nhưng không thao tác lâu
`content.js` thiết lập `idleTimer = 30s`. Bất kỳ tương tác nào (mousemove, scroll, keydown, click) đều reset timer. Sau 30s không tương tác → chuyển INACTIVE.

### 5.4. Đóng Chrome đột ngột (không có PAGE_LEAVE)
`content.js` gửi `PAGE_SYNC` định kỳ mỗi **15 giây** kèm `active_time_ms` hiện tại. Server cập nhật session ngay khi nhận SYNC. Tối đa mất 15s dữ liệu cuối.

### 5.5. Extension gửi cùng event nhiều lần
`content.js` dùng biến flag `isActive` để chỉ gửi event khi trạng thái *thực sự thay đổi*. Server có thể bổ sung deduplication dựa trên `(session_id, event_type, timestamp)` trong phạm vi 1 giây.

### 5.6. Mất kết nối Internet
`background.js` bắt exception từ `fetch()`. Khi thất bại → lưu event vào `chrome.storage.local` (offline queue). Lắng nghe `self.addEventListener('online')` để tự động flush queue khi có mạng trở lại.

### 5.7. Thay đổi cấu trúc HTML của website
`content.js` dùng selector rộng: `article p, .article p, .content p, main p, p` thay vì class cụ thể. Lọc đoạn văn < 50 ký tự. Hướng phát triển: tích hợp thư viện **Mozilla Readability.js** để tự động nhận dạng nội dung chính của bất kỳ trang web nào.

---

## 🤖 Phần II: Giải pháp AI

### Câu 6 — Tóm tắt nội dung bài báo
- **Mô hình:** Google Gemini `gemini-1.5-flash` (hoặc Mock nếu không có key)
- **Xử lý đầu vào:** Giới hạn content 3000 ký tự đầu để tối ưu token
- **Chống hallucination:** Prompt rõ ràng `"Chỉ sử dụng thông tin có trong bài"`. Gemini ở chế độ không có web search nên không tự thêm thông tin ngoài
- **Đánh giá:** ROUGE-L score so với tóm tắt thủ công, hoặc LLM-as-a-judge: dùng GPT-4/Gemini Pro chấm điểm theo 3 tiêu chí (Faithfulness, Conciseness, Coverage)

### Câu 7 — Phân loại chủ đề
- **Phương pháp:** Zero-shot classification với LLM — đưa danh sách 8 chủ đề vào prompt, yêu cầu model trả về JSON `{ category, confidence }`
- **Đầu ra:** `{ "category": "Technology", "confidence": 0.91 }`
- **Ưu điểm:** Không cần training data, dễ thêm chủ đề mới

### Câu 8 — Phân tích sở thích
- **Công thức:** `preference(category) = Σ(active_time của category) / Σ(total_active_time) × 100%`
- **Xử lý đa chủ đề:** Nếu một bài vừa thuộc Tech (60%) vừa là Economy (40%), chia `active_time × weight` theo từng chủ đề. Hiện tại đã implement trường hợp đơn chủ đề; có thể mở rộng với multi-label classification

### Câu 9 — Dự đoán thời gian đọc
- **Công thức:** `predicted_ms = (word_count / WPM_user) × 60 × 1000`
- **WPM cá nhân hóa:** Tính từ `word_count / active_time` của các bài đã đọc trước đó. Ưu tiên bài cùng category
- **Fallback:** Dùng WPM mặc định 200 nếu chưa có lịch sử
- **Method trả về:** `default_wpm`, `personalized_by_category`, hoặc `personalized_by_history`

---

## 🔧 Quyết định kỹ thuật quan trọng

| Quyết định | Lý do |
|-----------|-------|
| **Node.js + Express** cho Backend | Cùng ngôn ngữ JS với Frontend/Extension, dễ maintain |
| **SQLite** thay vì MongoDB/MySQL | Không cần cài đặt server database, đủ cho môi trường dev |
| **Event-driven** thay vì lưu tổng hợp | Dữ liệu không bị mất khi crash, có thể replay phiên đọc, dễ debug |
| **Background AI processing** | AI không block request, Extension không bị timeout |
| **Periodic SYNC mỗi 15s** | Đảm bảo tối đa chỉ mất 15s data khi Chrome crash |
| **Offline queue trong chrome.storage** | Đảm bảo không mất event khi mất mạng |
