import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Lock,
  Play,
  Eye,
  Trophy,
} from 'lucide-react';
import {
  calculateStageScore,
  MAX_TOTAL_POINTS,
  STAGES,
  TOTAL_QUESTIONS_COUNT,
} from '../data/questionBank';
import {
  SCHOOL_NAME,
  StageId,
  StudentRecord,
  TEACHER_NAME,
} from '../data/types';
import { ConfirmDialog } from './ConfirmDialog';

interface JourneyMapViewProps {
  student: StudentRecord;
  busy: boolean;
  onEnterStage: (stageId: StageId) => void;
  onCompleteWholeJourney: () => Promise<void>;
  onOpenCertificate: () => void;
  onOpenLeaderboard: () => void;
  onBackHome: () => void;
}

export function JourneyMapView({
  student,
  busy,
  onEnterStage,
  onCompleteWholeJourney,
  onOpenCertificate,
  onOpenLeaderboard,
  onBackHome,
}: JourneyMapViewProps) {
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);

  const overallPercent = Math.round(
    (student.answeredCount / TOTAL_QUESTIONS_COUNT) * 100,
  );
  const scorePercent = Math.round((student.totalPoints / MAX_TOTAL_POINTS) * 100);
  const allStagesCompleted = student.completedStages.length === STAGES.length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header Summary */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F5C52] mb-2 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              العودة للرئيسية
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {student.studentName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {student.classRoom} · {SCHOOL_NAME} · إشراف أ. {TEACHER_NAME}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-[#C59B27]" />
              لوحة الصدارة
            </button>
            {student.isCompleted && (
              <button
                type="button"
                onClick={onOpenCertificate}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C59B27] text-white text-sm font-bold hover:bg-[#AA841E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4" />
                عرض وطباعة الشهادة
              </button>
            )}
          </div>
        </div>

        {/* Locked completion notice */}
        {student.isCompleted ? (
          <div className="mt-5 p-4 rounded-xl bg-[#EEF6F5] border border-[#0F5C52]/20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#0F5C52] text-white flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F5C52]">
                  تم إكمال الرحلة وإقفال الإجابات نهائياً
                </p>
                <p className="text-xs text-slate-700">
                  وصلت نتيجتك وإجاباتك إلى المعلمة {TEACHER_NAME}. يمكنك استعراض الإجابات أو طباعة شهادة الإنجاز باسمك.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600 mb-2">
              <span>تقدم الإجابة الكلي</span>
              <span className="tabular-nums">
                {student.answeredCount} / {TOTAL_QUESTIONS_COUNT} سؤالاً ({overallPercent}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#0F5C52] transition-all duration-300"
                style={{ width: `${Math.min(100, overallPercent)}%` }}
              />
            </div>
          </div>
        )}

        {/* 4-metric strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">النقاط المكتسبة</p>
            <p className="text-xl font-extrabold text-[#C59B27] tabular-nums">
              {student.totalPoints.toLocaleString('en-US')} / {MAX_TOTAL_POINTS.toLocaleString('en-US')}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">الإجابات الصحيحة</p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">
              {student.correctCount} سؤالاً
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">المراحل المكتملة</p>
            <p className="text-xl font-extrabold text-[#0F5C52] tabular-nums">
              {student.completedStages.length} / {STAGES.length}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">نسبة الدقة الكلية</p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">
              {scorePercent}%
            </p>
          </div>
        </div>
      </section>

      {/* 4 Stage Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {STAGES.map((stage) => {
          const stats = calculateStageScore(stage.id, student.answers);
          const stageLocked =
            student.isCompleted || student.completedStages.includes(stage.id);
          const stageProgress = Math.round((stats.answeredCount / stats.total) * 100);

          return (
            <article
              key={stage.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch flex-1">
                <div className={`sm:col-span-5 ${stage.accentBg} min-h-[160px] overflow-hidden`}>
                  <img
                    src={stage.image}
                    alt={stage.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:col-span-7 p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
                      <span className="text-slate-500 tabular-nums">
                        المرحلة {stage.order} · {stage.questions.length} سؤالاً
                      </span>
                      {stageLocked ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0F5C52]">
                          <Lock className="w-3.5 h-3.5" />
                          مكتملة ومقفلة
                        </span>
                      ) : stats.answeredCount > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          قيد التقدم
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium">جاهزة للبدء</span>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 mb-1.5">
                      {stage.shortTitle}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {stage.description}
                    </p>

                    <div className="space-y-1.5 mb-4">
                      <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                        <span>النقاط: {stats.points} / {stats.maxPoints}</span>
                        <span>الإجابة: {stats.answeredCount} / {stats.total}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            stageLocked ? 'bg-[#0F5C52]' : 'bg-[#C59B27]'
                          }`}
                          style={{ width: `${Math.min(100, stageProgress)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnterStage(stage.id)}
                    className={`w-full h-10 rounded-xl text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                      stageLocked
                        ? 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        : 'bg-[#0F5C52] text-white hover:bg-[#0A423B]'
                    }`}
                  >
                    {stageLocked ? (
                      <>
                        <Eye className="w-4 h-4" />
                        استعراض الإجابات (مقفلة)
                      </>
                    ) : stats.answeredCount > 0 ? (
                      <>
                        <Play className="w-4 h-4" />
                        متابعة المرحلة
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        ابدئي المرحلة
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Finalize Journey CTA */}
      {!student.isCompleted && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {allStagesCompleted
                ? 'أحسنتِ! أنهيتِ جميع المراحل الأربع'
                : 'إنهاء الرحلة واستخراج الشهادة'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {allStagesCompleted
                ? 'اضغطي على اعتماد النهاية لإقفال الإجابات نهائياً وفتح شهادة الإنجاز باسمك.'
                : `أجبتِ على ${student.answeredCount} من أصل ${TOTAL_QUESTIONS_COUNT} سؤالاً. يمكنك إنهاء الرحلة الآن عند رغبتك، وسيتم إقفال الإجابات نهائياً.`}
            </p>
          </div>
          <button
            type="button"
            disabled={busy || student.answeredCount === 0}
            onClick={() => setConfirmFinishOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C59B27] text-white text-sm font-bold hover:bg-[#AA841E] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <Award className="w-4 h-4" />
            إكمال الرحلة وإصدار الشهادة
          </button>
        </section>
      )}

      <ConfirmDialog
        open={confirmFinishOpen}
        title="تأكيد إكمال الرحلة وإقفال الإجابات"
        description={`بعد إكمال الرحلة لن تتمكني من تعديل أي إجابة نهائياً، وستصل نتيجتك (${student.totalPoints} نقطة · ${student.correctCount} إجابة صحيحة) إلى المعلمة ${TEACHER_NAME} مع فتح شهادة الإنجاز باسمك.`}
        confirmLabel="نعم، إكمال وإقفال نهائي"
        variant="primary"
        busy={busy}
        onConfirm={async () => {
          setConfirmFinishOpen(false);
          await onCompleteWholeJourney();
        }}
        onCancel={() => setConfirmFinishOpen(false)}
      />
    </main>
  );
}
