import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  calculateScore,
  MAX_TOTAL_POINTS,
  normalizeArabicName,
  TOTAL_QUESTIONS_COUNT,
} from '../data/questionBank';
import {
  AnswerMap,
  ClassRoom,
  LeaderboardEntry,
  StageId,
  StudentRecord,
} from '../data/types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const STUDENTS_COL = 'students';
const LEADERBOARD_COL = 'leaderboard';
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeStudentName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 80);
}

function generateStudentId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  const id = `stu_${ts}_${rand}`;
  return VALID_ID_REGEX.test(id) ? id : `stu_${ts}`;
}

export function buildStudentFromSnapshot(id: string, data: Record<string, unknown>): StudentRecord {
  const completedStages = Array.isArray(data.completedStages)
    ? (data.completedStages.filter((s): s is StageId =>
        ['unit1', 'unit2', 'unit3', 'unit4'].includes(String(s)),
      ) as StageId[])
    : [];
  const status = data.status === 'completed' ? 'completed' : 'in_progress';
  return {
    id,
    ownerUid: String(data.ownerUid ?? ''),
    studentName: String(data.studentName ?? ''),
    normalizedName: String(data.normalizedName ?? ''),
    classRoom: (data.classRoom as ClassRoom) ?? '3م / أ',
    answers: (data.answers as AnswerMap) ?? {},
    completedStages,
    isCompleted: Boolean(data.isCompleted) || status === 'completed',
    status,
    totalPoints: Number(data.totalPoints ?? 0),
    maxPoints: Number(data.maxPoints ?? MAX_TOTAL_POINTS),
    correctCount: Number(data.correctCount ?? 0),
    answeredCount: Number(data.answeredCount ?? 0),
    totalQuestions: Number(data.totalQuestions ?? TOTAL_QUESTIONS_COUNT),
    accuracy: Number(data.accuracy ?? 0),
    createdAtMs: Number(data.createdAtMs ?? Date.now()),
    updatedAtMs: Number(data.updatedAtMs ?? Date.now()),
    completedAtMs: typeof data.completedAtMs === 'number' ? data.completedAtMs : null,
  };
}

export function buildLeaderboardFromSnapshot(
  id: string,
  data: Record<string, unknown>,
): LeaderboardEntry {
  return {
    id,
    studentName: String(data.studentName ?? ''),
    classRoom: (data.classRoom as ClassRoom) ?? '3م / أ',
    totalPoints: Number(data.totalPoints ?? 0),
    maxPoints: Number(data.maxPoints ?? MAX_TOTAL_POINTS),
    correctCount: Number(data.correctCount ?? 0),
    answeredCount: Number(data.answeredCount ?? 0),
    totalQuestions: Number(data.totalQuestions ?? TOTAL_QUESTIONS_COUNT),
    completedStagesCount: Number(data.completedStagesCount ?? 0),
    isCompleted: Boolean(data.isCompleted),
    accuracy: Number(data.accuracy ?? 0),
    updatedAtMs: Number(data.updatedAtMs ?? Date.now()),
  };
}

export async function createStudentSession(
  rawName: string,
  classRoom: ClassRoom,
): Promise<StudentRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('يجب تسجيل الدخول بحساب Google لبدء الرحلة وحفظ النتيجة.');
  }

  const studentName = sanitizeStudentName(rawName);
  if (studentName.length < 2) {
    throw new Error('يرجى كتابة اسم الطالبة أو المجموعة (حرفان على الأقل).');
  }

  const normalizedName = normalizeArabicName(studentName);
  const id = generateStudentId();
  const nowMs = Date.now();

  const studentPayload = {
    id,
    ownerUid: uid,
    studentName,
    normalizedName,
    classRoom,
    answers: {} as AnswerMap,
    completedStages: [] as StageId[],
    isCompleted: false,
    status: 'in_progress' as const,
    totalPoints: 0,
    maxPoints: MAX_TOTAL_POINTS,
    correctCount: 0,
    answeredCount: 0,
    totalQuestions: TOTAL_QUESTIONS_COUNT,
    accuracy: 0,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
    completedAtMs: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const leaderboardPayload = {
    id,
    studentName,
    classRoom,
    totalPoints: 0,
    maxPoints: MAX_TOTAL_POINTS,
    correctCount: 0,
    answeredCount: 0,
    totalQuestions: TOTAL_QUESTIONS_COUNT,
    completedStagesCount: 0,
    isCompleted: false,
    accuracy: 0,
    updatedAtMs: nowMs,
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, STUDENTS_COL, id), studentPayload);
    batch.set(doc(db, LEADERBOARD_COL, id), leaderboardPayload);
    await batch.commit();

    return {
      ...studentPayload,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
      completedAtMs: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STUDENTS_COL}/${id}`);
  }
}

export async function saveStudentProgress(
  record: StudentRecord,
  answers: AnswerMap,
  completedStages: StageId[],
  markJourneyCompleted: boolean,
): Promise<StudentRecord> {
  if (record.isCompleted || record.status === 'completed') {
    throw new Error('تم إكمال الرحلة وإقفال الإجابات نهائياً ولا يمكن التعديل عليها.');
  }

  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('يرجى تسجيل الدخول بحساب Google لحفظ التقدم.');
  }

  const uniqueCompletedStages = Array.from(new Set(completedStages)).slice(0, 4) as StageId[];
  const isCompleted = markJourneyCompleted || uniqueCompletedStages.length >= 4;
  const status: 'in_progress' | 'completed' = isCompleted ? 'completed' : 'in_progress';
  const score = calculateScore(answers);
  const nowMs = Date.now();
  const completedAtMs = isCompleted ? nowMs : null;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, STUDENTS_COL, record.id), {
      answers,
      completedStages: uniqueCompletedStages,
      isCompleted,
      status,
      totalPoints: score.totalPoints,
      correctCount: score.correctCount,
      answeredCount: score.answeredCount,
      accuracy: score.accuracy,
      completedAtMs,
      updatedAtMs: nowMs,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, LEADERBOARD_COL, record.id), {
      totalPoints: score.totalPoints,
      correctCount: score.correctCount,
      answeredCount: score.answeredCount,
      completedStagesCount: uniqueCompletedStages.length,
      isCompleted,
      accuracy: score.accuracy,
      updatedAtMs: nowMs,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      ...record,
      answers,
      completedStages: uniqueCompletedStages,
      isCompleted,
      status,
      totalPoints: score.totalPoints,
      correctCount: score.correctCount,
      answeredCount: score.answeredCount,
      accuracy: score.accuracy,
      completedAtMs,
      updatedAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STUDENTS_COL}/${record.id}`);
  }
}

