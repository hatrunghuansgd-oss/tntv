import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, RotateCcw, Send, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { EXAM_ROUNDS, KNOWLEDGE_TOPICS } from '../data/knowledgeBase';
import { soundFX } from '../utils/sound';

export interface QuestionView {
  id: string;
  index: number;
  type: 'mcq' | 'fill' | 'match' | 'order' | 'classify' | 'choose';
  topic: string;
  level: number;
  prompt: string;
  stage?: string;
  options?: string[] | null;
  left?: string[];
  right?: string[];
  items?: string[];
  groups?: string[];
  tiles?: string[];
  submitted?: boolean;
  response?: any;
}

export interface AttemptDetail {
  question: QuestionView;
  response: any;
  correct: boolean;
  points: number;
  answer: any;
  explain: string;
}

export interface AttemptData {
  id: string;
  mode: 'practice' | 'exam';
  round: string;
  topic: string;
  qtype: string;
  status: 'in_progress' | 'finished';
  started_at: string;
  expires_at: string | null;
  duration_seconds: number;
  current_index: number;
  question_count: number;
  score: number;
  answered: number;
  questions: QuestionView[];
  details?: AttemptDetail[];
}

interface GameArenaProps {
  attempt: AttemptData;
  onUpdateAttempt: (updated: AttemptData) => void;
  onExitArena: () => void;
  onStartNewPractice: (params: { mode: string; qtype: string; topic: string; round: string; count: number }) => void;
}

const PAIR_PALETTES = [
  { border: 'border-emerald-600', bg: 'bg-emerald-50/90', text: 'text-emerald-900', tag: 'Cặp 1' },
  { border: 'border-amber-600', bg: 'bg-amber-50/90', text: 'text-amber-900', tag: 'Cặp 2' },
  { border: 'border-sky-600', bg: 'bg-sky-50/90', text: 'text-sky-900', tag: 'Cặp 3' },
  { border: 'border-rose-600', bg: 'bg-rose-50/90', text: 'text-rose-900', tag: 'Cặp 4' },
  { border: 'border-indigo-600', bg: 'bg-indigo-50/90', text: 'text-indigo-900', tag: 'Cặp 5' },
];

function getTopicLabel(topicId: string): string {
  const found = KNOWLEDGE_TOPICS.find(t => t.id === topicId);
  return found ? found.title : topicId === 'all' ? 'Tổng hợp 15 chuyên đề' : topicId;
}

function getClassicalExamTier(round: string): {
  tierName: string;
  stageCode: string;
  ruleSummary: string;
} {
  switch (round) {
    case 'Trường':
      return {
        tierName: 'Kỳ thi Sơ khảo · Cấp Trường (Vòng 7)',
        stageCode: 'SƠ KHẢO',
        ruleSummary: '3 bài thi liên hoàn · 30 câu · 300 điểm · 30 phút',
      };
    case 'Xã':
      return {
        tierName: 'Kỳ thi Hương · Cấp Xã / Phường (Vòng 8)',
        stageCode: 'THI HƯƠNG',
        ruleSummary: '3 bài thi liên hoàn · 30 câu · 300 điểm · 30 phút',
      };
    case 'Tỉnh':
      return {
        tierName: 'Kỳ thi Hội · Cấp Tỉnh / Thành phố (Vòng 9)',
        stageCode: 'THI HỘI',
        ruleSummary: '3 bài thi liên hoàn · 30 câu · 300 điểm · 30 phút',
      };
    case 'Quốc gia':
      return {
        tierName: 'Kỳ thi Đình · Chung kết Quốc gia (Vòng 10)',
        stageCode: 'THI ĐÌNH',
        ruleSummary: '3 bài thi liên hoàn · 30 câu vận dụng cao · 300 điểm · 30 phút',
      };
    case 'Điều kiện':
      return {
        tierName: 'Vòng Điều kiện Sát hạch (Vòng 5–6)',
        stageCode: 'ĐIỀU KIỆN',
        ruleSummary: 'Sát hạch chuẩn bị bước vào Kỳ thi Sơ khảo Cấp Trường',
      };
    default:
      return {
        tierName: 'Vòng Tự luyện Mở rộng (Vòng 1–4)',
        stageCode: 'TỰ LUYỆN',
        ruleSummary: 'Rèn kỹ năng thao tác 6 phần chơi Trạng Nguyên Tiếng Việt',
      };
  }
}

