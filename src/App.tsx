import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Filter,
  GraduationCap,
  Layers,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { AttemptData, GameArena } from './components/GameArena';
import { KnowledgeEncyclopedia } from './components/KnowledgeEncyclopedia';
import { TeacherAdminPortal } from './components/TeacherAdminPortal';
import { WritingStudio } from './components/WritingStudio';
import { EXAM_ROUNDS, GAME_MODES, KNOWLEDGE_TOPICS } from './data/knowledgeBase';

type MainTab = 'arena' | 'games' | 'knowledge' | 'writing' | 'portal';

interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  role: 'student' | 'teacher' | 'admin';
  class_id?: string | null;
}

interface BankSummary {
  total_questions: number;
  writing_prompts: number;
  by_type: Array<{ type: string; c: number }>;
  by_topic: Array<{ topic: string; c: number }>;
  by_level: Array<{ level: number; c: number }>;
}

const GAME_MASCOT_IMAGES: Record<string, string> = {
  classify: '/src/assets/images/game_mouse_basket_mascot_1796573294440.jpg',
  match: '/src/assets/images/game_cat_pair_mascot_1796573296165.jpg',
  order: '/src/assets/images/game_buffalo_puzzle_mascot_1796573295395.jpg',
  fill: '/src/assets/images/hero_scholar_landscape_1796573293469.jpg',
  choose: '/src/assets/images/hero_trang_nguyen_academy_1796573293678.jpg',
  mcq: '/src/assets/images/hero_scholar_landscape_1796573293469.jpg',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('arena');
  const [currentUser, setCurrentUser] = useState<UserProfile>({
    id: 'u_hs_minh_anh',
    username: 'hs_minh_anh',
    display_name: 'Nguyễn Minh Anh (Lớp 5A)',
    role: 'student',
  });
  const [bankSummary, setBankSummary] = useState<BankSummary | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<AttemptData | null>(null);
  const [recentAttempts, setRecentAttempts] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [availableAccounts, setAvailableAccounts] = useState<any[]>([]);
  const [adminClaimed, setAdminClaimed] = useState<boolean>(true);
  const [claimPasswordInput, setClaimPasswordInput] = useState<string>('');
  const [showClaimModal, setShowClaimModal] = useState<boolean>(false);
  const [loadingAttempt, setLoadingAttempt] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Login Modal State
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [loginUsernameInput, setLoginUsernameInput] = useState<string>('');
  const [loginPasswordInput, setLoginPasswordInput] = useState<string>('');
  const [loginErrorMsg, setLoginErrorMsg] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErrorMsg(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsernameInput.trim(),
          password: loginPasswordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginErrorMsg(data.error || 'Tài khoản hoặc mật khẩu không đúng.');
      } else if (data.user) {
        setCurrentUser(data.user);
        setShowLoginModal(false);
        setLoginUsernameInput('');
        setLoginPasswordInput('');
        setActiveAttempt(null);
        fetchDashboardData();
        if (data.user.role === 'teacher' || data.user.role === 'admin') {
          setActiveTab('portal');
        }
      }
    } catch (err: any) {
      setLoginErrorMsg(err?.message || 'Lỗi kết nối máy chủ.');
    }
  };

  // Custom Practice Filter State in Mini-Games Hub
  const [customGameType, setCustomGameType] = useState<string>('classify');
  const [customTopic, setCustomTopic] = useState<string>('all');
  const [customRound, setCustomRound] = useState<string>('Tỉnh');
  const [customCount, setCustomCount] = useState<number>(12);

  // Exam Selector Round State
  const [selectedExamRound, setSelectedExamRound] = useState<string>('Quốc gia');

  const fetchDashboardData = async () => {
    try {
      const [meRes, metaRes, attRes, assignRes, mistakeRes] = await Promise.all([
        fetch('/api/me'),
        fetch('/api/meta/summary'),
        fetch('/api/attempts/recent'),
        fetch('/api/assignments'),
        fetch('/api/mistakes'),
      ]);

      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData.user) setCurrentUser(meData.user);
        if (Array.isArray(meData.available_accounts)) {
          setAvailableAccounts(meData.available_accounts);
        }
        if (typeof meData.admin_claimed === 'boolean') {
          setAdminClaimed(meData.admin_claimed);
        }
      }
      if (metaRes.ok) {
        const metaData = await metaRes.json();
        setBankSummary(metaData);
      }
      if (attRes.ok) {
        const attData = await attRes.json();
        setRecentAttempts(attData.attempts || []);
      }
      if (assignRes.ok) {
        const assignData = await assignRes.json();
        setAssignments(assignData.assignments || []);
      }
      if (mistakeRes.ok) {
        const mistakeData = await mistakeRes.json();
        setMistakes(mistakeData.mistakes || []);
      }
    } catch (err) {
      console.error('Error loading dashboard:', err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleQuickSwitchRole = async (username: string) => {
    try {
      const res = await fetch('/api/auth/quick-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setCurrentUser(data.user);
          setActiveAttempt(null);
          fetchDashboardData();
          if (data.user.role === 'teacher' || data.user.role === 'admin') {
            setActiveTab('portal');
          }
        }
      }
    } catch (err) {
      console.error('Role switch error:', err);
    }
  };

  const handleClaimAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claimPasswordInput.trim().length < 6) return;
    try {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: claimPasswordInput.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setAdminClaimed(true);
        setShowClaimModal(false);
        setClaimPasswordInput('');
        if (data.user) {
          setCurrentUser(data.user);
          setActiveTab('portal');
        }
        fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startAttempt = async (params: {
    mode: string;
    qtype: string;
    topic: string;
    round: string;
    count?: number;
    assignment_id?: string | null;
    question_ids?: string[];
  }) => {
    setLoadingAttempt(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/attempts/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: params.mode,
          qtype: params.qtype,
          topic: params.topic,
          round: params.round,
          count: params.count || (params.mode === 'exam' ? 30 : 12),
          assignment_id: params.assignment_id || null,
          question_ids: params.question_ids || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Không thể khởi tạo bài thi.');
      } else if (data.attempt) {
        setActiveAttempt(data.attempt);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setLoadingAttempt(false);
    }
  };

  const resumeOrReviewAttempt = async (attemptId: string) => {
    setLoadingAttempt(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/attempts/${attemptId}`);
      const data = await res.json();
      if (res.ok && data.attempt) {
        setActiveAttempt(data.attempt);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAttempt(false);
    }
  };

  const topicCountMap: Record<string, number> = {};
  if (bankSummary?.by_topic) {
    for (const row of bankSummary.by_topic) {
      topicCountMap[row.topic] = row.c;
    }
  }

  const typeCountMap: Record<string, number> = {};
  if (bankSummary?.by_type) {
    for (const row of bankSummary.by_type) {
      typeCountMap[row.type] = row.c;
    }
  }

  const getTopicName = (id: string) => {
    if (id === 'all') return 'Tất cả 18 chuyên đề';
    return KNOWLEDGE_TOPICS.find(t => t.id === id)?.title || id;
  };

  const getTypeName = (id: string) => {
    if (id === 'all') return 'Tổng hợp 6 phần chơi';
    return GAME_MODES.find(g => g.id === id)?.title || id;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F1] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract: [Brand title, one line] — [3-5 single-line nav links] — [1 primary action CTA button] */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/95 backdrop-blur-md border-b border-amber-900/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title, One Line */}
          <button
            onClick={() => {
              setActiveAttempt(null);
              setActiveTab('arena');
            }}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-800 text-amber-200 flex items-center justify-center font-serif font-bold text-lg shadow-sm group-hover:bg-emerald-900 transition-colors">
              VN
            </div>
            <span className="font-serif font-bold text-lg sm:text-xl text-slate-900 tracking-tight whitespace-nowrap">
              Việt Ngữ Smart 5
            </span>
          </button>

          {/* Zone 2: 5 Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 overflow-x-auto">
            <button
              onClick={() => {
                setActiveAttempt(null);
                setActiveTab('arena');
              }}
              className={`text-sm font-semibold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'arena' && !activeAttempt
                  ? 'border-emerald-700 text-emerald-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Đấu trường 10 vòng
            </button>
            <button
              onClick={() => {
                setActiveAttempt(null);
                setActiveTab('games');
              }}
              className={`text-sm font-semibold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'games' && !activeAttempt
                  ? 'border-emerald-700 text-emerald-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              6 Phần chơi Trạng Nguyên
            </button>
            <button
              onClick={() => {
                setActiveAttempt(null);
                setActiveTab('knowledge');
              }}
              className={`text-sm font-semibold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'knowledge' && !activeAttempt
                  ? 'border-emerald-700 text-emerald-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              18 Chuyên đề lớp 5
            </button>
            <button
              onClick={() => {
                setActiveAttempt(null);
                setActiveTab('writing');
              }}
              className={`text-sm font-semibold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'writing' && !activeAttempt
                  ? 'border-emerald-700 text-emerald-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Thi Đình Tự luận
            </button>
            <button
              onClick={() => {
                setActiveAttempt(null);
                setActiveTab('portal');
              }}
              className={`text-sm font-semibold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'portal' && !activeAttempt
                  ? 'border-emerald-700 text-emerald-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Lớp học & Ngân hàng đề
            </button>
          </nav>

          {/* Zone 3: Primary Actions (Login / Account + Thi thử 300 điểm) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setShowLoginModal(true)}
              className="h-10 px-3.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 border border-amber-300 shadow-xs transition-colors cursor-pointer"
              title="Đăng nhập hệ thống hoặc chuyển tài khoản"
            >
              <UserCheck className="w-4 h-4 text-emerald-800" />
              <span className="hidden sm:inline">
                {currentUser ? `${currentUser.display_name} [${currentUser.role.toUpperCase()}]` : 'Đăng nhập'}
              </span>
              <span className="sm:hidden">Tài khoản</span>
            </button>

            <button
              onClick={() =>
                startAttempt({
                  mode: 'exam',
                  qtype: 'all',
                  topic: 'all',
                  round: selectedExamRound,
                  count: 30,
                })
              }
              disabled={loadingAttempt}
              className="h-10 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Thi thử 300 điểm</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <div className="md:hidden flex items-center gap-4 px-4 py-2 overflow-x-auto border-t border-amber-900/10 bg-[#F4EFE4]">
          {(
            [
              { id: 'arena', label: 'Đấu trường 10 vòng' },
              { id: 'games', label: '6 Phần chơi' },
              { id: 'knowledge', label: '18 Chuyên đề' },
              { id: 'writing', label: 'Thi Đình Tự luận' },
              { id: 'portal', label: 'Lớp học & Kho đề' },
            ] as Array<{ id: MainTab; label: string }>
          ).map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveAttempt(null);
                setActiveTab(tab.id);
              }}
              className={`text-xs font-semibold whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg ${
                activeTab === tab.id && !activeAttempt
                  ? 'bg-emerald-800 text-white'
                  : 'text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Secondary Workspace Bar: Live Database Stats */}
      <div className="bg-[#F4EFE4] border-b border-amber-900/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-700">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-emerald-900">Mở khóa 100% khi đăng nhập</span>
            <span>·</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {bankSummary?.total_questions?.toLocaleString('vi-VN') || '3.202'} câu hỏi độc lập chuẩn lớp 5
            </span>
            <span>·</span>
            <span className="font-mono tabular-nums">
              {bankSummary?.writing_prompts || 66} đề văn Thi Đình
            </span>
            <span>·</span>
            <span>18 chuyên đề GDPT 2018 & Dự báo 2026</span>
          </div>

          <div className="flex items-center gap-2">
            {!adminClaimed && (
              <button
                onClick={() => setShowClaimModal(prev => !prev)}
                className="h-7 px-2.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Thiết lập MK Admin
              </button>
            )}
          </div>
        </div>

        {showClaimModal && !adminClaimed && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 border-t border-amber-900/10 bg-amber-50/90 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-amber-950">
              Thiết lập mật khẩu Quản trị viên Toàn quyền (lưu mã hóa scrypt trên máy chủ):
            </span>
            <form onSubmit={handleClaimAdminPassword} className="flex items-center gap-2">
              <input
                type="password"
                required
                minLength={6}
                value={claimPasswordInput}
                onChange={e => setClaimPasswordInput(e.target.value)}
                placeholder="Nhập mật khẩu Admin mới (≥ 6 ký tự)..."
                className="h-8 px-3 rounded-lg border border-amber-400 bg-white text-slate-900"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded-lg bg-emerald-800 text-white font-semibold cursor-pointer"
              >
                Lưu mật khẩu Admin
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs font-semibold underline ml-4"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Active Interactive Game / 300-Point Exam Arena */}
        {activeAttempt ? (
          <GameArena
            attempt={activeAttempt}
            onUpdateAttempt={updated => {
              setActiveAttempt(updated);
              if (updated.status === 'finished') {
                fetchDashboardData();
              }
            }}
            onExitArena={() => {
              setActiveAttempt(null);
              fetchDashboardData();
            }}
            onStartNewPractice={params => startAttempt(params)}
          />
        ) : (
          <>
            {/* TAB 1: ĐẤU TRƯỜNG 10 VÒNG (EXAM ARENA & DASHBOARD) */}
            {activeTab === 'arena' && (
              <div className="space-y-10">
                {/* Hero Banner */}
                <section className="rounded-2xl bg-white border border-amber-900/15 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                  <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                    <div className="space-y-3">
                      <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                        Mở khóa 100% 10 vòng thi · 6 phần chơi · 18 chuyên đề GDPT 2018 & Dự báo 2026 (V8.0)
                      </div>
                      <h1 className="font-serif font-bold text-2xl sm:text-4xl text-slate-900 leading-tight">
                        Trường Thi Trạng Nguyên Tiếng Việt Lớp 5: Sơ Khảo · Thi Hương · Thi Hội · Thi Đình
                      </h1>
                      <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                        Học sinh đăng nhập được mở khóa toàn bộ các kỳ thi (Sơ khảo Cấp Trường, Thi Hương Cấp Xã/Phường, Thi Hội Cấp Tỉnh, Thi Đình Cấp Quốc gia) và 6 phần chơi chuẩn Trạng Nguyên với{' '}
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {bankSummary?.total_questions?.toLocaleString('vi-VN') || '3.202'}
                        </span>{' '}
                        câu hỏi độc lập, 100% không trùng lặp, tích hợp trọn bộ dự báo 2026: Giải đố chữ chiết tự, Sửa lỗi ngữ pháp câu, Đọc hiểu ngữ liệu mới ngoài SGK (Thông tư 27), Từ điển Tiếng Việt, Viết hoa tên cơ quan/tổ chức và Danh nhân khoa bảng.
                      </p>
                    </div>

                    {/* Quick Launch Bar for the 4 Classical Tiers */}
                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                      {[
                        { round: 'Trường', label: 'Thi Sơ Khảo (Trường)' },
                        { round: 'Xã', label: 'Thi Hương (Xã/Phường)' },
                        { round: 'Tỉnh', label: 'Thi Hội (Tỉnh)' },
                        { round: 'Quốc gia', label: 'Thi Đình (Quốc gia)' },
                      ].map(tier => (
                        <button
                          key={tier.round}
                          onClick={() => {
                            setSelectedExamRound(tier.round);
                            startAttempt({
                              mode: 'exam',
                              qtype: 'all',
                              topic: 'all',
                              round: tier.round,
                              count: 30,
                            });
                          }}
                          disabled={loadingAttempt}
                          className={`h-10 px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer ${
                            tier.round === 'Quốc gia'
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{tier.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Key Metrics Row (Plain text separated by middle dots, tabular numerals) */}
                    <div className="pt-4 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <div className="font-mono tabular-nums font-bold text-xl text-emerald-800">
                          {bankSummary?.total_questions?.toLocaleString('vi-VN') || '3.202'}
                        </div>
                        <div className="text-xs text-slate-600">Câu hỏi độc lập chuẩn lớp 5</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums font-bold text-xl text-amber-800">
                          300 điểm
                        </div>
                        <div className="text-xs text-slate-600">3 bài thi · 30 câu · 30 phút</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums font-bold text-xl text-slate-900">
                          18 chuyên đề
                        </div>
                        <div className="text-xs text-slate-600">Chuẩn GDPT 2018 & Dự báo 2026</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums font-bold text-xl text-emerald-800">
                          {bankSummary?.writing_prompts || 66} đề viết
                        </div>
                        <div className="text-xs text-slate-600">Tự luận Thi Đình cấp Quốc gia</div>
                      </div>
                    </div>
                  </div>

                  {/* Hero Illustration Column */}
                  <div className="lg:col-span-5 bg-gradient-to-br from-amber-100 via-emerald-50 to-amber-50 relative min-h-[260px] flex items-center justify-center overflow-hidden">
                    <img
                      src="/src/assets/images/hero_trang_nguyen_academy_1796573293678.jpg"
                      alt="Học viện Trạng Nguyên Tiếng Việt Lớp 5"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent flex items-end p-5">
                      <div className="text-white space-y-0.5">
                        <div className="text-xs font-medium text-amber-300">
                          Bảng phong thần Trạng Nguyên Nhí
                        </div>
                        <div className="text-sm font-serif font-semibold">
                          Đồng Ấu · Tú Tài Nhí · Cử Nhân · Tiến Sĩ · Trạng Nguyên
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2026 Forecasted High-Differentiation Focus Modules (GDPT 2018 & Thông tư 27) */}
                <section className="rounded-2xl bg-white border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="text-xs font-semibold text-amber-800">
                        Trọng tâm phân hóa Thi Hương · Thi Hội · Thi Đình 2025 – 2026
                      </div>
                      <h2 className="font-serif font-bold text-lg sm:text-xl text-slate-900">
                        6 Mảng Kiến Thức Dự Báo Mới Chuẩn GDPT 2018 & Thông Tư 27
                      </h2>
                    </div>
                    <button
                      onClick={() => setActiveTab('knowledge')}
                      className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Xem cẩm nang 18 chuyên đề</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {[
                      {
                        topic: 'do-chu',
                        title: '1. Giải đố chữ & Chiết tự tiếng Việt',
                        desc: 'Đố chữ Để nguyên – Thêm dấu thanh – Bớt đầu – Thay phụ âm đầu trong bài thi Điền khuyết & Thi Đình.',
                        round: 'Quốc gia',
                      },
                      {
                        topic: 'sua-loi-cau',
                        title: '2. Sửa lỗi ngữ pháp câu & Giao tiếp',
                        desc: 'Chữa câu cụt thiếu chủ ngữ/vị ngữ, câu sai cặp kết từ (Tuy...nên, Vì...nhưng) và ứng xử học đường.',
                        round: 'Tỉnh',
                      },
                      {
                        topic: 'doc-hieu',
                        title: '3. Đọc hiểu ngữ liệu mới (Thông tư 27)',
                        desc: 'Đọc đoạn văn/thơ mới ngoài 3 bộ SGK, xác định câu chủ đề, biện pháp tu từ, phép liên kết và từ loại.',
                        round: 'Tỉnh',
                      },
                      {
                        topic: 'chinh-ta',
                        title: '4. Tra Từ điển & Viết hoa cơ quan, tổ chức',
                        desc: 'Thứ tự mục từ trong Từ điển Tiếng Việt, quy tắc viết hoa tên cơ quan, huân chương & tên riêng nước ngoài.',
                        round: 'Xã',
                      },
                      {
                        topic: 'da-nghia',
                        title: '5. Bẫy Từ đồng âm – Từ nhiều nghĩa',
                        desc: 'Phân biệt nghĩa gốc, nghĩa chuyển của từ đa nghĩa với từ đồng âm khác nghĩa hoàn toàn theo ngữ cảnh.',
                        round: 'Tỉnh',
                      },
                      {
                        topic: 'van-hoa',
                        title: '6. Danh nhân khoa bảng & Ca dao địa danh',
                        desc: 'Gương Trạng nguyên Nguyễn Hiền, Mạc Đĩnh Chi, Lương Thế Vinh, Nguyễn Bỉnh Khiêm, Chu Văn An & ca dao 3 miền.',
                        round: 'Quốc gia',
                      },
                    ].map(item => (
                      <div
                        key={item.topic}
                        className="p-4 rounded-xl bg-[#FBF8F1] border border-amber-900/15 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-serif font-bold text-sm text-slate-900">
                              {item.title}
                            </span>
                            <span className="text-xs font-mono tabular-nums text-emerald-800 font-semibold shrink-0">
                              {topicCountMap[item.topic] || 0} câu
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-amber-900/10">
                          <span className="text-[11px] text-slate-500">
                            Cấp độ đề xuất: <strong className="text-slate-700">{item.round}</strong>
                          </span>
                          <button
                            onClick={() =>
                              startAttempt({
                                mode: 'practice',
                                qtype: 'all',
                                topic: item.topic,
                                round: item.round,
                                count: 12,
                              })
                            }
                            disabled={loadingAttempt}
                            className="h-8 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Luyện chuyên đề</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 10-Round Trạng Nguyên Progression Map */}
                <section className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-emerald-800">
                        Lộ trình 10 vòng thi chuẩn Trạng Nguyên Tiếng Việt 2025 – 2026
                      </div>
                      <h2 className="font-serif font-bold text-xl sm:text-2xl text-slate-900">
                        Chọn cấp độ vòng thi để bước vào trường thi 300 điểm
                      </h2>
                    </div>
                    <div className="text-xs text-slate-600">
                      Cấu trúc mỗi đề: Chặng 1 (Câu 1–10) · Chặng 2 (Câu 11–20) · Chặng 3 (Câu 21–30)
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {EXAM_ROUNDS.map(roundInfo => {
                      const isSelected = selectedExamRound === roundInfo.id;
                      return (
                        <div
                          key={roundInfo.id}
                          onClick={() => setSelectedExamRound(roundInfo.id)}
                          className={`rounded-2xl p-5 border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                            isSelected
                              ? 'bg-emerald-950 text-white border-emerald-900 shadow-md'
                              : 'bg-white text-slate-900 border-amber-900/15 hover:border-emerald-700/50'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  isSelected ? 'text-amber-300' : 'text-emerald-800'
                                }`}
                              >
                                {roundInfo.roundNumber} · {roundInfo.traditionalName}
                              </span>
                              <span
                                className={`font-mono tabular-nums ${
                                  isSelected ? 'text-emerald-200' : 'text-slate-500'
                                }`}
                              >
                                300 điểm · 30 phút
                              </span>
                            </div>

                            <h3 className="font-serif font-bold text-lg">{roundInfo.title}</h3>

                            <p
                              className={`text-xs leading-relaxed ${
                                isSelected ? 'text-emerald-100/90' : 'text-slate-600'
                              }`}
                            >
                              {roundInfo.description}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-current/10 flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-mono tabular-nums ${
                                isSelected ? 'text-amber-200' : 'text-slate-500'
                              }`}
                            >
                              {roundInfo.structureNote}
                            </span>

                            <button
                              onClick={e => {
                                e.stopPropagation();
                                setSelectedExamRound(roundInfo.id);
                                startAttempt({
                                  mode: 'exam',
                                  qtype: 'all',
                                  topic: 'all',
                                  round: roundInfo.id,
                                  count: 30,
                                });
                              }}
                              disabled={loadingAttempt}
                              className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                                  : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              }`}
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Vào thi ngay</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 6 Signature Mini-Games Preview Row */}
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-emerald-800">
                        Luyện tập chuyên sâu từng phần thi
                      </div>
                      <h2 className="font-serif font-bold text-xl sm:text-2xl text-slate-900">
                        6 Phần chơi Trạng Nguyên Tiếng Việt 2026
                      </h2>
                    </div>
                    <button
                      onClick={() => setActiveTab('games')}
                      className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Tùy chỉnh bộ lọc 6 phần chơi</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {GAME_MODES.map(game => {
                      const mascotImg = GAME_MASCOT_IMAGES[game.id];
                      const count = typeCountMap[game.id] || 0;
                      return (
                        <div
                          key={game.id}
                          className="rounded-2xl bg-white border border-amber-900/15 overflow-hidden shadow-sm flex flex-col justify-between hover:border-emerald-700/50 transition-all"
                        >
                          <div>
                            {mascotImg ? (
                              <div className="h-40 w-full bg-amber-50 relative overflow-hidden border-b border-amber-900/10">
                                <img
                                  src={mascotImg}
                                  alt={game.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute bottom-2 right-2 bg-slate-950/75 text-amber-200 px-2.5 py-1 rounded text-xs font-mono tabular-nums">
                                  {count.toLocaleString('vi-VN')} câu
                                </div>
                              </div>
                            ) : (
                              <div className="h-24 w-full bg-gradient-to-r from-emerald-900 to-emerald-800 p-4 flex items-end justify-between text-white">
                                <div className="text-xs text-amber-300 font-medium">
                                  {game.formatLabel}
                                </div>
                                <div className="text-xs font-mono tabular-nums text-emerald-100">
                                  {count.toLocaleString('vi-VN')} câu hỏi
                                </div>
                              </div>
                            )}

                            <div className="p-5 space-y-2">
                              <div className="text-xs font-semibold text-emerald-800">
                                {game.formatLabel} · {game.subtitle}
                              </div>
                              <h3 className="font-serif font-bold text-lg text-slate-900">
                                {game.title}
                              </h3>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {game.description}
                              </p>
                            </div>
                          </div>

                          <div className="px-5 pb-5 pt-2 space-y-2">
                            <div className="text-xs font-semibold text-slate-500">
                              Chọn kỳ thi để luyện tập phần chơi này:
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                              {[
                                { round: 'Trường', label: 'Sơ Khảo' },
                                { round: 'Xã', label: 'Thi Hương' },
                                { round: 'Tỉnh', label: 'Thi Hội' },
                                { round: 'Quốc gia', label: 'Thi Đình' },
                              ].map(tier => (
                                <button
                                  key={tier.round}
                                  onClick={() =>
                                    startAttempt({
                                      mode: 'practice',
                                      qtype: game.id,
                                      topic: 'all',
                                      round: tier.round,
                                      count: 10,
                                    })
                                  }
                                  disabled={loadingAttempt}
                                  className={`h-8 px-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                    tier.round === 'Quốc gia'
                                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                      : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200'
                                  }`}
                                >
                                  {tier.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Classroom Assignments, Recent Attempts & Mistake Notebook */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left 5 cols: Assigned Homework from Teacher */}
                  <div className="lg:col-span-5 rounded-2xl bg-white border border-amber-900/15 p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <div>
                        <div className="text-xs font-semibold text-emerald-800">
                          Nhiệm vụ học tập Lớp 5A
                        </div>
                        <h3 className="font-serif font-bold text-lg text-slate-900">
                          Đề giao từ Giáo viên ({assignments.length})
                        </h3>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {assignments.map(a => (
                        <div
                          key={a.id}
                          className="p-4 rounded-xl bg-[#FBF8F1] border border-amber-900/15 flex items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="font-semibold text-sm text-slate-900">{a.title}</div>
                            <div className="text-xs text-slate-600">
                              Cấp {a.round} · {getTypeName(a.qtype)} · {getTopicName(a.topic)} ·{' '}
                              <span className="font-mono tabular-nums">{a.question_count} câu</span>
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              startAttempt({
                                mode: a.mode,
                                qtype: a.qtype,
                                topic: a.topic,
                                round: a.round,
                                count: a.question_count,
                                assignment_id: a.id,
                              })
                            }
                            disabled={loadingAttempt}
                            className="h-9 px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Làm bài
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right 7 cols: Recent Exam History & Mistake Notebook */}
                  <div className="lg:col-span-7 space-y-6">
                    {/* Recent Attempts */}
                    <div className="rounded-2xl bg-white border border-amber-900/15 p-6 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <div>
                          <div className="text-xs font-semibold text-emerald-800">
                            Nhật ký trường thi của {currentUser.display_name}
                          </div>
                          <h3 className="font-serif font-bold text-lg text-slate-900">
                            Các lượt thi & luyện tập gần đây
                          </h3>
                        </div>
                      </div>

                      {recentAttempts.length === 0 ? (
                        <div className="text-sm text-slate-500 py-4">
                          Chưa có lượt thi nào. Hãy nhấn &ldquo;Thi thử 300 điểm&rdquo; hoặc chọn một phần chơi ở trên để bắt đầu!
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200">
                          {recentAttempts.slice(0, 5).map(att => (
                            <div
                              key={att.id}
                              className="py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="space-y-0.5">
                                <div className="text-sm font-semibold text-slate-900">
                                  {att.mode === 'exam' ? 'Thi 300 điểm' : 'Luyện phần chơi'} · Cấp{' '}
                                  {att.round} · {getTypeName(att.qtype)}
                                </div>
                                <div className="text-xs text-slate-500 font-mono tabular-nums">
                                  {att.started_at?.slice(0, 16).replace('T', ' ')} · Đã làm{' '}
                                  {att.answered}/{att.question_count} câu · Trạng thái:{' '}
                                  {att.status === 'finished' ? 'Đã nộp bài' : 'Đang làm dở'}
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="font-mono tabular-nums font-bold text-base text-emerald-800">
                                  {att.score}/{att.question_count * 10} điểm
                                </div>
                                <button
                                  onClick={() => resumeOrReviewAttempt(att.id)}
                                  className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  {att.status === 'finished' ? 'Xem giải thích' : 'Làm tiếp'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Mistake Notebook (Sổ tay lỗi sai cần khắc phục) */}
                    <div className="rounded-2xl bg-white border border-amber-900/15 p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                        <div>
                          <div className="text-xs font-semibold text-amber-800">
                            Hệ thống tự động ghi nhớ câu sai để chữa bài
                          </div>
                          <h3 className="font-serif font-bold text-lg text-slate-900">
                            Sổ tay câu hay nhầm cần ôn lại ({mistakes.length})
                          </h3>
                        </div>

                        {mistakes.length > 0 && (
                          <button
                            onClick={() =>
                              startAttempt({
                                mode: 'practice',
                                qtype: 'all',
                                topic: 'all',
                                round: 'Tỉnh',
                                count: mistakes.length,
                                question_ids: mistakes.map(m => m.question_id),
                              })
                            }
                            className="h-8 px-3 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Chữa bài trực tiếp ({mistakes.length} câu sai)</span>
                          </button>
                        )}
                      </div>

                      {mistakes.length === 0 ? (
                        <div className="text-sm text-slate-500 py-2">
                          Tuyệt vời! Hiện tại em chưa có câu trả lời sai nào trong sổ tay.
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                          {mistakes.slice(0, 8).map(m => (
                            <div
                              key={m.question_id}
                              className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs text-amber-900">
                                <span className="font-semibold">
                                  {getTopicName(m.topic)} · {getTypeName(m.type)} · Mức độ {m.level}
                                </span>
                                <span className="font-mono tabular-nums font-semibold text-rose-700">
                                  Sai {m.wrong_count} lần · Lúc {m.answered_at}
                                </span>
                              </div>
                              <div className="text-sm font-medium text-slate-900">{m.prompt}</div>
                              {m.readable_response && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                                  <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-900">
                                    <strong>Đã chọn/điền: </strong>
                                    {m.readable_response}
                                  </div>
                                  <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-900">
                                    <strong>Đáp án đúng: </strong>
                                    {m.readable_answer}
                                  </div>
                                </div>
                              )}
                              {m.explain && (
                                <div className="text-xs text-slate-700 bg-white/80 p-2 rounded-lg border border-amber-200/60">
                                  <span className="font-semibold text-emerald-800">Giải thích: </span>
                                  {m.explain}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: 6 PHẦN CHƠI TRẠNG NGUYÊN (MINI-GAMES HUB & CUSTOM LAUNCHER) */}
            {activeTab === 'games' && (
              <div className="space-y-8">
                <div className="border-b border-slate-200 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-emerald-800">
                      Mô phỏng 100% cơ chế tương tác Trạng Nguyên Tiếng Việt 2026
                    </div>
                    <h1 className="font-serif font-bold text-2xl sm:text-3xl text-slate-900">
                      Phòng luyện 6 Phần chơi Trạng Nguyên Lớp 5
                    </h1>
                  </div>
                  <div className="text-xs text-slate-600">
                    Tổng cộng{' '}
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {bankSummary?.total_questions?.toLocaleString('vi-VN') || '3.202'}
                      </span>{' '}
                      câu hỏi phân bổ đủ 4 cấp thi: Trường · Xã/Phường · Tỉnh · Quốc gia
                    </div>
                  </div>

                  {/* Custom Game Filter & Launcher Panel */}
                  <div className="rounded-2xl bg-white border border-amber-900/15 p-6 shadow-sm space-y-5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-serif font-bold text-lg text-slate-900">
                        Thiết lập bàn chơi theo chuyên đề & vòng thi mong muốn
                      </h2>
                      <span className="text-xs text-slate-500">
                        Mỗi câu trả lời đúng ghi 10 điểm · Có giải thích chi tiết ngay sau khi nộp
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          1. Chọn phần chơi Trạng Nguyên
                        </label>
                        <select
                          value={customGameType}
                          onChange={e => setCustomGameType(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                        >
                          <option value="all">Tổng hợp cả 6 phần chơi</option>
                          {GAME_MODES.map(g => (
                            <option key={g.id} value={g.id}>
                              {g.title} ({typeCountMap[g.id] || 0} câu)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          2. Chọn chuyên đề Tiếng Việt 5
                        </label>
                        <select
                          value={customTopic}
                          onChange={e => setCustomTopic(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                        >
                          <option value="all">Tất cả 18 chuyên đề lớp 5</option>
                        {KNOWLEDGE_TOPICS.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.title} ({topicCountMap[t.id] || 0} câu)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        3. Chọn cấp độ vòng thi
                      </label>
                      <select
                        value={customRound}
                        onChange={e => setCustomRound(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                      >
                        {EXAM_ROUNDS.map(r => (
                          <option key={r.id} value={r.id}>
                            {r.title} ({r.roundNumber})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        4. Số lượng câu hỏi
                      </label>
                      <select
                        value={customCount}
                        onChange={e => setCustomCount(Number(e.target.value))}
                        className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-mono tabular-nums"
                      >
                        <option value={10}>10 câu (100 điểm)</option>
                        <option value={12}>12 câu (120 điểm)</option>
                        <option value={15}>15 câu (150 điểm)</option>
                        <option value={20}>20 câu (200 điểm)</option>
                        <option value={30}>30 câu (300 điểm)</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
                    <div className="text-xs text-slate-600">
                      Đang chọn: <span className="font-semibold text-slate-900">{getTypeName(customGameType)}</span> ·{' '}
                      <span className="font-semibold text-slate-900">{getTopicName(customTopic)}</span> · Cấp{' '}
                      <span className="font-semibold text-emerald-800">{customRound}</span>
                    </div>
                    <button
                      onClick={() =>
                        startAttempt({
                          mode: 'practice',
                          qtype: customGameType,
                          topic: customTopic,
                          round: customRound,
                          count: customCount,
                        })
                      }
                      disabled={loadingAttempt}
                      className="h-11 px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Vào bàn chơi ngay ({customCount} câu)</span>
                    </button>
                  </div>
                </div>

                {/* Detailed 6 Game Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {GAME_MODES.map(game => {
                    const mascotImg = GAME_MASCOT_IMAGES[game.id];
                    const count = typeCountMap[game.id] || 0;
                    return (
                      <div
                        key={game.id}
                        className="rounded-2xl bg-white border border-amber-900/15 overflow-hidden shadow-sm flex flex-col justify-between"
                      >
                        <div>
                          {mascotImg ? (
                            <div className="h-44 w-full bg-amber-50 relative overflow-hidden border-b border-amber-900/10">
                              <img
                                src={mascotImg}
                                alt={game.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute bottom-2.5 right-2.5 bg-slate-950/80 text-amber-300 px-3 py-1 rounded-lg text-xs font-mono tabular-nums font-semibold">
                                {count.toLocaleString('vi-VN')} câu trong kho
                              </div>
                            </div>
                          ) : (
                            <div className="h-28 w-full bg-gradient-to-br from-emerald-900 via-emerald-800 to-slate-900 p-5 flex flex-col justify-between text-white">
                              <div className="text-xs text-amber-300 font-semibold">
                                {game.formatLabel}
                              </div>
                              <div className="flex items-end justify-between">
                                <div className="font-serif font-bold text-lg">{game.subtitle}</div>
                                <div className="text-xs font-mono tabular-nums text-emerald-200">
                                  {count.toLocaleString('vi-VN')} câu trong kho
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="p-5 space-y-2.5">
                            <div className="text-xs font-semibold text-emerald-800">
                              {game.formatLabel} · {game.subtitle}
                            </div>
                            <h3 className="font-serif font-bold text-xl text-slate-900">
                              {game.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                              {game.description}
                            </p>
                          </div>
                        </div>

                        <div className="p-5 pt-2 border-t border-slate-100 grid grid-cols-4 gap-1.5">
                          <button
                            onClick={() =>
                              startAttempt({
                                mode: 'practice',
                                qtype: game.id,
                                topic: 'all',
                                round: 'Trường',
                                count: 10,
                              })
                            }
                            disabled={loadingAttempt}
                            className="h-9 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Sơ khảo
                          </button>
                          <button
                            onClick={() =>
                              startAttempt({
                                mode: 'practice',
                                qtype: game.id,
                                topic: 'all',
                                round: 'Xã',
                                count: 12,
                              })
                            }
                            disabled={loadingAttempt}
                            className="h-9 px-2 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Thi Hương
                          </button>
                          <button
                            onClick={() =>
                              startAttempt({
                                mode: 'practice',
                                qtype: game.id,
                                topic: 'all',
                                round: 'Tỉnh',
                                count: 12,
                              })
                            }
                            disabled={loadingAttempt}
                            className="h-9 px-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Thi Hội
                          </button>
                          <button
                            onClick={() =>
                              startAttempt({
                                mode: 'practice',
                                qtype: game.id,
                                topic: 'all',
                                round: 'Quốc gia',
                                count: 15,
                              })
                            }
                            disabled={loadingAttempt}
                            className="h-9 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Thi Đình
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: 15 CHUYÊN ĐỀ KIẾN THỨC LỚP 5 (ENCYCLOPEDIA) */}
            {activeTab === 'knowledge' && (
              <KnowledgeEncyclopedia
                topicCounts={topicCountMap}
                onStartTopicPractice={(topicId, qtype, round) =>
                  startAttempt({
                    mode: 'practice',
                    qtype,
                    topic: topicId,
                    round,
                    count: 12,
                  })
                }
              />
            )}

            {/* TAB 4: THI ĐÌNH TỰ LUẬN (60 WRITING PROMPTS STUDIO) */}
            {activeTab === 'writing' && <WritingStudio />}

            {/* TAB 5: LỚP HỌC & NGÂN HÀNG ĐỀ (TEACHER / ADMIN PORTAL) */}
            {activeTab === 'portal' && (
              <TeacherAdminPortal
                currentUser={currentUser}
                onSwitchAccount={handleQuickSwitchRole}
                onStartRemediationPractice={params => startAttempt(params)}
              />
            )}
          </>
        )}
      </main>

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-amber-900/20 shadow-xl max-w-md w-full p-6 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-800 text-amber-200 flex items-center justify-center font-serif font-bold text-lg shadow-xs">
                  VN
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-slate-900">Đăng Nhập Hệ Thống</h3>
                  <p className="text-xs text-slate-500">Việt Ngữ Smart 5 · Trạng Nguyên Tiếng Việt</p>
                </div>
              </div>
              <button
                onClick={() => setShowLoginModal(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {loginErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {loginErrorMsg}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Tên đăng nhập (Username)</label>
                <input
                  type="text"
                  required
                  value={loginUsernameInput}
                  onChange={e => setLoginUsernameInput(e.target.value)}
                  placeholder="Ví dụ: hs_minh_anh, giaovien, admin..."
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Mật khẩu (Password)</label>
                <input
                  type="password"
                  required
                  value={loginPasswordInput}
                  onChange={e => setLoginPasswordInput(e.target.value)}
                  placeholder="Nhập mật khẩu tài khoản..."
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
              >
                Đăng Nhập Ngay
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-semibold text-slate-600">Hoặc chọn nhanh tài khoản mẫu:</div>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { username: 'hs_minh_anh', label: 'Học sinh: Nguyễn Minh Anh (Lớp 5A)' },
                  { username: 'giaovien', label: 'Giáo viên Chủ nhiệm: Cô Lan (Lớp 5A)' },
                  { username: 'admin', label: 'Quản trị viên Toàn quyền (Admin)' },
                ].map(acc => (
                  <button
                    key={acc.username}
                    onClick={() => {
                      handleQuickSwitchRole(acc.username);
                      setShowLoginModal(false);
                    }}
                    className="w-full h-9 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 text-xs font-medium text-left flex items-center justify-between cursor-pointer"
                  >
                    <span>{acc.label}</span>
                    <span className="font-mono text-[11px] text-emerald-800">Chuyển nhanh ➔</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
