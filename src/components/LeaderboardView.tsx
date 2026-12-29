import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Trophy, ArrowRight } from 'lucide-react';
import { MAX_TOTAL_POINTS, STAGES } from '../data/questionBank';
import {
  CLASS_ROOMS,
  ClassRoom,
  LeaderboardEntry,
  SCHOOL_NAME,
  TEACHER_NAME,
} from '../data/types';
import { subscribeLeaderboard } from '../lib/firestoreService';

interface LeaderboardViewProps {
  initialClass?: ClassRoom | 'all';
  embedded?: boolean;
  onBack?: () => void;
}

export function LeaderboardView({
  initialClass = 'all',
  embedded = false,
  onBack,
}: LeaderboardViewProps) {
  const [selectedClass, setSelectedClass] = useState<ClassRoom | 'all'>(initialClass);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedClass(initialClass);
  }, [initialClass]);

  useEffect(() => {
    setLoading(true);
    setError('');
    const unsub = subscribeLeaderboard(
      selectedClass,
      (data) => {
        setEntries(data);
        setLoading(false);
      },
      (err) => {
        console.error('Leaderboard subscription error:', err);
        setError('تعذر تحميل لوحة الصدارة حالياً.');
        setLoading(false);
      },
    );
    return unsub;
  }, [selectedClass]);

  const topThree = entries.slice(0, 3);

  const content = (
    <div className="space-y-6">
      {!embedded && (
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F5C52] mb-2 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                العودة
              </button>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              لوحة الصدارة
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {SCHOOL_NAME} · إعداد أ. {TEACHER_NAME} · الترتيب حسب النقاط المكتسبة وعدد المراحل والإجابات الصحيحة
            </p>
          </div>
        </section>
      )}

      {/* Class Filter Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setSelectedClass('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              selectedClass === 'all'
                ? 'bg-white text-[#0F5C52] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            جميع الفصول
          </button>
          {CLASS_ROOMS.map((room) => (
            <button
              key={room}
              type="button"
              onClick={() => setSelectedClass(room)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedClass === room
                  ? 'bg-white text-[#0F5C52] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {room}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          إجمالي المشاركات: {entries.length}
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          جاري تحديث ترتيب المتفوقات...
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Trophy className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-800 mb-1">
            لا توجد مشاركات بعد في هذا الفصل
          </p>
          <p className="text-sm text-slate-500">
            ستظهر أسماء الطالبات والمجموعات هنا تلقائياً فور بدء الرحلة.
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((item, idx) => {
              const rankLabel =
                idx === 0 ? 'المركز الأول' : idx === 1 ? 'المركز الثاني' : 'المركز الثالث';
              const accentClass =
                idx === 0
                  ? 'bg-[#FDF8E8] border-[#C59B27]/50'
                  : idx === 1
                  ? 'bg-slate-50 border-slate-300'
                  : 'bg-[#FBF4EE] border-amber-700/25';
              const numColor =
                idx === 0
                  ? 'text-[#A67F14]'
                  : idx === 1
                  ? 'text-slate-600'
                  : 'text-amber-800';

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between ${accentClass}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <p className={`text-xs font-bold ${numColor} mb-1`}>
                        {rankLabel}
                      </p>
                      <h2 className="text-lg font-extrabold text-slate-900 break-words">
                        {item.studentName}
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">{item.classRoom}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center shrink-0 ${numColor}`}>
                      {idx === 0 ? <Trophy className="w-5 h-5" /> : <Award className="w-5 h-5" />}
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-2 pt-3 border-t border-black/5">
                    <div>
                      <p className="text-xs text-slate-500">النقاط</p>
                      <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                        {item.totalPoints.toLocaleString('en-US')}
                      </p>
                    </div>
                    <div className="text-left text-xs text-slate-600 tabular-nums">
                      <p>{item.correctCount} إجابة صحيحة</p>
                      <p>{item.completedStagesCount}/{STAGES.length} مراحل</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full Ranking Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-3.5 px-4 whitespace-nowrap">الترتيب</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الطالبة / المجموعة</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الفصل</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">المراحل</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الإجابات الصحيحة</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">النقاط</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {entries.map((entry, idx) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-extrabold text-slate-700 tabular-nums whitespace-nowrap">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 min-w-[160px]">
                        {entry.studentName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {entry.classRoom}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        {entry.completedStagesCount} / {STAGES.length}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        {entry.correctCount} / {entry.totalQuestions}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-[#0F5C52] tabular-nums whitespace-nowrap">
                        {entry.totalPoints.toLocaleString('en-US')}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          / {MAX_TOTAL_POINTS.toLocaleString('en-US')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                        {entry.isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-[#0F5C52]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            مكتملة
                          </span>
                        ) : (
                          <span className="text-slate-500">جارية</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {content}
    </main>
  );
}