function getGameTitle(type: string): {
  name: string;
  subtitle: string;
  rules: string;
  mascotImg: string | null;
} {
  switch (type) {
    case 'classify':
      return {
        name: 'Chuột Vàng Tài Ba',
        subtitle: 'Kéo thả hoặc chạm thẻ từ để phân loại vào đúng giỏ kiến thức',
        rules:
          'Luật chơi chuẩn Trạng Nguyên: Chạm vào thẻ từ trên khay gỗ (hoặc kéo thả chuột) rồi chạm vào Giỏ kiến thức tương ứng bên dưới. Bấm vào thẻ trong giỏ nếu muốn đưa thẻ về lại khay.',
        mascotImg: '/src/assets/images/game_mouse_basket_mascot_1796573294440.jpg',
      };
    case 'match':
      return {
        name: 'Mèo Con Nhanh Nhẹn',
        subtitle: 'Chọn 1 thẻ ở Cột A và 1 thẻ tương ứng ở Cột B để ghép thành 5 cặp đúng',
        rules:
          'Luật chơi chuẩn Trạng Nguyên: Bảng gồm 10 ô chia thành Cột A và Cột B. Chạm chọn 1 ô ở Cột A rồi chạm ô tương ứng ở Cột B để khoá cặp màu (Cặp 1 → Cặp 5).',
        mascotImg: '/src/assets/images/game_cat_pair_mascot_1796573296165.jpg',
      };
    case 'order':
      return {
        name: 'Trâu Vàng Uyên Bác',
        subtitle: 'Chọn lần lượt các thẻ từ trên khay để sắp xếp thành câu văn, tục ngữ hoặc câu thơ hoàn chỉnh',
        rules:
          'Luật chơi chuẩn Trạng Nguyên: Chạm lần lượt vào từng thẻ từ xáo trộn ở khay trên để gắp xuống bàn đá bên dưới theo đúng trật tự từ trái sang phải.',
        mascotImg: '/src/assets/images/game_buffalo_puzzle_mascot_1796573295395.jpg',
      };
    case 'fill':
      return {
        name: 'Điền Khuyết & Giải Đố Chữ',
        subtitle: 'Gõ từ hoặc tiếng tiếng Việt có dấu trực tiếp vào ô trống (chấp nhận cả hai cách bỏ dấu oà/òa, uỷ/ủy)',
        rules:
          'Luật chơi chuẩn Trạng Nguyên: Nhập chính xác từ hoặc tiếng còn thiếu vào ô trống trên cuộn giấy rồi nhấn Enter hoặc bấm Ghi đáp án.',
        mascotImg: '/src/assets/images/hero_scholar_landscape_1796573293469.jpg',
      };
    case 'choose':
      return {
        name: 'Chọn Từ Ngữ Cảnh',
        subtitle: 'Phân tích ngữ cảnh và sắc thái từ để chọn từ điền vào chỗ trống chuẩn xác nhất',
        rules:
          'Luật chơi chuẩn Trạng Nguyên: Đọc kĩ câu văn có ô trống (...) và chọn 1 từ có sắc thái nghĩa và chính tả phù hợp nhất trong 4 thẻ A, B, C, D.',
        mascotImg: '/src/assets/images/hero_scholar_landscape_1796573293469.jpg',
      };
    default:
      return {
        name: 'Trắc Nghiệm Tinh Hoa',
        subtitle: 'Đọc kĩ ngữ liệu và chọn 1 phương án đúng nhất trong 4 lựa chọn A, B, C, D',
        rules:
          'Luật chơi chuẩn Trạng Nguyên: Đọc kĩ đoạn văn, khổ thơ hoặc câu hỏi luyện từ và câu, chọn 1 đáp án đúng nhất rồi bấm Ghi đáp án (+10 điểm).',
        mascotImg: '/src/assets/images/hero_scholar_landscape_1796573293469.jpg',
      };
  }
}

function formatAnswerForReview(answer: any, q: QuestionView): string {
  if (q.type === 'mcq' || q.type === 'choose') {
    const idx = Number(answer);
    if (Array.isArray(q.options) && idx >= 0 && idx < q.options.length) {
      return `${String.fromCharCode(65 + idx)}. ${q.options[idx]}`;
    }
    return `Phương án ${idx + 1}`;
  }
  if (Array.isArray(answer)) {
    return answer.map(item => (Array.isArray(item) ? `${item[0]} → ${item[1]}` : String(item))).join(' · ');
  }
  return String(answer ?? '');
}

function formatStudentResponse(response: any, q: QuestionView): string {
  if (response === null || response === undefined || response === '') return 'Chưa trả lời';
  if (q.type === 'mcq' || q.type === 'choose') {
    const idx = Number(response);
    if (Array.isArray(q.options) && idx >= 0 && idx < q.options.length) {
      return `${String.fromCharCode(65 + idx)}. ${q.options[idx]}`;
    }
  }
  if (Array.isArray(response)) {
    return response.join(' ');
  }
  if (typeof response === 'object') {
    return Object.entries(response)
      .map(([k, v]) => `${k} → ${v}`)
      .join(' · ');
  }
  return String(response);
}

function computeScholarTitle(score: number, maxScore: number, round: string): { title: string; note: string } {
  const ratio = maxScore > 0 ? score / maxScore : 0;
  const roundInfo = EXAM_ROUNDS.find(r => r.id === round);
  if (ratio >= 0.9) {
    if (round === 'Quốc gia') return { title: 'Trạng Nguyên Đất Việt', note: 'Đạt đỉnh cao kì thi Đình cấp Quốc gia!' };
    if (round === 'Tỉnh') return { title: 'Tiến Sĩ Xuất Sắc', note: 'Vượt qua kì thi Hội cấp Tỉnh với số điểm xuất sắc!' };
    if (round === 'Xã') return { title: 'Giải Nguyên Thi Hương', note: 'Đứng đầu bảng vàng kì thi Hương cấp Xã/Huyện!' };
    return { title: roundInfo?.targetTitle || 'Tú Tài Nhí Xuất Sắc', note: 'Hoàn thành xuất sắc bài thi với độ chính xác trên 90%!' };
  }
  if (ratio >= 0.75) {
    if (round === 'Quốc gia') return { title: 'Bảng Nhãn / Thám Hoa', note: 'Đạt thứ hạng cao tại vòng Chung kết Thi Đình!' };
    if (round === 'Tỉnh') return { title: 'Hoàng Giáp Thi Hội', note: 'Đạt chuẩn năng lực vững vàng vòng thi cấp Tỉnh!' };
    return { title: roundInfo?.targetTitle || 'Cử Nhân Hiếu Học', note: 'Đạt yêu cầu vượt qua vòng thi hiện tại!' };
  }
  if (ratio >= 0.5) {
    return { title: 'Sĩ Tử Chuyên Cần', note: 'Em đã nắm được kiến thức cơ bản, hãy ôn lại các câu sai để bứt phá!' };
  }
  return { title: 'Đồng Ấu Khởi Hành', note: 'Hãy đọc kĩ lời giải từng câu bên dưới và ôn lại trong Vườn Kiến Thức nhé!' };
}

