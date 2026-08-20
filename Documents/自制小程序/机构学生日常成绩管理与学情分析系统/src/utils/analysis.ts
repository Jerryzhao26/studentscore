import { ScoreRecord, Student } from '../types';

export function normalizeExamCategory(cat?: string): 'institutional' | 'public_school' {
  if (cat === 'public_school' || cat === '公校考试' || cat === '公校') {
    return 'public_school';
  }
  return 'institutional';
}

export function getExamCategoryLabel(cat?: string): string {
  const norm = normalizeExamCategory(cat);
  return norm === 'public_school' ? '公校考试' : '机构测试';
}

export interface StudentProgressStats {
  studentId: string;
  studentName: string;
  className: string;
  level: string;
  examCategory?: 'institutional' | 'public_school' | 'all';
  recordsCount: number;
  latestScore: number;
  latestUnit: string;
  latestDate: string;
  latestExamTitle?: string;
  latestCategory: 'institutional' | 'public_school';
  previousScore?: number;
  previousUnit?: string;
  previousCategory?: 'institutional' | 'public_school';
  scoreDelta: number; // positive = improved, negative = dropped (strictly compared within same category)
  hasComparison: boolean; // whether 2+ records in this category exist
  averageScore: number;
  maxScore: number;
  minScore: number;
  topScoreCount: number; // >= 90
  fullScoreCount: number; // == 100
  recentWeakPoints: string[];
  allWeakPointsFrequency: { [tag: string]: number };
  latestRemark?: string;
  latestMistake?: string;
}

export function calculateStudentStats(
  students: Student[],
  scoreRecords: ScoreRecord[],
  filters?: {
    examCategory?: 'institutional' | 'public_school' | 'all';
    levelPrefix?: string; // e.g. "BF" or "E" or specific "BF2"
    selectedLevel?: string;
    classId?: string;
    unit?: string;
  }
): StudentProgressStats[] {
  const result: StudentProgressStats[] = [];

  students.forEach(student => {
    // Get all records for this student sorted by examDate ascending
    let records = scoreRecords
      .filter(r => r.studentId === student.id && r.attendance === 'present')
      .sort((a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime());

    // 1. Exam Category Filter (Institutional vs Public School)
    if (filters?.examCategory && filters.examCategory !== 'all') {
      records = records.filter(r => normalizeExamCategory(r.examCategory) === filters.examCategory);
    }

    if (filters?.classId && filters.classId !== 'all') {
      records = records.filter(r => r.classId === filters.classId);
    }
    if (filters?.selectedLevel && filters.selectedLevel !== 'all') {
      records = records.filter(r => r.level === filters.selectedLevel);
    } else if (filters?.levelPrefix && filters.levelPrefix !== 'all') {
      records = records.filter(r => r.level.startsWith(filters.levelPrefix!));
    }
    if (filters?.unit && filters.unit !== 'all') {
      records = records.filter(r => r.unit === filters.unit);
    }

    if (records.length === 0) return;

    const scores = records.map(r => r.score);
    const sum = scores.reduce((a, b) => a + b, 0);
    const avg = Math.round((sum / scores.length) * 10) / 10;
    const max = Math.max(...scores);
    const min = Math.min(...scores);
    const topCount = scores.filter(s => s >= 90).length;
    const fullCount = scores.filter(s => s >= 100).length;

    const latest = records[records.length - 1];
    const latestCat = normalizeExamCategory(latest.examCategory);

    // CRITICAL: Find previous record of the SAME category to guarantee separated comparison
    // "公校的只和公校的比对。机构的只和机构的比对"
    const sameCategoryRecords = records.filter(r => normalizeExamCategory(r.examCategory) === latestCat);
    let prev: ScoreRecord | undefined = undefined;
    if (sameCategoryRecords.length > 1) {
      prev = sameCategoryRecords[sameCategoryRecords.length - 2];
    }

    const hasComparison = prev !== undefined;
    const delta = prev !== undefined ? latest.score - prev.score : 0;

    // Aggregate weak points frequency
    const tagFreq: { [tag: string]: number } = {};
    records.forEach(r => {
      r.weakPoints.forEach(tag => {
        tagFreq[tag] = (tagFreq[tag] || 0) + 1;
      });
    });

    result.push({
      studentId: student.id,
      studentName: student.name,
      className: latest.className,
      level: latest.level,
      examCategory: filters?.examCategory,
      recordsCount: records.length,
      latestScore: latest.score,
      latestUnit: latest.unit,
      latestDate: latest.examDate,
      latestExamTitle: latest.examTitle,
      latestCategory: latestCat,
      previousScore: prev?.score,
      previousUnit: prev?.unit,
      previousCategory: prev ? normalizeExamCategory(prev.examCategory) : undefined,
      scoreDelta: delta,
      hasComparison,
      averageScore: avg,
      maxScore: max,
      minScore: min,
      topScoreCount: topCount,
      fullScoreCount: fullCount,
      recentWeakPoints: latest.weakPoints,
      allWeakPointsFrequency: tagFreq,
      latestRemark: latest.teacherRemark,
      latestMistake: latest.mistakeDetails
    });
  });

  return result;
}

export function exportToCSV(filename: string, rows: Record<string, any>[]) {
  if (!rows || !rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(','),
    ...rows.map(row =>
      headers
        .map(header => {
          let val = row[header] ?? '';
          if (Array.isArray(val)) {
            val = val.join('; ');
          }
          val = String(val).replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    )
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