export async function loadMyStudents(uid: string): Promise<StudentRecord[]> {
  try {
    const q = query(
      collection(db, STUDENTS_COL),
      where('ownerUid', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => buildStudentFromSnapshot(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STUDENTS_COL);
  }
}

export function subscribeLeaderboard(
  classRoom: ClassRoom | 'all',
  onData: (entries: LeaderboardEntry[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const baseCol = collection(db, LEADERBOARD_COL);
  const q =
    classRoom === 'all'
      ? query(baseCol, limit(150))
      : query(baseCol, where('classRoom', '==', classRoom), limit(150));

  return onSnapshot(
    q,
    (snapshot) => {
      const entries = snapshot.docs
        .map((d) => buildLeaderboardFromSnapshot(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
          if (b.completedStagesCount !== a.completedStagesCount) {
            return b.completedStagesCount - a.completedStagesCount;
          }
          if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
          return a.updatedAtMs - b.updatedAtMs;
        });
      onData(entries);
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      } else {
        handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COL);
      }
    },
  );
}

export function subscribeTeacherStudents(
  classRoom: ClassRoom | 'all',
  onData: (students: StudentRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const baseCol = collection(db, STUDENTS_COL);
  const q =
    classRoom === 'all'
      ? query(baseCol, limit(200))
      : query(baseCol, where('classRoom', '==', classRoom), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const students = snapshot.docs
        .map((d) => buildStudentFromSnapshot(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
          if (b.completedStages.length !== a.completedStages.length) {
            return b.completedStages.length - a.completedStages.length;
          }
          return b.updatedAtMs - a.updatedAtMs;
        });
      onData(students);
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      } else {
        handleFirestoreError(error, OperationType.LIST, STUDENTS_COL);
      }
    },
  );
}

export async function teacherTransferStudentClass(
  studentId: string,
  newClassRoom: ClassRoom,
): Promise<void> {
  const nowMs = Date.now();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, STUDENTS_COL, studentId), {
      classRoom: newClassRoom,
      updatedAtMs: nowMs,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, LEADERBOARD_COL, studentId), {
      classRoom: newClassRoom,
      updatedAtMs: nowMs,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STUDENTS_COL}/${studentId}`);
  }
}

export async function teacherDeleteStudent(studentId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, STUDENTS_COL, studentId));
    batch.delete(doc(db, LEADERBOARD_COL, studentId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${STUDENTS_COL}/${studentId}`);
  }
}

export async function teacherDeleteStudentsBulk(studentIds: string[]): Promise<void> {
  if (studentIds.length === 0) return;
  try {
    // Firestore batch supports up to 500 writes (2 docs per student => max 200 students per batch)
    const chunks: string[][] = [];
    for (let i = 0; i < studentIds.length; i += 200) {
      chunks.push(studentIds.slice(i, i + 200));
    }
    for (const chunk of chunks) {
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, STUDENTS_COL, id));
        batch.delete(doc(db, LEADERBOARD_COL, id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, STUDENTS_COL);
  }
}

export interface DuplicateGroup {
  key: string;
  displayName: string;
  records: StudentRecord[];
  keeperId: string;
  duplicateIds: string[];
}

export function findDuplicateGroups(students: StudentRecord[]): DuplicateGroup[] {
  const byName = new Map<string, StudentRecord[]>();
  for (const student of students) {
    const key = student.normalizedName || normalizeArabicName(student.studentName);
    const list = byName.get(key) ?? [];
    list.push(student);
    byName.set(key, list);
  }

  const groups: DuplicateGroup[] = [];
  for (const [key, list] of byName.entries()) {
    if (list.length < 2) continue;
    // Keep highest points, then most completed stages, then latest update
    const sorted = [...list].sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.completedStages.length !== a.completedStages.length) {
        return b.completedStages.length - a.completedStages.length;
      }
      if (b.answeredCount !== a.answeredCount) return b.answeredCount - a.answeredCount;
      return b.updatedAtMs - a.updatedAtMs;
    });
    const keeper = sorted[0];
    groups.push({
      key,
      displayName: keeper.studentName,
      records: sorted,
      keeperId: keeper.id,
      duplicateIds: sorted.slice(1).map((s) => s.id),
    });
  }

  return groups;
}
