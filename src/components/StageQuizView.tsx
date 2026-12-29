import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  Save,
  XCircle,
  Grid2x2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { calculateStageScore, getStageById } from '../data/questionBank';
import {
  AnswerMap,
  POINTS_PER_QUESTION,
  StageId,
  StudentRecord,
} from '../data/types';
import { ConfirmDialog } from './ConfirmDialog';

interface StageQuizViewProps {
  student: StudentRecord;
  stageId: StageId;
  busy: boolean;
  onSaveProgress: (
    nextAnswers: AnswerMap,
    completeStage: boolean,
  ) => Promise<void>;
  onBackToJourney: () => void;
}

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];

export function StageQuizView({
  student,
  stageId,
  busy,
  onSaveProgress,
  onBackToJourney,
}: StageQuizViewProps) {
  const stage = getStageById(stageId);
  const isLocked =
    student.isCompleted || student.completedStages.includes(stageId);

  const [draftAnswers, setDraftAnswers] = useState<AnswerMap>(() => ({
    ...student.answers,
  }));
  const [selectedLesson, setSelectedLesson] = useState<string>('all');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string>('');
  const [saveError, setSaveError] = useState<string>('');

  useEffect(() => {
    setDraftAnswers({ ...student.answers });
  }, [student.id, stageId, student.answers]);

  const filteredQuestions = useMemo(() => {
    if (selectedLesson === 'all') return stage.questions;
    return stage.questions.filter((q) => q.lesson === selectedLesson);
  }, [stage.questions, selectedLesson]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filteredQuestions.length - 1));
  const currentQuestion = filteredQuestions[safeIndex];

  const liveStageStats = useMemo(
    () => calculateStageScore(stageId, draftAnswers),
    [stageId, draftAnswers],
  );

  const selectedOption = currentQuestion ? draftAnswers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = selectedOption !== undefined;
  const isCurrentCorrect =
    hasAnsweredCurrent && currentQuestion && selectedOption === currentQuestion.correctIndex;

  const hasUnsavedChanges = useMemo(() => {
    return stage.questions.some(
      (q) => draftAnswers[q.id] !== student.answers[q.id],
    );
  }, [stage.questions, draftAnswers, student.answers]);

  const handleSelectOption = (optionIndex: number) => {
    if (isLocked || !currentQuestion) return;
    // Lock each answered question immediately so answers feel crisp like a game
    if (draftAnswers[currentQuestion.id] !== undefined) return;
    setSaveMessage('');
    setSaveError('');
    setDraftAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmSubmitOpen || !currentQuestion) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (!isLocked && draftAnswers[currentQuestion.id] === undefined) {
        const keyNum = Number(e.key);
        if (keyNum >= 1 && keyNum <= currentQuestion.options.length) {
          handleSelectOption(keyNum - 1);
          return;
        }
      }
      if (e.key === 'Enter' && safeIndex < filteredQuestions.length - 1) {
        setCurrentIndex((prev) => Math.min(prev + 1, filteredQuestions.length - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSaveDraft = async () => {
    if (isLocked) {
      onBackToJourney();
      return;
    }
    setSaveError('');
    setSaveMessage('');
    try {
      await onSaveProgress(draftAnswers, false);
      setSaveMessage('تم حفظ تقدمك وإرساله بنجاح.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'تعذر حفظ التقدم حالياً.',
      );
    }
  };

  const handleCompleteStage = async () => {
    setSaveError('');
    setSaveMessage('');
    try {
      await onSaveProgress(draftAnswers, true);
      setConfirmSubmitOpen(false);
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#0F5C52', '#C59B27', '#0284C7'],
      });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'تعذر اعتماد المرحلة حالياً.',
      );
    }
  };

  const handleChangeLesson = (lesson: string) => {
    setSelectedLesson(lesson);
    setCurrentIndex(0);
  };

  const progressPercent = Math.round(
    (liveStageStats.answeredCount / stage.questions.length) * 100,
  );

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Stage Top Summary Bar */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <button
              type="button"
              onClick={onBackToJourney}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F5C52] mb-1.5 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              العودة لخريطة المراحل
            </button>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {stage.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="text-left">
              <p className="text-xs text-slate-500">نقاط المرحلة</p>
              <p className="font-extrabold text-[#C59B27] tabular-nums">
                {liveStageStats.points} / {liveStageStats.maxPoints}
              </p>
            </div>
            <div className="text-left">
              <p className="text-xs text-slate-500">المجاب عنها</p>
              <p className="font-extrabold text-slate-900 tabular-nums">
                {liveStageStats.answeredCount} / {liveStageStats.total}
              </p>
            </div>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-4">
          <div
            className="h-full bg-[#0F5C52] transition-all duration-300"
            style={{ width: `${Math.min(100, progressPercent)}%` }}
          />
        </div>

        {/* Lesson Filter Segmented Bar */}
        {stage.lessons.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            <button
              type="button"
              onClick={() => handleChangeLesson('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedLesson === 'all'
                  ? 'bg-[#0F5C52] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              جميع الأسئلة ({stage.questions.length})
            </button>
            {stage.lessons.map((lesson, idx) => {
              const count = stage.questions.filter((q) => q.lesson === lesson).length;
              const shortLabel = lesson.split(':')[0] || `الدرس ${idx + 1}`;
              return (
                <button
                  key={lesson}
                  type="button"
                  onClick={() => handleChangeLesson(lesson)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedLesson === lesson
                      ? 'bg-[#0F5C52] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {shortLabel} ({count})
                </button>
              );
            })}
          </div>
        )}

        {isLocked && (
          <div className="mt-4 p-3 rounded-xl bg-[#EEF6F5] border border-[#0F5C52]/20 flex items-center gap-2 text-xs font-semibold text-[#0F5C52]">
            <Lock className="w-4 h-4 shrink-0" />
            هذه المرحلة مكتملة ومقفلة للقراءة فقط — لا يمكن تعديل الإجابات بعد اعتمادها.
          </div>
        )}
      </section>

      {/* Active Question Card */}
      {currentQuestion && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-4 border-b border-slate-100">
            <div className="text-xs sm:text-sm text-slate-500">
              <span>{currentQuestion.lesson}</span>
              <span className="mx-2">·</span>
              <span className="font-semibold text-slate-800 tabular-nums">
                سؤال {currentQuestion.number}
              </span>
              <span className="mx-2">·</span>
              <span className="text-[#8B6A12] font-semibold tabular-nums">
                {POINTS_PER_QUESTION} نقاط
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowGrid((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              {showGrid ? 'إخفاء أرقام الأسئلة' : 'الانتقال لسؤال محدد'}
            </button>
          </div>

          {showGrid && (
            <div className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200 max-h-56 overflow-y-auto">
              <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 gap-1.5">
                {filteredQuestions.map((q, idx) => {
                  const ans = draftAnswers[q.id];
                  const answered = ans !== undefined;
                  const correct = answered && ans === q.correctIndex;
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowGrid(false);
                      }}
                      className={`h-8 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white'
                          : answered
                          ? correct
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {q.number}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-relaxed mb-6">
            {currentQuestion.text}
          </h2>

          {/* Options */}
          <div className="space-y-3">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === currentQuestion.correctIndex;
              let optionClass =
                'bg-white border-slate-200 text-slate-800 hover:border-[#0F5C52]/50 hover:bg-[#EEF6F5]/40';

              if (hasAnsweredCurrent) {
                if (isCorrectOption) {
                  optionClass =
                    'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                } else if (isSelected && !isCorrectOption) {
                  optionClass =
                    'bg-rose-50 border-rose-500 text-rose-950 font-semibold';
                } else {
                  optionClass = 'bg-slate-50 border-slate-200 text-slate-500';
                }
              }

              const disabled = isLocked || hasAnsweredCurrent;

              return (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full min-h-[54px] px-4 py-3 rounded-xl border text-right flex items-center justify-between gap-3 transition-colors ${
                    disabled ? 'cursor-default' : 'cursor-pointer'
                  } ${optionClass}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${
                        hasAnsweredCurrent && isCorrectOption
                          ? 'bg-emerald-600 text-white'
                          : hasAnsweredCurrent && isSelected && !isCorrectOption
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {OPTION_LETTERS[idx] ?? idx + 1}
                    </span>
                    <span className="text-sm sm:text-base leading-snug break-words" dir="auto">
                      {opt}
                    </span>
                  </div>

                  {hasAnsweredCurrent && isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      الصواب
                    </span>
                  )}
                  {hasAnsweredCurrent && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 whitespace-nowrap shrink-0">
                      <XCircle className="w-4 h-4" />
                      اختيارك
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Feedback Banner */}
          {hasAnsweredCurrent && (
            <div
              className={`mt-5 p-4 rounded-xl border text-sm font-medium flex items-center gap-2.5 ${
                isCurrentCorrect
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {isCurrentCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    إجابة صحيحة! أحسنتِ، حصلتِ على +{POINTS_PER_QUESTION} نقاط.
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>
                    إجابة غير صحيحة. الإجابة الصحيحة هي:{' '}
                    <strong>{currentQuestion.options[currentQuestion.correctIndex]}</strong>
                  </span>
                </>
              )}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-7 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
              >
                <ArrowRight className="w-4 h-4" />
                السابق
              </button>
              <button
                type="button"
                disabled={safeIndex >= filteredQuestions.length - 1}
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(filteredQuestions.length - 1, prev + 1),
                  )
                }
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
              >
                التالي
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            <span className="text-xs text-slate-500 tabular-nums">
              عرض {safeIndex + 1} من {filteredQuestions.length}
            </span>
          </div>
        </section>
      )}

      {/* Stage Save & Submit Bar */}
      {!isLocked && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-slate-600">
            {saveError ? (
              <span className="text-rose-700 font-semibold">{saveError}</span>
            ) : saveMessage ? (
              <span className="text-emerald-700 font-semibold">{saveMessage}</span>
            ) : hasUnsavedChanges ? (
              <span>لديك إجابات جديدة غير محفوظة بعد — اضغطي حفظ لإرسالها للمعلمة.</span>
            ) : (
              <span>يمكنك حفظ تقدمك في أي وقت، أو اعتماد وإقفال المرحلة عند الانتهاء.</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              حفظ التقدم
            </button>

            <button
              type="button"
              disabled={busy || liveStageStats.answeredCount === 0}
              onClick={() => setConfirmSubmitOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F5C52] text-white text-sm font-bold hover:bg-[#0A423B] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              اعتماد وإقفال المرحلة
            </button>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmSubmitOpen}
        title="تأكيد اعتماد وإقفال المرحلة"
        description={`أجبتِ على ${liveStageStats.answeredCount} من أصل ${stage.questions.length} سؤالاً في هذه المرحلة، وحصلتِ على ${liveStageStats.points} نقطة. بعد الاعتماد ستُقفل إجابات هذه المرحلة ولن يمكن تعديلها.`}
        confirmLabel="اعتماد وإقفال المرحلة"
        variant="primary"
        busy={busy}
        onConfirm={handleCompleteStage}
        onCancel={() => setConfirmSubmitOpen(false)}
      />
    </main>
  );
}
