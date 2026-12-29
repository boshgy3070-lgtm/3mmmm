import { ArrowRight, Printer } from 'lucide-react';
import {
  CERTIFICATE_EMBLEM,
  MAX_TOTAL_POINTS,
  TOTAL_QUESTIONS_COUNT,
} from '../data/questionBank';
import {
  GRADE_NAME,
  SCHOOL_NAME,
  StudentRecord,
  SUBJECT_NAME,
  TEACHER_NAME,
} from '../data/types';

interface CertificateViewProps {
  student: StudentRecord;
  onBack: () => void;
}

export function CertificateView({ student, onBack }: CertificateViewProps) {
  const percentage = Math.round((student.totalPoints / MAX_TOTAL_POINTS) * 100);
  const completedDate = new Date(
    student.completedAtMs ?? student.updatedAtMs ?? Date.now(),
  );
  const formattedArabicDate = completedDate.toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const performanceTitle =
    percentage >= 90
      ? 'بتقدير ممتاز وتفوق باهر'
      : percentage >= 80
      ? 'بتقدير جيد جداً وأداء متميز'
      : percentage >= 70
      ? 'بتقدير جيد ومشاركة فاعلة'
      : 'لإتمامها الرحلة التعليمية بنجاح';

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Screen-only actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-[#0F5C52] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى الرحلة
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F5C52] text-white text-sm font-bold hover:bg-[#0A423B] transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          طباعة الشهادة
        </button>
      </div>

      {/* Printable Certificate Canvas */}
      <div className="print-only-certificate">
        <div className="certificate-paper rounded-2xl border-2 border-[#0F5C52] p-3 sm:p-5 shadow-lg">
          <div className="border-[3px] border-double border-[#C59B27] rounded-xl px-6 py-8 sm:px-12 sm:py-12 relative">
            {/* Corner ornaments */}
            <div className="w-6 h-6 border-t-2 border-r-2 border-[#0F5C52] absolute top-3 right-3" />
            <div className="w-6 h-6 border-t-2 border-l-2 border-[#0F5C52] absolute top-3 left-3" />
            <div className="w-6 h-6 border-b-2 border-r-2 border-[#0F5C52] absolute bottom-3 right-3" />
            <div className="w-6 h-6 border-b-2 border-l-2 border-[#0F5C52] absolute bottom-3 left-3" />

            {/* Header */}
            <div className="flex flex-col items-center text-center">
              <div className="w-24 h-24 sm:w-28 sm:h-28 mb-4 rounded-full overflow-hidden bg-white p-1 border border-[#C59B27]/40">
                <img
                  src={CERTIFICATE_EMBLEM}
                  alt="شعار التميز والإنجاز"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>

              <p className="text-xs sm:text-sm font-bold text-[#0F5C52] tracking-wide mb-1">
                المملكة العربية السعودية · وزارة التعليم · {SCHOOL_NAME}
              </p>

              <h1
                className="text-4xl sm:text-5xl font-bold text-[#0F5C52] my-2"
                style={{ fontFamily: '"Amiri", Georgia, serif' }}
              >
                شهادة شكر وإنجاز
              </h1>

              <div className="w-40 h-0.5 bg-[#C59B27] my-3" />

              <p
                className="text-lg sm:text-xl text-slate-700 mt-3"
                style={{ fontFamily: '"Amiri", Georgia, serif' }}
              >
                تسرّ معلمة مادة {SUBJECT_NAME} ب{SCHOOL_NAME} أن تمنح هذه الشهادة للطالبة / المجموعة:
              </p>

              <p
                className="text-3xl sm:text-4xl font-bold text-slate-900 border-b-2 border-[#C59B27]/70 pb-2 px-8 mt-4 mb-3 min-w-[260px]"
                style={{ fontFamily: '"Amiri", Georgia, serif' }}
              >
                {student.studentName}
              </p>

              <p className="text-sm sm:text-base font-bold text-[#0F5C52] mb-5">
                بالصف: {student.classRoom} · {GRADE_NAME}
              </p>

              <p
                className="text-base sm:text-lg text-slate-700 max-w-2xl leading-relaxed mb-7"
                style={{ fontFamily: '"Amiri", Georgia, serif' }}
              >
                وذلك لاجتيازها رحلة المهارات الرقمية التفاعلية عبر المراحل الأربع
                (الأمن السيبراني، قواعد البيانات، التجارة الإلكترونية، البرمجة مع بايثون)
                {' '}
                {performanceTitle}.
              </p>

              {/* Achievement summary strip */}
              <div className="grid grid-cols-3 gap-4 sm:gap-8 w-full max-w-xl py-4 px-5 rounded-xl bg-white/80 border border-[#C59B27]/35 mb-8">
                <div>
                  <p className="text-xs text-slate-500 mb-0.5">النقاط المكتسبة</p>
                  <p className="text-lg sm:text-xl font-extrabold text-[#C59B27] tabular-nums">
                    {student.totalPoints.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="border-x border-slate-200 px-2">
                  <p className="text-xs text-slate-500 mb-0.5">الإجابات الصحيحة</p>
                  <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
                    {student.correctCount} / {TOTAL_QUESTIONS_COUNT}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-0.5">نسبة الإتقان</p>
                  <p className="text-lg sm:text-xl font-extrabold text-[#0F5C52] tabular-nums">
                    {percentage}%
                  </p>
                </div>
              </div>

              {/* Signatures */}
              <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-200/80 text-sm">
                <div className="text-center">
                  <p className="text-xs text-slate-500 mb-1">تاريخ الإصدار</p>
                  <p className="font-bold text-slate-800">{formattedArabicDate}</p>
                </div>
                <div className="hidden sm:flex flex-col items-center justify-center">
                  <p className="text-xs text-[#0F5C52] font-bold">
                    {SCHOOL_NAME}
                  </p>
                  <p className="text-xs text-slate-500">قسم المهارات الرقمية</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500 mb-1">معلمة المادة</p>
                  <p
                    className="text-xl font-bold text-[#0F5C52]"
                    style={{ fontFamily: '"Amiri", Georgia, serif' }}
                  >
                    أ. {TEACHER_NAME}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
