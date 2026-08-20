import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Student, ClassGroup, ScoreRecord, WeakPointTagCategory } from '../types';
import {
  INITIAL_CLASSES,
  INITIAL_STUDENTS,
  INITIAL_SCORE_RECORDS,
  DEFAULT_LEVELS,
  DEFAULT_UNITS,
  DEFAULT_TEACHERS,
  DEFAULT_WEAK_POINT_CATEGORIES
} from '../data/initialData';
import {
  GistConfig,
  GistSyncResult,
  getStoredGistConfig,
  saveStoredGistConfig,
  createGistOnGitHub,
  pushDataToGist,
  pullDataFromGist,
  DEFAULT_GIST_FILENAME
} from '../utils/gistSync';

interface AppContextType {
  classes: ClassGroup[];
  students: Student[];
  scoreRecords: ScoreRecord[];
  levels: string[];
  units: string[];
  teachers: string[];
  weakPointCategories: WeakPointTagCategory[];

  // GitHub Gist Cloud Sync
  gistConfig: GistConfig;
  updateGistConfig: (cfg: Partial<GistConfig>) => void;
  isSyncingGist: boolean;
  gistLastMessage: string | null;
  pushToGist: (customToken?: string, customGistId?: string) => Promise<GistSyncResult>;
  pullFromGist: (customToken?: string, customGistId?: string) => Promise<GistSyncResult>;
  createAndLinkGist: (token: string) => Promise<GistSyncResult>;

  // Score Operations
  addScoreBatch: (records: Omit<ScoreRecord, 'id' | 'recordedAt'>[]) => void;
  updateScoreRecord: (id: string, updated: Partial<ScoreRecord>) => void;
  deleteScoreRecord: (id: string) => void;
  deleteScoreBatch: (batchId: string) => void;

  // Class Operations
  addClass: (cls: Omit<ClassGroup, 'id'>) => ClassGroup;
  batchAddClasses: (classesList: Omit<ClassGroup, 'id'>[]) => ClassGroup[];
  updateClass: (id: string, cls: Partial<ClassGroup>) => void;
  deleteClass: (id: string) => void;

