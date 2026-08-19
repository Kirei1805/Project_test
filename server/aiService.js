/**
 * AI Service - Sử dụng NLP extractive summarization + keyword classification
 * Không cần API key, chạy local hoàn toàn.
 * 
 * Câu 6: Extractive Summarization (TF-IDF based sentence scoring)
 * Câu 7: Zero-shot keyword classification
 */

// ============================================================
// Câu 6: TÓM TẮT BÀI BÁO - Extractive Summarization
// Thuật toán: TF-IDF sentence scoring
// 1. Tách bài thành các câu
// 2. Tính điểm TF-IDF cho từng từ
// 3. Điểm câu = tổng TF-IDF các từ trong câu / độ dài câu
// 4. Ưu tiên câu đầu (position bonus) và câu chứa từ trong tiêu đề
// 5. Chọn top 3-5 câu có điểm cao nhất → ghép lại làm tóm tắt
// ============================================================
function summarizeArticle(title, content) {
  if (!content || content.length < 50) {
    return Promise.resolve('Nội dung bài báo quá ngắn để tóm tắt.');
  }

  // Normalize text
  const fullText = content.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();

  // Tách câu (Vietnamese + English)
  const sentences = fullText
    .split(/(?<=[.!?。])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 30 && s.length < 500);

  if (sentences.length <= 3) {
    return Promise.resolve(sentences.join(' '));
  }

  // Tokenize - lấy các từ có nghĩa (bỏ stop words)
  const stopWords = new Set([
    'và', 'của', 'là', 'có', 'được', 'trong', 'đã', 'này', 'các', 'với',
    'cho', 'không', 'một', 'những', 'từ', 'theo', 'đó', 'khi', 'như',
    'về', 'đến', 'bị', 'tại', 'sẽ', 'ra', 'để', 'mà', 'rằng', 'hay',
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'in', 'on', 'at',
    'to', 'for', 'of', 'and', 'or', 'but', 'with', 'from', 'by', 'that',
    'this', 'it', 'be', 'as', 'not', 'he', 'she', 'they', 'we', 'you'
  ]);

  const tokenize = (text) =>
    text.toLowerCase()
      .replace(/[^\wÀ-ỹ\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w));

  // Tính TF (term frequency) trên toàn bộ văn bản
  const allWords = tokenize(fullText);
  const tf = {};
  allWords.forEach(w => { tf[w] = (tf[w] || 0) + 1; });

  // Từ khóa trong tiêu đề (trọng số cao hơn)
  const titleWords = new Set(tokenize(title));

  // Tính điểm cho từng câu
  const numSentences = Math.min(sentences.length, 5); // lấy tối đa 5 câu
  const numToSelect = Math.min(numSentences, sentences.length <= 6 ? 3 : 4);

  const scoredSentences = sentences.map((sentence, index) => {
    const words = tokenize(sentence);
    if (words.length === 0) return { sentence, score: 0, index };

    // TF score
    let score = words.reduce((sum, w) => sum + (tf[w] || 0), 0) / words.length;

    // Title keyword bonus (x2 nếu chứa từ trong tiêu đề)
    const titleBonus = words.filter(w => titleWords.has(w)).length * 2;
    score += titleBonus;

    // Position bonus: câu đầu và cuối thường quan trọng
    if (index === 0) score *= 1.5;
    else if (index === 1) score *= 1.2;
    else if (index === sentences.length - 1) score *= 1.1;

    // Penalize quá ngắn hoặc quá dài
    if (words.length < 5) score *= 0.5;
    if (words.length > 60) score *= 0.8;

    return { sentence, score, index };
  });

  // Chọn top câu, giữ thứ tự gốc
  const selected = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, numToSelect)
    .sort((a, b) => a.index - b.index)
    .map(s => s.sentence);

  return Promise.resolve(selected.join(' '));
}

