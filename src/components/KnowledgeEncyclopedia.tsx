import React, { useEffect, useState } from 'react';
import { BookOpen, Play } from 'lucide-react';
import { KNOWLEDGE_TOPICS, TopicGuide } from '../data/knowledgeBase';

interface KnowledgeEncyclopediaProps {
  topicCounts: Record<string, number>;
  onStartTopicPractice: (topicId: string, qtype: string, round: string) => void;
}

const CATEGORIES: Array<TopicGuide['category'] | 'Tất cả'> = [
  'Tất cả',
  'Ngữ âm & Chính tả',
  'Từ vựng & Ngữ nghĩa',
  'Ngữ pháp & Câu',
  'Văn học & Văn hóa',
];

export const KnowledgeEncyclopedia: React.FC<KnowledgeEncyclopediaProps> = ({
  topicCounts,
  onStartTopicPractice,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(KNOWLEDGE_TOPICS[0].id);
  const [practiceRound, setPracticeRound] = useState<string>('Tỉnh');

  const filteredTopics =
    selectedCategory === 'Tất cả'
      ? KNOWLEDGE_TOPICS
      : KNOWLEDGE_TOPICS.filter(t => t.category === selectedCategory);

  const activeTopic =
    KNOWLEDGE_TOPICS.find(t => t.id === selectedTopicId) || filteredTopics[0] || KNOWLEDGE_TOPICS[0];

  useEffect(() => {
    if (!activeTopic) return;
    fetch('/api/activity/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activity_type: 'study_topic',
        module_name: `Cẩm nang 18 Chuyên đề · ${activeTopic.title}`,
        topic: activeTopic.id,
        round: practiceRound,
        detail_text: `Ôn tập quy tắc trọng tâm & mẹo tránh bẫy (${activeTopic.category})`,
        duration_seconds: 180,
      }),
    }).catch(() => {});
  }, [activeTopic.id]);

  return (
    <div className="space-y-8">
      {/* Header & Interactive Category Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-emerald-700">
            Cẩm nang 18 chuyên đề Tiếng Việt lớp 5 (Chuẩn GDPT 2018 & Dự báo Trạng Nguyên 2026)
          </div>
          <h1 className="text-3xl font-bold text-slate-900 font-display">
            Vườn Kiến Thức Tinh Hoa Cấp Trường – Quốc Gia
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Tổng hợp đầy đủ 18 chuyên đề trọng tâm: quy tắc viết hoa tên cơ quan/tổ chức, tra từ điển, từ đồng âm – đa nghĩa, câu đơn – câu ghép, sửa lỗi ngữ pháp câu, biện pháp tu từ, đọc hiểu ngữ liệu mới ngoài SGK (Thông tư 27), danh nhân khoa bảng và giải đố chữ chiết tự kèm mẹo tránh bẫy vòng Thi Hương, Thi Hội, Thi Đình.
          </p>
        </div>

        {/* Functional Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                const firstInCat =
                  cat === 'Tất cả'
                    ? KNOWLEDGE_TOPICS[0]
                    : KNOWLEDGE_TOPICS.find(t => t.category === cat);
                if (firstInCat) setSelectedTopicId(firstInCat.id);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Split Layout: Left Topic Index (4 cols) + Right Deep Study Guide (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Topic Selector List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
          <div className="px-3 py-2 text-xs font-mono uppercase tracking-wider text-slate-500 border-b border-slate-100">
            Danh mục {filteredTopics.length} chuyên đề
          </div>
          {filteredTopics.map((topic, idx) => {
            const isSelected = topic.id === activeTopic.id;
            const qCount = topicCounts[topic.id] || 0;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopicId(topic.id)}
                className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-emerald-700 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm truncate">
                    {String(idx + 1).padStart(2, '0')}. {topic.title}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${
                      isSelected ? 'text-emerald-100' : 'text-slate-500'
                    }`}
                  >
                    {topic.category} · <span className="font-mono tabular-nums">{qCount}</span> câu
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Topic Deep Study Article */}
        <article className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-8 space-y-8 shadow-xs">
          <div className="border-b border-slate-200 pb-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{activeTopic.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {topicCounts[activeTopic.id] || 0} câu hỏi thực hành trong kho
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 font-display">
              {activeTopic.title}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              {activeTopic.summary}
            </p>
          </div>

          {/* Section 1: Core Rules */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-700" />
              <span>01. Quy tắc kiến thức chuẩn cần ghi nhớ</span>
            </h3>
            <div className="space-y-3">
              {activeTopic.coreRules.map((rule, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed"
                >
                  <strong className="font-mono text-emerald-800 mr-2">[{i + 1}]</strong>
                  {rule}
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Textbook & Exam Examples */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900 font-display">
              02. Ví dụ minh họa & Phân tích mẫu
            </h3>
            <div className="grid grid-cols-1 gap-3.5">
              {activeTopic.examples.map((ex, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-1.5"
                >
                  <div className="text-sm font-bold text-slate-900">{ex.context}</div>
                  <div className="text-sm text-slate-700 leading-relaxed">{ex.analysis}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: National Exam Tips & Common Traps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2.5">
              <h4 className="text-sm font-bold text-emerald-950">
                03. Bí quyết làm bài vòng Thi Hương – Thi Hội – Thi Đình
              </h4>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4 leading-relaxed">
                {activeTopic.nationalExamTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-rose-50/50 border border-rose-200 space-y-2.5">
              <h4 className="text-sm font-bold text-rose-950">
                04. Các lỗi sai học sinh lớp 5 dễ mắc phải
              </h4>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4 leading-relaxed">
                {activeTopic.commonTraps.map((trap, i) => (
                  <li key={i}>{trap}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Immediate Practice Launcher for this Topic */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label htmlFor="topicRoundSelect" className="text-xs font-semibold text-slate-600">
                Chọn cấp độ luyện chuyên đề này:
              </label>
              <select
                id="topicRoundSelect"
                value={practiceRound}
                onChange={e => setPracticeRound(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="Trường">Vòng 7 · Cấp Trường (Tú Tài)</option>
                <option value="Xã">Vòng 8 · Cấp Xã/Huyện (Thi Hương)</option>
                <option value="Tỉnh">Vòng 9 · Cấp Tỉnh (Thi Hội)</option>
                <option value="Quốc gia">Vòng 10 · Cấp Quốc Gia (Thi Đình)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onStartTopicPractice(activeTopic.id, 'all', practiceRound)}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4" /> Luyện tổng hợp chuyên đề này (15 câu)
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
