import React, { useEffect, useState } from 'react';
import { Check, PenTool, Send } from 'lucide-react';

export interface WritingPrompt {
  id: string;
  topic: string;
  prompt: string;
  rubric: Record<string, number>;
  total_points: number;
  note?: string;
}

export interface WritingSubmission {
  id: string;
  prompt_id: string;
  topic: string;
  prompt: string;
  content: string;
  score: number | null;
  teacher_feedback: string | null;
  status: 'submitted' | 'graded';
  submitted_at: string;
  total_points?: number;
}

export const WritingStudio: React.FC = () => {
  const [prompts, setPrompts] = useState<WritingPrompt[]>([]);
  const [submissions, setSubmissions] = useState<WritingSubmission[]>([]);
  const [selectedPrompt, setSelectedPrompt] = useState<WritingPrompt | null>(null);
  const [essayContent, setEssayContent] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [filterTopic, setFilterTopic] = useState<string>('Tất cả');

  const loadData = async () => {
    try {
      const [pRes, sRes] = await Promise.all([
        fetch('/api/writing/prompts'),
        fetch('/api/writing/my'),
      ]);
      const pData = await pRes.json();
      const sData = await sRes.json();
      const list = pData.prompts || [];
      setPrompts(list);
      setSubmissions(sData.submissions || []);
      if (list.length > 0 && !selectedPrompt) {
        setSelectedPrompt(list[0]);
      }
    } catch {
      // Ignore error
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitEssay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPrompt || submitting) return;
    if (essayContent.trim().length < 60) {
      setStatusMessage({ text: 'Bài viết cần có ít nhất 60 ký tự để thể hiện trọn vẹn mở bài, thân bài và kết bài.', error: true });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/writing/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt_id: selectedPrompt.id,
          content: essayContent.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không gửi được bài viết.');
      setStatusMessage({ text: data.message || 'Đã gửi bài viết thành công!' });
      setEssayContent('');
      await loadData();
    } catch (err: any) {
      setStatusMessage({ text: err.message, error: true });
    } finally {
      setSubmitting(false);
    }
  };

  const uniqueTopics = ['Tất cả', ...Array.from(new Set(prompts.map(p => p.topic)))];
  const filteredPrompts =
    filterTopic === 'Tất cả' ? prompts : prompts.filter(p => p.topic === filterTopic);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-emerald-700">
            Phòng luyện tự luận Vòng 10 – Thi Đình Cấp Quốc Gia (Thang điểm 60)
          </div>
          <h1 className="text-3xl font-bold text-slate-900 font-display">
            45 Đề Luyện Viết Văn & Cảm Thụ Thi Đình
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Rèn luyện kĩ năng lập dàn ý, dùng từ gợi tả, đặt câu ghép và vận dụng biện pháp tu từ So sánh – Nhân hóa qua 45 đề văn Tả cảnh, Tả người, Kể chuyện sáng tạo, Cảm thụ thơ ca và Nghị luận nhỏ tuổi.
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm text-slate-600 shrink-0">
          <span>
            Kho đề: <strong className="font-mono tabular-nums text-slate-900">{prompts.length}</strong> đề
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Đã nộp: <strong className="font-mono tabular-nums text-emerald-700">{submissions.length}</strong> bài
          </span>
        </div>
      </div>

      {/* Topic Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl">
        {uniqueTopics.map(top => (
          <button
            key={top}
            type="button"
            onClick={() => setFilterTopic(top)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              filterTopic === top
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {top}
          </button>
        ))}
      </div>

      {/* Two-Column Writing Studio: Left Prompt List (5 cols) + Right Essay Composer & Rubric (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 max-h-[680px] overflow-y-auto space-y-2">
          <div className="px-2 py-1.5 text-xs font-mono uppercase tracking-wider text-slate-500 border-b border-slate-100">
            Chọn đề bài ({filteredPrompts.length} đề)
          </div>
          {filteredPrompts.map((p, idx) => {
            const isSelected = selectedPrompt?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPrompt(p);
                  setStatusMessage(null);
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all space-y-1 ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50/60 text-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-emerald-800">{p.topic}</span>
                  <span className="font-mono">{p.id} · {p.total_points}đ</span>
                </div>
                <p className="text-sm font-medium text-slate-900 line-clamp-2 leading-snug">
                  Đề {idx + 1}: {p.prompt}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Writing Desk */}
        <div className="lg:col-span-7 space-y-6">
          {selectedPrompt && (
            <div className="bg-white border border-slate-200 rounded-2xl p-7 shadow-xs space-y-6">
              <div className="space-y-2 border-b border-slate-200 pb-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Chủ đề: {selectedPrompt.topic}</span>
                  <span className="font-mono tabular-nums">
                    Mã đề: {selectedPrompt.id} · Thang điểm: {selectedPrompt.total_points} điểm
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 font-display leading-snug">
                  {selectedPrompt.prompt}
                </h2>
              </div>

              {/* Rubric Matrix */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">
                  Biểu điểm chấm tự luận Thi Đình (Tổng {selectedPrompt.total_points} điểm):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                  {Object.entries(selectedPrompt.rubric || {}).map(([crit, pts]) => (
                    <div
                      key={crit}
                      className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2"
                    >
                      <span>{crit}</span>
                      <strong className="font-mono tabular-nums text-emerald-800">{pts} điểm</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Essay Editor Form */}
              <form onSubmit={handleSubmitEssay} className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <label htmlFor="essayTextarea" className="font-semibold flex items-center gap-1.5">
                    <PenTool className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Bài làm tự luận của em (Mở bài – Thân bài – Kết bài):</span>
                  </label>
                  <span className="font-mono tabular-nums">
                    {essayContent.trim().length} ký tự (tối thiểu 60 ký tự)
                  </span>
                </div>

                <textarea
                  id="essayTextarea"
                  rows={10}
                  value={essayContent}
                  onChange={e => setEssayContent(e.target.value)}
                  placeholder="Em hãy viết bài văn hoặc đoạn văn tại đây. Chú ý sử dụng hình ảnh so sánh, nhân hóa, từ láy gợi hình và kiểm tra kĩ chính tả trước khi nộp..."
                  className="w-full p-4 text-base text-slate-900 bg-white border border-slate-300 rounded-xl focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 leading-relaxed"
                />

                {statusMessage && (
                  <div
                    className={`p-3.5 rounded-xl text-sm font-medium border ${
                      statusMessage.error
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    {statusMessage.text}
                  </div>
                )}

                <div className="flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-4 h-4" /> Gửi bài tự luận cho giáo viên chấm
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Submitted Essays List */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-lg font-bold text-slate-900 font-display">
              Các bài viết em đã nộp ({submissions.length})
            </h3>
            {submissions.length > 0 ? (
              <div className="divide-y divide-slate-200">
                {submissions.map(sub => (
                  <div key={sub.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        <strong className="text-slate-800">{sub.topic}</strong> · Nộp ngày{' '}
                        {new Date(sub.submitted_at).toLocaleDateString('vi-VN')}
                      </span>
                      <span className="font-semibold text-emerald-700">
                        {sub.status === 'graded' ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Đã chấm: {sub.score}/{sub.total_points || 60} điểm
                          </span>
                        ) : (
                          'Đang chờ giáo viên chấm'
                        )}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{sub.prompt}</p>
                    <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5 whitespace-pre-line">
                      {sub.content}
                    </p>
                    {sub.status === 'graded' && sub.teacher_feedback && (
                      <div className="text-sm text-emerald-950 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5">
                        <strong>Nhận xét của giáo viên: </strong>
                        {sub.teacher_feedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Em chưa nộp bài tự luận nào. Hãy chọn một đề bên trái và viết bài đầu tiên nhé!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
