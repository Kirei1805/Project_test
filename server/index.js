const express = require('express');
const cors = require('cors');
const db = require('./database');
const { summarizeArticle, categorizeArticle } = require('./aiService');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ============================================================
// HELPER: Validate event object
// ============================================================
function validateEvent(event) {
  const required = ['event_type', 'url', 'domain', 'title', 'timestamp', 'session_id'];
  const validTypes = ['PAGE_ENTER', 'PAGE_ACTIVE', 'PAGE_INACTIVE', 'PAGE_LEAVE', 'PAGE_SYNC'];

  for (const field of required) {
    if (!event[field] || typeof event[field] !== 'string' || event[field].trim() === '') {
      return { valid: false, message: `Missing or invalid field: ${field}` };
    }
  }
  if (!validTypes.includes(event.event_type)) {
    return { valid: false, message: `Invalid event_type: ${event.event_type}. Must be one of: ${validTypes.join(', ')}` };
  }
  if (!event.url.startsWith('http')) {
    return { valid: false, message: `Invalid URL: ${event.url}` };
  }
  return { valid: true };
}

// ============================================================
// HELPER: Background AI processing for new articles
// ============================================================
async function processNewArticle(url, domain, title, content) {
  db.get(`SELECT id FROM articles WHERE url = ?`, [url], async (err, row) => {
    if (!row && !err) {
      console.log(`[AI] Processing article: "${title}"`);
      const summary = await summarizeArticle(title, content);
      const catData = await categorizeArticle(title, content);

      // Estimate word count for read time prediction
      const wordCount = content.split(/\s+/).filter(w => w.length > 0).length;

      db.run(
        `INSERT INTO articles (url, domain, title, content, summary, category, confidence, word_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [url, domain, title, content, summary, catData.category || 'Others', catData.confidence || 0.0, wordCount],
        function (err) {
          if (err) console.error('Error inserting article:', err);
          else console.log(`[AI] Article saved: "${title}", category=${catData.category}`);
        }
      );
    }
  });
}

// ============================================================
// API 1: POST /api/events — Nhận sự kiện từ Extension
// ============================================================
app.post('/api/events', (req, res) => {
  const event = req.body;

  // --- Validation ---
  const validation = validateEvent(event);
  if (!validation.valid) {
    return res.status(400).json({ status: 'error', message: validation.message });
  }

  // --- Lưu event vào DB ---
  db.run(
    `INSERT INTO events (event_type, url, domain, title, timestamp, session_id, data) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [event.event_type, event.url, event.domain, event.title, event.timestamp, event.session_id, JSON.stringify(event.data || {})]
  );

  // --- Xử lý Session ---
  db.get(`SELECT * FROM sessions WHERE session_id = ?`, [event.session_id], (err, sessionRow) => {
    if (event.event_type === 'PAGE_ENTER') {
      if (!sessionRow) {
        db.run(
          `INSERT INTO sessions (session_id, url, domain, title, start_time) VALUES (?, ?, ?, ?, ?)`,
          [event.session_id, event.url, event.domain, event.title, event.timestamp]
        );
      }
      // Gọi AI xử lý ngầm nếu có content
      if (event.data && event.data.content) {
        processNewArticle(event.url, event.domain, event.title, event.data.content);
      }
    } else if (['PAGE_LEAVE', 'PAGE_SYNC'].includes(event.event_type)) {
      if (sessionRow) {
        const activeTimeMs = (event.data && event.data.active_time_ms != null)
          ? event.data.active_time_ms
          : sessionRow.total_active_time_ms;
        db.run(
          `UPDATE sessions SET end_time = ?, total_active_time_ms = ? WHERE session_id = ?`,
          [event.timestamp, activeTimeMs, event.session_id]
        );
      }
    }
  });

  res.json({ status: 'success' });
});

// ============================================================
// API 2: GET /api/sessions — Lấy danh sách phiên đọc
// ============================================================
app.get('/api/sessions', (req, res) => {
  db.all(`SELECT * FROM sessions ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ============================================================
// API 3: GET /api/articles — Lấy danh sách bài báo
// ============================================================
app.get('/api/articles', (req, res) => {
  // JOIN với sessions để lấy tổng thời gian đọc
  db.all(
    `SELECT a.id, a.url, a.domain, a.title, a.content, a.summary, a.category, a.confidence, a.word_count,
            COALESCE(SUM(s.total_active_time_ms), 0) as total_read_ms
     FROM articles a
     LEFT JOIN sessions s ON s.url = a.url
     GROUP BY a.id
     ORDER BY a.id DESC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// ============================================================
// API 4: GET /api/events — Lấy events (lọc theo session)
// ============================================================
app.get('/api/events', (req, res) => {
  const sessionId = req.query.session_id;
  const query = sessionId
    ? `SELECT * FROM events WHERE session_id = ? ORDER BY id ASC`
    : `SELECT * FROM events ORDER BY id DESC LIMIT 200`;
  const params = sessionId ? [sessionId] : [];

  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ============================================================
// API 5: GET /api/analytics — Phân tích sở thích (Câu 8)
// ============================================================
app.get('/api/analytics', (req, res) => {
  db.all(`SELECT * FROM articles`, [], (err, articles) => {
    if (err) return res.status(500).json({ error: err.message });
    db.all(`SELECT * FROM sessions`, [], (err, sessions) => {
      if (err) return res.status(500).json({ error: err.message });

      const urlToCat = {};
      articles.forEach(a => (urlToCat[a.url] = a.category));

      const categoryTime = {};
      const categoryCount = {};
      let totalTime = 0;

      sessions.forEach(s => {
        if (urlToCat[s.url] && s.total_active_time_ms) {
          const cat = urlToCat[s.url];
          const activeSec = s.total_active_time_ms / 1000;
          categoryTime[cat] = (categoryTime[cat] || 0) + activeSec;
          categoryCount[cat] = (categoryCount[cat] || 0) + 1;
          totalTime += activeSec;
        }
      });

      const preferences = {};
      if (totalTime > 0) {
        for (const [cat, timeSec] of Object.entries(categoryTime)) {
          preferences[cat] = parseFloat(((timeSec / totalTime) * 100).toFixed(2));
        }
      }

      // Timeline data: sessions grouped by date for chart
      const dailyMap = {};
      sessions.forEach(s => {
        const date = s.start_time ? s.start_time.substring(0, 10) : 'unknown';
        dailyMap[date] = (dailyMap[date] || 0) + 1;
      });
      const dailySessions = Object.entries(dailyMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));

      res.json({ preferences, categoryTime, categoryCount, dailySessions, totalTime: Math.round(totalTime) });
    });
  });
});

// ============================================================
// API 6: GET /api/predict — Dự đoán thời gian đọc (Câu 9)
// ============================================================
app.get('/api/predict', (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Missing url parameter' });

  // Lấy thông tin bài báo (word count)
  db.get(`SELECT * FROM articles WHERE url = ?`, [url], (err, article) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!article) return res.status(404).json({ error: 'Article not found. Please read the article first.' });

    // Lấy tất cả sessions để tính tốc độ đọc trung bình của user
    db.all(
      `SELECT s.total_active_time_ms, a.word_count, a.category
       FROM sessions s
       JOIN articles a ON s.url = a.url
       WHERE s.total_active_time_ms > 0 AND a.word_count > 0 AND s.url != ?`,
      [url],
      (err, history) => {
        if (err) return res.status(500).json({ error: err.message });

        let predictedMs;
        let method;

        if (history.length === 0) {
          // Không có lịch sử: dùng tốc độ đọc mặc định 200 WPM
          const avgWPM = 200;
          predictedMs = Math.round((article.word_count / avgWPM) * 60 * 1000);
          method = 'default_wpm';
        } else {
          // Tính WPM trung bình từ lịch sử
          // Ưu tiên bài cùng category (Câu 8: cá nhân hoá theo sở thích)
          const sameCat = history.filter(h => h.category === article.category);
          const source = sameCat.length >= 2 ? sameCat : history;

          const totalWords = source.reduce((sum, h) => sum + h.word_count, 0);
          const totalTimeSec = source.reduce((sum, h) => sum + h.total_active_time_ms / 1000, 0);
          const wpm = totalTimeSec > 0 ? Math.round((totalWords / totalTimeSec) * 60) : 200;

          predictedMs = Math.round((article.word_count / wpm) * 60 * 1000);
          method = sameCat.length >= 2 ? 'personalized_by_category' : 'personalized_by_history';
        }

        res.json({
          url,
          title: article.title,
          word_count: article.word_count,
          predicted_read_time_ms: predictedMs,
          predicted_read_time_min: parseFloat((predictedMs / 60000).toFixed(2)),
          method,
          history_count: history.length
        });
      }
    );
  });
});

// ============================================================
// API 7: GET /api/stats — Thống kê tổng quan cho Dashboard
// ============================================================
app.get('/api/stats', (req, res) => {
  db.get(`SELECT COUNT(*) as total_articles FROM articles`, [], (err, artCount) => {
    db.get(`SELECT COUNT(*) as total_sessions FROM sessions`, [], (err2, sessCount) => {
      db.get(`SELECT COALESCE(SUM(total_active_time_ms),0) as total_time FROM sessions`, [], (err3, timeSum) => {
        res.json({
          total_articles: artCount?.total_articles || 0,
          total_sessions: sessCount?.total_sessions || 0,
          total_read_time_sec: Math.round((timeSum?.total_time || 0) / 1000)
        });
      });
    });
  });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`✅ Server is running at http://localhost:${PORT}`);
});
