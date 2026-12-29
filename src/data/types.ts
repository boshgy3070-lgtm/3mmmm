export type ClassRoom = '3م / أ' | '3م / ب' | '3م / ج';

export const CLASS_ROOMS: ClassRoom[] = ['3م / أ', '3م / ب', '3م / ج'];

export const TEACHER_NAME = 'أسماء قيسي';
export const SCHOOL_NAME = 'متوسطة ديحمة';
export const SUBJECT_NAME = 'المهارات الرقمية';
export const GRADE_NAME = 'الصف الثالث المتوسط — الفصل الدراسي الأول';
export const POINTS_PER_QUESTION = 10;

export type StageId = 'unit1' | 'unit2' | 'unit3' | 'unit4';

export interface QuestionItem {
  id: string;
  stageId: StageId;
  number: number;
  lesson: string;
  type: 'tf' | 'mcq';
  text: string;
  options: string[];
  correctIndex: number;
  points: number;
  codeSnippet?: string;
}

export interface StageDefinition {
  id: StageId;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  image: string;
  accentBg: string;
  lessons: string[];
  questions: QuestionItem[];
  totalPoints: number;
}

export type AnswerMap = Record<string, number>;

export interface StudentRecord {
  id: string;
  ownerUid: string;
  studentName: string;
  normalizedName: string;
  classRoom: ClassRoom;
  answers: AnswerMap;
  completedStages: StageId[];
  isCompleted: boolean;
  status: 'in_progress' | 'completed';
  totalPoints: number;
  maxPoints: number;
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  accuracy: number;
  createdAtMs: number;
  updatedAtMs: number;
  completedAtMs: number | null;
}

export interface LeaderboardEntry {
  id: string;
  studentName: string;
  classRoom: ClassRoom;
  totalPoints: number;
  maxPoints: number;
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  completedStagesCount: number;
  isCompleted: boolean;
  accuracy: number;
  updatedAtMs: number;
}