export const GameArena: React.FC<GameArenaProps> = ({
  attempt,
  onUpdateAttempt,
  onExitArena,
  onStartNewPractice,
}) => {
  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    Math.min(Math.max(0, attempt.current_index || 0), Math.max(0, attempt.question_count - 1))
  );
  const [responses, setResponses] = useState<Record<number, any>>(() => {
    const map: Record<number, any> = {};
    attempt.questions.forEach((q, idx) => {
      if (q.submitted && q.response !== null && q.response !== undefined) {
        map[idx] = q.response;
      }
    });
    return map;
  });
  const [feedbackByIndex, setFeedbackByIndex] = useState<
    Record<number, { correct: boolean; points: number; answer: any; explain: string }>
  >({});
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedClassifyItem, setSelectedClassifyItem] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [confirmFinishModal, setConfirmFinishModal] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!attempt.expires_at) return 0;
    return Math.max(0, Math.ceil((new Date(attempt.expires_at).getTime() - Date.now()) / 1000));
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundFX.enabled);
  const [imgFallback, setImgFallback] = useState<Record<string, boolean>>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const currentQ = attempt.questions[currentIndex];
  const currentResp = responses[currentIndex];
  const currentFeedback = feedbackByIndex[currentIndex] || null;

  // Countdown timer for exam mode
  useEffect(() => {
    if (attempt.status === 'finished' || !attempt.expires_at) return;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.ceil((new Date(attempt.expires_at!).getTime() - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem <= 0) {
        clearInterval(interval);
        handleFinishExam(true);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [attempt.id, attempt.status, attempt.expires_at]);

  const toggleSound = () => {
    const next = !soundEnabled;
    soundFX.enabled = next;
    setSoundEnabled(next);
  };

  const goToQuestion = (idx: number) => {
    if (idx < 0 || idx >= attempt.question_count) return;
    setSelectedLeft(null);
    setSelectedClassifyItem(null);
    setErrorBanner(null);
    setCurrentIndex(idx);
  };

  const isResponseComplete = (q: QuestionView, resp: any): boolean => {
    if (resp === null || resp === undefined) return false;
    if (q.type === 'mcq' || q.type === 'choose') {
      return Number.isInteger(resp) && resp >= 0;
    }
    if (q.type === 'fill') {
      return String(resp).trim().length > 0;
    }
    if (q.type === 'order') {
      return Array.isArray(resp) && resp.length === (q.tiles?.length || 0);
    }
    if (q.type === 'match') {
      return typeof resp === 'object' && !Array.isArray(resp) && Object.keys(resp).length === (q.left?.length || 0);
    }
    if (q.type === 'classify') {
      return typeof resp === 'object' && !Array.isArray(resp) && Object.keys(resp).length === (q.items?.length || 0);
    }
    return false;
  };

  const handleSaveAnswer = async (overrideResp?: any) => {
    if (!currentQ || submitting) return;
    const respToSave = overrideResp !== undefined ? overrideResp : currentResp;

    if (!isResponseComplete(currentQ, respToSave)) {
      if (currentQ.type === 'classify') {
        setErrorBanner('Em hãy xếp hết các thẻ từ trên khay vào giỏ trước khi bấm Ghi đáp án nhé!');
      } else if (currentQ.type === 'match') {
        setErrorBanner('Em hãy ghép đủ cả 5 cặp thẻ ở Cột A và Cột B trước khi bấm Ghi đáp án nhé!');
      } else if (currentQ.type === 'order') {
        setErrorBanner('Em hãy chọn hết tất cả các thẻ từ trên khay để xếp thành câu hoàn chỉnh nhé!');
      } else {
        setErrorBanner('Em hãy chọn hoặc điền câu trả lời trước khi bấm Ghi đáp án.');
      }
      soundFX.playWrong();
      return;
    }

    setErrorBanner(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/practice/${encodeURIComponent(attempt.id)}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ index: currentIndex, response: respToSave }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 410) {
          await handleFinishExam(true);
          return;
        }
        throw new Error(data.error || 'Không lưu được đáp án.');
      }

      // Mark question as submitted in attempt state
      const updatedQuestions = attempt.questions.map((q, i) =>
        i === currentIndex ? { ...q, submitted: true, response: respToSave } : q
      );
      const answeredCount = updatedQuestions.filter(q => q.submitted).length;
      onUpdateAttempt({
        ...attempt,
        questions: updatedQuestions,
        answered: answeredCount,
        current_index: Math.min(attempt.question_count - 1, currentIndex + 1),
      });

      if (data.feedback) {
        setFeedbackByIndex(prev => ({ ...prev, [currentIndex]: data.feedback }));
        if (data.feedback.correct) {
          soundFX.playCorrect();
        } else {
          soundFX.playWrong();
        }
      } else {
        soundFX.playTileClick();
        // In exam mode, automatically advance to next unsubmitted question if not on the last question
        if (currentIndex < attempt.question_count - 1) {
          setTimeout(() => goToQuestion(currentIndex + 1), 160);
        }
      }
    } catch (err: any) {
      setErrorBanner(err.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishExam = async (_auto = false) => {
    setConfirmFinishModal(false);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/practice/${encodeURIComponent(attempt.id)}/finish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok && data.attempt) {
        soundFX.playFanfare();
        onUpdateAttempt(data.attempt);
      }
    } catch (err: any) {
      setErrorBanner(err.message || 'Không thể nộp bài lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  // RESULT VIEW WHEN FINISHED
  if (attempt.status === 'finished') {
    const maxScore = attempt.question_count * 10;
    const details = attempt.details || [];
    const correctCount = details.filter(d => d.correct).length;
    const accuracyPct = attempt.question_count > 0 ? Math.round((correctCount * 100) / attempt.question_count) : 0;
    const award = computeScholarTitle(attempt.score, maxScore, attempt.round);

    return (
      <div className="max-w-[1200px] mx-auto space-y-8 pb-12">
        {/* Victory Banner */}
        <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="text-xs font-medium text-emerald-700 tracking-wide">
                Bảng Vàng Vinh Danh · {attempt.mode === 'exam' ? `Kì thi ${attempt.round}` : 'Hoàn thành Luyện tập'}
              </div>
              <h2 className="text-3xl font-bold text-slate-900 font-display">
                Danh hiệu: {award.title}
              </h2>
              <p className="text-slate-600 text-base leading-relaxed max-w-2xl">
                {award.note} Hệ thống đã lưu toàn bộ kết quả từng câu vào hồ sơ học tập và tự động đưa những câu chưa đúng vào Sổ tay lỗi sai để em ôn lại.
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-slate-600">
                <span>
                  Số câu đúng: <strong className="font-mono tabular-nums text-slate-900">{correctCount}/{attempt.question_count}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Độ chính xác: <strong className="font-mono tabular-nums text-emerald-700">{accuracyPct}%</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Cấp độ: <strong className="text-slate-900">{attempt.round}</strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    onStartNewPractice({
                      mode: attempt.mode,
                      qtype: attempt.qtype,
                      topic: attempt.topic,
                      round: attempt.round,
                      count: attempt.question_count,
                    })
                  }
                  className="px-5 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-xl hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Làm đề mới cùng cấp độ
                </button>
                <button
                  type="button"
                  onClick={onExitArena}
                  className="px-5 py-2.5 bg-slate-100 text-slate-800 text-sm font-semibold rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Về khu vực điều khiển
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-6 text-center space-y-2">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 mb-1">
                <Trophy className="w-7 h-7" />
              </div>
              <div className="text-xs text-slate-500">Tổng điểm đạt được</div>
              <div className="text-5xl font-bold font-mono tabular-nums text-emerald-700">
                {attempt.score}
                <span className="text-2xl text-slate-400 font-normal">/{maxScore}</span>
              </div>
              <div className="text-xs text-slate-500 pt-1">
                Thang điểm Trạng Nguyên Tiếng Việt (10 điểm / câu)
              </div>
            </div>
          </div>
        </section>

        {/* Detailed Question-by-Question Solution Review */}
        <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900 font-display">
                Đáp án và Lời giải chi tiết từng câu
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Đối chiếu câu trả lời của em với đáp án chuẩn và giải thích kiến thức Tiếng Việt lớp 5
              </p>
            </div>
            <div className="text-sm font-mono tabular-nums text-slate-600">
              {correctCount} đúng · {attempt.question_count - correctCount} cần ôn lại
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {details.map((item, idx) => {
              const gameInfo = getGameTitle(item.question.type);
              return (
                <div key={item.question.id || idx} className="py-5 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        Câu {idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{gameInfo.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getTopicLabel(item.question.topic)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">Mã: {item.question.id}</span>
                    </div>
                    <div
                      className={`font-semibold flex items-center gap-1.5 ${
                        item.correct ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {item.correct ? (
                        <>
                          <Check className="w-4 h-4" /> Đúng (+10 điểm)
                        </>
                      ) : (
                        <>
                          <X className="w-4 h-4" /> Chưa chính xác (0 điểm)
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-base font-semibold text-slate-900 whitespace-pre-line">
                    {item.question.prompt}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm pt-1">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
                      <span className="text-slate-500">Câu trả lời của em: </span>
                      <strong className={item.correct ? 'text-emerald-800' : 'text-rose-700'}>
                        {formatStudentResponse(item.response, item.question)}
                      </strong>
                    </div>
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg px-4 py-2.5">
                      <span className="text-slate-600">Đáp án chuẩn: </span>
                      <strong className="text-emerald-900">
                        {formatAnswerForReview(item.answer, item.question)}
                      </strong>
                    </div>
                  </div>

                  {item.explain && (
                    <p className="text-sm text-slate-600 bg-amber-50/50 border border-amber-200/80 rounded-lg px-4 py-2.5">
                      <strong className="text-slate-800">Giải thích kiến thức: </strong>
                      {item.explain}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ACTIVE PLAY ARENA (Two-Zone Educational Simulation & 2D Game Layout)
  const gameMeta = getGameTitle(currentQ.type);
  const minutesStr = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secondsStr = String(secondsLeft % 60).padStart(2, '0');

  // Helper renderers for the 6 Trạng Nguyên game mechanics
  const renderClassifyBoard = () => {
    const assignedMap: Record<string, string> =
      currentResp && typeof currentResp === 'object' && !Array.isArray(currentResp) ? currentResp : {};
    const allItems = currentQ.items || [];
    const unassignedItems = allItems.filter(item => !assignedMap[item]);
    const groups = currentQ.groups || [];

    const assignToBasket = (item: string, groupName: string) => {
      soundFX.playBasketDrop();
      const updated = { ...assignedMap, [item]: groupName };
      setResponses(prev => ({ ...prev, [currentIndex]: updated }));
      setSelectedClassifyItem(null);
      setErrorBanner(null);
    };

    const removeFromBasket = (item: string) => {
      soundFX.playTileClick();
      const updated = { ...assignedMap };
      delete updated[item];
      setResponses(prev => ({ ...prev, [currentIndex]: updated }));
    };

    return (
      <div className="space-y-6">
        {/* Top Wooden Word Tray */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-amber-900 font-medium">
            <span>
              Khay thẻ từ ({unassignedItems.length} thẻ chưa phân loại · Chạm vào thẻ rồi chạm vào giỏ hoặc kéo thả trực tiếp)
            </span>
            {Object.keys(assignedMap).length > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playTileClick();
                  setResponses(prev => ({ ...prev, [currentIndex]: {} }));
                  setSelectedClassifyItem(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:text-amber-950"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Đặt lại toàn bộ khay
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5 min-h-[56px] items-center">
            {unassignedItems.length > 0 ? (
              unassignedItems.map(item => {
                const isSelected = selectedClassifyItem === item;
                return (
                  <button
                    key={item}
                    type="button"
                    draggable
                    onDragStart={e => {
                      e.dataTransfer.setData('text/plain', item);
                      setSelectedClassifyItem(item);
                    }}
                    onClick={() => {
                      soundFX.playTileClick();
                      setSelectedClassifyItem(isSelected ? null : item);
                    }}
                    className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-transform cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm -translate-y-0.5'
                        : 'bg-white text-slate-900 border-amber-300 hover:border-emerald-600 shadow-xs'
                    }`}
                  >
                    {item}
                  </button>
                );
              })
            ) : (
              <div className="text-sm text-emerald-800 font-medium">
                Tất cả các thẻ từ đã được xếp vào giỏ! Hãy kiểm tra lại và bấm “Ghi đáp án”.
              </div>
            )}
          </div>
        </div>

        {/* Woven Bamboo Knowledge Baskets (2 or 3 Baskets) */}
        <div className={`grid grid-cols-1 ${groups.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-4`}>
          {groups.map((groupName, gIdx) => {
            const itemsInBasket = Object.entries(assignedMap)
              .filter(([, g]) => g === groupName)
              .map(([item]) => item);

            return (
              <div
                key={groupName}
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                  e.preventDefault();
                  const droppedItem = e.dataTransfer.getData('text/plain') || selectedClassifyItem;
                  if (droppedItem) assignToBasket(droppedItem, groupName);
                }}
                onClick={() => {
                  if (selectedClassifyItem) {
                    assignToBasket(selectedClassifyItem, groupName);
                  }
                }}
                className={`border-2 rounded-2xl p-5 min-h-[190px] flex flex-col justify-between transition-all ${
                  selectedClassifyItem
                    ? 'border-emerald-600 bg-emerald-50/50 cursor-pointer hover:bg-emerald-50 shadow-sm'
                    : 'border-amber-300 bg-amber-50/40'
                }`}
              >
                <div className="space-y-3">
                  {/* Wooden Signboard Header on Basket */}
                  <div className="bg-amber-900 text-amber-50 rounded-xl px-3.5 py-2 flex items-center justify-between shadow-xs">
                    <span className="text-xs font-mono uppercase tracking-wider text-amber-200">
                      Giỏ tre số {gIdx + 1}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-bold text-amber-100">
                      {itemsInBasket.length} thẻ đã thả
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 font-display px-1">
                    {groupName}
                  </h4>

                  <div className="flex flex-wrap gap-2 pt-1 min-h-[52px]">
                    {itemsInBasket.map(item => (
                      <button
                        key={item}
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          removeFromBasket(item);
                        }}
                        title="Bấm để đưa thẻ về lại khay"
                        className="px-3 py-1.5 bg-white border-2 border-emerald-600 text-emerald-950 rounded-xl text-sm font-semibold hover:bg-rose-50 hover:border-rose-400 transition-colors inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <span>{item}</span>
                        <X className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-amber-900/80 pt-3 border-t border-amber-200/70">
                  {selectedClassifyItem
                    ? `Chạm vào giỏ này để thả thẻ “${selectedClassifyItem}”`
                    : 'Kéo thả thẻ từ vào giỏ hoặc chạm thẻ rồi chạm giỏ'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMatchBoard = () => {
    const matchedMap: Record<string, string> =
      currentResp && typeof currentResp === 'object' && !Array.isArray(currentResp) ? currentResp : {};
    const leftList = currentQ.left || [];
    const rightList = currentQ.right || [];

    // Map each left item that has a match to a color index
    const matchedLeftKeys = leftList.filter(l => Boolean(matchedMap[l]));

    const handleLeftClick = (leftVal: string) => {
      soundFX.playTileClick();
      if (matchedMap[leftVal]) {
        // Unmatch if already matched and clicked again
        const copy = { ...matchedMap };
        delete copy[leftVal];
        setResponses(prev => ({ ...prev, [currentIndex]: copy }));
        setSelectedLeft(leftVal);
        return;
      }
      setSelectedLeft(selectedLeft === leftVal ? null : leftVal);
    };

    const handleRightClick = (rightVal: string) => {
      if (!selectedLeft) {
        // Check if this right item is already matched; if so, unmatch it
        const existingLeft = Object.keys(matchedMap).find(k => matchedMap[k] === rightVal);
        if (existingLeft) {
          soundFX.playTileClick();
          const copy = { ...matchedMap };
          delete copy[existingLeft];
          setResponses(prev => ({ ...prev, [currentIndex]: copy }));
        } else {
          setErrorBanner('Em hãy chạm chọn một ô ở Cột A (bên trái) trước rồi nối sang Cột B nhé!');
        }
        return;
      }

      soundFX.playBasketDrop();
      const copy = { ...matchedMap };
      // Remove any previous link pointing to this rightVal
      for (const [k, v] of Object.entries(copy)) {
        if (v === rightVal) delete copy[k];
      }
      copy[selectedLeft] = rightVal;
      setResponses(prev => ({ ...prev, [currentIndex]: copy }));
      setSelectedLeft(null);
      setErrorBanner(null);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
          <span>
            Đã nối: <strong className="font-mono tabular-nums text-slate-900">{Object.keys(matchedMap).length}/{leftList.length}</strong> cặp thẻ (Bấm vào thẻ đã nối nếu muốn đổi lại cặp)
          </span>
          {Object.keys(matchedMap).length > 0 && (
            <button
              type="button"
              onClick={() => {
                soundFX.playTileClick();
                setResponses(prev => ({ ...prev, [currentIndex]: {} }));
                setSelectedLeft(null);
              }}
              className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Nối lại từ đầu
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Column A */}
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-500 px-1">
              Cột A (Chọn vế đầu / từ khóa)
            </div>
            {leftList.map(leftVal => {
              const isSelected = selectedLeft === leftVal;
              const pairIdx = matchedLeftKeys.indexOf(leftVal);
              const palette = pairIdx >= 0 ? PAIR_PALETTES[pairIdx % PAIR_PALETTES.length] : null;

              return (
                <button
                  key={leftVal}
                  type="button"
                  onClick={() => handleLeftClick(leftVal)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 min-h-[60px] ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                      : palette
                      ? `${palette.border} ${palette.bg} ${palette.text}`
                      : 'border-slate-200 bg-white hover:border-emerald-500 text-slate-900'
                  }`}
                >
                  <span className="text-sm font-semibold leading-snug">{leftVal}</span>
                  {palette && !isSelected && (
                    <span className="text-xs font-mono font-semibold shrink-0 underline">
                      {palette.tag}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Column B */}
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-500 px-1">
              Cột B (Chọn vế tương ứng để ghép đôi)
            </div>
            {rightList.map(rightVal => {
              const linkedLeft = Object.keys(matchedMap).find(k => matchedMap[k] === rightVal);
              const pairIdx = linkedLeft ? matchedLeftKeys.indexOf(linkedLeft) : -1;
              const palette = pairIdx >= 0 ? PAIR_PALETTES[pairIdx % PAIR_PALETTES.length] : null;

              return (
                <button
                  key={rightVal}
                  type="button"
                  onClick={() => handleRightClick(rightVal)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 min-h-[60px] ${
                    palette
                      ? `${palette.border} ${palette.bg} ${palette.text}`
                      : selectedLeft
                      ? 'border-emerald-400 bg-emerald-50/30 hover:bg-emerald-50 text-slate-900'
                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-900'
                  }`}
                >
                  <span className="text-sm font-medium leading-snug">{rightVal}</span>
                  {palette && (
                    <span className="text-xs font-mono font-semibold shrink-0 underline">
                      {palette.tag}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderOrderBoard = () => {
    const picked: string[] = Array.isArray(currentResp) ? currentResp : [];
    const allTiles = currentQ.tiles || [];
    const remaining = [...allTiles];
    for (const item of picked) {
      const idx = remaining.findIndex(x => x === item);
      if (idx >= 0) remaining.splice(idx, 1);
    }

    const handlePickTile = (tile: string) => {
      soundFX.playTileClick();
      const next = [...picked, tile];
      setResponses(prev => ({ ...prev, [currentIndex]: next }));
      setErrorBanner(null);
    };

    const handleRemovePicked = (idxToRemove: number) => {
      soundFX.playTileClick();
      const next = picked.filter((_, i) => i !== idxToRemove);
      setResponses(prev => ({ ...prev, [currentIndex]: next }));
    };

    return (
      <div className="space-y-6">
        {/* Source Tile Bank */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>1. Khay thẻ từ xáo trộn (Bấm lần lượt vào từng thẻ để xếp xuống bàn đá bên dưới)</span>
            {picked.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playTileClick();
                  setResponses(prev => ({ ...prev, [currentIndex]: [] }));
                }}
                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-950"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Xếp lại từ đầu
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5 min-h-[52px] items-center">
            {remaining.length > 0 ? (
              remaining.map((tile, i) => (
                <button
                  key={`${tile}-${i}`}
                  type="button"
                  onClick={() => handlePickTile(tile)}
                  className="px-4 py-2.5 bg-white border border-slate-300 hover:border-emerald-600 hover:bg-emerald-50/40 text-slate-900 rounded-xl text-sm font-semibold shadow-xs transition-all"
                >
                  {tile}
                </button>
              ))
            ) : (
              <span className="text-sm text-emerald-700 font-medium">
                Em đã gắp hết các thẻ từ xuống bàn xếp câu!
              </span>
            )}
          </div>
        </div>

        {/* Target Sentence Assembly Board */}
        <div className="bg-amber-50/60 border-2 border-dashed border-amber-300 rounded-2xl p-6 space-y-3">
          <div className="text-xs font-medium text-amber-900">
            2. Câu hoàn chỉnh của em ({picked.length}/{allTiles.length} thẻ · Bấm vào thẻ đã xếp nếu muốn bỏ thẻ đó ra):
          </div>

          <div className="flex flex-wrap gap-2.5 min-h-[60px] items-center">
            {picked.length > 0 ? (
              picked.map((tile, idx) => (
                <button
                  key={`picked-${idx}-${tile}`}
                  type="button"
                  onClick={() => handleRemovePicked(idx)}
                  className="px-4 py-2.5 bg-white border-2 border-emerald-600 text-slate-900 rounded-xl text-sm font-semibold shadow-xs hover:border-rose-500 transition-colors inline-flex items-center gap-2"
                >
                  <span className="font-mono text-xs text-emerald-700">{idx + 1}.</span>
                  <span>{tile}</span>
                </button>
              ))
            ) : (
              <span className="text-sm text-slate-400">
                Chạm vào các thẻ từ ở khay phía trên theo đúng thứ tự từ trái sang phải...
              </span>
            )}
          </div>

          {picked.length > 0 && (
            <div className="pt-2 border-t border-amber-200/80 text-sm text-slate-800">
              <span className="text-slate-500">Đọc thử câu đã ghép: </span>
              <strong className="text-emerald-950">“{picked.join(' ')}”</strong>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderFillBoard = () => {
    const val = typeof currentResp === 'string' ? currentResp : '';
    const hasInlineBlank = currentQ.prompt.includes('...');
    const parts = hasInlineBlank ? currentQ.prompt.split('...') : [];

    return (
      <div className="space-y-5">
        {hasInlineBlank && parts.length === 2 ? (
          <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-6 leading-loose text-lg font-medium text-slate-900">
            <span>{parts[0]}</span>
            <input
              type="text"
              value={val}
              onChange={e => {
                setResponses(prev => ({ ...prev, [currentIndex]: e.target.value }));
                setErrorBanner(null);
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveAnswer(val);
                }
              }}
              placeholder="gõ từ cần điền..."
              autoComplete="off"
              spellCheck={false}
              className="mx-2 inline-block w-52 px-3.5 py-1.5 text-center font-bold text-emerald-900 bg-white border-2 border-emerald-600 rounded-xl focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
            />
            <span>{parts[1]}</span>
          </div>
        ) : null}

        <div className="space-y-2">
          <label htmlFor="fillInputBox" className="block text-xs font-semibold text-slate-600">
            Nhập đáp án tiếng Việt có dấu của em (nhấn Enter hoặc bấm “Ghi đáp án”):
          </label>
          <input
            id="fillInputBox"
            type="text"
            value={val}
            onChange={e => {
              setResponses(prev => ({ ...prev, [currentIndex]: e.target.value }));
              setErrorBanner(null);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveAnswer(val);
              }
            }}
            placeholder="Nhập từ hoặc cụm từ trả lời..."
            autoComplete="off"
            spellCheck={false}
            className="w-full max-w-xl px-4 py-3.5 text-lg font-semibold text-slate-900 bg-white border-2 border-slate-300 rounded-xl focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
          />
          <p className="text-xs text-slate-500">
            Mẹo nhỏ: Hệ thống tự động công nhận cả hai quy tắc bỏ dấu thanh (ví dụ: hoà bình / hòa bình, thuỷ lợi / thủy lợi).
          </p>
        </div>
      </div>
    );
  };

  const renderMcqOrChooseBoard = () => {
    const options = currentQ.options || [];
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {options.map((opt, idx) => {
          const isSelected = Number.isInteger(currentResp) && Number(currentResp) === idx;
          const letter = String.fromCharCode(65 + idx);
          return (
            <button
              key={`${letter}-${idx}`}
              type="button"
              onClick={() => {
                soundFX.playTileClick();
                setResponses(prev => ({ ...prev, [currentIndex]: idx }));
                setErrorBanner(null);
              }}
              className={`p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3.5 min-h-[68px] ${
                isSelected
                  ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-emerald-400 text-slate-800'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-lg font-mono font-bold text-sm flex items-center justify-center shrink-0 mt-0.5 ${
                  isSelected ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {letter}
              </span>
              <span className="text-base font-medium leading-snug">{opt}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const classicalTier = getClassicalExamTier(attempt.round);

  return (
    <div className="max-w-[1280px] mx-auto pb-12">
      {/* Two-Zone Sandbox Layout: 8 cols Interactive Game Stage + 4 cols HUD & Question Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT / TOP ZONE: Interactive Stage (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Mascot & Stage Header Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-4">
                {gameMeta.mascotImg && !imgFallback[currentQ.type] ? (
                  <img
                    src={gameMeta.mascotImg}
                    alt={gameMeta.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFallback(prev => ({ ...prev, [currentQ.type]: true }))}
                    className="w-20 h-14 rounded-xl object-cover border border-amber-300 shadow-2xs shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-emerald-100 text-emerald-800 font-display font-bold text-lg flex items-center justify-center shrink-0">
                    V5
                  </div>
                )}
                <div>
                  <div className="text-xs text-emerald-700 font-semibold">
                    {classicalTier.stageCode} · {currentQ.stage || gameMeta.name} · Chuyên đề: {getTopicLabel(currentQ.topic)}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 font-display">
                    Câu {currentIndex + 1}/{attempt.question_count}: {gameMeta.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{gameMeta.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-xs font-mono text-slate-600">
                <span>Mức {currentQ.level || 1}</span>
                <span aria-hidden="true">·</span>
                <span>+10 điểm</span>
              </div>
            </div>

            {/* Official Trạng Nguyên Game Rule Banner */}
            <div className="mb-5 px-4 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 leading-relaxed">
              {gameMeta.rules}
            </div>

            {/* Question Prompt */}
            <div className="mb-6 bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5">
              <p className="text-lg md:text-xl font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                {currentQ.prompt}
              </p>
            </div>

            {/* Dynamic Game Board Renderer */}
            {currentQ.type === 'classify' && renderClassifyBoard()}
            {currentQ.type === 'match' && renderMatchBoard()}
            {currentQ.type === 'order' && renderOrderBoard()}
            {currentQ.type === 'fill' && renderFillBoard()}
            {(currentQ.type === 'mcq' || currentQ.type === 'choose') && renderMcqOrChooseBoard()}

            {/* Validation / Error Banner */}
            {errorBanner && (
              <div className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
                {errorBanner}
              </div>
            )}

            {/* Immediate Practice Mode Feedback */}
            {currentFeedback && (
              <div
                className={`mt-6 p-5 rounded-xl border ${
                  currentFeedback.correct
                    ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                    : 'bg-amber-50/90 border-amber-300 text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-base mb-1.5">
                  {currentFeedback.correct ? (
                    <>
                      <Check className="w-5 h-5 text-emerald-700" />
                      <span>Chính xác! Em giành được +10 điểm cho câu này.</span>
                    </>
                  ) : (
                    <>
                      <X className="w-5 h-5 text-rose-600" />
                      <span>Chưa chính xác. Em hãy xem kĩ đáp án và lời giải bên dưới nhé:</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  <strong>Đáp án đúng: </strong>
                  {formatAnswerForReview(currentFeedback.answer, currentQ)}
                </p>
                {currentFeedback.explain && (
                  <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                    <strong>Giải thích: </strong>
                    {currentFeedback.explain}
                  </p>
                )}
              </div>
            )}

            {/* Action Bar */}
            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => goToQuestion(currentIndex - 1)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" /> Câu trước
                </button>
                <button
                  type="button"
                  disabled={currentIndex === attempt.question_count - 1}
                  onClick={() => goToQuestion(currentIndex + 1)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  Câu tiếp <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                {currentQ.submitted && (
                  <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                    <Check className="w-4 h-4" /> Đã lưu đáp án
                  </span>
                )}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveAnswer()}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  {currentQ.submitted ? 'Cập nhật đáp án' : 'Ghi đáp án'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmFinishModal(true)}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" /> Nộp bài
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT / BOTTOM ZONE: HUD, Timer & 30-Question Navigation Map (4 cols) */}
        <aside className="lg:col-span-4 space-y-5">
          {/* HUD & Clock Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-emerald-700">
                  {attempt.mode === 'exam' ? 'Trường thi Trạng Nguyên 300 điểm' : 'Phòng luyện tập chuyên sâu'}
                </div>
                <div className="text-base font-bold text-slate-900 font-display mt-0.5">
                  {classicalTier.tierName}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{classicalTier.ruleSummary}</div>
              </div>
              <button
                type="button"
                onClick={toggleSound}
                title={soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shrink-0"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>

            {attempt.mode === 'exam' && attempt.expires_at ? (
              <div
                className={`flex items-center justify-between p-3.5 rounded-xl border ${
                  secondsLeft < 180
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-amber-50/70 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Clock className="w-4 h-4" />
                  <span>Thời gian làm bài còn lại</span>
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums">
                  {minutesStr}:{secondsStr}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                Không giới hạn thời gian · Hệ thống chấm điểm và hiển thị giải thích ngay sau mỗi lần bấm “Ghi đáp án”.
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
              <span>Tiến độ hoàn thành</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {attempt.questions.filter(q => q.submitted).length}/{attempt.question_count} câu ({attempt.questions.filter(q => q.submitted).length * 10}/{attempt.question_count * 10}đ)
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{
                  width: `${Math.round(
                    (attempt.questions.filter(q => q.submitted).length * 100) /
                      Math.max(1, attempt.question_count)
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* Question Map Card (Grouped into 3 Official Exam Sub-Games when 30 questions) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {attempt.question_count === 30 ? 'Cấu trúc 3 Bài thi Trạng Nguyên' : 'Bản đồ câu hỏi'}
              </h3>
              <span className="text-xs text-slate-500">Chạm số để chuyển câu</span>
            </div>

            {attempt.question_count === 30 ? (
              <div className="space-y-4">
                {[
                  {
                    label: 'Bài thi số 1 · Chuột Vàng & Trâu Vàng (Câu 1–10)',
                    range: [0, 10],
                  },
                  {
                    label: 'Bài thi số 2 · Mèo Con Nhanh Nhẹn (Câu 11–15)',
                    range: [10, 15],
                  },
                  {
                    label: 'Bài thi số 3 · Điền Khuyết & Trắc Nghiệm (Câu 16–30)',
                    range: [15, 30],
                  },
                ].map(stageGroup => (
                  <div key={stageGroup.label} className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">{stageGroup.label}</div>
                    <div className="grid grid-cols-5 gap-2">
                      {attempt.questions.slice(stageGroup.range[0], stageGroup.range[1]).map((q, localIdx) => {
                        const idx = stageGroup.range[0] + localIdx;
                        const isCurrent = idx === currentIndex;
                        const isDone = Boolean(q.submitted);
                        const fb = feedbackByIndex[idx];
                        return (
                          <button
                            key={q.id || idx}
                            type="button"
                            onClick={() => goToQuestion(idx)}
                            className={`h-9 rounded-lg font-mono tabular-nums text-xs font-semibold border transition-all ${
                              isCurrent
                                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                : fb
                                ? fb.correct
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                  : 'bg-rose-100 text-rose-900 border-rose-300'
                                : isDone
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-6 gap-2">
                {attempt.questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isDone = Boolean(q.submitted);
                  const fb = feedbackByIndex[idx];
                  return (
                    <button
                      key={q.id || idx}
                      type="button"
                      onClick={() => goToQuestion(idx)}
                      className={`h-10 rounded-lg font-mono tabular-nums text-xs font-semibold border transition-all ${
                        isCurrent
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : fb
                          ? fb.correct
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : 'bg-rose-100 text-rose-900 border-rose-300'
                          : isDone
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <button
                type="button"
                onClick={onExitArena}
                className="text-slate-600 hover:text-slate-900 font-medium underline"
              >
                Tạm dừng & Lưu bài làm dở
              </button>
              <span className="font-mono">Mã câu: {currentQ.id}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirm Submit Modal */}
      {confirmFinishModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-xl font-bold text-slate-900 font-display">
              Xác nhận nộp bài?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Em đã ghi đáp án cho{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {attempt.questions.filter(q => q.submitted).length}/{attempt.question_count}
              </strong>{' '}
              câu hỏi.
              {attempt.questions.some(q => !q.submitted) && (
                <span className="block mt-2 text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Lưu ý: Còn{' '}
                  <strong className="font-mono">
                    {attempt.questions.filter(q => !q.submitted).length}
                  </strong>{' '}
                  câu chưa bấm “Ghi đáp án” sẽ được tính 0 điểm.
                </span>
              )}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmFinishModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
              >
                Quay lại làm tiếp
              </button>
              <button
                type="button"
                onClick={() => handleFinishExam(false)}
                className="px-5 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
              >
                Nộp bài và xem điểm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
