import { FormEvent, useState } from 'react';
import { Award, CheckCircle2, Lock, LogIn, Play, ShieldCheck, ArrowLeft } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  HERO_IMAGE,
  MAX_TOTAL_POINTS,
  STAGES,
  TOTAL_QUESTIONS_COUNT,
} from '../data/questionBank';
import {
  CLASS_ROOMS,
  ClassRoom,
  GRADE_NAME,
  SCHOOL_NAME,
  StudentRecord,
  SUBJECT_NAME,
  TEACHER_NAME,
} from '../data/types';

interface LandingViewProps {
  user: User | null;
  myStudents: StudentRecord[];
  loadingStudents: boolean;
  onStartJourney: (name: string, classRoom: ClassRoom) => Promise<void>;
  onSelectExistingStudent: (student: StudentRecord) => void;
  onViewCertificate: (student: StudentRecord) => void;
  onOpenLeaderboard: () => void;
  onOpenTeacherPortal: () => void;
  onSignInOnly: () => Promise<void>;
}

export function LandingView({
  user,
  myStudents,
  loadingStudents,
  onStartJourney,
  onSelectExistingStudent,
  onViewCertificate,
  onOpenLeaderboard,
  onOpenTeacherPortal,
  onSignInOnly,
}: LandingViewProps) {
  const [name, setName] = useState('');
  const [classRoom, setClassRoom] = useState<ClassRoom>('3م / أ');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2) {
      setFormError('يرجى كتابة اسم الطالبة أو المجموعة (حرفان على الأقل).');
      return;
    }

    setSubmitting(true);
    try {
      await onStartJourney(trimmed, classRoom);
      setName('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'تعذر بدء الرحلة حالياً، يرجى المحاولة مرة أخرى.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Hero 2-column split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Form & Heading Column */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs sm:text-sm text-[#0F5C52] font-medium mb-3">
              {SCHOOL_NAME} · {SUBJECT_NAME} · {GRADE_NAME}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight mb-4 [text-wrap:balance]">
              اختبري مهاراتك الرقمية في رحلة تفاعلية من أربع مراحل
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
              أدخلي اسمك أو اسم مجموعتك واختاري فصلك الدراسي، ثم أجيبي عن جميع أسئلة الوحدات الأربع لجمع النقاط، والتنافس في لوحة الصدارة، والحصول على شهادة الإنجاز باسمك.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="student-name-input"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  اسم الطالبة أو المجموعة
                </label>
                <input
                  id="student-name-input"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: سارة عبدالله / أو مجموعة الإبداع"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-slate-50/60 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F5C52] focus:ring-2 focus:ring-[#0F5C52]/15 transition-colors text-sm"
                />
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-1.5">
                  اختاري الفصل الدراسي
                </span>
                <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="اختيار الفصل الدراسي">
                  {CLASS_ROOMS.map((room) => {
                    const selected = classRoom === room;
                    return (
                      <button
                        key={room}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setClassRoom(room)}
                        className={`h-11 rounded-xl border text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#0F5C52] border-[#0F5C52] text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-[#0F5C52]/50 hover:bg-[#EEF6F5]/50'
                        }`}
                      >
                        {room}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-[#0F5C52] text-white font-bold text-sm sm:text-base hover:bg-[#0A423B] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {user ? (
                  <>
                    <Play className="w-4 h-4" />
                    {submitting ? 'جاري إنشاء الرحلة...' : 'ابدئي الرحلة التعليمية'}
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    {submitting ? 'جاري الدخول...' : 'سجلي الدخول بحساب Google وابدئي الرحلة'}
                  </>
                )}
              </button>

              {!user && (
                <p className="text-xs text-slate-500 text-center">
                  تسجيل الدخول يحفظ إجاباتك ويرسل نتيجتك مباشرةً إلى صفحة المعلمة {TEACHER_NAME}.
                </p>
              )}
            </form>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span>إعداد معلمة المهارات الرقمية: أ. {TEACHER_NAME}</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="font-semibold text-[#0F5C52] hover:underline cursor-pointer whitespace-nowrap"
              >
                عرض لوحة الصدارة
              </button>
              <button
                type="button"
                onClick={onOpenTeacherPortal}
                className="font-semibold text-slate-700 hover:text-[#0F5C52] hover:underline cursor-pointer whitespace-nowrap"
              >
                دخول المعلمة
              </button>
            </div>
          </div>
        </div>

        {/* Visual Showcase Column */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[280px] sm:min-h-[360px] bg-gradient-to-br from-[#EEF6F5] to-[#E8F1F8]">
            <img
              src={HERO_IMAGE}
              alt="مراحل رحلة المهارات الرقمية: الأمن السيبراني وقواعد البيانات والتجارة الإلكترونية والبرمجة بلغة بايثون"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="px-6 py-4 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span className="font-medium text-slate-800">
              مسار الرحلة: الأمن السيبراني · قواعد البيانات · التجارة الإلكترونية · بايثون
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#0F5C52] font-semibold">
              <ShieldCheck className="w-4 h-4" />
              إقفال تلقائي بعد الإكمال
            </span>
          </div>
        </div>
      </section>

      {/* Full-width 4-column summary strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">مراحل الرحلة</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums">4 مراحل</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">إجمالي الأسئلة المعتمدة</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {TOTAL_QUESTIONS_COUNT} سؤالاً
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">مجموع النقاط الكلي</p>
          <p className="text-2xl font-extrabold text-[#C59B27] tabular-nums">
            {MAX_TOTAL_POINTS.toLocaleString('en-US')} نقطة
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">المكافأة النهائية</p>
          <p className="text-2xl font-extrabold text-[#0F5C52]">شهادة إنجاز</p>
        </div>
      </section>

      {/* Returning Student Saved Journeys */}
      {user ? (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">رحلاتي المحفوظة</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {user.displayName || user.email} · يمكنك متابعة أي رحلة جارية أو طباعة شهادة الإنجاز للرحلات المكتملة
              </p>
            </div>
          </div>

          {loadingStudents ? (
            <p className="text-sm text-slate-500 py-4">جاري تحميل سجلاتك...</p>
          ) : myStudents.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              لا توجد رحلات مسجلة لهذا الحساب بعد. ابدئي بكتابة اسمك واختيار الفصل في الأعلى.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myStudents.map((student) => (
                <div
                  key={student.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4 bg-slate-50/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-slate-900 truncate">
                        {student.studentName}
                      </h3>
                      <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                        {student.classRoom}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 tabular-nums mb-3">
                      {student.totalPoints.toLocaleString('en-US')} نقطة · {student.completedStages.length}/4 مراحل · {student.correctCount} إجابة صحيحة
                    </p>
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {student.isCompleted ? (
                        <span className="inline-flex items-center gap-1 text-[#0F5C52]">
                          <Lock className="w-3.5 h-3.5" />
                          رحلة مكتملة ومقفلة
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          قيد التقدم
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectExistingStudent(student)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0F5C52] text-white text-xs font-semibold hover:bg-[#0A423B] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {student.isCompleted ? 'استعراض الإجابات' : 'متابعة الرحلة'}
                    </button>
                    {student.isCompleted && (
                      <button
                        type="button"
                        onClick={() => onViewCertificate(student)}
                        className="px-3 py-2 rounded-lg border border-[#C59B27] text-[#8B6A12] bg-[#F7F1DF] text-xs font-semibold hover:bg-[#EFE6CA] transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" />
                        الشهادة
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200 px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-slate-700">
            هل لديك رحلة سابقة محفوظة أو ترغبين بطباعة شهادتك؟ سجلي الدخول لعرض رحلاتك.
          </div>
          <button
            type="button"
            onClick={onSignInOnly}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            عرض رحلاتي السابقة
          </button>
        </section>
      )}

      {/* 4 Stages Overview */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">مراحل اللعبة الأربع</h2>
            <p className="text-sm text-slate-600 mt-1">
              جميع أسئلة ملفات الـ PDF المرفقة موزعة حسب الوحدات والدروس مع نقاط لكل إجابة صحيحة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('student-name-input');
              el?.focus();
              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F5C52] hover:underline cursor-pointer"
          >
            ابدئي من هنا
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STAGES.map((stage) => (
            <article
              key={stage.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            >
              <div className={`aspect-[4/3] ${stage.accentBg} overflow-hidden`}>
                <img
                  src={stage.image}
                  alt={stage.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-slate-500 mb-1 tabular-nums">
                  المرحلة {stage.order} · {stage.questions.length} سؤالاً · {stage.totalPoints} نقطة
                </p>
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  {stage.shortTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">
                  {stage.description}
                </p>
                <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100">
                  {stage.lessons.length} دروس تعليمية
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
