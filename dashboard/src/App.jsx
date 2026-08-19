import { useState, useEffect, useCallback } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Label,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, RadialBarChart, RadialBar, Legend
} from 'recharts';

const API = 'http://localhost:8000';
const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6'];

const CATEGORY_COLORS = {
  Technology: '#2563eb', Economy: '#10b981', Politics: '#6366f1',
  Sports: '#f59e0b', Education: '#14b8a6', Health: '#ec4899',
  Entertainment: '#f97316', Others: '#94a3b8'
};

const EVENT_COLORS = {
  PAGE_ENTER: '#3b82f6', PAGE_ACTIVE: '#10b981',
  PAGE_INACTIVE: '#f59e0b', PAGE_LEAVE: '#ef4444', PAGE_SYNC: '#8b5cf6',
};

// --- Icons ---
const Icons = {
  Article: (props) => (<svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>),
  Clock: (props) => (<svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>),
  Activity: (props) => (<svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.866 8.21 8.21 0 003 2.48z" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z" /></svg>),
  Chart: (props) => (<svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>),
  Sparkles: (props) => (<svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" /></svg>),
};

function formatTime(ms) {
  if (!ms || ms === 0) return '0s';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function StatCard({ label, value, icon, colorClass }) {
  return (
    <div className="group bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 hover:border-slate-200 hover:shadow-md transition-all duration-300">
      <div className="flex items-center gap-5">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${colorClass}`}>{icon}</div>
        <div className="flex-1">
          <p className="text-3xl font-bold text-slate-800 tracking-tight">{value}</p>
          <p className="text-sm font-medium text-slate-500 mt-0.5">{label}</p>
        </div>
      </div>
    </div>
  );
}

function EventTimeline({ events }) {
  if (!events || events.length === 0) return <p className="text-slate-400 text-sm italic">Không có sự kiện ghi nhận.</p>;
  return (
    <div className="relative pl-5 border-l border-slate-200 space-y-5 my-2">
      {events.map((ev, index) => (
        <div key={ev.id} className="flex items-start gap-4" style={{ animation: `fadeIn 0.3s ease-out ${index * 50}ms both` }}>
          <div className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 -ml-[26px] ring-4 ring-white shadow-sm" style={{ backgroundColor: EVENT_COLORS[ev.event_type] || '#94a3b8' }} />
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md uppercase tracking-wider" style={{ backgroundColor: (EVENT_COLORS[ev.event_type] || '#94a3b8') + '15', color: EVENT_COLORS[ev.event_type] || '#64748b' }}>{ev.event_type}</span>
              <span className="text-xs font-medium text-slate-400">{new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
            {ev.data?.active_time_ms && (<p className="text-xs text-slate-500 mt-1.5">Thời gian đọc: <span className="font-semibold text-slate-700">{Math.round(ev.data.active_time_ms / 1000)}s</span></p>)}
          </div>
        </div>
      ))}
    </div>
  );
}

// Badge cho category
function CategoryBadge({ category, confidence }) {
  const color = CATEGORY_COLORS[category] || '#94a3b8';
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-bold px-2.5 py-1 rounded-lg" style={{ backgroundColor: color + '18', color }}>{category}</span>
      {confidence > 0 && (
        <div className="flex items-center gap-1.5">
          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${confidence * 100}%`, backgroundColor: color }} />
          </div>
          <span className="text-[11px] font-medium text-slate-400">{(confidence * 100).toFixed(0)}%</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [articles, setArticles] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [stats, setStats] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionEvents, setSessionEvents] = useState([]);
  const [expandedArticle, setExpandedArticle] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [predictions, setPredictions] = useState({});

  const fetchAll = useCallback(async () => {
    try {
      const [artRes, sessRes, analRes, statsRes] = await Promise.all([
        fetch(`${API}/api/articles`).then(r => r.json()),
        fetch(`${API}/api/sessions`).then(r => r.json()),
        fetch(`${API}/api/analytics`).then(r => r.json()),
        fetch(`${API}/api/stats`).then(r => r.json()),
      ]);
      setArticles(artRes);
      setSessions(sessRes);
      setAnalytics(analRes);
      setStats(statsRes);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch { console.error('Server chưa chạy!'); }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 5000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  async function loadSessionEvents(sessionId) {
    if (selectedSession === sessionId) { setSelectedSession(null); setSessionEvents([]); return; }
    const evts = await fetch(`${API}/api/events?session_id=${sessionId}`).then(r => r.json());
    setSelectedSession(sessionId);
    setSessionEvents(evts);
  }

  async function fetchPredict(url) {
    if (predictions[url]) return;
    try {
      const data = await fetch(`${API}/api/predict?url=${encodeURIComponent(url)}`).then(r => r.json());
      setPredictions(p => ({ ...p, [url]: data }));
    } catch { /* ignore */ }
  }

  const pieData = analytics?.preferences
    ? Object.entries(analytics.preferences).map(([name, value]) => ({ name, value }))
    : [];
  const barData = analytics?.dailySessions || [];

  const tabs = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'ai', label: '🤖 AI Features' },
    { id: 'articles', label: 'Bài báo' },
    { id: 'sessions', label: 'Phiên đọc' },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200/60 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-200">
              <Icons.Chart className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight leading-none">Reading<span className="text-blue-600">Analytics</span></h1>
          </div>
          <nav className="hidden sm:flex bg-slate-100/80 p-1 rounded-xl gap-0.5">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-1.5 rounded-lg text-[13px] font-semibold transition-all duration-200 ${activeTab === tab.id ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}`}>
                {tab.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">{lastUpdated || 'Loading'}</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">

        {/* ===== OVERVIEW ===== */}
        {activeTab === 'overview' && (
          <div className="space-y-10" style={{ animation: 'fadeIn 0.4s ease-out' }}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard icon={<Icons.Article className="w-6 h-6" />} label="Bài báo đã đọc" value={stats?.total_articles ?? 0} colorClass="bg-blue-50 text-blue-600" />
              <StatCard icon={<Icons.Activity className="w-6 h-6" />} label="Tổng phiên đọc" value={stats?.total_sessions ?? 0} colorClass="bg-emerald-50 text-emerald-600" />
              <StatCard icon={<Icons.Clock className="w-6 h-6" />} label="Tổng thời gian" value={formatTime((stats?.total_read_time_sec ?? 0) * 1000)} colorClass="bg-amber-50 text-amber-600" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-7 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 flex flex-col">
                <h2 className="text-base font-bold text-slate-800 mb-1">Phân bổ sở thích</h2>
                <p className="text-sm text-slate-500 mb-6">Dựa trên tỷ lệ thời gian đọc theo chủ đề</p>
                <div className="flex-1 min-h-[260px] flex items-center justify-center">
                  {pieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={3}>
                          {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="transparent" />)}
                          {pieData.length === 1 && <Label value={pieData[0].name} position="center" fill="#64748b" fontSize={15} fontWeight={600} />}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px -2px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Tỷ trọng']} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <p className="text-slate-400 text-sm font-medium">Chưa đủ dữ liệu</p>}
                </div>
                {pieData.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-4 mt-2">
                    {pieData.map((entry, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                        <span className="text-xs font-medium text-slate-600">{entry.name}: {entry.value}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="bg-white rounded-2xl p-7 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 flex flex-col">
                <h2 className="text-base font-bold text-slate-800 mb-1">Hoạt động theo ngày</h2>
                <p className="text-sm text-slate-500 mb-6">Số phiên đọc báo theo ngày</p>
                <div className="flex-1 min-h-[260px]">
                  {barData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} dy={10} tickFormatter={(val) => { const p = val.split('-'); return p.length === 3 ? `${p[2]}/${p[1]}` : val; }} />
                        <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px -2px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 6, 6]} name="Phiên đọc" maxBarSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-full flex items-center justify-center"><p className="text-slate-400 text-sm font-medium">Chưa đủ dữ liệu</p></div>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== AI FEATURES ===== */}
        {activeTab === 'ai' && (
          <div className="space-y-8" style={{ animation: 'fadeIn 0.4s ease-out' }}>
            


            {/* Tóm tắt + Phân loại */}
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center gap-2.5 mb-1">
                  <Icons.Sparkles className="w-5 h-5 text-blue-500" />
                  <h3 className="text-base font-bold text-slate-800">Tóm tắt & Phân loại bài báo</h3>
                </div>
                <p className="text-sm text-slate-500 pl-7">Tóm tắt tự động 3–5 câu · Phân loại chủ đề kèm độ tin cậy</p>
              </div>
              
              {articles.length === 0 ? (
                <div className="p-10 text-center text-slate-400">Chưa có bài báo — hãy cài Extension và đọc thử</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {articles.map((a, idx) => (
                    <div key={a.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-start gap-4">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-sm flex-shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <a href={a.url} target="_blank" rel="noreferrer" className="text-[14px] font-semibold text-slate-800 hover:text-blue-600 transition-colors block truncate">
                            {a.title || a.url}
                          </a>
                          
                          {/* Category + Confidence */}
                          <div className="flex items-center gap-4 mt-2 mb-4">
                            <CategoryBadge category={a.category || 'Others'} confidence={a.confidence || 0} />
                            <span className="text-xs text-slate-400">{a.word_count} từ · {a.domain}</span>
                          </div>

                          {/* AI Summary */}
                          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100/60">
                            <div className="flex items-center gap-2 mb-2">
                              <Icons.Sparkles className="w-4 h-4 text-blue-500" />
                              <span className="text-[11px] font-bold text-blue-700 uppercase tracking-widest">AI Tóm tắt</span>
                            </div>
                            <p className="text-[13.5px] text-slate-700 leading-relaxed">
                              {a.summary || <span className="italic text-slate-400">Đang xử lý...</span>}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sở thích */}
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center gap-2.5 mb-1">
                  <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" /></svg>
                  <h3 className="text-base font-bold text-slate-800">Sở thích đọc tin</h3>
                </div>
                <p className="text-sm text-slate-500 pl-7">Tỷ lệ thời gian đọc theo từng chủ đề</p>
              </div>
              <div className="p-6">
                {pieData.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                    <div className="space-y-3">
                      {pieData.sort((a, b) => b.value - a.value).map((item, i) => {
                        const color = Object.values(CATEGORY_COLORS)[i] || COLORS[i];
                        return (
                          <div key={item.name} className="flex items-center gap-3">
                            <div className="w-28 text-xs font-semibold text-slate-600 flex-shrink-0">{item.name}</div>
                            <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${item.value}%`, backgroundColor: color }} />
                            </div>
                            <div className="w-12 text-right text-sm font-bold" style={{ color }}>{item.value}%</div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="min-h-[220px]">
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                            {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="transparent" />)}
                            {pieData.length === 1 && <Label value={pieData[0].name} position="center" fill="#64748b" fontSize={14} fontWeight={600} />}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 20px -2px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Tỷ trọng']} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-400 text-sm text-center py-8">Cần có ít nhất 1 bài báo đã đọc</p>
                )}
              </div>
            </div>

            {/* Dự đoán */}
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center gap-2.5 mb-1">
                  <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <h3 className="text-base font-bold text-slate-800">Dự đoán thời gian đọc</h3>
                </div>
                <p className="text-sm text-slate-500 pl-7">Cá nhân hóa dựa trên tốc độ đọc (WPM) từ lịch sử</p>
              </div>
              <div className="p-6 space-y-3">
                {articles.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-8">Chưa có bài báo</p>
                ) : (
                  articles.map((a) => {
                    const pred = predictions[a.url];
                    return (
                      <div key={a.id} className="flex items-center gap-4 p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-700 truncate">{a.title || a.url}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{a.word_count} từ · {a.domain}</p>
                        </div>
                        {pred ? (
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="text-right">
                              <p className="text-lg font-bold text-amber-600">{formatTime(pred.predicted_read_time_ms)}</p>
                              <p className="text-[10px] text-slate-400 uppercase tracking-wider">{pred.method === 'default_wpm' ? 'Default 200WPM' : pred.method === 'personalized_by_category' ? '⭐ By Category' : '⭐ By History'}</p>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => fetchPredict(a.url)}
                            className="text-xs font-semibold px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-colors flex-shrink-0"
                          >
                            Dự đoán →
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== ARTICLES ===== */}
        {activeTab === 'articles' && (
          <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 overflow-hidden" style={{ animation: 'fadeIn 0.4s ease-out' }}>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-800 tracking-tight">Thư viện bài báo</h2>
                <p className="text-sm text-slate-500 mt-1">Các bài viết đã đọc kèm nội dung thô & tóm tắt AI</p>
              </div>
              <div className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold">{articles.length} bài báo</div>
            </div>
            <div className="divide-y divide-slate-100">
              {articles.length === 0 && (
                <div className="p-12 text-center">
                  <Icons.Article className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-500 font-medium">Bạn chưa đọc bài báo nào.</p>
                </div>
              )}
              {articles.map((a) => (
                <div key={a.id} className="group">
                  <div className="p-5 hover:bg-slate-50/80 cursor-pointer transition-colors duration-200" onClick={() => setExpandedArticle(expandedArticle === a.id ? null : a.id)}>
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex-1 min-w-0">
                        <a href={a.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-[15px] font-semibold text-slate-800 hover:text-blue-600 transition-colors truncate block">{a.title || a.url}</a>
                        <div className="flex items-center gap-x-4 gap-y-2 mt-2.5 flex-wrap">
                          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">🌐 {a.domain}</span>
                          <CategoryBadge category={a.category || 'Others'} confidence={a.confidence || 0} />
                          <span className="text-xs font-medium text-slate-400 flex items-center gap-1"><Icons.Clock className="w-3.5 h-3.5" /> {formatTime(a.total_read_ms)}</span>
                          {a.word_count > 0 && <span className="text-xs text-slate-400">📝 {a.word_count} từ</span>}
                        </div>
                      </div>
                      <div className="flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 bg-white group-hover:border-blue-300 group-hover:text-blue-600 text-slate-400 transition-all">
                        <svg className={`w-4 h-4 transform transition-transform duration-300 ${expandedArticle === a.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </div>
                  </div>
                  <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedArticle === a.id ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="px-5 pb-5 space-y-3">
                      <div className="p-5 bg-blue-50/80 rounded-xl border border-blue-100/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Icons.Sparkles className="w-4 h-4 text-blue-500" />
                          <h4 className="text-xs font-bold text-blue-900 uppercase tracking-widest">AI Tóm tắt</h4>
                        </div>
                        <p className="text-[14px] text-slate-700 leading-relaxed pl-6">{a.summary || <span className="text-slate-400 italic">Đang xử lý nội dung...</span>}</p>
                      </div>
                      <div className="p-5 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                          <Icons.Article className="w-4 h-4 text-slate-400" />
                          <h4 className="text-xs font-bold text-slate-600 uppercase tracking-widest">Nội dung thô đã thu thập</h4>
                        </div>
                        <div className="pl-6 max-h-[200px] overflow-y-auto text-[12.5px] text-slate-500 leading-relaxed font-mono whitespace-pre-wrap">
                          {a.content || <span className="italic text-slate-400">Không có dữ liệu</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== SESSIONS ===== */}
        {activeTab === 'sessions' && (
          <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-slate-100 overflow-hidden" style={{ animation: 'fadeIn 0.4s ease-out' }}>
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-800 tracking-tight">Chi tiết phiên truy cập</h2>
              <p className="text-sm text-slate-500 mt-1">Dữ liệu thô sự kiện thu thập được theo từng phiên</p>
            </div>
            <div className="divide-y divide-slate-100">
              {sessions.length === 0 && (<div className="p-12 text-center"><Icons.Activity className="w-12 h-12 text-slate-200 mx-auto mb-3" /><p className="text-slate-500 font-medium">Chưa có phiên truy cập nào.</p></div>)}
              {sessions.map((s) => (
                <div key={s.id} className="group">
                  <div className="p-5 hover:bg-slate-50/80 cursor-pointer transition-colors duration-200" onClick={() => loadSessionEvents(s.session_id)}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-slate-800 truncate">{s.title || s.url}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs font-medium text-slate-500">
                          <span className="bg-slate-100 px-2 py-0.5 rounded-md">🌐 {s.domain}</span>
                          <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100/50">⏱ {formatTime(s.total_active_time_ms)} active</span>
                          <span className="text-slate-400">{s.start_time ? new Date(s.start_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'N/A'}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-center px-3 py-1.5 rounded-lg border border-slate-200 bg-white group-hover:border-blue-300 group-hover:text-blue-600 text-slate-500 text-xs font-semibold transition-all">
                        {selectedSession === s.session_id ? 'Đóng lại' : 'Xem timeline'}
                      </div>
                    </div>
                  </div>
                  <div className={`overflow-hidden transition-all duration-300 ease-in-out bg-slate-50 ${selectedSession === s.session_id ? 'max-h-[1000px] opacity-100 border-t border-slate-100' : 'max-h-0 opacity-0'}`}>
                    <div className="p-6">
                      <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4 ml-1">Timeline sự kiện</h4>
                      <EventTimeline events={sessionEvents} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