// ============================================================
// Câu 7: PHÂN LOẠI CHỦ ĐỀ - Keyword-based Zero-shot Classification
// Thuật toán:
// 1. Định nghĩa từ điển từ khóa cho mỗi chủ đề
// 2. Tính điểm = số lần từ khóa xuất hiện trong title+content
// 3. Áp dụng trọng số: title x3, đoạn đầu x2, phần còn lại x1
// 4. Normalize → confidence score [0,1]
// ============================================================
const CATEGORY_KEYWORDS = {
  Technology: [
    'công nghệ', 'tech', 'ai', 'trí tuệ nhân tạo', 'phần mềm', 'ứng dụng', 'internet',
    'digital', 'số hóa', 'robot', 'machine learning', 'blockchain', 'smartphone', 'điện thoại',
    'máy tính', 'laptop', 'chip', 'cpu', 'gpu', 'cloud', 'data', 'dữ liệu', 'lập trình',
    'code', 'developer', 'startup', 'fintech', 'cybersecurity', 'bảo mật', 'hack', 'virus',
    'software', 'hardware', 'google', 'apple', 'microsoft', 'meta', 'openai', 'gemini'
  ],
  Economy: [
    'kinh tế', 'tài chính', 'ngân hàng', 'đầu tư', 'chứng khoán', 'cổ phiếu', 'thị trường',
    'gdp', 'lạm phát', 'tỷ giá', 'doanh nghiệp', 'doanh thu', 'lợi nhuận', 'thương mại',
    'xuất khẩu', 'nhập khẩu', 'thuế', 'ngân sách', 'tiền tệ', 'vốn', 'quỹ', 'bất động sản',
    'economy', 'finance', 'market', 'stock', 'trade', 'business', 'company', 'bank'
  ],
  Politics: [
    'chính trị', 'chính phủ', 'quốc hội', 'bộ trưởng', 'thủ tướng', 'chủ tịch', 'đảng',
    'bầu cử', 'ngoại giao', 'quan hệ quốc tế', 'hiệp ước', 'luật', 'pháp luật', 'cải cách',
    'government', 'president', 'minister', 'parliament', 'election', 'policy', 'law',
    'politics', 'diplomatic', 'sanction', 'war', 'chiến tranh', 'xung đột', 'hòa bình'
  ],
  Sports: [
    'bóng đá', 'thể thao', 'cầu thủ', 'huấn luyện viên', 'trận đấu', 'giải đấu', 'vô địch',
    'olympic', 'seagame', 'world cup', 'champions league', 'bàn thắng', 'gôn', 'tennis',
    'bơi lội', 'điền kinh', 'võ thuật', 'boxing', 'basketball', 'golf', 'đội tuyển', 'hlv',
    'sport', 'football', 'soccer', 'player', 'match', 'goal', 'tournament', 'championship',
    'win', 'lose', 'score', 'team', 'league', 'asean cup', 'singapore', 'thailand'
  ],
  Education: [
    'giáo dục', 'học sinh', 'sinh viên', 'giáo viên', 'trường học', 'đại học', 'tuyển sinh',
    'học bổng', 'thi cử', 'chương trình học', 'sách giáo khoa', 'bộ giáo dục', 'điểm thi',
    'education', 'school', 'student', 'teacher', 'university', 'scholarship', 'exam', 'study'
  ],
  Health: [
    'sức khỏe', 'y tế', 'bệnh viện', 'bác sĩ', 'thuốc', 'điều trị', 'dịch bệnh', 'virus',
    'vaccine', 'covid', 'ung thư', 'tim mạch', 'tiểu đường', 'dinh dưỡng', 'thực phẩm',
    'health', 'hospital', 'doctor', 'medicine', 'disease', 'treatment', 'patient', 'drug'
  ],
  Entertainment: [
    'giải trí', 'phim', 'âm nhạc', 'ca sĩ', 'diễn viên', 'nghệ sĩ', 'showbiz', 'concert',
    'album', 'mv', 'gameshow', 'truyền hình', 'phim truyền hình', 'rapper', 'idol', 'kpop',
    'entertainment', 'movie', 'music', 'singer', 'actor', 'celebrity', 'film', 'show', 'drama',
    'giang hồ', 'khởi tố', 'bắt giữ', 'lừa đảo', 'tội phạm', 'cảnh sát', 'công an'
  ]
};

function categorizeArticle(title, content) {
  const titleLower = title.toLowerCase();
  // Ưu tiên: title (x3), 500 ký tự đầu (x2), phần còn lại (x1)
  const excerpt = content.substring(0, 500).toLowerCase();
  const rest = content.substring(500).toLowerCase();

  const scores = {};

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      // Title: trọng số 3
      if (titleLower.includes(kw)) score += 3;
      // Excerpt: trọng số 2
      const excerptMatches = (excerpt.match(new RegExp(kw, 'g')) || []).length;
      score += excerptMatches * 2;
      // Rest: trọng số 1
      const restMatches = (rest.match(new RegExp(kw, 'g')) || []).length;
      score += restMatches;
    }
    scores[category] = score;
  }

  const maxScore = Math.max(...Object.values(scores));

  if (maxScore === 0) {
    return Promise.resolve({ category: 'Others', confidence: 0.5 });
  }

  const winner = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  const secondBest = Object.entries(scores).sort((a, b) => b[1] - a[1])[1];

  // Confidence = khoảng cách giữa best và second / max score
  const gap = winner[1] - (secondBest?.[1] || 0);
  const confidence = Math.min(0.99, 0.55 + (gap / maxScore) * 0.44);

  return Promise.resolve({
    category: winner[0],
    confidence: parseFloat(confidence.toFixed(2))
  });
}

module.exports = { summarizeArticle, categorizeArticle };
