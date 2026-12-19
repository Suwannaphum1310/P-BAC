/**
 * Shared helpers for working with the college grade data.
 *
 * A student's GPA must always be derived from the real rows in `public.grades`.
 * A newly enrolled student has no grade rows yet, so the starting GPA is 0.00 —
 * it must never inherit the applicant's previous-school GPA (e.g. 3.00/4.00).
 *
 * Grading is numeric: staff enter a score (0–100 by default) and the grade
 * point is derived with the standard vocational scale below.
 */

export const DEFAULT_CREDITS = 3;
export const DEFAULT_MAX_SCORE = 100;

export type SubjectCategory = 'basic' | 'additional' | 'activity';

export const SUBJECT_CATEGORY_LABELS: Record<SubjectCategory, string> = {
  basic: 'วิชาพื้นฐาน',
  additional: 'วิชาเพิ่มเติม',
  activity: 'วิชากิจกรรม',
};

export const SUBJECT_CATEGORY_ORDER: SubjectCategory[] = ['basic', 'additional', 'activity'];

export const GRADE_POINTS: Record<string, number> = {
  'A': 4.0,
  'A+': 4.0,
  'B+': 3.5,
  'B': 3.0,
  'C+': 2.5,
  'C': 2.0,
  'D+': 1.5,
  'D': 1.0,
  'F': 0.0,
  // Thai vocational numeric grades
  '4': 4.0,
  '3.5': 3.5,
  '3': 3.0,
  '2.5': 2.5,
  '2': 2.0,
  '1.5': 1.5,
  '1': 1.0,
  '0': 0.0,
};

/** Standard Thai vocational score → grade scale (percentage). */
export const SCORE_GRADE_SCALE: { min: number; letter: string; point: number }[] = [
  { min: 80, letter: '4', point: 4.0 },
  { min: 75, letter: '3.5', point: 3.5 },
  { min: 70, letter: '3', point: 3.0 },
  { min: 65, letter: '2.5', point: 2.5 },
  { min: 60, letter: '2', point: 2.0 },
  { min: 55, letter: '1.5', point: 1.5 },
  { min: 50, letter: '1', point: 1.0 },
  { min: 0, letter: '0', point: 0.0 },
];

export interface GradeLike {
  grade_letter?: string | null;
  grade_point?: number | string | null;
  credits?: number | string | null;
}

/** Resolve a numeric grade point from grade_point or the letter grade. */
export function resolveGradePoint(row: GradeLike): number | null {
  const rawPoint = row.grade_point;
  if (rawPoint !== null && rawPoint !== undefined && rawPoint !== '') {
    const numeric = Number(rawPoint);
    if (!Number.isNaN(numeric)) return numeric;
  }
  const letter = (row.grade_letter || '').trim().toUpperCase();
  return letter in GRADE_POINTS ? GRADE_POINTS[letter] : null;
}

/** Credit-weighted GPA. Returns null when the student has no recorded grades. */
export function computeGpa(rows: GradeLike[]): number | null {
  const graded = rows.filter((row) => resolveGradePoint(row) !== null);
  if (graded.length === 0) return null;

  let totalCredits = 0;
  let totalPoints = 0;
  for (const row of graded) {
    const credits = Number(row.credits) > 0 ? Number(row.credits) : DEFAULT_CREDITS;
    totalCredits += credits;
    totalPoints += (resolveGradePoint(row) as number) * credits;
  }
  return totalCredits > 0 ? totalPoints / totalCredits : null;
}

/** Number of subjects graded A / A+ / 4. */
export function countTopGrades(rows: GradeLike[]): number {
  return rows.filter((row) => {
    const letter = (row.grade_letter || '').trim().toUpperCase();
    return letter === 'A' || letter === 'A+' || letter === '4';
  }).length;
}

/** Display helper: 0.00 for students who do not have grades yet. */
export function formatGpa(gpa: number | null | undefined): string {
  return (gpa ?? 0).toFixed(2);
}

export function isActivityCategory(category?: string | null): boolean {
  return (category || '').trim().toLowerCase() === 'activity';
}

/**
 * Convert a numeric score to the Thai vocational grade.
 * The percentage is used so a non-100 full score still grades correctly.
 */
export function scoreToGrade(
  score: number | string | null | undefined,
  maxScore: number | string = DEFAULT_MAX_SCORE
): { letter: string; point: number } | null {
  if (score === null || score === undefined || score === '') return null;
  const numericScore = Number(score);
  if (Number.isNaN(numericScore)) return null;

  const numericMax = Number(maxScore);
  const full = numericMax > 0 ? numericMax : DEFAULT_MAX_SCORE;
  const percent = (numericScore / full) * 100;
  const clamped = Math.max(0, Math.min(100, percent));

  const match = SCORE_GRADE_SCALE.find((entry) => clamped >= entry.min);
  return match ? { letter: match.letter, point: match.point } : { letter: '0', point: 0 };
}

/** Activity subjects are pass/fail: 50% or more is “ผ”, otherwise “มผ”. */
export function scoreToActivityResult(
  score: number | string | null | undefined,
  maxScore: number | string = DEFAULT_MAX_SCORE
): 'ผ' | 'มผ' | null {
  if (score === null || score === undefined || score === '') return null;
  const numericScore = Number(score);
  if (Number.isNaN(numericScore)) return null;

  const numericMax = Number(maxScore);
  const full = numericMax > 0 ? numericMax : DEFAULT_MAX_SCORE;
  return (numericScore / full) * 100 >= 50 ? 'ผ' : 'มผ';
}

export function isPassingGrade(letter?: string | null, point?: number | null): boolean {
  if (!letter) return false;
  if (letter === 'ผ') return true;
  if (letter === 'มผ') return false;
  const resolved = point ?? resolveGradePoint({ grade_letter: letter });
  return resolved !== null && resolved >= 1;
}

/** Sort a grade letter/point for display in a report table. */
export function formatGradeLetter(letter?: string | null): string {
  const value = (letter || '').trim();
  return value || '-';
}

/**
 * Supabase returns plain PostgrestError objects (not `Error` instances), so
 * `String(error)` would print "[object Object]". Read `.message` when present.
 */
export function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message;
    if (message !== null && message !== undefined) return String(message);
  }
  return String(error);
}

/** True when a PostgREST error means the grade/subject migration has not run yet. */
export function isMissingGradeSchemaError(message: string): boolean {
  const mentionsField = /(score|max_score|conduct|analysis|credits|category|teacher_name|year)/i.test(message);
  const mentionsColumn = /(column|schema cache)/i.test(message);
  return mentionsField && mentionsColumn;
}
