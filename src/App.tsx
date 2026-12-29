import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import confetti from 'canvas-confetti';
import {
  AnswerMap,
  ClassRoom,
  SCHOOL_NAME,
  StageId,
  StudentRecord,
  SUBJECT_NAME,
  TEACHER_NAME,
} from './data/types';
import { auth, googleProvider, testFirestoreConnection } from './lib/firebase';
import {
  createStudentSession,
  loadMyStudents,
  saveStudentProgress,
} from './lib/firestoreService';
import { CertificateView } from './components/CertificateView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JourneyMapView } from './components/JourneyMapView';
import { LandingView } from './components/LandingView';
import { LeaderboardView } from './components/LeaderboardView';
import { AppView, Navbar } from './components/Navbar';
import { StageQuizView } from './components/StageQuizView';
import { TeacherDashboardView } from './components/TeacherDashboardView';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [view, setView] = useState<AppView>('landing');
  const [myStudents, setMyStudents] = useState<StudentRecord[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [activeStudent, setActiveStudent] = useState<StudentRecord | null>(null);
  const [activeStageId, setActiveStageId] = useState<StageId>('unit1');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setMyStudents([]);
      return;
    }
    let cancelled = false;
    setLoadingStudents(true);
    loadMyStudents(user.uid)
      .then((records) => {
        if (!cancelled) {
          setMyStudents(records);
          setActiveStudent((prev) => {
            if (!prev) return null;
            return records.find((r) => r.id === prev.id) ?? prev;
          });
        }
      })
      .catch((err) => {
        console.error('Failed to load my students:', err);
      })
      .finally(() => {
        if (!cancelled) setLoadingStudents(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (type: 'info' | 'error', text: string) => {
    setToast({ type, text });
  };

  const handleGoogleSignIn = async (): Promise<User> => {
    const result = await signInWithPopup(auth, googleProvider);
    setUser(result.user);
    return result.user;
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveStudent(null);
    setMyStudents([]);
    setView('landing');
  };

  const handleStartJourney = async (name: string, classRoom: ClassRoom) => {
    setBusy(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await handleGoogleSignIn();
      }
      if (!currentUser) {
        throw new Error('لم يكتمل تسجيل الدخول.');
      }
      const created = await createStudentSession(name, classRoom);
      setMyStudents((prev) => [created, ...prev]);
      setActiveStudent(created);
      setView('journey');
      showToast('info', `أهلاً بكِ يا ${created.studentName}! بدأت رحلتك التعليمية.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSelectExistingStudent = (student: StudentRecord) => {
    setActiveStudent(student);
    setView('journey');
  };

  const handleEnterStage = (stageId: StageId) => {
    setActiveStageId(stageId);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveStageProgress = async (
    nextAnswers: AnswerMap,
    completeStage: boolean,
  ) => {
    if (!activeStudent) return;
    setBusy(true);
    try {
      const nextCompletedStages = completeStage
        ? Array.from(new Set([...activeStudent.completedStages, activeStageId]))
        : activeStudent.completedStages;

      const updated = await saveStudentProgress(
        activeStudent,
        nextAnswers,
        nextCompletedStages,
        nextCompletedStages.length >= 4,
      );

      setActiveStudent(updated);
      setMyStudents((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );

      if (completeStage) {
        if (updated.isCompleted) {
          showToast(
            'info',
            'مبارك! أكملتِ جميع المراحل وأُقفلت إجاباتك نهائياً. يمكنك الآن طباعة شهادتك!',
          );
          setView('certificate');
        } else {
          showToast('info', 'تم اعتماد وإقفال المرحلة بنجاح وحفظ نقاطك.');
          setView('journey');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteWholeJourney = async () => {
    if (!activeStudent || activeStudent.isCompleted) return;
    setBusy(true);
    try {
      const updated = await saveStudentProgress(
        activeStudent,
        activeStudent.answers,
        activeStudent.completedStages,
        true,
      );
      setActiveStudent(updated);
      setMyStudents((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      confetti({
        particleCount: 110,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#0F5C52', '#C59B27', '#0284C7', '#10B981'],
      });
      setView('certificate');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'تعذر إكمال الرحلة حالياً.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleViewCertificate = (student: StudentRecord) => {
    setActiveStudent(student);
    setView('certificate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F4F7F9] text-slate-900 flex flex-col">
        <Navbar
          currentView={view}
          hasActiveStudent={Boolean(activeStudent)}
          canViewCertificate={Boolean(activeStudent?.isCompleted)}
          onNavigate={(nextView) => {
            setView(nextView);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 no-print px-4 max-w-md w-full">
            <div
              className={`rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg text-center ${
                toast.type === 'error'
                  ? 'bg-rose-600 border-rose-700 text-white'
                  : 'bg-[#0F5C52] border-[#0A423B] text-white'
              }`}
            >
              {toast.text}
            </div>
          </div>
        )}

        <div className="flex-1">
          {view === 'landing' && (
            <LandingView
              user={user}
              myStudents={myStudents}
              loadingStudents={loadingStudents}
              onStartJourney={handleStartJourney}
              onSelectExistingStudent={handleSelectExistingStudent}
              onViewCertificate={handleViewCertificate}
              onOpenLeaderboard={() => setView('leaderboard')}
              onOpenTeacherPortal={() => setView('teacher')}
              onSignInOnly={async () => {
                await handleGoogleSignIn();
              }}
            />
          )}

          {view === 'journey' && activeStudent && (
            <JourneyMapView
              student={activeStudent}
              busy={busy}
              onEnterStage={handleEnterStage}
              onCompleteWholeJourney={handleCompleteWholeJourney}
              onOpenCertificate={() => setView('certificate')}
              onOpenLeaderboard={() => setView('leaderboard')}
              onBackHome={() => setView('landing')}
            />
          )}

          {view === 'quiz' && activeStudent && (
            <StageQuizView
              student={activeStudent}
              stageId={activeStageId}
              busy={busy}
              onSaveProgress={handleSaveStageProgress}
              onBackToJourney={() => setView('journey')}
            />
          )}

          {view === 'leaderboard' && (
            <LeaderboardView
              onBack={() => setView(activeStudent ? 'journey' : 'landing')}
            />
          )}

          {view === 'certificate' && activeStudent && (
            <CertificateView
              student={activeStudent}
              onBack={() => setView('journey')}
            />
          )}

          {view === 'teacher' && (
            <TeacherDashboardView
              user={user}
              onSignIn={async () => {
                await handleGoogleSignIn();
              }}
              onSignOut={handleSignOut}
            />
          )}
        </div>

        <footer className="border-t border-slate-200 bg-white mt-12 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              {SCHOOL_NAME} · إعداد معلمة {SUBJECT_NAME}: أ. {TEACHER_NAME}
            </p>
            <p>
              جميع الحقوق محفوظة © {new Date().getFullYear()} · الصف الثالث المتوسط
            </p>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
