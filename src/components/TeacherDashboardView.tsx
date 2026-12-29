import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  LogIn,
  LogOut,
  Search,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  calculateStageScore,
  MAX_TOTAL_POINTS,
  STAGES,
  TOTAL_QUESTIONS_COUNT,
} from '../data/questionBank';
import {
  CLASS_ROOMS,
  ClassRoom,
  SCHOOL_NAME,
  StageId,
  StudentRecord,
  SUBJECT_NAME,
  TEACHER_NAME,
} from '../data/types';
import { TEACHER_ADMIN_EMAIL } from '../lib/firebase';
import {
  findDuplicateGroups,
  subscribeTeacherStudents,
  teacherDeleteStudent,
  teacherDeleteStudentsBulk,
  teacherTransferStudentClass,
} from '../lib/firestoreService';
import { ConfirmDialog } from './ConfirmDialog';
import { LeaderboardView } from './LeaderboardView';

interface TeacherDashboardViewProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

type DashboardTab = 'students' | 'duplicates' | 'leaderboard';

export function TeacherDashboardView({
  user,
  onSignIn,
  onSignOut,
}: TeacherDashboardViewProps) {
  const [teacherNameInput, setTeacherNameInput] = useState(TEACHER_NAME);
  const [selectedClass, setSelectedClass] = useState<ClassRoom | 'all'>('all');
  const [portalEntered, setPortalEntered] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>('students');

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  // Modals
  const [inspectStudent, setInspectStudent] = useState<StudentRecord | null>(null);
  const [inspectStageId, setInspectStageId] = useState<StageId>('unit1');
  const [transferTarget, setTransferTarget] = useState<StudentRecord | null>(null);
  const [transferClass, setTransferClass] = useState<ClassRoom>('3م / أ');
  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);
  const [bulkDeleteTitle, setBulkDeleteTitle] = useState('');

  const isAuthorizedTeacher = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === TEACHER_ADMIN_EMAIL.toLowerCase(),
  );

  useEffect(() => {
    if (!isAuthorizedTeacher || !portalEntered) return;
    setLoading(true);
    setActionError('');
    const unsub = subscribeTeacherStudents(
      'all',
      (data) => {
        setStudents(data);
        setLoading(false);
      },
      (err) => {
        console.error('Teacher list error:', err);
        setActionError('تعذر جلب بيانات الطالبات من قاعدة البيانات.');
        setLoading(false);
      },
    );
    return unsub;
  }, [isAuthorizedTeacher, portalEntered]);

  const classFilteredStudents = useMemo(() => {
    const base =
      selectedClass === 'all'
        ? students
        : students.filter((s) => s.classRoom === selectedClass);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        s.studentName.toLowerCase().includes(q) ||
        s.classRoom.toLowerCase().includes(q),
    );
  }, [students, selectedClass, searchQuery]);

  const duplicateGroups = useMemo(
    () => findDuplicateGroups(students),
    [students],
  );

  const allDuplicateIds = useMemo(
    () => duplicateGroups.flatMap((g) => g.duplicateIds),
    [duplicateGroups],
  );

  const stats = useMemo(() => {
    const scope =
      selectedClass === 'all'
        ? students
        : students.filter((s) => s.classRoom === selectedClass);
    const completed = scope.filter((s) => s.isCompleted).length;
    const avgPoints =
      scope.length > 0
        ? Math.round(scope.reduce((sum, s) => sum + s.totalPoints, 0) / scope.length)
        : 0;
    return {
      total: scope.length,
      completed,
      avgPoints,
      duplicatesCount: allDuplicateIds.length,
    };
  }, [students, selectedClass, allDuplicateIds.length]);

  const handleTeacherGateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setActionError('');
    if (!teacherNameInput.trim()) {
      setActionError('يرجى إدخال اسم المعلمة.');
      return;
    }
    if (!user) {
      try {
        await onSignIn();
        setPortalEntered(true);
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : 'تعذر تسجيل الدخول حالياً.',
        );
      }
      return;
    }
    setPortalEntered(true);
  };

  const handleConfirmTransfer = async () => {
    if (!transferTarget) return;
    if (transferTarget.classRoom === transferClass) {
      setTransferTarget(null);
      return;
    }
    setBusy(true);
    setActionError('');
    setActionMessage('');
    try {
      await teacherTransferStudentClass(transferTarget.id, transferClass);
      setActionMessage(
        `تم نقل «${transferTarget.studentName}» من ${transferTarget.classRoom} إلى ${transferClass} بنجاح.`,
      );
      setTransferTarget(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر نقل الطالبة حالياً.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setActionError('');
    setActionMessage('');
    try {
      await teacherDeleteStudent(deleteTarget.id);
      setActionMessage(
        `تم حذف «${deleteTarget.studentName}» وجميع إجاباتها نهائياً.`,
      );
      if (inspectStudent?.id === deleteTarget.id) {
        setInspectStudent(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر حذف السجل حالياً.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteIds || bulkDeleteIds.length === 0) return;
    setBusy(true);
    setActionError('');
    setActionMessage('');
    try {
      await teacherDeleteStudentsBulk(bulkDeleteIds);
      setActionMessage(`تم حذف ${bulkDeleteIds.length} سجلات مكررة بنجاح.`);
      setBulkDeleteIds(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر حذف السجلات المكررة.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'الترتيب',
      'اسم الطالبة / المجموعة',
      'الفصل',
      'المراحل المكتملة',
      'الإجابات الصحيحة',
      'المجاب عنها',
      'النقاط',
      'الحالة',
    ];
    const rows = classFilteredStudents.map((s, idx) => [
      String(idx + 1),
      `"${s.studentName.replace(/"/g, '""')}"`,
      s.classRoom,
      `${s.completedStages.length}/4`,
      String(s.correctCount),
      String(s.answeredCount),
      String(s.totalPoints),
      s.isCompleted ? 'مكتملة ومقفلة' : 'قيد التقدم',
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `نتائج-المهارات-الرقمية-${selectedClass === 'all' ? 'الكل' : selectedClass.replace(/[/\s]/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Teacher Login / Gate View
  if (!portalEntered || !user) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-12">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <p className="text-xs font-bold text-[#0F5C52] mb-2">
            {SCHOOL_NAME} · {SUBJECT_NAME}
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
            بوابة المعلمة
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            أدخلي اسمك واختاري الفصل الدراسي لمتابعة تقدم الطالبات وإجاباتهن ولوحة الصدارة وإدارة الفصول.
          </p>

          <form onSubmit={handleTeacherGateSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="teacher-name-input"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                اسم المعلمة
              </label>
              <input
                id="teacher-name-input"
                type="text"
                value={teacherNameInput}
                onChange={(e) => setTeacherNameInput(e.target.value)}
                placeholder={TEACHER_NAME}
                className="w-full h-11 px-4 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-sm focus:bg-white focus:border-[#0F5C52] focus:ring-2 focus:ring-[#0F5C52]/15"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-1.5">
                اختيار الفصل الافتراضي
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedClass('all')}
                  className={`h-10 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    selectedClass === 'all'
                      ? 'bg-[#0F5C52] border-[#0F5C52] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  جميع الفصول
                </button>
                {CLASS_ROOMS.map((room) => (
                  <button
                    key={room}
                    type="button"
                    onClick={() => setSelectedClass(room)}
                    className={`h-10 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      selectedClass === room
                        ? 'bg-[#0F5C52] border-[#0F5C52] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {room}
                  </button>
                ))}
              </div>
            </div>

            {actionError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {actionError}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#0F5C52] text-white text-sm font-bold hover:bg-[#0A423B] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {user ? 'دخول لوحة متابعة المعلمة' : 'دخول المعلمة بحساب Google'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  // Signed in with non-admin account
  if (!isAuthorizedTeacher) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-12">
        <section className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">
            هذا الحساب ليس حساب المعلمة المعتمد
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            تم الدخول بحساب <span className="font-mono text-xs">{user.email}</span>. لعرض إجابات الطالبات وإدارة الفصول وحذف المكررات، يرجى تسجيل الدخول بحساب المعلمة المعتمد.
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            تسجيل الخروج وتبديل الحساب
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#0F5C52] mb-1">
              {SCHOOL_NAME} · {SUBJECT_NAME}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              لوحة المعلمة: {teacherNameInput || TEACHER_NAME}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              متابعة فورية لتقدم وإجابات الطالبات ولوحة الصدارة وإدارة الفصول
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              تصدير CSV
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              خروج
            </button>
          </div>
        </div>

        {/* 4 KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">إجمالي الطالبات / المجموعات</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{stats.total}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">أكملن الرحلة</p>
            <p className="text-2xl font-extrabold text-[#0F5C52] tabular-nums">{stats.completed}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">متوسط النقاط</p>
            <p className="text-2xl font-extrabold text-[#C59B27] tabular-nums">
              {stats.avgPoints.toLocaleString('en-US')}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">أسماء مكررة مكتشفة</p>
            <p className="text-2xl font-extrabold text-rose-700 tabular-nums">
              {stats.duplicatesCount}
            </p>
          </div>
        </div>
      </section>

      {/* Feedback messages */}
      {actionMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center justify-between gap-3">
          <span>{actionMessage}</span>
          <button type="button" onClick={() => setActionMessage('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm font-semibold flex items-center justify-between gap-3">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('students')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'students'
                ? 'bg-white text-[#0F5C52] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            الطالبات والإجابات
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('duplicates')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'duplicates'
                ? 'bg-white text-[#0F5C52] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            الأسماء المكررة ({duplicateGroups.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'leaderboard'
                ? 'bg-white text-[#0F5C52] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            لوحة الصدارة
          </button>
        </div>
      </div>

      {/* Tab: Students & Answers */}
      {activeTab === 'students' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setSelectedClass('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedClass === 'all'
                    ? 'bg-white text-[#0F5C52] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                جميع الفصول ({students.length})
              </button>
              {CLASS_ROOMS.map((room) => {
                const count = students.filter((s) => s.classRoom === room).length;
                return (
                  <button
                    key={room}
                    type="button"
                    onClick={() => setSelectedClass(room)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selectedClass === room
                        ? 'bg-white text-[#0F5C52] shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {room} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحثي باسم الطالبة أو المجموعة..."
                className="w-full h-10 pr-9 pl-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#0F5C52] focus:ring-2 focus:ring-[#0F5C52]/15"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {loading ? (
              <p className="p-10 text-center text-sm text-slate-500">جاري تحميل بيانات الطالبات...</p>
            ) : classFilteredStudents.length === 0 ? (
              <div className="p-10 text-center">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <p className="font-bold text-slate-800 mb-1">لا توجد سجلات مطابقة</p>
                <p className="text-sm text-slate-500">
                  بمجرد دخول الطالبات وبدء الإجابة ستظهر نتائجهن هنا مباشرةً.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                      <th className="py-3.5 px-4 whitespace-nowrap">الطالبة / المجموعة</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الفصل</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">تقدم المراحل</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الصحيح / المجاب</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">النقاط</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الحالة</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {classFilteredStudents.map((student) => (
                      <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900 min-w-[170px]">
                          {student.studentName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                          {student.classRoom}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {STAGES.map((st) => {
                              const done = student.completedStages.includes(st.id);
                              const stScore = calculateStageScore(st.id, student.answers);
                              return (
                                <span
                                  key={st.id}
                                  title={`${st.shortTitle}: ${stScore.answeredCount}/${stScore.total}`}
                                  className={`w-6 h-2 rounded-full ${
                                    done
                                      ? 'bg-[#0F5C52]'
                                      : stScore.answeredCount > 0
                                      ? 'bg-[#C59B27]'
                                      : 'bg-slate-200'
                                  }`}
                                />
                              );
                            })}
                            <span className="text-xs text-slate-500 tabular-nums mr-1">
                              {student.completedStages.length}/4
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                          {student.correctCount} / {student.answeredCount}
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-[#0F5C52] tabular-nums whitespace-nowrap">
                          {student.totalPoints.toLocaleString('en-US')}{' '}
                          <span className="text-xs font-normal text-slate-400">
                            / {MAX_TOTAL_POINTS.toLocaleString('en-US')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                          {student.isCompleted ? (
                            <span className="inline-flex items-center gap-1 text-[#0F5C52]">
                              <Lock className="w-3.5 h-3.5" />
                              مكتملة
                            </span>
                          ) : (
                            <span className="text-amber-700">قيد التقدم</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setInspectStudent(student);
                                setInspectStageId('unit1');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="عرض جميع الإجابات"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              الإجابات
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTransferTarget(student);
                                setTransferClass(student.classRoom);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F5C52] hover:bg-[#EEF6F5] cursor-pointer"
                              title="نقل إلى فصل آخر"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              نقل
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(student)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                              title="حذف الطالبة وجميع إجاباتها"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab: Duplicate Groups Cleanup */}
      {activeTab === 'duplicates' && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                اكتشاف وحذف الأسماء المكررة
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                يقوم النظام تلقائياً بتجميع الأسماء المتطابقة والاحتفاظ بالسجل الأعلى نقاطاً وإنجازاً، مع إمكانية حذف النسخ المكررة.
              </p>
            </div>
            {allDuplicateIds.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setBulkDeleteTitle('حذف جميع السجلات المكررة');
                  setBulkDeleteIds(allDuplicateIds);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-bold hover:bg-rose-700 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                حذف جميع المكررات ({allDuplicateIds.length})
              </button>
            )}
          </div>

          {duplicateGroups.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
              <p className="font-bold text-slate-900 mb-1">
                لا توجد أسماء مكررة حالياً
              </p>
              <p className="text-sm text-slate-500">
                جميع سجلات الطالبات والمجموعات فريدة ونظيفة.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {duplicateGroups.map((group) => (
                <div
                  key={group.key}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="font-bold text-slate-900">{group.displayName}</h3>
                      <p className="text-xs text-slate-500">
                        تكرر {group.records.length} مرات
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setBulkDeleteTitle(`حذف المكررات للاسم «${group.displayName}»`);
                        setBulkDeleteIds(group.duplicateIds);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      الاحتفاظ بالأعلى وحذف ({group.duplicateIds.length})
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {group.records.map((rec) => {
                      const isKeeper = rec.id === group.keeperId;
                      return (
                        <div
                          key={rec.id}
                          className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2 ${
                            isKeeper
                              ? 'bg-[#EEF6F5] border-[#0F5C52]/30'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs mb-1">
                              <span className="font-bold text-slate-800">{rec.classRoom}</span>
                              <span
                                className={`font-bold ${
                                  isKeeper ? 'text-[#0F5C52]' : 'text-rose-700'
                                }`}
                              >
                                {isKeeper ? 'سيُحتفظ به' : 'نسخة مكررة'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 tabular-nums">
                              {rec.totalPoints} نقطة · {rec.correctCount}/{rec.answeredCount} صحيح · {rec.completedStages.length}/4 مراحل
                            </p>
                          </div>
                          {!isKeeper && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(rec)}
                              className="self-start text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                            >
                              حذف هذا السجل فقط
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab: Leaderboard */}
      {activeTab === 'leaderboard' && (
        <LeaderboardView embedded initialClass={selectedClass} />
      )}

      {/* Modal: Inspect Student Answers */}
      {inspectStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  إجابات: {inspectStudent.studentName}
                </h2>
                <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                  {inspectStudent.classRoom} · {inspectStudent.totalPoints} نقطة · {inspectStudent.correctCount} صحيح من {inspectStudent.answeredCount} مجاب ({TOTAL_QUESTIONS_COUNT} إجمالي)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectStudent(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
              {STAGES.map((st) => {
                const stScore = calculateStageScore(st.id, inspectStudent.answers);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setInspectStageId(st.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      inspectStageId === st.id
                        ? 'bg-[#0F5C52] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {st.shortTitle} ({stScore.correctCount}/{stScore.total})
                  </button>
                );
              })}
            </div>

            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              {STAGES.find((s) => s.id === inspectStageId)?.questions.map((q) => {
                const ans = inspectStudent.answers[q.id];
                const answered = ans !== undefined;
                const correct = answered && ans === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/40"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <p className="text-sm font-bold text-slate-900">
                        {q.number}. {q.text}
                      </p>
                      <span className="shrink-0 text-xs font-bold whitespace-nowrap">
                        {!answered ? (
                          <span className="text-slate-400">لم تُجب</span>
                        ) : correct ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            صحيح
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700">
                            <XCircle className="w-3.5 h-3.5" />
                            خطأ
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-6 gap-y-1">
                      <span>
                        إجابة الطالبة:{' '}
                        <strong className={correct ? 'text-emerald-700' : answered ? 'text-rose-700' : 'text-slate-400'}>
                          {answered ? q.options[ans] : '—'}
                        </strong>
                      </span>
                      <span>
                        الإجابة الصحيحة:{' '}
                        <strong className="text-[#0F5C52]">{q.options[q.correctIndex]}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Transfer Class */}
      {transferTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">نقل الطالبة إلى فصل آخر</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {transferTarget.studentName} · الفصل الحالي: {transferTarget.classRoom}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-6">
              {CLASS_ROOMS.map((room) => (
                <button
                  key={room}
                  type="button"
                  onClick={() => setTransferClass(room)}
                  className={`h-11 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                    transferClass === room
                      ? 'bg-[#0F5C52] border-[#0F5C52] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {room}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmTransfer}
                className="px-5 py-2 rounded-xl bg-[#0F5C52] text-white text-sm font-bold hover:bg-[#0A423B] cursor-pointer disabled:opacity-60"
              >
                {busy ? 'جاري النقل...' : 'تأكيد النقل'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Single Student */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف الطالبة وجميع إجاباتها"
        description={
          deleteTarget
            ? `هل أنتِ متأكدة من حذف «${deleteTarget.studentName}» (${deleteTarget.classRoom}) مع جميع إجاباتها البالغ عددها ${deleteTarget.answeredCount} إجابة وحذفها من لوحة الصدارة؟ لا يمكن التراجع عن هذا الإجراء.`
            : ''
        }
        confirmLabel="نعم، حذف نهائي"
        variant="danger"
        busy={busy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm Bulk Delete Duplicates */}
      <ConfirmDialog
        open={Boolean(bulkDeleteIds)}
        title={bulkDeleteTitle}
        description={`سيتم حذف ${bulkDeleteIds?.length ?? 0} سجلات مكررة مع جميع إجاباتها والاحتفاظ بالسجل الأعلى نقاطاً وإنجازاً لكل اسم.`}
        confirmLabel="تأكيد الحذف"
        variant="danger"
        busy={busy}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setBulkDeleteIds(null)}
      />
    </main>
  );
}
