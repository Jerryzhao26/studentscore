export type ExamCategory = 'institutional' | 'public_school';

export interface Student {
  id: string;
  name: string;
  gender: 'male' | 'female';
  studentNo: string;
  phone?: string;
  parentContact?: string;
  classId: string;
  currentLevel: string; // e.g. BF1, BF2, BF3, NM, E1, E2, E3, E4
  enrolledDate: string;
  notes?: string;
}

export interface ClassGroup {
  id: string;
  name: string;
  level: string; // default level
  teacherName: string;
}

export interface ScoreRecord {
  id: string;
  classId: string;
  className: string;
  studentId: string;
  studentName: string;
  teacherName: string;
  examCategory?: ExamCategory | string; // 'institutional' = 机构测试, 'public_school' = 公校考试
  level: string; // BF1, BF2, BF3, NM, E1, E2, E3, E4, etc.
  unit: string;  // U1, U2, U3, U4, Midterm, Final, etc.
  examTitle: string;
  examDate: string;
  maxScore: number;
  score: number;
  attendance: 'present' | 'absent' | 'leave';
  weakPoints: string[]; // 失分点/薄弱项标签
  mistakeDetails?: string; // 详细失分说明
  teacherRemark?: string;  // 教师评语与指导建议
  recordedAt: string;
  batchId?: string;
}

export interface WeakPointTagCategory {
  category: string;
  tags: string[];
}

export type ActiveTab = 'entry' | 'query' | 'ranking' | 'students' | 'classes' | 'settings';

