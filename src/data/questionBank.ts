import {
  AnswerMap,
  POINTS_PER_QUESTION,
  QuestionItem,
  StageDefinition,
  StageId,
} from './types';
import { UNIT1_QUESTIONS } from './unit1Cybersecurity';
import { UNIT2_QUESTIONS } from './unit2Databases';
import { UNIT3_QUESTIONS } from './unit3Ecommerce';
import { UNIT4_QUESTIONS_A } from './unit4PythonA';
import { UNIT4_QUESTIONS_B } from './unit4PythonB';

export const HERO_IMAGE = '/src/assets/images/hero_digital_quest_1798526400193.jpg';
export const CERTIFICATE_EMBLEM = '/src/assets/images/certificate_emblem_1798526401677.jpg';

const UNIT4_QUESTIONS = [...UNIT4_QUESTIONS_A, ...UNIT4_QUESTIONS_B];

const uniqueLessons = (questions: QuestionItem[]) =>
  Array.from(new Set(questions.map((q) => q.lesson)));

export const STAGES: StageDefinition[] = [
  {
    id: 'unit1',
    order: 1,
    title: 'الوحدة الأولى: الأمن السيبراني',
    shortTitle: 'الأمن السيبراني',
    description: 'مثلث الحماية، الجرائم الإلكترونية، وحماية جهاز الحاسب الشخصي والتصفح الآمن.',
    image: '/src/assets/images/stage_cybersecurity_1798526401594.jpg',
    accentBg: 'bg-[#EEF6F5]',
    lessons: uniqueLessons(UNIT1_QUESTIONS),
    questions: UNIT1_QUESTIONS,
    totalPoints: UNIT1_QUESTIONS.length * POINTS_PER_QUESTION,
  },
  {
    id: 'unit2',
    order: 2,
    title: 'الوحدة الثانية: قواعد البيانات',
    shortTitle: 'قواعد البيانات',
    description: 'بناء قواعد البيانات، الجداول والعلاقات، الاستعلامات، وإعداد التقارير في أكسس.',
    image: '/src/assets/images/stage_databases_1798526401340.jpg',
    accentBg: 'bg-[#EEF4F8]',
    lessons: uniqueLessons(UNIT2_QUESTIONS),
    questions: UNIT2_QUESTIONS,
    totalPoints: UNIT2_QUESTIONS.length * POINTS_PER_QUESTION,
  },
  {
    id: 'unit3',
    order: 3,
    title: 'الوحدة الثالثة: التجارة الإلكترونية',
    shortTitle: 'التجارة الإلكترونية',
    description: 'نماذج التجارة والأسواق الإلكترونية، وسائل الدفع الآمن، وإشارات الثقة.',
    image: '/src/assets/images/stage_ecommerce_1798526402885.jpg',
    accentBg: 'bg-[#F5F6F2]',
    lessons: uniqueLessons(UNIT3_QUESTIONS),
    questions: UNIT3_QUESTIONS,
    totalPoints: UNIT3_QUESTIONS.length * POINTS_PER_QUESTION,
  },
  {
    id: 'unit4',
    order: 4,
    title: 'الوحدة الرابعة: البرمجة مع بايثون',
    shortTitle: 'البرمجة مع بايثون',
    description: 'القوائم والصفوف، المكتبات والواجهات الرسومية، القواميس، القوائم المتداخلة، والملفات.',
    image: '/src/assets/images/stage_python_1798526404635.jpg',
    accentBg: 'bg-[#F1F5F8]',
    lessons: uniqueLessons(UNIT4_QUESTIONS),
    questions: UNIT4_QUESTIONS,
    totalPoints: UNIT4_QUESTIONS.length * POINTS_PER_QUESTION,
  },
];

export const ALL_QUESTIONS: QuestionItem[] = STAGES.flatMap((stage) => stage.questions);

export const QUESTION_BY_ID: Record<string, QuestionItem> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q]),
);

export const TOTAL_QUESTIONS_COUNT = ALL_QUESTIONS.length;
export const MAX_TOTAL_POINTS = TOTAL_QUESTIONS_COUNT * POINTS_PER_QUESTION;

export function getStageById(stageId: StageId): StageDefinition {
  return STAGES.find((stage) => stage.id === stageId) ?? STAGES[0];
}

export function calculateScore(answers: AnswerMap) {
  let correctCount = 0;
  let answeredCount = 0;
  let totalPoints = 0;

  for (const question of ALL_QUESTIONS) {
    const selected = answers[question.id];
    if (selected === undefined || selected === null) continue;
    answeredCount += 1;
    if (selected === question.correctIndex) {
      correctCount += 1;
      totalPoints += question.points;
    }
  }

  const accuracy = answeredCount > 0 ? Math.round((correctCount / TOTAL_QUESTIONS_COUNT) * 100) : 0;
  const answeredAccuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return {
    correctCount,
    answeredCount,
    totalPoints,
    accuracy,
    answeredAccuracy,
  };
}

export function calculateStageScore(stageId: StageId, answers: AnswerMap) {
  const stage = getStageById(stageId);
  let correctCount = 0;
  let answeredCount = 0;
  let points = 0;

  for (const question of stage.questions) {
    const selected = answers[question.id];
    if (selected === undefined || selected === null) continue;
    answeredCount += 1;
    if (selected === question.correctIndex) {
      correctCount += 1;
      points += question.points;
    }
  }

  return {
    total: stage.questions.length,
    answeredCount,
    correctCount,
    points,
    maxPoints: stage.totalPoints,
    percentage: stage.questions.length > 0 ? Math.round((correctCount / stage.questions.length) * 100) : 0,
  };
}

export function normalizeArabicName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}
