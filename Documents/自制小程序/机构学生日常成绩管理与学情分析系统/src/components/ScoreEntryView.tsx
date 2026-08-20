import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ScoreRecord, Student } from '../types';
import { normalizeExamCategory } from '../utils/analysis';
import confetti from 'canvas-confetti';
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Sparkles,
  BookOpen,
  Calendar,
  User,
  GraduationCap,
  Layers,
  ChevronDown,
  ChevronUp,
  Tag,
  Award,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Building2,
  School
} from 'lucide-react';

interface EntryRowState {
  student: Student;
  score: string; // string to allow clean editing
  attendance: 'present' | 'absent' | 'leave';
  weakPoints: string[];
  mistakeDetails: string;
  teacherRemark: string;
  isExpanded: boolean;
}

export const ScoreEntryView: React.FC<{ onNavigateToQuery?: () => void; onNavigateToRanking?: () => void }> = ({
  onNavigateToQuery,
  onNavigateToRanking
}) => {
  const {
    classes,
    students,
    scoreRecords,
    levels,
    units,
    teachers,
    weakPointCategories,
    addScoreBatch
  } = useApp();

  // Step 1: Exam Header Info
  const [examCategory, setExamCategory] = useState<'institutional' | 'public_school'>('institutional');
  const [selectedClassId, setSelectedClassId] = useState<string>(() => classes[0]?.id || '');
  const [selectedLevel, setSelectedLevel] = useState<string>('BF1');
  const [selectedUnit, setSelectedUnit] = useState<string>('U1 (Unit 1)');
  const [examTitle, setExamTitle] = useState<string>('');
  const [examDate, setExamDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [maxScore, setMaxScore] = useState<number>(100);
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<{ text: string; type?: 'success' | 'info' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Step 2: Student rows in class
  const [rows, setRows] = useState<EntryRowState[]>([]);
  const [batchDefaultScore, setBatchDefaultScore] = useState<string>('85');
  const [savedSuccessModal, setSavedSuccessModal] = useState<{
    count: number;
    avg: number;
    highest: { name: string; score: number } | null;
    category: 'institutional' | 'public_school';
  } | null>(null);

  // Active Tag Picker Modal/Popover
  const [activeTagPickerIndex, setActiveTagPickerIndex] = useState<number | null>(null);
  const [customTagInput, setCustomTagInput] = useState<string>('');

  // Sync selected class defaults
  useEffect(() => {
    const currentCls = classes.find(c => c.id === selectedClassId);
    if (currentCls) {
      setSelectedLevel(currentCls.level || levels[0] || 'BF1');
      setSelectedTeacher(currentCls.teacherName || teachers[0] || '');
      if (examCategory === 'public_school') {
        setExamTitle(`${currentCls.name} 公校英语期中考试`);
      } else {
        setExamTitle(`${currentCls.name} ${selectedUnit} 阶段测验`);
      }
    }
  }, [selectedClassId, classes, examCategory]);

  // Update exam title when unit or category changes
  useEffect(() => {
    const currentCls = classes.find(c => c.id === selectedClassId);
    if (currentCls) {
      if (examCategory === 'public_school') {
        setExamTitle(`${currentCls.name} 公校${selectedUnit}测试`);
      } else {
        setExamTitle(`${currentCls.name} ${selectedUnit} 阶段测验`);
      }
    }
  }, [selectedUnit, examCategory]);

  // Load students for chosen class
  useEffect(() => {
    if (!selectedClassId) return;
    const classStudents = students.filter(s => s.classId === selectedClassId);

    const initialRows: EntryRowState[] = classStudents.map(student => ({
      student,
      score: '',
      attendance: 'present',
      weakPoints: [],
      mistakeDetails: '',
      teacherRemark: '',
      isExpanded: false
    }));

    setRows(initialRows);
  }, [selectedClassId, students]);

  // Find previous score for student strictly within the SAME exam category!
  // "公校的只和公校的比对。机构的只和机构的比对"
  const getStudentPreviousScore = (studentId: string) => {
    const records = scoreRecords
      .filter(
        r =>
          r.studentId === studentId &&
          r.attendance === 'present' &&
          normalizeExamCategory(r.examCategory) === examCategory
      )
      .sort((a, b) => new Date(b.examDate).getTime() - new Date(a.examDate).getTime());
    return records.length > 0 ? records[0] : null;
  };


  const handleRowScoreChange = (index: number, val: string) => {
    const updated = [...rows];
    // Keep only numbers or empty
    if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= maxScore)) {
      updated[index].score = val;
      setRows(updated);
    }
  };

  const handleRowAttendanceChange = (index: number, att: 'present' | 'absent' | 'leave') => {
    const updated = [...rows];
    updated[index].attendance = att;
    if (att !== 'present') {
      updated[index].score = '0';
    }
    setRows(updated);
  };

  const toggleWeakPointTag = (rowIndex: number, tag: string) => {
    const updated = [...rows];
    const currentTags = updated[rowIndex].weakPoints;
    if (currentTags.includes(tag)) {
      updated[rowIndex].weakPoints = currentTags.filter(t => t !== tag);
    } else {
      updated[rowIndex].weakPoints = [...currentTags, tag];
    }
    setRows(updated);
  };

  const handleAddCustomTag = (rowIndex: number) => {
    if (!customTagInput.trim()) return;
    toggleWeakPointTag(rowIndex, customTagInput.trim());
    setCustomTagInput('');
  };

  const toggleRowExpand = (index: number) => {
    const updated = [...rows];
    updated[index].isExpanded = !updated[index].isExpanded;
    setRows(updated);
  };

  // Quick helper to fill batch default scores
  const handleBatchFillScores = () => {
    if (isNaN(Number(batchDefaultScore))) return;
    const updated = rows.map(r => ({
      ...r,
      score: r.attendance === 'present' ? batchDefaultScore : r.score
    }));
    setRows(updated);
  };

  // Submit and archive
  const handleSubmitBatch = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedClassId) {
      showToast('请先选择考核班级', 'error');
      return;
    }

    if (rows.length === 0) {
      showToast('所选班级暂无学生名单，请先在【班级与学员管理】中添加学员', 'error');
      return;
    }

    // Check if at least one score is entered
    const filledRows = rows.filter(r => r.score !== '' || r.attendance !== 'present');
    if (filledRows.length === 0) {
      showToast('请至少录入一位学生的成绩', 'error');
      return;
    }

    const currentCls = classes.find(c => c.id === selectedClassId);
    const className = currentCls?.name || '未知班级';
    const batchId = `batch_${Date.now()}`;

    const newRecords: Omit<ScoreRecord, 'id' | 'recordedAt'>[] = rows.map(r => ({
      classId: selectedClassId,
      className,
      studentId: r.student.id,
      studentName: r.student.name,
      teacherName: selectedTeacher || '主讲教师',
      examCategory,
      level: selectedLevel,
      unit: selectedUnit,
      examTitle: examTitle || `${className} ${selectedUnit} 测验`,
      examDate,
      maxScore,
      score: r.attendance === 'present' ? Number(r.score) || 0 : 0,
      attendance: r.attendance,
      weakPoints: r.weakPoints,
      mistakeDetails: r.mistakeDetails,
      teacherRemark: r.teacherRemark,
      batchId
    }));

    addScoreBatch(newRecords);

    // Compute summary for modal
    const presentScores = newRecords.filter(r => r.attendance === 'present').map(r => r.score);
    const avg = presentScores.length > 0
      ? Math.round((presentScores.reduce((a, b) => a + b, 0) / presentScores.length) * 10) / 10
      : 0;
    const highestScore = presentScores.length > 0 ? Math.max(...presentScores) : 0;
    const topStudent = newRecords.find(r => r.score === highestScore);

    // Fire confetti for celebration
    if (avg >= 85 || highestScore >= 95) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch {}
    }

    setSavedSuccessModal({
      count: newRecords.length,
      avg,
      highest: topStudent ? { name: topStudent.studentName, score: topStudent.score } : null,
      category: examCategory
    });
  };

  const handleResetForm = () => {
    setSavedSuccessModal(null);
    // Reset scores for next test entry
    setRows(prev =>
      prev.map(r => ({
        ...r,
        score: '',
        weakPoints: [],
        mistakeDetails: '',
        teacherRemark: '',
        isExpanded: false
      }))
    );
    showToast('已清空重置当前录入表单的所有成绩与标记！', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert Notification */}
      {toastMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold shadow-sm animate-in fade-in slide-in-from-top-2 duration-150 ${
            toastMessage.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : toastMessage.type === 'info'
              ? 'bg-sky-50 text-sky-800 border-sky-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-slate-600 px-1.5 py-0.5 rounded"
          >
            ✕
          </button>
        </div>
      )}

      {/* Title Bar with Instructions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                测验成绩登记与快速入库
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              支持分别录入<strong className="text-indigo-600 font-semibold">【机构测试】</strong>与<strong className="text-emerald-600 font-semibold">【公校考试】</strong>两类成绩，系统将自动进行独立比对与分类排行。
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">当前班级应考:</span>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
              {rows.length} 名学员
            </span>
          </div>
        </div>

        {/* 考试类别选择器 (Exam Category Selector) */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2 flex items-center">
            <Tag className="w-3.5 h-3.5 mr-1 text-indigo-600" />
            第一步：选择考试类别（公校与机构数据将严格独立比对）*
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              id="btn-category-institutional"
              onClick={() => {
                setExamCategory('institutional');
                const currentCls = classes.find(c => c.id === selectedClassId);
                if (currentCls) setExamTitle(`${currentCls.name} ${selectedUnit} 阶段测验`);
              }}
              className={`p-3.5 rounded-xl border text-left flex items-start space-x-3 transition cursor-pointer ${
                examCategory === 'institutional'
                  ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
              }`}
            >
              <div className={`p-2 rounded-lg shrink-0 ${
                examCategory === 'institutional' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
              }`}>
                <Building2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${
                    examCategory === 'institutional' ? 'text-indigo-950' : 'text-slate-800'
                  }`}>
                    🏢 机构内部测试
                  </span>
                  {examCategory === 'institutional' && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-600 text-white">
                      当前选中
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  培训机构内部单元测验、阶段关卡考评、月度能力摸底，仅与机构内历史测验比对进退步。
                </p>
              </div>
            </button>

            <button
              type="button"
              id="btn-category-public-school"
              onClick={() => {
                setExamCategory('public_school');
                const currentCls = classes.find(c => c.id === selectedClassId);
                if (currentCls) setExamTitle(`${currentCls?.name || ''} 英语期中考试`);
              }}
              className={`p-3.5 rounded-xl border text-left flex items-start space-x-3 transition cursor-pointer ${
                examCategory === 'public_school'
                  ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-500/20 shadow-xs'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
              }`}
            >
              <div className={`p-2 rounded-lg shrink-0 ${
                examCategory === 'public_school' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
              }`}>
                <School className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${
                    examCategory === 'public_school' ? 'text-emerald-950' : 'text-slate-800'
                  }`}>
                    🏫 公立学校考试
                  </span>
                  {examCategory === 'public_school' && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white">
                      当前选中
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  公办/私立学校期中考试、期末统考、月考等校内大考，仅与公校历史考试比对进退步。
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Form Exam Dimensions Config */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Class Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center">
              <GraduationCap className="w-3.5 h-3.5 mr-1 text-indigo-600" />
              1. 考核班级 *
            </label>
            <select
              id="select-class-entry"
              value={selectedClassId}
              onChange={e => setSelectedClassId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            >
              {classes.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.level} · {c.teacherName})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Level Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center">
              <Layers className="w-3.5 h-3.5 mr-1 text-indigo-600" />
              2. 考核级别 (Level) *
            </label>
            <select
              id="select-level-entry"
              value={selectedLevel}
              onChange={e => setSelectedLevel(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            >
              {levels.map(lvl => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Unit Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center">
              <BookOpen className="w-3.5 h-3.5 mr-1 text-indigo-600" />
              3. 考核考项/单元 *
            </label>
            <select
              id="select-unit-entry"
              value={selectedUnit}
              onChange={e => setSelectedUnit(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            >
              {units.map(u => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Exam Date & Teacher */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center">
              <Calendar className="w-3.5 h-3.5 mr-1 text-indigo-600" />
              4. 测验日期与执考教师
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                id="input-exam-date"
                value={examDate}
                onChange={e => setExamDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
              <select
                id="select-teacher-entry"
                value={selectedTeacher}
                onChange={e => setSelectedTeacher(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              >
                {teachers.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Secondary title line */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="w-full sm:w-2/3 flex items-center space-x-2">
            <span className="text-slate-500 font-medium whitespace-nowrap">测验标题:</span>
            <input
              type="text"
              id="input-exam-title"
              value={examTitle}
              onChange={e => setExamTitle(e.target.value)}
              placeholder="例如：BF2 进阶班 Unit 3 阶段测验"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 text-xs focus:bg-white focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <span className="text-slate-500 font-medium">满分标准:</span>
            <select
              value={maxScore}
              onChange={e => setMaxScore(Number(e.target.value))}
              className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-700"
            >
              <option value={100}>100 分制</option>
              <option value={120}>120 分制</option>
              <option value={150}>150 分制</option>
              <option value={50}>50 分制</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Batch Toolkit Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <span className="font-semibold text-slate-700 flex items-center">
            <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-500" />
            快速辅助工具:
          </span>
          <div className="flex items-center space-x-1.5">
            <input
              type="number"
              value={batchDefaultScore}
              onChange={e => setBatchDefaultScore(e.target.value)}
              className="w-16 px-2 py-1 bg-white border border-slate-300 rounded text-center font-medium"
              placeholder="85"
            />
            <button
              type="button"
              id="btn-batch-fill-score"
              onClick={handleBatchFillScores}
              className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-slate-700 font-medium transition cursor-pointer"
            >
              批量预填参考分
            </button>
          </div>
        </div>

        <div className="text-slate-500">
          💡 提示：点击每行右侧的 <span className="font-semibold text-slate-700">“展开评析”</span> 可手动标记失分点与个性化教师评语
        </div>
      </div>

      {/* Main Student Score Entry Form Matrix */}
      <form onSubmit={handleSubmitBatch} className="space-y-4">
        {rows.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-500">
            <AlertCircle className="w-10 h-10 mx-auto text-amber-500 mb-3" />
            <h3 className="text-base font-semibold text-slate-800">当前班级暂无学生</h3>
            <p className="text-sm text-slate-500 mt-1">
              请切换其他班级，或点击顶部【班级与学员管理】为该班添加学生名单。
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4 w-12 text-center">序号</th>
                    <th className="py-3 px-4 w-44">学员姓名 / 学号</th>
                    <th className="py-3 px-3 w-28">出考状态</th>
                    <th className="py-3 px-4 w-36">本次得分 (分)</th>
                    <th className="py-3 px-4 w-48">
                      <div className="flex items-center space-x-1">
                        <span>上次{examCategory === 'public_school' ? '公校' : '机构'}对比</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-normal ${
                          examCategory === 'public_school' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'
                        }`}>
                          {examCategory === 'public_school' ? '同公校比对' : '同机构比对'}
                        </span>
                      </div>
                    </th>
                    <th className="py-3 px-4">薄弱项 & 失分标签</th>
                    <th className="py-3 px-4 w-28 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {rows.map((row, idx) => {
                    const prevRecord = getStudentPreviousScore(row.student.id);
                    const currentScoreNum = row.score !== '' ? Number(row.score) : null;
                    const delta = currentScoreNum !== null && prevRecord
                      ? currentScoreNum - prevRecord.score
                      : null;

                    // Color code score input border
                    let scoreBadgeColor = 'border-slate-300 focus:ring-indigo-500';
                    if (currentScoreNum !== null) {
                      if (currentScoreNum >= 90) scoreBadgeColor = 'border-emerald-400 bg-emerald-50/30 text-emerald-900 font-bold';
                      else if (currentScoreNum >= 80) scoreBadgeColor = 'border-blue-400 bg-blue-50/30 text-blue-900 font-semibold';
                      else if (currentScoreNum >= 60) scoreBadgeColor = 'border-amber-400 bg-amber-50/30 text-amber-900';
                      else scoreBadgeColor = 'border-rose-400 bg-rose-50/30 text-rose-900 font-bold';
                    }

                    return (
                      <React.Fragment key={row.student.id}>
                        <tr className={`hover:bg-slate-50/60 transition ${row.isExpanded ? 'bg-indigo-50/20' : ''}`}>
                          {/* 1. Index */}
                          <td className="py-3 px-4 text-center text-xs font-medium text-slate-400">
                            {idx + 1}
                          </td>

                          {/* 2. Student info */}
                          <td className="py-3 px-4">
                            <div className="flex items-center space-x-2.5">
                              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-xs shrink-0">
                                {row.student.name.slice(0, 1)}
                              </div>
                              <div>
                                <div className="font-semibold text-slate-900 flex items-center space-x-1.5">
                                  <span>{row.student.name}</span>
                                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-normal ${
                                    row.student.gender === 'female' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
                                  }`}>
                                    {row.student.gender === 'female' ? '女' : '男'}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-400">
                                  {row.student.studentNo || `ID: ${row.student.id.slice(-4)}`}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 3. Attendance */}
                          <td className="py-3 px-3">
                            <select
                              value={row.attendance}
                              onChange={e => handleRowAttendanceChange(idx, e.target.value as any)}
                              className="text-xs font-medium px-2 py-1 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none"
                            >
                              <option value="present">出席</option>
                              <option value="leave">请假</option>
                              <option value="absent">旷考</option>
                            </select>
                          </td>

                          {/* 4. Score Input */}
                          <td className="py-3 px-4">
                            <div className="relative flex items-center">
                              <input
                                type="text"
                                id={`input-score-${row.student.id}`}
                                disabled={row.attendance !== 'present'}
                                value={row.score}
                                onChange={e => handleRowScoreChange(idx, e.target.value)}
                                placeholder="0-100"
                                className={`w-24 px-3 py-1.5 rounded-lg border text-sm text-center font-mono ${scoreBadgeColor} disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2`}
                              />
                              <span className="ml-1.5 text-xs text-slate-400 font-medium">分</span>
                            </div>
                          </td>

                          {/* 5. Previous Score & Delta Trend */}
                          <td className="py-3 px-4">
                            {prevRecord ? (
                              <div className="text-xs">
                                <div className="text-slate-500">
                                  {prevRecord.unit}: <strong className="text-slate-700">{prevRecord.score}分</strong>
                                </div>
                                {delta !== null && (
                                  <div className="mt-0.5 flex items-center font-semibold">
                                    {delta > 0 ? (
                                      <span className="text-emerald-600 flex items-center">
                                        <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                                        提升 +{delta} 分
                                      </span>
                                    ) : delta < 0 ? (
                                      <span className="text-rose-600 flex items-center">
                                        <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                                        下滑 {delta} 分
                                      </span>
                                    ) : (
                                      <span className="text-slate-400 flex items-center">
                                        <Minus className="w-3 h-3 mr-0.5" />
                                        保持持平
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">首次参评</span>
                            )}
                          </td>

                          {/* 6. Quick Weak Points Chips */}
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {row.weakPoints.map(tag => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200/60"
                                >
                                  {tag}
                                  <button
                                    type="button"
                                    onClick={() => toggleWeakPointTag(idx, tag)}
                                    className="ml-1 text-amber-500 hover:text-amber-800"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}

                              {/* Button to open tag selector */}
                              <button
                                type="button"
                                id={`btn-add-tag-${row.student.id}`}
                                onClick={() => setActiveTagPickerIndex(activeTagPickerIndex === idx ? null : idx)}
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition"
                              >
                                <Tag className="w-3 h-3 mr-1" />
                                {row.weakPoints.length === 0 ? '+ 标记失分点' : '+ 添加'}
                              </button>
                            </div>
                          </td>

                          {/* 7. Expand Details Toggle */}
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => toggleRowExpand(idx)}
                              className="inline-flex items-center text-xs font-medium text-indigo-600 hover:text-indigo-800 py-1 px-2 rounded hover:bg-indigo-50 transition"
                            >
                              {row.isExpanded ? (
                                <>
                                  收起 <ChevronUp className="w-3.5 h-3.5 ml-1" />
                                </>
                              ) : (
                                <>
                                  展开评析 <ChevronDown className="w-3.5 h-3.5 ml-1" />
                                </>
                              )}
                            </button>
                          </td>
                        </tr>

                        {/* Expandable row for detailed mistake analysis & teacher remarks */}
                        {row.isExpanded && (
                          <tr className="bg-indigo-50/30 border-b border-indigo-100/60">
                            <td colSpan={7} className="p-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-3.5 rounded-lg border border-indigo-100 shadow-2xs">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    📝 失分点具体描述 (如具体题目、失分原因、混淆概念)
                                  </label>
                                  <textarea
                                    value={row.mistakeDetails}
                                    onChange={e => {
                                      const updated = [...rows];
                                      updated[idx].mistakeDetails = e.target.value;
                                      setRows(updated);
                                    }}
                                    rows={2}
                                    placeholder="例如：单项选择第4题现在完成时与过去时混淆；阅读推断题漏看not；作文句子缺连词。"
                                    className="w-full p-2 text-xs border border-slate-200 rounded-md focus:ring-1 focus:ring-indigo-500 text-slate-800"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    💡 针对性辅导建议与评语 (反馈给家长与学员)
                                  </label>
                                  <textarea
                                    value={row.teacherRemark}
                                    onChange={e => {
                                      const updated = [...rows];
                                      updated[idx].teacherRemark = e.target.value;
                                      setRows(updated);
                                    }}
                                    rows={2}
                                    placeholder="例如：本次词汇掌握扎实，需多注意审题习惯；建议每天安排10分钟阅读训练。"
                                    className="w-full p-2 text-xs border border-slate-200 rounded-md focus:ring-1 focus:ring-indigo-500 text-slate-800"
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions Bar */}
            <div className="bg-slate-50 border-t border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-500 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>
                  已就绪 <strong className="text-slate-800">{rows.filter(r => r.score !== '').length}</strong> / {rows.length} 位学员成绩
                </span>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  清空重置
                </button>
                <button
                  type="submit"
                  id="btn-submit-score-batch"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg shadow-sm hover:shadow transition flex items-center"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-1.5" />
                  确认归档入库 ({rows.length}人)
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Floating Tag Picker Drawer/Modal */}
      {activeTagPickerIndex !== null && rows[activeTagPickerIndex] && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 shadow-xl border border-slate-200 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center">
                  <Tag className="w-4 h-4 mr-1.5 text-indigo-600" />
                  为【{rows[activeTagPickerIndex].student.name}】选择失分/薄弱点标签
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  点击快速勾选，支持多选，便于系统生成学情统计和针对性弱项雷达
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTagPickerIndex(null)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1"
              >
                ×
              </button>
            </div>

            {/* Tag Categories */}
            <div className="py-4 space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
              {weakPointCategories.map(cat => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 tracking-wider">
                    {cat.category}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.tags.map(t => {
                      const isSelected = rows[activeTagPickerIndex].weakPoints.includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleWeakPointTag(activeTagPickerIndex, t)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {isSelected && '✓ '}
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Custom Tag Input */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  自定义新增失分点标签:
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={e => setCustomTagInput(e.target.value)}
                    placeholder="输入个性化失分点，如：第3单元听力口音不适应"
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag(activeTagPickerIndex);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCustomTag(activeTagPickerIndex)}
                    className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-medium hover:bg-slate-900 transition"
                  >
                    添加并应用
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
              <span className="text-xs text-slate-500">
                已选中 <strong className="text-indigo-600">{rows[activeTagPickerIndex].weakPoints.length}</strong> 个标签
              </span>
              <button
                type="button"
                onClick={() => setActiveTagPickerIndex(null)}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition"
              >
                完成选择
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {savedSuccessModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center shadow-xl border border-slate-200 animate-in fade-in zoom-in duration-200">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="w-8 h-8" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 flex items-center justify-center gap-2">
              <span>🎉 成绩登记与归档成功！</span>
            </h3>
            <div className="mt-1 flex items-center justify-center gap-1.5">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                savedSuccessModal.category === 'public_school' ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'
              }`}>
                {savedSuccessModal.category === 'public_school' ? '🏫 公立学校考试' : '🏢 机构内部测试'}
              </span>
              <span className="text-xs text-slate-500">已独立存入档案库</span>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 my-4 grid grid-cols-3 gap-2 text-center border border-slate-100">
              <div>
                <div className="text-xs text-slate-400">录入人次</div>
                <div className="text-lg font-bold text-slate-800">{savedSuccessModal.count} 人</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">班级平均分</div>
                <div className="text-lg font-bold text-indigo-600">{savedSuccessModal.avg} 分</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">最高分</div>
                <div className="text-lg font-bold text-amber-600">
                  {savedSuccessModal.highest ? `${savedSuccessModal.highest.score}分` : '-'}
                </div>
              </div>
            </div>

            <div className="space-y-2 mt-5">
              <button
                type="button"
                onClick={() => {
                  setSavedSuccessModal(null);
                  if (onNavigateToRanking) onNavigateToRanking();
                }}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-xs transition"
              >
                查看实时进退步与荣誉榜 ➔
              </button>

              <button
                type="button"
                onClick={() => {
                  setSavedSuccessModal(null);
                  if (onNavigateToQuery) onNavigateToQuery();
                }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition"
              >
                前往档案明细与查询
              </button>

              <button
                type="button"
                onClick={handleResetForm}
                className="w-full py-1.5 text-xs text-slate-400 hover:text-slate-600"
              >
                继续录入下一批
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