  // Student Operations
  addStudent: (student: Omit<Student, 'id'>) => Student;
  updateStudent: (id: string, student: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  batchAddStudents: (students: Omit<Student, 'id'>[]) => void;
  batchDeleteStudents: (studentIds: string[]) => void;
  transferStudent: (
    studentId: string,
    targetClassId: string,
    newLevel?: string,
    syncPastScores?: boolean,
    reasonNote?: string
  ) => void;
  batchTransferStudents: (
    studentIds: string[],
    targetClassId: string,
    newLevel?: string,
    syncPastScores?: boolean,
    reasonNote?: string
  ) => void;

  // Config Operations
  addLevel: (level: string) => void;
  deleteLevel: (level: string) => void;
  addUnit: (unit: string) => void;
  deleteUnit: (unit: string) => void;
  addTeacher: (teacher: string) => void;
  deleteTeacher: (teacher: string) => void;
  addWeakPointTag: (category: string, tag: string) => void;

  // Data & Reset
  clearStudentsAndClasses: () => void;
  resetToDemoData: () => void;
  exportDataToJson: () => string;
  importDataFromJson: (jsonStr: string) => boolean;
}

const STORAGE_KEYS = {
  CLASSES: 'training_scores_classes_v2',
  STUDENTS: 'training_scores_students_v2',
  RECORDS: 'training_scores_records_v2',
  LEVELS: 'training_scores_levels_v2',
  UNITS: 'training_scores_units_v2',
  TEACHERS: 'training_scores_teachers_v2',
  TAGS: 'training_scores_tags_v2',
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [classes, setClasses] = useState<ClassGroup[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CLASSES);
    return saved ? JSON.parse(saved) : INITIAL_CLASSES;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  const [scoreRecords, setScoreRecords] = useState<ScoreRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.RECORDS);
    return saved ? JSON.parse(saved) : INITIAL_SCORE_RECORDS;
  });

  const [levels, setLevels] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LEVELS);
    return saved ? JSON.parse(saved) : DEFAULT_LEVELS;
  });

  const [units, setUnits] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.UNITS);
    return saved ? JSON.parse(saved) : DEFAULT_UNITS;
  });

  const [teachers, setTeachers] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TEACHERS);
    return saved ? JSON.parse(saved) : DEFAULT_TEACHERS;
  });

  const [weakPointCategories, setWeakPointCategories] = useState<WeakPointTagCategory[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TAGS);
    return saved ? JSON.parse(saved) : DEFAULT_WEAK_POINT_CATEGORIES;
  });

  // GitHub Gist Cloud Sync State
  const [gistConfig, setGistConfig] = useState<GistConfig>(() => getStoredGistConfig());
  const [isSyncingGist, setIsSyncingGist] = useState<boolean>(false);
  const [gistLastMessage, setGistLastMessage] = useState<string | null>(null);

  const updateGistConfig = (cfg: Partial<GistConfig>) => {
    setGistConfig(prev => {
      const updated = { ...prev, ...cfg };
      saveStoredGistConfig(updated);
      return updated;
    });
  };

  // Helper to bundle all current app data into a standardized database object
  const getFullDatabaseObject = () => {
    return {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      classes,
      students,
      scoreRecords,
      levels,
      units,
      teachers,
      weakPointCategories
    };
  };

  // Push current data to GitHub Gist
  const pushToGist = async (customToken?: string, customGistId?: string): Promise<GistSyncResult> => {
    const tokenToUse = customToken || gistConfig.token;
    const gistIdToUse = customGistId || gistConfig.gistId;
    const filenameToUse = gistConfig.filename || DEFAULT_GIST_FILENAME;

    setIsSyncingGist(true);
    setGistLastMessage('正在同步数据至 GitHub Gist...');
    try {
      const fullData = getFullDatabaseObject();
      const res = await pushDataToGist(tokenToUse, gistIdToUse, fullData, filenameToUse);
      if (res.success) {
        const nowIso = new Date().toISOString();
        updateGistConfig({
          token: tokenToUse,
          gistId: gistIdToUse,
          lastSyncedAt: nowIso,
        });
        setGistLastMessage(`✅ 同步成功 (${new Date().toLocaleTimeString('zh-CN')})`);
      } else {
        setGistLastMessage(`❌ 同步失败: ${res.message}`);
      }
      return res;
    } finally {
      setIsSyncingGist(false);
    }
  };

  // Pull remote data from GitHub Gist and replace local state
  const pullFromGist = async (customToken?: string, customGistId?: string): Promise<GistSyncResult> => {
    const tokenToUse = customToken || gistConfig.token;
    const gistIdToUse = customGistId || gistConfig.gistId;
    const filenameToUse = gistConfig.filename || DEFAULT_GIST_FILENAME;

    setIsSyncingGist(true);
    setGistLastMessage('正在从 GitHub Gist 拉取数据...');
    try {
      const res = await pullDataFromGist(tokenToUse, gistIdToUse, filenameToUse);
      if (res.success && res.data) {
        const data = res.data;
        if (data.classes) setClasses(data.classes);
        if (data.students) setStudents(data.students);
        if (data.scoreRecords) setScoreRecords(data.scoreRecords);
        if (data.levels) setLevels(data.levels);
        if (data.units) setUnits(data.units);
        if (data.teachers) setTeachers(data.teachers);
        if (data.weakPointCategories) setWeakPointCategories(data.weakPointCategories);

        const nowIso = new Date().toISOString();
        updateGistConfig({
          token: tokenToUse,
          gistId: gistIdToUse,
          lastSyncedAt: nowIso,
        });
        setGistLastMessage(`✅ 数据拉取完成 (${new Date().toLocaleTimeString('zh-CN')})`);
      } else {
        setGistLastMessage(`❌ 拉取失败: ${res.message}`);
      }
      return res;
    } finally {
      setIsSyncingGist(false);
    }
  };

  // Create a brand new Secret Gist on GitHub with current state
  const createAndLinkGist = async (token: string): Promise<GistSyncResult> => {
    setIsSyncingGist(true);
    setGistLastMessage('正在创建 GitHub Gist 数据仓库...');
    try {
      const fullData = getFullDatabaseObject();
      const res = await createGistOnGitHub(token, fullData, gistConfig.filename || DEFAULT_GIST_FILENAME);
      if (res.success && res.gistId) {
        const nowIso = new Date().toISOString();
        updateGistConfig({
          token,
          gistId: res.gistId,
          lastSyncedAt: nowIso,
        });
        setGistLastMessage(`✅ 成功新建并绑定 Gist 仓库 (${res.gistId.substring(0, 8)}...)`);
      } else {
        setGistLastMessage(`❌ 创建 Gist 失败: ${res.message}`);
      }
      return res;
    } finally {
      setIsSyncingGist(false);
    }
  };

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
  }, [classes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(scoreRecords));
  }, [scoreRecords]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LEVELS, JSON.stringify(levels));
  }, [levels]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(units));
  }, [units]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(weakPointCategories));
  }, [weakPointCategories]);

  // Score handlers
  const addScoreBatch = (records: Omit<ScoreRecord, 'id' | 'recordedAt'>[]) => {
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newItems: ScoreRecord[] = records.map((r, idx) => ({
      ...r,
      id: `scr_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      recordedAt: nowStr,
    }));
    setScoreRecords(prev => [...newItems, ...prev]);
  };

  const updateScoreRecord = (id: string, updated: Partial<ScoreRecord>) => {
    setScoreRecords(prev =>
      prev.map(item => (item.id === id ? { ...item, ...updated } : item))
    );
  };

  const deleteScoreRecord = (id: string) => {
    setScoreRecords(prev => prev.filter(item => item.id !== id));
  };

  const deleteScoreBatch = (batchId: string) => {
    setScoreRecords(prev => prev.filter(item => item.batchId !== batchId));
  };

  // Class handlers
  const addClass = (cls: Omit<ClassGroup, 'id'>): ClassGroup => {
    const newClass: ClassGroup = {
      ...cls,
      id: `cls_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setClasses(prev => [...prev, newClass]);
    return newClass;
  };

  const batchAddClasses = (classesList: Omit<ClassGroup, 'id'>[]): ClassGroup[] => {
    const created: ClassGroup[] = classesList.map((c, idx) => ({
      ...c,
      id: `cls_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
    }));
    setClasses(prev => [...prev, ...created]);
    return created;
  };

  const updateClass = (id: string, updated: Partial<ClassGroup>) => {
    setClasses(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updated } : c))
    );
    // Also sync class name in score records if changed
    if (updated.name) {
      setScoreRecords(prev =>
        prev.map(r => (r.classId === id ? { ...r, className: updated.name! } : r))
      );
    }
  };

  const deleteClass = (id: string) => {
    setClasses(prev => prev.filter(c => c.id !== id));
  };

  // Student handlers
  const addStudent = (student: Omit<Student, 'id'>): Student => {
    const newStudent: Student = {
      ...student,
      id: `std_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setStudents(prev => [...prev, newStudent]);
    return newStudent;
  };

  const updateStudent = (id: string, updated: Partial<Student>) => {
    setStudents(prev =>
      prev.map(s => (s.id === id ? { ...s, ...updated } : s))
    );
    if (updated.name) {
      setScoreRecords(prev =>
        prev.map(r => (r.studentId === id ? { ...r, studentName: updated.name! } : r))
      );
    }
  };

  const deleteStudent = (id: string) => {
    setStudents(prev => prev.filter(s => s.id !== id));
  };

  const batchAddStudents = (newStudentsList: Omit<Student, 'id'>[]) => {
    const created: Student[] = newStudentsList.map((s, idx) => ({
      ...s,
      id: `std_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
    }));
    setStudents(prev => [...prev, ...created]);
  };

  const batchDeleteStudents = (studentIds: string[]) => {
    setStudents(prev => prev.filter(s => !studentIds.includes(s.id)));
  };

  const transferStudent = (
    studentId: string,
    targetClassId: string,
    newLevel?: string,
    syncPastScores: boolean = false,
    reasonNote?: string
  ) => {
    const targetClass = classes.find(c => c.id === targetClassId);
    if (!targetClass) return;

    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const fromClass = classes.find(c => c.id === student.classId);
    const dateStr = new Date().toISOString().split('T')[0];
    const transferLog = `[调班记录 ${dateStr}] 从「${fromClass?.name || '原班级'}」转至「${targetClass.name}」${reasonNote ? ` (${reasonNote})` : ''}`;

    const updatedNotes = student.notes
      ? `${student.notes}\n${transferLog}`
      : transferLog;

    const updatedLevel = newLevel || targetClass.level || student.currentLevel;

    setStudents(prev =>
      prev.map(s =>
        s.id === studentId
          ? {
              ...s,
              classId: targetClassId,
              currentLevel: updatedLevel,
              notes: updatedNotes
            }
          : s
      )
    );

    if (syncPastScores) {
      setScoreRecords(prev =>
        prev.map(r =>
          r.studentId === studentId
            ? { ...r, classId: targetClassId, className: targetClass.name }
            : r
        )
      );
    }
  };

  const batchTransferStudents = (
    studentIds: string[],
    targetClassId: string,
    newLevel?: string,
    syncPastScores: boolean = false,
    reasonNote?: string
  ) => {
    const targetClass = classes.find(c => c.id === targetClassId);
    if (!targetClass || studentIds.length === 0) return;

    const dateStr = new Date().toISOString().split('T')[0];

    setStudents(prev =>
      prev.map(s => {
        if (!studentIds.includes(s.id)) return s;
        const fromClass = classes.find(c => c.id === s.classId);
        const transferLog = `[调班记录 ${dateStr}] 从「${fromClass?.name || '原班级'}」转至「${targetClass.name}」${reasonNote ? ` (${reasonNote})` : ''}`;
        const updatedNotes = s.notes ? `${s.notes}\n${transferLog}` : transferLog;
        const updatedLevel = newLevel || targetClass.level || s.currentLevel;

        return {
          ...s,
          classId: targetClassId,
          currentLevel: updatedLevel,
          notes: updatedNotes
        };
      })
    );

    if (syncPastScores) {
      setScoreRecords(prev =>
        prev.map(r =>
          studentIds.includes(r.studentId)
            ? { ...r, classId: targetClassId, className: targetClass.name }
            : r
        )
      );
    }
  };

  // Configuration handlers
  const addLevel = (level: string) => {
    const trimmed = level.trim();
    if (trimmed && !levels.includes(trimmed)) {
      setLevels(prev => [...prev, trimmed]);
    }
  };

  const deleteLevel = (level: string) => {
    setLevels(prev => prev.filter(l => l !== level));
  };

  const addUnit = (unit: string) => {
    const trimmed = unit.trim();
    if (trimmed && !units.includes(trimmed)) {
      setUnits(prev => [...prev, trimmed]);
    }
  };

  const deleteUnit = (unit: string) => {
    setUnits(prev => prev.filter(u => u !== unit));
  };

  const addTeacher = (teacher: string) => {
    const trimmed = teacher.trim();
    if (trimmed && !teachers.includes(trimmed)) {
      setTeachers(prev => [...prev, trimmed]);
    }
  };

  const deleteTeacher = (teacher: string) => {
    setTeachers(prev => prev.filter(t => t !== teacher));
  };

  const addWeakPointTag = (category: string, tag: string) => {
    const trimmedTag = tag.trim();
    if (!trimmedTag) return;
    setWeakPointCategories(prev => {
      const catExists = prev.some(c => c.category === category);
      if (catExists) {
        return prev.map(c =>
          c.category === category
            ? { ...c, tags: c.tags.includes(trimmedTag) ? c.tags : [...c.tags, trimmedTag] }
            : c
        );
      } else {
        return [...prev, { category, tags: [trimmedTag] }];
      }
    });
  };

  const clearStudentsAndClasses = () => {
    setClasses([]);
    setStudents([]);
    setScoreRecords([]);
  };

  const resetToDemoData = () => {
    setClasses(INITIAL_CLASSES);
    setStudents(INITIAL_STUDENTS);
    setScoreRecords(INITIAL_SCORE_RECORDS);
    setLevels(DEFAULT_LEVELS);
    setUnits(DEFAULT_UNITS);
    setTeachers(DEFAULT_TEACHERS);
    setWeakPointCategories(DEFAULT_WEAK_POINT_CATEGORIES);
  };

  const exportDataToJson = () => {
    const backup = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      classes,
      students,
      scoreRecords,
      levels,
      units,
      teachers,
      weakPointCategories
    };
    return JSON.stringify(backup, null, 2);
  };

  const importDataFromJson = (jsonStr: string): boolean => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.classes && data.students && data.scoreRecords) {
        setClasses(data.classes);
        setStudents(data.students);
        setScoreRecords(data.scoreRecords);
        if (data.levels) setLevels(data.levels);
        if (data.units) setUnits(data.units);
        if (data.teachers) setTeachers(data.teachers);
        if (data.weakPointCategories) setWeakPointCategories(data.weakPointCategories);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return (
    <AppContext.Provider
      value={{
        classes,
        students,
        scoreRecords,
        levels,
        units,
        teachers,
        weakPointCategories,
        gistConfig,
        updateGistConfig,
        isSyncingGist,
        gistLastMessage,
        pushToGist,
        pullFromGist,
        createAndLinkGist,
        addScoreBatch,
        updateScoreRecord,
        deleteScoreRecord,
        deleteScoreBatch,
        addClass,
        batchAddClasses,
        updateClass,
        deleteClass,
        addStudent,
        updateStudent,
        deleteStudent,
        batchAddStudents,
        batchDeleteStudents,
        transferStudent,
        batchTransferStudents,
        addLevel,
        deleteLevel,
        addUnit,
        deleteUnit,
        addTeacher,
        deleteTeacher,
        addWeakPointTag,
        clearStudentsAndClasses,
        resetToDemoData,
        exportDataToJson,
        importDataFromJson,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
