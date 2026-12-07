import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  KeyRound,
  Layers,
  PenTool,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { EXAM_ROUNDS, GAME_MODES, KNOWLEDGE_TOPICS } from '../data/knowledgeBase';

interface TeacherAdminPortalProps {
  currentUser: {
    id: string;
    username: string;
    display_name: string;
    role: 'student' | 'teacher' | 'admin';
    class_id?: string | null;
  };
  onSwitchAccount?: (username: string) => void;
  onStartRemediationPractice?: (params: {
    mode: string;
    qtype: string;
    topic: string;
    round: string;
    count: number;
    question_ids?: string[];
  }) => void;
}

export const TeacherAdminPortal: React.FC<TeacherAdminPortalProps> = ({
  currentUser,
  onSwitchAccount,
  onStartRemediationPractice,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'homeroom' | 'admin' | 'bank'>('homeroom');
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [students, setStudents] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [classTimeline, setClassTimeline] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentReport, setStudentReport] = useState<any | null>(null);
  const [studentWritings, setStudentWritings] = useState<any[]>([]);
  const [studentDetailTab, setStudentDetailTab] = useState<
    'timeline' | 'mistakes' | 'attempts' | 'writing'
  >('mistakes');
  const [answerFilter, setAnswerFilter] = useState<'wrong_only' | 'all_answers'>('all_answers');

  // Teacher inspection modal for a full attempt
  const [inspectedAttempt, setInspectedAttempt] = useState<any | null>(null);

  // Admin-only Create Student form state
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentUsername, setNewStudentUsername] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('');
  const [newStudentClassId, setNewStudentClassId] = useState('');
  const [createdStudentCreds, setCreatedStudentCreds] = useState<{
    display_name: string;
    username: string;
    password: string;
    class_id?: string;
  } | null>(null);
  const [accountActionError, setAccountActionError] = useState<string | null>(null);

  const [newAssignTitle, setNewAssignTitle] = useState('');
  const [newAssignMode, setNewAssignMode] = useState('exam');
  const [newAssignRound, setNewAssignRound] = useState('Xã');
  const [newAssignType, setNewAssignType] = useState('all');
  const [newAssignTopic, setNewAssignTopic] = useState('all');
  const [newAssignCount, setNewAssignCount] = useState(30);

  // Remediation Note state
  const [remediationNotesInput, setRemediationNotesInput] = useState<Record<string, string>>({});
  const [remediationSavedMsg, setRemediationSavedMsg] = useState<string | null>(null);

  // Writing grading state
  const [gradeScores, setGradeScores] = useState<Record<string, number>>({});
  const [gradeFeedbacks, setGradeFeedbacks] = useState<Record<string, string>>({});

  // Full Admin Overview & Homeroom Teacher Creation state
  const [adminOverview, setAdminOverview] = useState<any | null>(null);
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherUsername, setNewTeacherUsername] = useState('');
  const [newTeacherPassword, setNewTeacherPassword] = useState('');
  const [newTeacherClassName, setNewTeacherClassName] = useState('');
  const [newTeacherSchool, setNewTeacherSchool] = useState('Trường Tiểu học Chu Văn An');
  const [createdTeacherCreds, setCreatedTeacherCreds] = useState<{
    display_name: string;
    username: string;
    password: string;
    class_name?: string;
  } | null>(null);
  const [resetPwResult, setResetPwResult] = useState<{
    display_name: string;
    username: string;
    new_password: string;
  } | null>(null);

  // Question Bank Explorer & Editor state
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);
  const [bankTotal, setBankTotal] = useState<number>(0);
  const [bankOffset, setBankOffset] = useState<number>(0);
  const [bankSearch, setBankSearch] = useState<string>('');
  const [bankType, setBankType] = useState<string>('all');
  const [bankTopic, setBankTopic] = useState<string>('all');
  const [bankLevel, setBankLevel] = useState<string>('0');

  // New Question Creator state
  const [showNewQuestionForm, setShowNewQuestionForm] = useState(false);
  const [newQType, setNewQType] = useState<'mcq' | 'choose' | 'fill'>('mcq');
  const [newQTopic, setNewQTopic] = useState('chinh-ta');
  const [newQLevel, setNewQLevel] = useState(2);
  const [newQPrompt, setNewQPrompt] = useState('');
  const [newQOptA, setNewQOptA] = useState('');
  const [newQOptB, setNewQOptB] = useState('');
  const [newQOptC, setNewQOptC] = useState('');
  const [newQOptD, setNewQOptD] = useState('');
  const [newQCorrectIdx, setNewQCorrectIdx] = useState(0);
  const [newQFillAnswer, setNewQFillAnswer] = useState('');
  const [newQExplain, setNewQExplain] = useState('');
  const [newQStatusMsg, setNewQStatusMsg] = useState<string | null>(null);

  const getTopicTitle = (id: string) => {
    if (id === 'all') return 'Tất cả 18 chuyên đề';
    return KNOWLEDGE_TOPICS.find(t => t.id === id)?.title || id;
  };

  const getTypeTitle = (id: string) => {
    if (id === 'all') return 'Tổng hợp 6 phần chơi';
    return GAME_MODES.find(g => g.id === id)?.title || id;
  };

  const formatDuration = (sec?: number | null) => {
    const s = Number(sec || 0);
    if (s <= 0) return '1 phút';
    const m = Math.floor(s / 60);
    const rem = s % 60;
    if (m === 0) return `${rem} giây`;
    return `${m} phút ${rem > 0 ? `${rem} giây` : ''}`.trim();
  };

  const loadClasses = async () => {
    try {
      const res = await fetch('/api/classes');
      const data = await res.json();
      const list = data.classes || [];
      setClasses(list);
      if (list.length > 0 && !selectedClassId) {
        const preferred =
          list.find((c: any) => c.id === currentUser.class_id) || list[0];
        setSelectedClassId(preferred.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadClassDetails = async (cid: string) => {
    if (!cid) return;
    try {
      const [sRes, aRes, tRes] = await Promise.all([
        fetch(`/api/classes/${encodeURIComponent(cid)}/students`),
        fetch(`/api/classes/${encodeURIComponent(cid)}/assignments`),
        fetch(`/api/classes/${encodeURIComponent(cid)}/activity-timeline`),
      ]);
      const sData = await sRes.json();
      const aData = await aRes.json();
      const tData = await tRes.json();
      const studentList = sData.students || [];
      setStudents(studentList);
      setAssignments(aData.assignments || []);
      setClassTimeline(tData.timeline || []);

      if (studentList.length > 0) {
        const keepCurrent = studentList.find((st: any) => st.id === selectedStudentId);
        const targetStudent = keepCurrent ? keepCurrent.id : studentList[0].id;
        setSelectedStudentId(targetStudent);
        loadStudentReport(targetStudent);
      } else {
        setSelectedStudentId('');
        setStudentReport(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadStudentReport = async (studentId: string) => {
    if (!studentId) return;
    try {
      const [rRes, wRes] = await Promise.all([
        fetch(`/api/students/${encodeURIComponent(studentId)}/report`),
        fetch(`/api/students/${encodeURIComponent(studentId)}/writing`),
      ]);
      if (rRes.ok) {
        const rData = await rRes.json();
        setStudentReport(rData);
        const notesInit: Record<string, string> = {};
        for (const m of rData.detailed_mistakes || []) {
          const key = `${m.session_id}_${m.question_id}`;
          if (m.teacher_note) {
            notesInit[key] = m.teacher_note;
          }
        }
        setRemediationNotesInput(notesInit);
      }
      if (wRes.ok) {
        const wData = await wRes.json();
        setStudentWritings(wData.submissions || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadAdminOverview = async () => {
    try {
      const res = await fetch('/api/admin/overview');
      if (res.ok) {
        const data = await res.json();
        setAdminOverview(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadBankQuestions = async (offsetVal = 0) => {
    try {
      const params = new URLSearchParams({
        offset: String(offsetVal),
        limit: '20',
      });
      if (bankSearch.trim()) params.set('search', bankSearch.trim());
      if (bankType !== 'all') params.set('qtype', bankType);
      if (bankTopic !== 'all') params.set('topic', bankTopic);
      if (bankLevel !== '0') params.set('level', bankLevel);

      const res = await fetch(`/api/admin/questions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setBankQuestions(data.questions || []);
        setBankTotal(data.total || 0);
        setBankOffset(offsetVal);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadClasses();
    loadAdminOverview();
  }, [currentUser.id]);

  useEffect(() => {
    if (selectedClassId) {
      loadClassDetails(selectedClassId);
    }
  }, [selectedClassId]);

  useEffect(() => {
    if (activeSubTab === 'bank') {
      loadBankQuestions(0);
    } else if (activeSubTab === 'admin') {
      loadAdminOverview();
    }
  }, [activeSubTab, bankType, bankTopic, bankLevel]);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClass = newStudentClassId || selectedClassId || classes[0]?.id;
    if (!newStudentName.trim() || !targetClass) return;
    setAccountActionError(null);
    try {
      const res = await fetch(`/api/classes/${encodeURIComponent(targetClass)}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: newStudentName.trim(),
          username: newStudentUsername.trim() || undefined,
          password: newStudentPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAccountActionError(data.error || 'Chỉ Quản trị viên toàn quyền (Admin) mới tạo được tài khoản học sinh.');
        return;
      }
      if (data.student) {
        setCreatedStudentCreds({
          display_name: data.student.display_name,
          username: data.student.username,
          password: data.initial_password,
          class_id: targetClass,
        });
        setNewStudentName('');
        setNewStudentUsername('');
        setNewStudentPassword('');
        loadClassDetails(selectedClassId || targetClass);
        loadAdminOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssignTitle.trim() || !selectedClassId) return;
    try {
      const res = await fetch(`/api/classes/${encodeURIComponent(selectedClassId)}/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newAssignTitle.trim(),
          mode: newAssignMode,
          round: newAssignRound,
          qtype: newAssignType,
          topic: newAssignTopic,
          question_count: newAssignMode === 'exam' ? 30 : newAssignCount,
        }),
      });
      if (res.ok) {
        setNewAssignTitle('');
        loadClassDetails(selectedClassId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveRemediationNote = async (mistake: any, markResolved: boolean) => {
    if (!studentReport?.student?.id) return;
    const key = `${mistake.session_id}_${mistake.question_id}`;
    const noteText =
      (remediationNotesInput[key] || '').trim() ||
      `GVCN đã hướng dẫn chữa câu này (${getTopicTitle(mistake.topic)}).`;
    try {
      const res = await fetch(
        `/api/students/${encodeURIComponent(studentReport.student.id)}/remediation-note`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: mistake.session_id,
            question_id: mistake.question_id,
            teacher_note: noteText,
            resolved: markResolved,
          }),
        }
      );
      if (res.ok) {
        setRemediationSavedMsg(`Đã lưu hướng dẫn chữa bài cho câu #${mistake.question_id}`);
        setTimeout(() => setRemediationSavedMsg(null), 3500);
        loadStudentReport(studentReport.student.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleInspectAttempt = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/practice/${encodeURIComponent(sessionId)}/teacher-review`);
      if (res.ok) {
        const data = await res.json();
        setInspectedAttempt(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGradeWriting = async (submissionId: string) => {
    const score = gradeScores[submissionId];
    const feedback = gradeFeedbacks[submissionId];
    if (score === undefined || !feedback?.trim()) return;
    try {
      const res = await fetch(`/api/writing/${encodeURIComponent(submissionId)}/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          score: Number(score),
          teacher_feedback: feedback.trim(),
        }),
      });
      if (res.ok && selectedStudentId) {
        loadStudentReport(selectedStudentId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherName.trim()) return;
    try {
      const res = await fetch('/api/admin/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: newTeacherName.trim(),
          username: newTeacherUsername.trim() || undefined,
          password: newTeacherPassword.trim() || undefined,
          class_name: newTeacherClassName.trim() || undefined,
          school_name: newTeacherSchool.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.teacher) {
        setCreatedTeacherCreds({
          display_name: data.teacher.display_name,
          username: data.teacher.username,
          password: data.initial_password,
          class_name: newTeacherClassName.trim() || undefined,
        });
        setNewTeacherName('');
        setNewTeacherUsername('');
        setNewTeacherPassword('');
        setNewTeacherClassName('');
        loadClasses();
        loadAdminOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetUserPassword = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = await res.json();
        setResetPwResult(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateNewQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQPrompt.trim()) return;
    const bodyPayload: Record<string, any> = {
      qtype: newQType,
      topic: newQTopic,
      level: newQLevel,
      prompt: newQPrompt.trim(),
      explain: newQExplain.trim(),
    };

    if (newQType === 'mcq' || newQType === 'choose') {
      const opts = [newQOptA.trim(), newQOptB.trim(), newQOptC.trim(), newQOptD.trim()].filter(
        Boolean
      );
      if (opts.length < 2) return;
      bodyPayload.options = opts;
      bodyPayload.answer = Number(newQCorrectIdx);
    } else {
      if (!newQFillAnswer.trim()) return;
      bodyPayload.answer = newQFillAnswer.trim();
    }

    try {
      const res = await fetch('/api/admin/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      if (res.ok) {
        const data = await res.json();
        setNewQStatusMsg(`Đã thêm câu hỏi mới (${data.id}) vào Ngân hàng đề thành công!`);
        setNewQPrompt('');
        setNewQOptA('');
        setNewQOptB('');
        setNewQOptC('');
        setNewQOptD('');
        setNewQFillAnswer('');
        setNewQExplain('');
        loadBankQuestions(0);
        loadAdminOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleQuestionActive = async (q: any) => {
    try {
      await fetch(`/api/admin/questions/${encodeURIComponent(q.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !q.active }),
      });
      loadBankQuestions(bankOffset);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportClassCSV = () => {
    if (!students.length) return;
    const headers = [
      'Mã HS',
      'Tài khoản',
      'Họ và tên',
      'Số bài hoàn thành',
      'Số lỗi sai cần chữa',
      'Tỉ lệ chính xác (%)',
      'Học phần truy cập gần nhất',
      'Thời gian học gần nhất',
    ];
    const rows = students.map(s => [
      s.id,
      s.username,
      `"${s.display_name}"`,
      s.completed || 0,
      s.total_mistakes || 0,
      s.accuracy || 0,
      `"${s.last_module || 'Chưa có'}"`,
      `"${s.last_study_time || ''}"`,
    ]);
    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao_cao_lop_chu_nhiem_${selectedClassId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeClassObj = classes.find(c => c.id === selectedClassId);

  return (
    <div className="space-y-8">
      {/* Top Header & Sub-Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-emerald-800">
            Hệ thống Quản trị Toàn quyền & Giáo viên Chủ nhiệm · Tài khoản đang dùng:{' '}
            <span className="underline">{currentUser.display_name}</span> ({currentUser.role.toUpperCase()})
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-slate-900">
            Trung tâm Quản lý Lớp Chủ Nhiệm, Lịch trình Học tập & Chữa bài Chi tiết
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveSubTab('homeroom')}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
              activeSubTab === 'homeroom'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>GV Chủ nhiệm: Theo dõi & Chữa bài</span>
          </button>

          <button
            onClick={() => setActiveSubTab('admin')}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
              activeSubTab === 'admin'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Quản trị Toàn quyền (Admin & GVCN)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('bank')}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
              activeSubTab === 'bank'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>
              Kho {adminOverview?.counts?.questions?.toLocaleString('vi-VN') || '3.086'} Câu hỏi & Soạn đề
            </span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: GIÁO VIÊN CHỦ NHIỆM THEO DÕI HỌC SINH & CHỮA BÀI CHI TIẾT
         ===================================================================== */}
      {activeSubTab === 'homeroom' && (
        <div className="space-y-8">
          {/* Class Selector & Overview Bar */}
          <div className="rounded-2xl bg-white border border-amber-900/15 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                Chọn Lớp Chủ Nhiệm:
              </label>
              <select
                value={selectedClassId}
                onChange={e => setSelectedClassId(e.target.value)}
                className="h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} — GVCN: {c.teacher_name || 'Chưa phân công'} ({c.student_count} học sinh)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {activeClassObj && (
                <span className="text-slate-600">
                  Trường: <strong className="text-slate-900">{activeClassObj.school_name}</strong> · GV Chủ nhiệm:{' '}
                  <strong className="text-emerald-800">{activeClassObj.teacher_name}</strong>
                </span>
              )}
              <button
                onClick={handleExportClassCSV}
                className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất báo cáo lớp (CSV)</span>
              </button>
            </div>
          </div>

          {/* Grid: Left 4 cols = Student Roster + Create Student + Assign Homework; Right 8 cols = Selected Student Deep Tracking & Remediation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column (4 cols): Danh sách Học sinh trong lớp + Tạo tài khoản HS mới */}
            <div className="lg:col-span-4 space-y-6">
              {/* Student Roster Inspectable by Homeroom Teacher */}
              <div className="rounded-2xl bg-white border border-amber-900/15 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-xs font-semibold text-emerald-800">
                      Tài khoản Học sinh do Admin cấp vào lớp ({students.length} tài khoản)
                    </div>
                    <h2 className="font-serif font-bold text-lg text-slate-900">
                      Kiểm tra Tài khoản vào học & Thống kê Đúng/Sai
                    </h2>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {students.map(st => {
                    const isSelected = st.id === selectedStudentId;
                    const hasEnteredStudy = Boolean(st.last_module && st.completed > 0);
                    return (
                      <div
                        key={st.id}
                        onClick={() => {
                          setSelectedStudentId(st.id);
                          loadStudentReport(st.id);
                        }}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'bg-emerald-950 text-white border-emerald-900 shadow-sm'
                            : 'bg-[#FBF8F1] text-slate-900 border-amber-900/15 hover:border-emerald-700/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm">{st.display_name}</div>
                            <div
                              className={`text-xs font-mono ${
                                isSelected ? 'text-amber-300' : 'text-slate-500'
                              }`}
                            >
                              TK: {st.username} · Cấp bởi Admin
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums text-xs">
                            <div
                              className={`font-bold ${
                                isSelected ? 'text-emerald-300' : 'text-emerald-800'
                              }`}
                            >
                              Đúng {st.total_correct || 0} · Sai {st.total_mistakes || 0} ({st.accuracy ?? 0}%)
                            </div>
                            <div className={isSelected ? 'text-amber-200' : 'text-slate-600'}>
                              {hasEnteredStudy ? `Đã vào học (${st.completed} lượt)` : 'Chưa làm bài'}
                            </div>
                          </div>
                        </div>

                        <div
                          className={`pt-2 border-t text-xs space-y-1 ${
                            isSelected
                              ? 'border-emerald-800 text-emerald-100'
                              : 'border-amber-900/10 text-slate-600'
                          }`}
                        >
                          <div>
                            <span className="font-semibold">Học phần gần nhất:</span>{' '}
                            {st.last_module || 'Chưa vào học phần'}
                          </div>
                          <div className="flex items-center justify-between font-mono tabular-nums">
                            <span>Vào học lúc: {st.last_study_time || '—'}</span>
                            <span>{st.total_mistakes || 0} câu sai cần chữa</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Strict RBAC Notice / Admin Shortcut for Creating Student & Teacher Accounts */}
              <div className="rounded-2xl bg-[#FBF8F1] border border-amber-900/20 p-5 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
                  <span>Phân quyền Tạo tài khoản (Chuẩn RBAC)</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Theo quy định bảo mật hệ thống, <strong>chỉ tài khoản Quản trị viên toàn quyền (Admin)</strong> mới có quyền khởi tạo tài khoản Học sinh và Giáo viên chủ nhiệm. Giáo viên chủ nhiệm kiểm tra danh sách tài khoản được cấp vào lớp, theo dõi lịch sử đăng nhập học phần và thống kê chi tiết câu đúng / câu sai để chữa bài cho học sinh.
                </p>
                {currentUser.role === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('admin')}
                    className="w-full h-9 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Mở bảng Admin để tạo tài khoản Học sinh / Giáo viên</span>
                  </button>
                ) : (
                  onSwitchAccount && (
                    <button
                      type="button"
                      onClick={() => {
                        onSwitchAccount('admin');
                        setActiveSubTab('admin');
                      }}
                      className="w-full h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Chuyển sang quyền Admin để tạo tài khoản HS / GV mới</span>
                    </button>
                  )
                )}
              </div>

              {/* Assign Homework / Practice Schedule Form */}
              <form
                onSubmit={handleCreateAssignment}
                className="rounded-2xl bg-white border border-amber-900/15 p-5 shadow-sm space-y-3.5"
              >
                <div className="border-b border-slate-200 pb-2.5">
                  <div className="text-xs font-semibold text-amber-800">
                    Lên lịch giao đề cho cả lớp
                  </div>
                  <h3 className="font-serif font-bold text-base text-slate-900">
                    Giao bài tập / Đề thi thử mới
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên đề giao cho học sinh *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAssignTitle}
                    onChange={e => setNewAssignTitle(e.target.value)}
                    placeholder="VD: Đề luyện Cấp Xã/Phường - Tuần 14"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Hình thức
                    </label>
                    <select
                      value={newAssignMode}
                      onChange={e => setNewAssignMode(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="exam">Thi tổng hợp 300 điểm (30 câu)</option>
                      <option value="practice">Luyện chuyên sâu từng phần chơi</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Cấp độ vòng thi
                    </label>
                    <select
                      value={newAssignRound}
                      onChange={e => setNewAssignRound(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {EXAM_ROUNDS.map(r => (
                        <option key={r.id} value={r.id}>
                          Cấp {r.id} ({r.roundNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phần chơi
                    </label>
                    <select
                      value={newAssignType}
                      onChange={e => setNewAssignType(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="all">Tổng hợp 6 phần chơi</option>
                      {GAME_MODES.map(g => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Chuyên đề lớp 5
                    </label>
                    <select
                      value={newAssignTopic}
                      onChange={e => setNewAssignTopic(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="all">Tất cả 15 chuyên đề</option>
                      {KNOWLEDGE_TOPICS.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Giao đề vào lịch học tập của lớp</span>
                </button>
              </form>
            </div>

            {/* Right Column (8 cols): Hồ sơ Theo dõi Chi tiết Học sinh & Phòng Chữa Bài của GV Chủ nhiệm */}
            <div className="lg:col-span-8 space-y-6">
              {studentReport ? (
                <div className="rounded-2xl bg-white border border-amber-900/15 p-6 shadow-sm space-y-6">
                  {/* Student Header Card */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-emerald-800">
                        Hồ sơ học sinh lớp chủ nhiệm · {studentReport.classroom?.name}
                      </div>
                      <h2 className="font-serif font-bold text-2xl text-slate-900">
                        {studentReport.student.display_name}{' '}
                        <span className="text-sm font-mono font-normal text-slate-500">
                          (@{studentReport.student.username})
                        </span>
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onSwitchAccount && (
                        <button
                          onClick={() => onSwitchAccount(studentReport.student.username)}
                          className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Đóng vai HS này
                        </button>
                      )}
                      {onStartRemediationPractice &&
                        studentReport.detailed_mistakes?.length > 0 && (
                          <button
                            onClick={() => {
                              const wrongQIds = Array.from(
                                new Set(
                                  studentReport.detailed_mistakes.map((m: any) =>
                                    String(m.question_id)
                                  )
                                )
                              ) as string[];
                              onStartRemediationPractice({
                                mode: 'practice',
                                qtype: 'all',
                                topic: 'all',
                                round: 'Tỉnh',
                                count: wrongQIds.length,
                                question_ids: wrongQIds,
                              });
                            }}
                            className="h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>
                              Mở bàn Chữa bài trực tiếp ({studentReport.detailed_mistakes.length} câu sai)
                            </span>
                          </button>
                        )}
                    </div>
                  </div>

                  {/* 4 Key KPI Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="p-3.5 rounded-xl bg-[#FBF8F1] border border-amber-900/10">
                      <div className="text-xs text-slate-500">Số lượt làm bài</div>
                      <div className="font-mono tabular-nums font-bold text-xl text-slate-900">
                        {studentReport.summary?.sessions || 0} lượt
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <div className="text-xs text-emerald-900 font-medium">Thống kê Đúng / Sai</div>
                      <div className="font-mono tabular-nums font-bold text-lg text-emerald-800">
                        Đúng {studentReport.summary?.total_correct || 0} ·{' '}
                        <span className="text-rose-700">
                          Sai {studentReport.summary?.total_mistakes || 0}
                        </span>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FBF8F1] border border-amber-900/10">
                      <div className="text-xs text-slate-500">Tổng thời gian học</div>
                      <div className="font-mono tabular-nums font-bold text-xl text-amber-900">
                        {formatDuration(studentReport.summary?.total_seconds)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200">
                      <div className="text-xs text-rose-800 font-medium">Câu sai cần chữa</div>
                      <div className="font-mono tabular-nums font-bold text-xl text-rose-700">
                        {studentReport.detailed_mistakes?.length || 0} câu sai
                      </div>
                    </div>
                  </div>

                  {/* 4 Detailed Diagnostic Tabs for the Selected Student */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                    <button
                      onClick={() => setStudentDetailTab('mistakes')}
                      className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        studentDetailTab === 'mistakes'
                          ? 'bg-rose-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      1. Thống kê Chi tiết Đúng / Sai & Chữa bài ({studentReport.all_answers?.length || studentReport.detailed_mistakes?.length || 0} câu)
                    </button>
                    <button
                      onClick={() => setStudentDetailTab('timeline')}
                      className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        studentDetailTab === 'timeline'
                          ? 'bg-emerald-800 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      2. Vào học phần gì? Học lúc mấy giờ? ({studentReport.activity_logs?.length || 0})
                    </button>
                    <button
                      onClick={() => setStudentDetailTab('attempts')}
                      className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        studentDetailTab === 'attempts'
                          ? 'bg-emerald-800 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      3. Lịch trình làm bài tập & Xem lại đề ({studentReport.attempts?.length || 0})
                    </button>
                    <button
                      onClick={() => setStudentDetailTab('writing')}
                      className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        studentDetailTab === 'writing'
                          ? 'bg-emerald-800 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      4. Bài viết Tự luận Thi Đình ({studentWritings.length})
                    </button>
                  </div>

                  {remediationSavedMsg && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                      {remediationSavedMsg}
                    </div>
                  )}

                  {/* PANEL 1: THỐNG KÊ CHI TIẾT ĐÚNG / SAI TỪNG CÂU & CHỮA BÀI */}
                  {studentDetailTab === 'mistakes' && (
                    <div className="space-y-6">
                      {/* Topic Right/Wrong Breakdown Table */}
                      {studentReport.by_topic?.length > 0 && (
                        <div className="space-y-2">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                            Phân tích tỉ lệ Đúng / Sai theo Chuyên đề Tiếng Việt lớp 5
                          </h3>
                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                                <tr>
                                  <th className="py-2.5 px-3">Chuyên đề</th>
                                  <th className="py-2.5 px-3 text-right">Tổng số câu</th>
                                  <th className="py-2.5 px-3 text-right">Số câu đúng</th>
                                  <th className="py-2.5 px-3 text-right">Số câu sai</th>
                                  <th className="py-2.5 px-3 text-right">Tỉ lệ chính xác</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                                {studentReport.by_topic.map((row: any) => (
                                  <tr key={row.topic} className="hover:bg-slate-50/80">
                                    <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                                      {getTopicTitle(row.topic)}
                                    </td>
                                    <td className="py-2 px-3 text-right">{row.total}</td>
                                    <td className="py-2 px-3 text-right text-emerald-700 font-semibold">
                                      {row.correct}
                                    </td>
                                    <td className="py-2 px-3 text-right text-rose-700 font-bold">
                                      {row.incorrect}
                                    </td>
                                    <td className="py-2 px-3 text-right font-bold">
                                      {row.accuracy}%
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Detailed Right & Wrong Question Cards for Teacher Inspection & Remediation */}
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <h3 className="font-serif font-bold text-lg text-slate-900">
                            Thống Kê Chi Tiết Từng Câu Học Sinh Đã Làm & Phiếu Chữa Bài
                          </h3>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setAnswerFilter('all_answers')}
                              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                                answerFilter === 'all_answers'
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              Tất cả câu ĐÚNG & SAI ({studentReport.all_answers?.length || 0} câu)
                            </button>
                            <button
                              type="button"
                              onClick={() => setAnswerFilter('wrong_only')}
                              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                                answerFilter === 'wrong_only'
                                  ? 'bg-rose-700 text-white'
                                  : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                              }`}
                            >
                              Chỉ câu làm SAI cần chữa ({studentReport.detailed_mistakes?.length || 0} câu)
                            </button>
                          </div>
                        </div>

                        {(() => {
                          const listToRender =
                            answerFilter === 'all_answers'
                              ? studentReport.all_answers || studentReport.detailed_mistakes || []
                              : studentReport.detailed_mistakes || [];

                          if (!listToRender.length) {
                            return (
                              <div className="p-6 rounded-xl bg-emerald-50/60 border border-emerald-200 text-sm text-emerald-900">
                                Học sinh này hiện không có câu trả lời sai nào cần chữa!
                              </div>
                            );
                          }

                          return (
                            <div className="space-y-4">
                              {listToRender.map((m: any, idx: number) => {
                                const noteKey = `${m.session_id}_${m.question_id}`;
                                const isRight = Boolean(m.correct);
                                return (
                                  <div
                                    key={`${m.session_id}_${m.question_id}_${idx}`}
                                    className={`p-5 rounded-2xl border space-y-3.5 ${
                                      isRight
                                        ? 'bg-emerald-50/30 border-emerald-200'
                                        : m.resolved
                                        ? 'bg-amber-50/40 border-emerald-400'
                                        : 'bg-[#FBF8F1] border-rose-300'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                      <div className="font-semibold text-slate-800">
                                        {isRight ? (
                                          <span className="text-emerald-700 font-bold">
                                            ✓ Làm ĐÚNG (+10đ)
                                          </span>
                                        ) : (
                                          <span className="text-rose-700 font-bold">
                                            ✗ Làm SAI (0đ · Cần chữa bài)
                                          </span>
                                        )}{' '}
                                        · Cấp {m.round_label} · {m.game_title} ·{' '}
                                        <span className="text-emerald-800">
                                          {getTopicTitle(m.topic)}
                                        </span>{' '}
                                        (Mức độ {m.level})
                                      </div>
                                      <div className="font-mono tabular-nums text-slate-500">
                                        Thời điểm làm: <strong>{m.answered_at}</strong> · Câu số{' '}
                                        {m.q_index}
                                      </div>
                                    </div>

                                    {/* Question Prompt */}
                                    <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-900 leading-relaxed">
                                      {m.prompt}
                                    </div>

                                    {/* Comparison: What Student Answered vs Correct Answer */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                      <div
                                        className={`p-3 rounded-xl border space-y-1 ${
                                          isRight
                                            ? 'bg-emerald-50 border-emerald-200'
                                            : 'bg-rose-50 border-rose-200'
                                        }`}
                                      >
                                        <div
                                          className={`font-bold ${
                                            isRight ? 'text-emerald-900' : 'text-rose-900'
                                          }`}
                                        >
                                          Học sinh đã chọn / điền ({isRight ? 'ĐÚNG' : 'SAI'}):
                                        </div>
                                        <div
                                          className={`font-medium break-words ${
                                            isRight ? 'text-emerald-950' : 'text-rose-950'
                                          }`}
                                        >
                                          {m.student_response_text}
                                        </div>
                                      </div>

                                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                                        <div className="font-bold text-emerald-900">
                                          Đáp án đúng chuẩn kiến thức lớp 5:
                                        </div>
                                        <div className="text-emerald-950 font-semibold break-words">
                                          {m.correct_answer_text}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Standard Pedagogical Explanation */}
                                    <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-slate-800 leading-relaxed">
                                      <strong className="text-amber-950">
                                        Kiến thức trọng tâm & Giải thích chuẩn:{' '}
                                      </strong>
                                      {m.explain}
                                    </div>

                                    {/* Homeroom Teacher Remediation Input & Action */}
                                    {!isRight && (
                                      <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                                        <input
                                          type="text"
                                          value={remediationNotesInput[noteKey] ?? ''}
                                          onChange={e =>
                                            setRemediationNotesInput(prev => ({
                                              ...prev,
                                              [noteKey]: e.target.value,
                                            }))
                                          }
                                          placeholder="Nhập lời dặn dò / hướng dẫn chữa bài của GV Chủ nhiệm cho câu sai này..."
                                          className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSaveRemediationNote(m, true)}
                                          className="h-9 px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                          <span>
                                            {m.resolved
                                              ? 'Cập nhật ghi chú (Đã chữa)'
                                              : 'Lưu lời chữa & Đánh dấu Đã chữa'}
                                          </span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* PANEL 2: VÀO HỌC PHẦN GÌ? HỌC LÚC MẤY GIỜ? (ACTIVITY TIMELINE) */}
                  {studentDetailTab === 'timeline' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-serif font-bold text-lg text-slate-900">
                            Nhật ký Chi tiết: Học sinh vào Học phần gì? Học lúc mấy giờ?
                          </h3>
                          <p className="text-xs text-slate-600">
                            Ghi nhận tự động mọi thời điểm học sinh bắt đầu vào phần chơi, thi 300 điểm, ôn cẩm nang chuyên đề hoặc nộp bài viết.
                          </p>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="py-3 px-3">Thời điểm bắt đầu</th>
                              <th className="py-3 px-3">Thời điểm kết thúc</th>
                              <th className="py-3 px-3">Thời lượng</th>
                              <th className="py-3 px-3">Học phần / Phần chơi truy cập</th>
                              <th className="py-3 px-3">Chi tiết kết quả</th>
                              <th className="py-3 px-3 text-right">Điểm số</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(studentReport.activity_logs || []).map((log: any) => (
                              <tr key={log.id} className="hover:bg-slate-50/80">
                                <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-emerald-900 whitespace-nowrap">
                                  {log.started_at}
                                </td>
                                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                                  {log.ended_at || 'Đang học'}
                                </td>
                                <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                                  {formatDuration(log.duration_seconds)}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-slate-900">
                                  {log.module_name}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600">{log.detail_text}</td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-800 whitespace-nowrap">
                                  {log.score !== null && log.score !== undefined
                                    ? `${log.score}/${log.max_score || 100}đ`
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* PANEL 3: LỊCH TRÌNH LÀM BÀI TẬP ĐƯỢC GIAO & CÁC ĐỀ ĐÃ LÀM */}
                  {studentDetailTab === 'attempts' && (
                    <div className="space-y-6">
                      {/* Homework Schedule Completion Table */}
                      <div className="space-y-3">
                        <h3 className="font-serif font-bold text-base text-slate-900">
                          Tiến độ thực hiện Lịch trình Bài tập Giáo viên giao
                        </h3>
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3">Tên bài tập / Đề giao</th>
                                <th className="py-2.5 px-3">Cấp thi & Phần chơi</th>
                                <th className="py-2.5 px-3">Trạng thái</th>
                                <th className="py-2.5 px-3">Làm lúc mấy giờ</th>
                                <th className="py-2.5 px-3 text-right">Kết quả</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(studentReport.assignment_schedule || []).map((asg: any, i: number) => (
                                <tr key={`${asg.id}_${i}`} className="hover:bg-slate-50/80">
                                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                                    {asg.title}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600">
                                    Cấp {asg.round_label} · {getTypeTitle(asg.qtype)} (
                                    {asg.question_count} câu)
                                  </td>
                                  <td className="py-2.5 px-3">
                                    {asg.attempt_status === 'finished' ? (
                                      <span className="font-semibold text-emerald-800">
                                        Đã hoàn thành
                                      </span>
                                    ) : asg.attempt_status === 'in_progress' ? (
                                      <span className="font-semibold text-amber-700">
                                        Đang làm dở
                                      </span>
                                    ) : (
                                      <span className="text-rose-700 font-medium">Chưa làm</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                                    {asg.started_at || '—'}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                                    {asg.attempt_id ? (
                                      <button
                                        onClick={() => handleInspectAttempt(asg.attempt_id)}
                                        className="text-emerald-800 underline hover:text-emerald-950 cursor-pointer"
                                      >
                                        {asg.score}/{asg.question_count * 10}đ (Xem bài)
                                      </button>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* All Practice & Exam Sessions of Student */}
                      <div className="space-y-3">
                        <h3 className="font-serif font-bold text-base text-slate-900">
                          Toàn bộ các lượt làm bài của học sinh (Nhấn &ldquo;Xem & Chữa đề&rdquo; để duyệt từng câu)
                        </h3>
                        <div className="space-y-2.5">
                          {(studentReport.attempts || []).map((att: any) => (
                            <div
                              key={att.id}
                              className="p-4 rounded-xl bg-[#FBF8F1] border border-amber-900/15 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="space-y-1">
                                <div className="font-semibold text-sm text-slate-900">
                                  {att.assignment_title ||
                                    `${att.mode === 'exam' ? 'Thi 300 điểm' : 'Tự luyện phần chơi'} · Cấp ${att.round_label}`}{' '}
                                  · {getTypeTitle(att.qtype)}
                                </div>
                                <div className="text-xs text-slate-600 font-mono tabular-nums">
                                  Bắt đầu: <strong>{att.started_at}</strong> · Kết thúc:{' '}
                                  <strong>{att.finished_at || 'Đang làm'}</strong> · Thời lượng:{' '}
                                  {formatDuration(att.duration_seconds)} · Đúng{' '}
                                  <strong className="text-emerald-800">{att.correct_count}</strong> câu / Sai{' '}
                                  <strong className="text-rose-700">{att.wrong_count}</strong> câu
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="font-mono tabular-nums font-bold text-base text-emerald-800">
                                  {att.score}/{att.question_count * 10} điểm
                                </div>
                                <button
                                  onClick={() => handleInspectAttempt(att.id)}
                                  className="h-9 px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Xem & Chữa đề</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PANEL 4: CHẤM BÀI TỰ LUẬN THI ĐÌNH CỦA HỌC SINH */}
                  {studentDetailTab === 'writing' && (
                    <div className="space-y-4">
                      <h3 className="font-serif font-bold text-lg text-slate-900">
                        Bài viết Tự luận Thi Đình của {studentReport.student.display_name}
                      </h3>

                      {studentWritings.length === 0 ? (
                        <div className="text-sm text-slate-500 py-4">
                          Học sinh chưa nộp bài viết tự luận nào.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {studentWritings.map(sub => (
                            <div
                              key={sub.id}
                              className="p-5 rounded-2xl bg-[#FBF8F1] border border-amber-900/15 space-y-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-emerald-800">
                                  Chủ đề: {sub.topic} · Nộp lúc: {sub.submitted_at}
                                </span>
                                <span className="font-mono tabular-nums font-bold">
                                  {sub.status === 'graded'
                                    ? `Đã chấm: ${sub.score}/${sub.total_points || 60} điểm`
                                    : 'Chờ GV Chủ nhiệm chấm điểm'}
                                </span>
                              </div>

                              <div className="text-sm font-semibold text-slate-900">
                                Đề bài: {sub.prompt}
                              </div>

                              <div className="p-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                                {sub.content}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
                                <div className="sm:col-span-3">
                                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Điểm số (Tối đa 60đ)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={60}
                                    value={gradeScores[sub.id] ?? sub.score ?? 52}
                                    onChange={e =>
                                      setGradeScores(prev => ({
                                        ...prev,
                                        [sub.id]: Number(e.target.value),
                                      }))
                                    }
                                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                                  />
                                </div>
                                <div className="sm:col-span-6">
                                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Lời phê & Nhận xét chữa bài của GV Chủ nhiệm
                                  </label>
                                  <input
                                    type="text"
                                    value={
                                      gradeFeedbacks[sub.id] ??
                                      sub.teacher_feedback ??
                                      'Bài viết bố cục 3 phần rõ ràng, dùng hình ảnh so sánh và nhân hóa sinh động!'
                                    }
                                    onChange={e =>
                                      setGradeFeedbacks(prev => ({
                                        ...prev,
                                        [sub.id]: e.target.value,
                                      }))
                                    }
                                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                                  />
                                </div>
                                <div className="sm:col-span-3 flex items-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (gradeScores[sub.id] === undefined) {
                                        gradeScores[sub.id] = sub.score ?? 52;
                                      }
                                      if (!gradeFeedbacks[sub.id]) {
                                        gradeFeedbacks[sub.id] =
                                          sub.teacher_feedback ||
                                          'Bài viết bố cục 3 phần rõ ràng, giàu hình ảnh!';
                                      }
                                      handleGradeWriting(sub.id);
                                    }}
                                    className="w-full h-9 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Lưu điểm & Nhận xét
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-white border border-amber-900/15 p-8 text-center text-slate-500">
                  Hãy chọn một học sinh ở danh sách bên trái để xem lịch trình học tập và chữa bài chi tiết.
                </div>
              )}

              {/* Class-Wide Real-Time Activity Log ("Cả lớp vào học phần gì? Học lúc mấy giờ?") */}
              <div className="rounded-2xl bg-white border border-amber-900/15 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-xs font-semibold text-emerald-800">
                      Theo dõi trực tiếp toàn lớp chủ nhiệm
                    </div>
                    <h3 className="font-serif font-bold text-lg text-slate-900">
                      Nhật ký Thời gian thực: Học sinh trong lớp vào học phần gì, lúc mấy giờ?
                    </h3>
                  </div>
                  <button
                    onClick={() => loadClassDetails(selectedClassId)}
                    className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Làm mới</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Học sinh</th>
                        <th className="py-2.5 px-3">Vào học lúc</th>
                        <th className="py-2.5 px-3">Thời lượng</th>
                        <th className="py-2.5 px-3">Học phần truy cập</th>
                        <th className="py-2.5 px-3">Chi tiết tiến độ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classTimeline.map((item: any) => (
                        <tr key={item.id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            {item.student_name}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-emerald-900 font-semibold whitespace-nowrap">
                            {item.started_at}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                            {formatDuration(item.duration_seconds)}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                            {item.module_name}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{item.detail_text}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: QUẢN TRỊ TOÀN QUYỀN (ADMIN CONSOLE & HOMEROOM TEACHER SETUP)
         ===================================================================== */}
      {activeSubTab === 'admin' && (
        <div className="space-y-8">
          {/* System-Wide KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-amber-900/15 shadow-sm">
              <div className="text-xs text-slate-500">Tổng câu hỏi độc lập</div>
              <div className="font-mono tabular-nums font-bold text-2xl text-emerald-800">
                {adminOverview?.counts?.questions?.toLocaleString('vi-VN') || '3.086'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/15 shadow-sm">
              <div className="text-xs text-slate-500">Đề văn Thi Đình</div>
              <div className="font-mono tabular-nums font-bold text-2xl text-amber-800">
                {adminOverview?.counts?.writing_prompts || 60} đề
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/15 shadow-sm">
              <div className="text-xs text-slate-500">Giáo viên Chủ nhiệm</div>
              <div className="font-mono tabular-nums font-bold text-2xl text-slate-900">
                {adminOverview?.counts?.teachers || 2} GVCN
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/15 shadow-sm">
              <div className="text-xs text-slate-500">Lớp học đang mở</div>
              <div className="font-mono tabular-nums font-bold text-2xl text-slate-900">
                {adminOverview?.counts?.classrooms || 2} lớp
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/15 shadow-sm">
              <div className="text-xs text-slate-500">Tài khoản Học sinh</div>
              <div className="font-mono tabular-nums font-bold text-2xl text-emerald-800">
                {adminOverview?.counts?.students || 3} HS
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/15 shadow-sm">
              <div className="text-xs text-slate-500">Nhật ký hoạt động</div>
              <div className="font-mono tabular-nums font-bold text-2xl text-slate-900">
                {adminOverview?.counts?.activity_logs || 0} bản ghi
              </div>
            </div>
          </div>

          {accountActionError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {accountActionError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Admin-Only Forms vs Teacher Notice */}
            {currentUser.role === 'admin' ? (
              <div className="lg:col-span-5 space-y-6">
                {/* FORM 1: Admin creates Student Account and assigns to Classroom */}
                <form
                  onSubmit={handleCreateStudent}
                  className="rounded-2xl bg-white border border-amber-900/15 p-6 shadow-sm space-y-4"
                >
                  <div className="border-b border-slate-200 pb-3">
                    <div className="text-xs font-semibold text-emerald-800">
                      Đặc quyền Quản trị viên Toàn quyền (Chỉ Admin tạo tài khoản)
                    </div>
                    <h2 className="font-serif font-bold text-xl text-slate-900">
                      1. Tạo tài khoản Học sinh Lớp 5 & Phân vào Lớp
                    </h2>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Chọn Lớp Chủ Nhiệm cho Học sinh *
                    </label>
                    <select
                      value={newStudentClassId || selectedClassId}
                      onChange={e => setNewStudentClassId(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                    >
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} (GVCN: {c.teacher_name || 'Chưa phân công'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Họ và tên Học sinh lớp 5 *
                    </label>
                    <input
                      type="text"
                      required
                      value={newStudentName}
                      onChange={e => setNewStudentName(e.target.value)}
                      placeholder="VD: Phạm Hoàng Quân (Lớp 5A)"
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tên đăng nhập HS
                      </label>
                      <input
                        type="text"
                        value={newStudentUsername}
                        onChange={e => setNewStudentUsername(e.target.value)}
                        placeholder="VD: hs_hoang_quan"
                        className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mật khẩu khởi tạo
                      </label>
                      <input
                        type="text"
                        value={newStudentPassword}
                        onChange={e => setNewStudentPassword(e.target.value)}
                        placeholder="Tự sinh nếu để trống"
                        className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Cấp tài khoản Học sinh (Mở toàn bộ vòng ôn luyện)</span>
                  </button>

                  {createdStudentCreds && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs space-y-2">
                      <div className="font-bold text-emerald-950 text-sm">
                        Đã tạo tài khoản Học sinh: {createdStudentCreds.display_name}
                      </div>
                      <div className="font-mono text-emerald-900">
                        Tài khoản: <strong>{createdStudentCreds.username}</strong> · Mật khẩu:{' '}
                        <strong>{createdStudentCreds.password}</strong>
                      </div>
                      {onSwitchAccount && (
                        <button
                          type="button"
                          onClick={() => onSwitchAccount(createdStudentCreds.username)}
                          className="h-8 px-3 rounded-lg bg-emerald-800 text-white font-semibold text-xs cursor-pointer"
                        >
                          Đăng nhập thử bằng tài khoản Học sinh này
                        </button>
                      )}
                    </div>
                  )}
                </form>

                {/* FORM 2: Admin creates Homeroom Teacher Account & Class */}
                <form
                  onSubmit={handleCreateTeacher}
                  className="rounded-2xl bg-white border border-amber-900/15 p-6 shadow-sm space-y-4"
                >
                  <div className="border-b border-slate-200 pb-3">
                    <div className="text-xs font-semibold text-emerald-800">
                      Đặc quyền Quản trị viên Toàn quyền (Chỉ Admin tạo tài khoản)
                    </div>
                    <h2 className="font-serif font-bold text-xl text-slate-900">
                      2. Tạo tài khoản Giáo viên Chủ nhiệm & Lớp mới
                    </h2>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Họ và tên Giáo viên Chủ nhiệm *
                    </label>
                    <input
                      type="text"
                      required
                      value={newTeacherName}
                      onChange={e => setNewTeacherName(e.target.value)}
                      placeholder="VD: Cô Phạm Thu Hương (GV Chủ nhiệm 5C)"
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tên đăng nhập GVCN
                      </label>
                      <input
                        type="text"
                        value={newTeacherUsername}
                        onChange={e => setNewTeacherUsername(e.target.value)}
                        placeholder="VD: gvcn_5c"
                        className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mật khẩu khởi tạo
                      </label>
                      <input
                        type="text"
                        value={newTeacherPassword}
                        onChange={e => setNewTeacherPassword(e.target.value)}
                        placeholder="Tự sinh nếu để trống"
                        className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tên Lớp Chủ Nhiệm giao phụ trách (Tự động khởi tạo lớp)
                    </label>
                    <input
                      type="text"
                      value={newTeacherClassName}
                      onChange={e => setNewTeacherClassName(e.target.value)}
                      placeholder="VD: Lớp 5C – Đội tuyển Trạng Nguyên Nhí"
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tên Trường Tiểu học
                    </label>
                    <input
                      type="text"
                      value={newTeacherSchool}
                      onChange={e => setNewTeacherSchool(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Tạo tài khoản Giáo viên Chủ nhiệm & Phân công Lớp</span>
                  </button>

                  {createdTeacherCreds && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs space-y-2">
                      <div className="font-bold text-emerald-950 text-sm">
                        Đã tạo tài khoản GV Chủ nhiệm: {createdTeacherCreds.display_name}
                      </div>
                      <div className="font-mono text-emerald-900">
                        Tên đăng nhập: <strong>{createdTeacherCreds.username}</strong> · Mật khẩu:{' '}
                        <strong>{createdTeacherCreds.password}</strong>
                      </div>
                      {createdTeacherCreds.class_name && (
                        <div className="text-emerald-800">
                          Lớp chủ nhiệm: <strong>{createdTeacherCreds.class_name}</strong>
                        </div>
                      )}
                      {onSwitchAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchAccount(createdTeacherCreds.username);
                            setActiveSubTab('homeroom');
                          }}
                          className="h-8 px-3 rounded-lg bg-emerald-800 text-white font-semibold text-xs cursor-pointer"
                        >
                          Chuyển sang tài khoản GV Chủ nhiệm này ngay
                        </button>
                      )}
                    </div>
                  )}
                </form>
              </div>
            ) : (
              <div className="lg:col-span-5 space-y-4">
                <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-3 shadow-xs">
                  <div className="font-serif font-bold text-lg text-amber-950">
                    Khu vực Quản lý Lớp học & Thống kê
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    Theo quy định phân quyền hệ thống, tài khoản Giáo viên chuyên trách quản lý lớp học, giao bài tập ôn thi, theo dõi tiến độ, chữa câu sai và chấm bài tự luận Thi Đình. Chức năng khởi tạo tài khoản học sinh và giáo viên mới thuộc đặc quyền của Quản trị viên (Admin).
                  </p>
                  <div className="text-xs font-semibold text-emerald-800 pt-2 border-t border-amber-200/60">
                    ✓ Thầy/cô có thể chọn lớp và giao bài tập ở danh sách bên phải để học sinh làm bài trên hệ thống.
                  </div>
                </div>
              </div>
            )}

            {/* Right 7 cols: All Accounts & Homeroom Teachers Management Table */}
            <div className="lg:col-span-7 rounded-2xl bg-white border border-amber-900/15 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-800">
                    Quản lý phân quyền toàn hệ thống
                  </div>
                  <h2 className="font-serif font-bold text-xl text-slate-900">
                    Danh sách Ban Giám khảo (Admin), GV Chủ nhiệm & Học sinh
                  </h2>
                </div>
              </div>

              {resetPwResult && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs flex items-center justify-between">
                  <div>
                    Đã cấp mật khẩu mới cho <strong>{resetPwResult.display_name}</strong> (
                    <span className="font-mono">{resetPwResult.username}</span>):{' '}
                    <strong className="font-mono text-emerald-900 text-sm">
                      {resetPwResult.new_password}
                    </strong>
                  </div>
                  <button
                    onClick={() => setResetPwResult(null)}
                    className="text-xs font-semibold underline ml-3"
                  >
                    Đóng
                  </button>
                </div>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Họ và tên</th>
                      <th className="py-2.5 px-3">Tài khoản</th>
                      <th className="py-2.5 px-3">Vai trò</th>
                      <th className="py-2.5 px-3">Lớp trực thuộc / Chủ nhiệm</th>
                      <th className="py-2.5 px-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(adminOverview?.users || []).map((u: any) => (
                      <tr key={u.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {u.display_name}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">{u.username}</td>
                        <td className="py-2.5 px-3 font-semibold">
                          {u.role === 'admin' ? (
                            <span className="text-amber-800">Quản trị toàn quyền</span>
                          ) : u.role === 'teacher' ? (
                            <span className="text-emerald-800">GV Chủ nhiệm</span>
                          ) : (
                            <span className="text-slate-700">Học sinh lớp 5</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {u.class_name || (u.role === 'admin' ? 'Toàn hệ thống' : '—')}
                        </td>
                        <td className="py-2.5 px-3 text-right space-x-2 whitespace-nowrap">
                          {onSwitchAccount && (
                            <button
                              onClick={() => onSwitchAccount(u.username)}
                              className="h-7 px-2.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-semibold cursor-pointer"
                            >
                              Sử dụng TK này
                            </button>
                          )}
                          <button
                            onClick={() => handleResetUserPassword(u.id)}
                            className="h-7 px-2.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                          >
                            Cấp lại MK
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: KHO 3.906 CÂU HỎI CHUẨN LỚP 5 & BIÊN SOẠN CÂU HỎI MỚI
         ===================================================================== */}
      {activeSubTab === 'bank' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-amber-900/15 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold text-emerald-800">
                  Ngân hàng câu hỏi chuẩn kiến thức Tiếng Việt 5 (GDPT 2018 & Trạng Nguyên 2026)
                </div>
                <h2 className="font-serif font-bold text-xl text-slate-900">
                  Tra cứu & Biên soạn Ngân hàng{' '}
                  <span className="font-mono tabular-nums text-emerald-800">
                    {bankTotal.toLocaleString('vi-VN')}
                  </span>{' '}
                  câu hỏi
                </h2>
              </div>

              <button
                onClick={() => setShowNewQuestionForm(prev => !prev)}
                className="h-10 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{showNewQuestionForm ? 'Đóng khung soạn câu hỏi' : 'Thêm câu hỏi mới vào kho'}</span>
              </button>
            </div>

            {/* Add New Question Form */}
            {showNewQuestionForm && (
              <form
                onSubmit={handleCreateNewQuestion}
                className="p-5 rounded-2xl bg-[#FBF8F1] border border-emerald-700/30 space-y-4"
              >
                <h3 className="font-serif font-bold text-lg text-slate-900">
                  Biên soạn câu hỏi mới bổ sung trực tiếp vào Ngân hàng đề Lớp 5
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Dạng phần chơi
                    </label>
                    <select
                      value={newQType}
                      onChange={e => setNewQType(e.target.value as any)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value="mcq">Trắc nghiệm Tinh Hoa (4 đáp án A, B, C, D)</option>
                      <option value="choose">Chọn Từ Ngữ Cảnh</option>
                      <option value="fill">Điền Khuyết & Giải Đố Chữ</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Chuyên đề Tiếng Việt 5
                    </label>
                    <select
                      value={newQTopic}
                      onChange={e => setNewQTopic(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      {KNOWLEDGE_TOPICS.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phân tầng cấp thi
                    </label>
                    <select
                      value={newQLevel}
                      onChange={e => setNewQLevel(Number(e.target.value))}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value={1}>Mức 1 — Cấp Trường (Vòng 1–7)</option>
                      <option value={2}>Mức 2 — Cấp Xã/Phường (Vòng 8 - Thi Hương)</option>
                      <option value={3}>Mức 3 — Cấp Tỉnh & Quốc gia (Vòng 9–10 - Thi Hội/Đình)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nội dung câu hỏi (Đề bài) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={newQPrompt}
                    onChange={e => setNewQPrompt(e.target.value)}
                    placeholder="Nhập câu hỏi chuẩn kiến thức Tiếng Việt lớp 5..."
                    className="w-full p-3 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>

                {newQType === 'mcq' || newQType === 'choose' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phương án A *
                      </label>
                      <input
                        type="text"
                        required
                        value={newQOptA}
                        onChange={e => setNewQOptA(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phương án B *
                      </label>
                      <input
                        type="text"
                        required
                        value={newQOptB}
                        onChange={e => setNewQOptB(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phương án C
                      </label>
                      <input
                        type="text"
                        value={newQOptC}
                        onChange={e => setNewQOptC(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phương án D
                      </label>
                      <input
                        type="text"
                        value={newQOptD}
                        onChange={e => setNewQOptD(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-emerald-800 mb-1">
                        Đáp án đúng là phương án nào?
                      </label>
                      <select
                        value={newQCorrectIdx}
                        onChange={e => setNewQCorrectIdx(Number(e.target.value))}
                        className="w-full h-9 px-3 rounded-lg border border-emerald-600 bg-white text-xs font-bold"
                      >
                        <option value={0}>Phương án A</option>
                        <option value={1}>Phương án B</option>
                        <option value={2}>Phương án C</option>
                        <option value={3}>Phương án D</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-emerald-800 mb-1">
                      Từ / cụm từ đáp án cần điền *
                    </label>
                    <input
                      type="text"
                      required
                      value={newQFillAnswer}
                      onChange={e => setNewQFillAnswer(e.target.value)}
                      placeholder="VD: vững chãi"
                      className="w-full h-9 px-3 rounded-lg border border-emerald-600 bg-white text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Giải thích kiến thức & Hướng dẫn chữa bài *
                  </label>
                  <input
                    type="text"
                    required
                    value={newQExplain}
                    onChange={e => setNewQExplain(e.target.value)}
                    placeholder="Giải thích quy tắc chính tả / ngữ pháp / từ vựng..."
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>

                <div className="flex items-center justify-between">
                  {newQStatusMsg ? (
                    <span className="text-xs font-semibold text-emerald-800">{newQStatusMsg}</span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Lưu câu hỏi vào Ngân hàng đề
                  </button>
                </div>
              </form>
            )}

            {/* Search & Filter Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2 flex gap-2">
                <input
                  type="text"
                  value={bankSearch}
                  onChange={e => setBankSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && loadBankQuestions(0)}
                  placeholder="Tìm theo từ khóa câu hỏi, thành ngữ, ngữ pháp..."
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  onClick={() => loadBankQuestions(0)}
                  className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Tìm
                </button>
              </div>

              <select
                value={bankType}
                onChange={e => setBankType(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs"
              >
                <option value="all">Tất cả 6 phần chơi</option>
                {GAME_MODES.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>

              <select
                value={bankTopic}
                onChange={e => setBankTopic(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs"
              >
                <option value="all">Tất cả 15 chuyên đề</option>
                {KNOWLEDGE_TOPICS.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>

              <select
                value={bankLevel}
                onChange={e => setBankLevel(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs"
              >
                <option value="0">Tất cả cấp thi (Mức 1–3)</option>
                <option value="1">Mức 1: Cấp Trường</option>
                <option value="2">Mức 2: Cấp Xã/Phường (Thi Hương)</option>
                <option value="3">Mức 3: Cấp Tỉnh & Quốc gia (Thi Hội/Đình)</option>
              </select>
            </div>

            {/* Question List */}
            <div className="space-y-3">
              {bankQuestions.map(q => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl bg-[#FBF8F1] border border-amber-900/15 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-semibold text-emerald-900">
                      <span className="font-mono text-slate-500">{q.id}</span> ·{' '}
                      {getTypeTitle(q.qtype)} · {getTopicTitle(q.topic)} ·{' '}
                      <span className="text-amber-800">
                        {q.level === 1
                          ? 'Mức 1 (Cấp Trường)'
                          : q.level === 2
                          ? 'Mức 2 (Cấp Xã/Phường)'
                          : 'Mức 3 (Cấp Tỉnh & Quốc gia)'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleToggleQuestionActive(q)}
                      className={`h-7 px-2.5 rounded text-xs font-semibold cursor-pointer ${
                        q.active
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-rose-100 text-rose-900'
                      }`}
                    >
                      {q.active ? 'Đang kích hoạt' : 'Đã ẩn'}
                    </button>
                  </div>

                  <div className="text-sm font-semibold text-slate-900">{q.payload.prompt}</div>

                  {Array.isArray(q.payload.options) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {q.payload.options.map((opt: string, idx: number) => (
                        <div
                          key={idx}
                          className={`p-2 rounded-lg border ${
                            idx === Number(q.payload.answer)
                              ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-950'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}. {opt}
                        </div>
                      ))}
                    </div>
                  )}

                  {q.payload.explain && (
                    <div className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200/80">
                      <strong className="text-emerald-800">Giải thích: </strong>
                      {q.payload.explain}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
              <span className="font-mono tabular-nums text-slate-600">
                Hiển thị {bankOffset + 1} – {Math.min(bankTotal, bankOffset + 20)} trên tổng số{' '}
                {bankTotal.toLocaleString('vi-VN')} câu hỏi
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={bankOffset === 0}
                  onClick={() => loadBankQuestions(Math.max(0, bankOffset - 20))}
                  className="h-8 px-3 rounded-lg border border-slate-300 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Trang trước
                </button>
                <button
                  disabled={bankOffset + 20 >= bankTotal}
                  onClick={() => loadBankQuestions(bankOffset + 20)}
                  className="h-8 px-3 rounded-lg border border-slate-300 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Trang tiếp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TEACHER FULL ATTEMPT REVIEW MODAL ("XEM & CHỮA ĐỀ TỪNG CÂU")
         ===================================================================== */}
      {inspectedAttempt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
            <div className="p-5 bg-emerald-950 text-white flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-amber-300 font-semibold">
                  Phiếu Chữa Đề Chi Tiết của GV Chủ nhiệm · Học sinh:{' '}
                  {inspectedAttempt.student?.display_name}
                </div>
                <h3 className="font-serif font-bold text-lg">
                  Cấp {inspectedAttempt.attempt.round} · Đạt {inspectedAttempt.attempt.score}/
                  {inspectedAttempt.attempt.question_count * 10} điểm · Bắt đầu lúc:{' '}
                  {inspectedAttempt.attempt.started_at}
                </h3>
              </div>
              <button
                onClick={() => setInspectedAttempt(null)}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {(inspectedAttempt.attempt.details || []).map((det: any, i: number) => (
                <div
                  key={i}
                  className={`p-4 rounded-xl border space-y-2.5 ${
                    det.correct
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-rose-50/60 border-rose-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">
                      Câu {i + 1} · {getTypeTitle(det.question.type)} ·{' '}
                      {getTopicTitle(det.question.topic)}
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        det.correct ? 'text-emerald-800' : 'text-rose-700'
                      }`}
                    >
                      {det.correct ? 'ĐÚNG (+10đ)' : 'SAI (0đ - Cần chữa)'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{det.question.prompt}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                      <span className="font-semibold text-slate-600">Học sinh làm: </span>
                      <strong className={det.correct ? 'text-emerald-800' : 'text-rose-700'}>
                        {det.readable_response}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                      <span className="font-semibold text-slate-600">Đáp án chuẩn: </span>
                      <strong className="text-emerald-800">{det.readable_answer}</strong>
                    </div>
                  </div>
                  {det.explain && (
                    <div className="text-xs text-slate-700 bg-white/90 p-2.5 rounded-lg border border-slate-200">
                      <strong className="text-emerald-800">Hướng dẫn giải: </strong>
                      {det.explain}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
