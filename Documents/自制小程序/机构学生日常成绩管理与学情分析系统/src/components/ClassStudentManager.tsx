import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import { ClassGroup, Student } from '../types';
import { StudentReportModal } from './StudentReportModal';
import { ExcelStudentImportModal } from './ExcelStudentImportModal';
import { StudentTransferModal } from './StudentTransferModal';
import { ConfirmDialog } from './ConfirmDialog';
import {
  Users,
  GraduationCap,
  Plus,
  Trash2,
  Edit,
  UserPlus,
  FileText,
  Search,
  CheckCircle,
  Layers,
  Phone,
  Calendar,
  Eye,
  Sparkles,
  ArrowRightLeft,
  FileSpreadsheet,
  Download,
  CheckSquare,
  Square,
  AlertCircle,
  CheckCircle2,
  Info
} from 'lucide-react';

export const ClassStudentManager: React.FC = () => {
  const {
    classes,
    students,
    scoreRecords,
    levels,
    teachers,
    addClass,
    updateClass,
    deleteClass,
    addStudent,
    updateStudent,
    deleteStudent,
    batchAddStudents,
    batchDeleteStudents,
    clearStudentsAndClasses
  } = useApp();

  const [activeTab, setActiveTab] = useState<'classes' | 'students'>('classes');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [searchStudentQuery, setSearchStudentQuery] = useState<string>('');

  // Modals
  const [isAddClassModalOpen, setIsAddClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassGroup | null>(null);

  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [isBatchAddModalOpen, setIsBatchAddModalOpen] = useState(false);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false);
  const [excelImportDefaultClassId, setExcelImportDefaultClassId] = useState<string>('');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Transfer Modal State
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferTargetStudent, setTransferTargetStudent] = useState<Student | null>(null);

  // Batch Selection State
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Selected Student for Dossier
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<Student | null>(null);

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<{ text: string; type?: 'success' | 'info' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // In-App Confirm Dialog State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string | React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // New Class Form State
  const [newClassForm, setNewClassForm] = useState({
    name: '',
    level: 'BF1',
    teacherName: ''
  });

  // New Single Student Form State
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    gender: 'male' as 'male' | 'female',
    studentNo: '',
    phone: '',
    parentContact: '',
    classId: '',
    currentLevel: 'BF1',
    enrolledDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  // Batch Add State
  const [batchClassId, setBatchClassId] = useState<string>('');
  const [batchNamesText, setBatchNamesText] = useState<string>('');

  // Filtered Students
  const filteredStudents = students.filter(s => {
    if (selectedClassFilter !== 'all' && s.classId !== selectedClassFilter) return false;
    if (
      searchStudentQuery.trim() &&
      !s.name.toLowerCase().includes(searchStudentQuery.trim().toLowerCase()) &&
      !s.studentNo?.toLowerCase().includes(searchStudentQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  // Toggle single student selection
  const handleToggleSelectStudent = (id: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Toggle select all filtered students
  const handleToggleSelectAll = () => {
    const allFilteredIds = filteredStudents.map(s => s.id);
    const allSelected = allFilteredIds.every(id => selectedStudentIds.includes(id));
    if (allSelected) {
      setSelectedStudentIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      setSelectedStudentIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  // Open single student transfer
  const handleOpenSingleTransfer = (student: Student) => {
    setTransferTargetStudent(student);
    setIsTransferModalOpen(true);
  };

  // Open batch student transfer
  const handleOpenBatchTransfer = () => {
    if (selectedStudentIds.length === 0) return;
    setTransferTargetStudent(null);
    setIsTransferModalOpen(true);
  };

  // Batch Delete Students
  const handleBatchDelete = () => {
    if (selectedStudentIds.length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: `确定批量删除选中的 ${selectedStudentIds.length} 位学员？`,
      message: `将从花名册中彻底移除选中的 ${selectedStudentIds.length} 位学员档案及其全部考评记录。\n\n此操作不可撤销，确定执行吗？`,
      confirmText: `确认删除 (${selectedStudentIds.length}人)`,
      variant: 'danger',
      onConfirm: () => {
        const count = selectedStudentIds.length;
        batchDeleteStudents(selectedStudentIds);
        setSelectedStudentIds([]);
        showToast(`已成功批量删除 ${count} 位学员档案`, 'success');
      }
    });
  };

  // Clear all students and classes
  const handleClearAllStudentsAndClasses = () => {
    if (classes.length === 0 && students.length === 0) {
      showToast('当前系统内暂无班级与学生数据，无需清空。', 'info');
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: '【清空重置确认】仅清空学生名单与班级',
      message: `系统将一键清空全部学员花名册（共 ${students.length} 人）、在教班级（共 ${classes.length} 个）以及关联的历史考评记录。\n\n✅ 级别字典 (BF1-E4)、考核单元、任课教师名录和失分标签库将完整保留！\n\n此操作不可逆，确定清空吗？`,
      confirmText: '确认清空名单与班级',
      variant: 'danger',
      onConfirm: () => {
        clearStudentsAndClasses();
        setSelectedStudentIds([]);
        showToast('已成功清空所有学生名单和班级数据！系统字典配置已完整保留。', 'success');
      }
    });
  };

  // Export Roster to Excel
  const handleExportRosterExcel = () => {
    const listToExport = selectedStudentIds.length > 0
      ? students.filter(s => selectedStudentIds.includes(s.id))
      : filteredStudents;

    if (listToExport.length === 0) {
      showToast('没有可导出的学员数据！', 'info');
      return;
    }

    const data = listToExport.map((s, idx) => {
      const cls = classes.find(c => c.id === s.classId);
      const studentRecords = scoreRecords.filter(r => r.studentId === s.id);
      const avg = studentRecords.length > 0
        ? (studentRecords.reduce((a, b) => a + b.score, 0) / studentRecords.length).toFixed(1)
        : '-';

      return {
        '序号': idx + 1,
        '学号': s.studentNo,
        '姓名': s.name,
        '性别': s.gender === 'female' ? '女' : '男',
        '所属班级': cls?.name || '待分班',
        '在读级别': s.currentLevel,
        '任课老师': cls?.teacherName || '-',
        '联系电话': s.phone || '',
        '家长联系人': s.parentContact || '',
        '测评次数': studentRecords.length,
        '历史均分': avg,
        '学习特点与备注': s.notes || '',
        '建档日期': s.enrolledDate || ''
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 8 },  // 序号
      { wch: 14 }, // 学号
      { wch: 12 }, // 姓名
      { wch: 8 },  // 性别
      { wch: 24 }, // 所属班级
      { wch: 12 }, // 在读级别
      { wch: 14 }, // 任课老师
      { wch: 16 }, // 联系电话
      { wch: 20 }, // 家长联系人
      { wch: 10 }, // 测评次数
      { wch: 10 }, // 历史均分
      { wch: 30 }, // 学习特点与备注
      { wch: 14 }  // 建档日期
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '学员花名册');
    const filterName = selectedClassFilter !== 'all'
      ? (classes.find(c => c.id === selectedClassFilter)?.name || '班级')
      : '全校学员';
    XLSX.writeFile(workbook, `EduTrack_花名册_${filterName}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Handle Add Class
  const handleSaveNewClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassForm.name.trim()) return;
    addClass({
      name: newClassForm.name.trim(),
      level: newClassForm.level,
      teacherName: newClassForm.teacherName || teachers[0] || '主讲老师'
    });
    setIsAddClassModalOpen(false);
    setNewClassForm({
      name: '',
      level: 'BF1',
      teacherName: ''
    });
  };

  // Handle Add Single Student
  const handleSaveNewStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentForm.name.trim() || !newStudentForm.classId) {
      showToast('请填写学员姓名并选择所属班级', 'error');
      return;
    }
    addStudent({
      name: newStudentForm.name.trim(),
      gender: newStudentForm.gender,
      studentNo: newStudentForm.studentNo || `ST${Math.floor(100000 + Math.random() * 900000)}`,
      phone: newStudentForm.phone,
      parentContact: newStudentForm.parentContact,
      classId: newStudentForm.classId,
      currentLevel: newStudentForm.currentLevel,
      enrolledDate: newStudentForm.enrolledDate,
      notes: newStudentForm.notes
    });
    setIsAddStudentModalOpen(false);
    showToast(`已成功添加学员【${newStudentForm.name.trim()}】`, 'success');
    setNewStudentForm({
      name: '',
      gender: 'male',
      studentNo: '',
      phone: '',
      parentContact: '',
      classId: '',
      currentLevel: 'BF1',
      enrolledDate: new Date().toISOString().split('T')[0],
      notes: ''
    });
  };

  // Handle Batch Import Students (Text Paste)
  const handleBatchImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchClassId) {
      showToast('请选择需要导入的目标班级', 'error');
      return;
    }
    const lines = batchNamesText
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);

    if (lines.length === 0) {
      showToast('请输入至少一个学员姓名', 'error');
      return;
    }

    const targetClass = classes.find(c => c.id === batchClassId);
    const defaultLevel = targetClass?.level || 'BF1';

    const newBatch: Omit<Student, 'id'>[] = lines.map((line, idx) => {
      const name = line.split(/[,，\t]/)[0].trim();

      return {
        name,
        gender: 'male',
        studentNo: `ST${Date.now().toString().slice(-4)}${String(idx + 1).padStart(3, '0')}`,
        classId: batchClassId,
        currentLevel: defaultLevel,
        enrolledDate: new Date().toISOString().split('T')[0],
        notes: '批量快速录入'
      };
    });

    batchAddStudents(newBatch);
    setIsBatchAddModalOpen(false);
    setBatchNamesText('');
    showToast(`成功批量录入 ${newBatch.length} 位学员！`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Toast notification message */}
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
            ) : toastMessage.type === 'info' ? (
              <Info className="w-4 h-4 text-sky-600 shrink-0" />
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

      {/* Header & Tab Toggle */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <Users className="w-5 h-5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                机构班级与学员教务花名册
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              管理机构班级建制、分级设定（BF/NM/E系列）、任课老师分配及学员花名册批量导入。
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('classes')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'classes'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🏫 班级管理 ({classes.length})
              </button>
              <button
                onClick={() => setActiveTab('students')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'students'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                👥 学员花名册 ({students.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 1. CLASSES TAB */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center">
              <GraduationCap className="w-4 h-4 mr-1.5 text-indigo-600" />
              在教班级列表 ({classes.length}个)
            </h3>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearAllStudentsAndClasses}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center transition shadow-2xs"
                title="一键清空全部学生名单与班级数据（保留字典）"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-600" />
                清空名单与班级
              </button>

              <button
                onClick={() => setIsAddClassModalOpen(true)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center shadow-xs transition"
              >
                <Plus className="w-4 h-4 mr-1" />
                新建教学班级
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map(cls => {
              const classStudents = students.filter(s => s.classId === cls.id);
              const classRecords = scoreRecords.filter(r => r.classId === cls.id);
              const avgScore = classRecords.length > 0
                ? (classRecords.reduce((a, b) => a + b.score, 0) / classRecords.length).toFixed(1)
                : '-';

              return (
                <div
                  key={cls.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                        {cls.level} 级别
                      </span>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => setEditingClass(cls)}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                          title="编辑班级"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setConfirmModal({
                              isOpen: true,
                              title: `确定解散并删除【${cls.name}】？`,
                              message: `删除班级【${cls.name}】（任课老师：${cls.teacherName}）将同步移除该班级档案。\n该班级下的学员可以随时重新分班。\n\n确定执行删除吗？`,
                              confirmText: '确认删除班级',
                              variant: 'danger',
                              onConfirm: () => {
                                deleteClass(cls.id);
                                showToast(`已成功删除班级【${cls.name}】`, 'success');
                              }
                            });
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="删除班级"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-base font-bold text-slate-900 mt-2.5">{cls.name}</h4>
                    <div className="text-xs text-slate-500 mt-1 space-y-1">
                      <div>👨‍🏫 任课老师: <strong className="text-slate-700">{cls.teacherName}</strong></div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-lg p-2.5 my-3.5 text-center text-xs">
                      <div>
                        <div className="text-slate-400 text-[10px]">在读学员</div>
                        <div className="font-bold text-slate-800 text-sm">{classStudents.length} 人</div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-[10px]">班级均分</div>
                        <div className="font-bold text-indigo-600 text-sm">{avgScore} 分</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <button
                      onClick={() => {
                        setSelectedClassFilter(cls.id);
                        setActiveTab('students');
                      }}
                      className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center"
                    >
                      查看学员名单 ({classStudents.length}人) ➔
                    </button>

                    <button
                      onClick={() => {
                        setExcelImportDefaultClassId(cls.id);
                        setIsExcelImportModalOpen(true);
                      }}
                      className="text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded font-medium flex items-center border border-emerald-200 transition"
                      title="批量导入学员至该班"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                      Excel导入学员
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. STUDENTS TAB */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          {/* Action & Filter Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Filter Class */}
              <div className="flex items-center space-x-1.5 text-xs">
                <span className="text-slate-500 font-medium">班级筛选:</span>
                <select
                  value={selectedClassFilter}
                  onChange={e => {
                    setSelectedClassFilter(e.target.value);
                    setSelectedStudentIds([]);
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white"
                >
                  <option value="all">全部学员 ({students.length}人)</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Search */}
              <div className="relative">
                <input
                  type="text"
                  value={searchStudentQuery}
                  onChange={e => setSearchStudentQuery(e.target.value)}
                  placeholder="搜索学员姓名 / 学号..."
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 focus:bg-white focus:outline-indigo-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Excel Import Button */}
              <button
                onClick={() => {
                  setExcelImportDefaultClassId(selectedClassFilter !== 'all' ? selectedClassFilter : (classes[0]?.id || ''));
                  setIsExcelImportModalOpen(true);
                }}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center shadow-xs transition"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />
                Excel 批量导入学员
              </button>

              {/* Paste Import */}
              <button
                onClick={() => {
                  setBatchClassId(selectedClassFilter !== 'all' ? selectedClassFilter : (classes[0]?.id || ''));
                  setIsBatchAddModalOpen(true);
                }}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold flex items-center transition"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                快速粘贴名单
              </button>

              {/* Single Add */}
              <button
                onClick={() => {
                  setNewStudentForm(prev => ({
                    ...prev,
                    classId: selectedClassFilter !== 'all' ? selectedClassFilter : (classes[0]?.id || '')
                  }));
                  setIsAddStudentModalOpen(true);
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center shadow-xs transition"
              >
                <UserPlus className="w-3.5 h-3.5 mr-1" />
                添加学员
              </button>

              {/* Export Roster */}
              <button
                onClick={handleExportRosterExcel}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center transition"
                title="导出学员花名册为 Excel 表格"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-slate-600" />
                导出花名册
              </button>

              {/* Clear Roster & Classes Button */}
              <button
                type="button"
                onClick={handleClearAllStudentsAndClasses}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center transition shadow-2xs"
                title="一键清空全部学生名单与班级数据（保留字典）"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-600" />
                清空名单与班级
              </button>
            </div>
          </div>

          {/* Batch Actions Bar (when students are selected) */}
          {selectedStudentIds.length > 0 && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in shadow-xs">
              <div className="flex items-center space-x-2 text-xs text-indigo-900 font-medium">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold">
                  {selectedStudentIds.length}
                </span>
                <span>已选中 <strong>{selectedStudentIds.length}</strong> 位学员档案</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleOpenBatchTransfer}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold flex items-center shadow-xs transition"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" />
                  批量换班 / 转班 ({selectedStudentIds.length}人)
                </button>

                <button
                  onClick={handleExportRosterExcel}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium flex items-center transition"
                >
                  <Download className="w-3.5 h-3.5 mr-1 text-slate-500" />
                  导出选中学员
                </button>

                <button
                  onClick={handleBatchDelete}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-medium flex items-center transition"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-600" />
                  批量删除
                </button>

                <button
                  onClick={() => setSelectedStudentIds([])}
                  className="px-2.5 py-1.5 text-slate-500 hover:text-slate-700 text-xs font-medium transition"
                >
                  取消全选
                </button>
              </div>
            </div>
          )}

          {/* Students Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredStudents.length > 0 &&
                          filteredStudents.every(s => selectedStudentIds.includes(s.id))
                        }
                        onChange={handleToggleSelectAll}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        title="全选 / 取消全选"
                      />
                    </th>
                    <th className="py-2.5 px-3 w-12 text-center">序号</th>
                    <th className="py-2.5 px-4 w-40">学员姓名 / 学号</th>
                    <th className="py-2.5 px-4 w-44">所属班级</th>
                    <th className="py-2.5 px-3 w-24">在读级别</th>
                    <th className="py-2.5 px-4 w-40">家长联系方式</th>
                    <th className="py-2.5 px-4 w-28 text-center">测评均分</th>
                    <th className="py-2.5 px-4">学习特征与备注</th>
                    <th className="py-2.5 px-4 w-36 text-right">教务操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto mb-2 text-slate-300 opacity-60" />
                        暂无符合条件的学员档案，可点击上方按钮批量导入或新增
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student, idx) => {
                      const studentRecords = scoreRecords.filter(r => r.studentId === student.id);
                      const avg = studentRecords.length > 0
                        ? (studentRecords.reduce((a, b) => a + b.score, 0) / studentRecords.length).toFixed(1)
                        : '-';
                      const targetClass = classes.find(c => c.id === student.classId);
                      const isSelected = selectedStudentIds.includes(student.id);

                      return (
                        <tr
                          key={student.id}
                          className={`hover:bg-slate-50 transition ${
                            isSelected ? 'bg-indigo-50/40' : ''
                          }`}
                        >
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectStudent(student.id)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 text-center text-slate-400">{idx + 1}</td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 text-sm flex items-center space-x-1.5">
                              <span>{student.name}</span>
                              <span className={`text-[10px] px-1.5 py-0.2 rounded font-normal ${
                                student.gender === 'female' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
                              }`}>
                                {student.gender === 'female' ? '女' : '男'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">{student.studentNo}</div>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700">
                            {targetClass?.name || <span className="text-amber-600 font-normal">待分班</span>}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[11px]">
                              {student.currentLevel}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {student.parentContact || student.phone || '-'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="font-bold text-indigo-700">{avg}</span>{' '}
                            <span className="text-[10px] text-slate-400">({studentRecords.length}次)</span>
                          </td>
                          <td className="py-3 px-4 text-slate-500 line-clamp-1 max-w-xs">
                            {student.notes || '-'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1">
                              {/* 1. Report Dossier */}
                              <button
                                onClick={() => setSelectedStudentForReport(student)}
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded"
                                title="查看学情报告单"
                              >
                                <FileText className="w-4 h-4" />
                              </button>

                              {/* 2. Transfer / Switch Class */}
                              <button
                                onClick={() => handleOpenSingleTransfer(student)}
                                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded"
                                title="办理换班 / 调班"
                              >
                                <ArrowRightLeft className="w-4 h-4" />
                              </button>

                              {/* 3. Edit */}
                              <button
                                onClick={() => setEditingStudent(student)}
                                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"
                                title="编辑学员档案"
                              >
                                <Edit className="w-4 h-4" />
                              </button>

                              {/* 4. Delete */}
                              <button
                                onClick={() => {
                                  setConfirmModal({
                                    isOpen: true,
                                    title: `确定删除学员【${student.name}】？`,
                                    message: `将从花名册中彻底删除学员【${student.name}】（学号：${student.studentNo}）及其全部考评档案。\n\n此操作不可撤销，确认删除吗？`,
                                    confirmText: '确认删除学员',
                                    variant: 'danger',
                                    onConfirm: () => {
                                      deleteStudent(student.id);
                                      setSelectedStudentIds(prev => prev.filter(id => id !== student.id));
                                      showToast(`已成功删除学员【${student.name}】`, 'success');
                                    }
                                  });
                                }}
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded"
                                title="删除学员"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Add New Class */}
      {isAddClassModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center">
              <GraduationCap className="w-4 h-4 mr-1.5 text-indigo-600" />
              新建教学班级
            </h3>
            <form onSubmit={handleSaveNewClass} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">班级名称 *</label>
                <input
                  type="text"
                  required
                  value={newClassForm.name}
                  onChange={e => setNewClassForm({ ...newClassForm, name: e.target.value })}
                  placeholder="例如：BF3-核心强化周末A班"
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">考核级别 (Level) *</label>
                  <select
                    value={newClassForm.level}
                    onChange={e => setNewClassForm({ ...newClassForm, level: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-lg text-xs"
                  >
                    {levels.map(l => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">任课主讲老师 *</label>
                  <select
                    value={newClassForm.teacherName}
                    onChange={e => setNewClassForm({ ...newClassForm, teacherName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-lg text-xs"
                  >
                    {teachers.map(t => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddClassModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
                >
                  确认创建班级
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Class */}
      {editingClass && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              编辑班级信息: {editingClass.name}
            </h3>
            <form
              onSubmit={e => {
                e.preventDefault();
                updateClass(editingClass.id, editingClass);
                setEditingClass(null);
              }}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">班级名称</label>
                <input
                  type="text"
                  value={editingClass.name}
                  onChange={e => setEditingClass({ ...editingClass, name: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">级别 (Level)</label>
                  <select
                    value={editingClass.level}
                    onChange={e => setEditingClass({ ...editingClass, level: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                  >
                    {levels.map(l => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">任课老师</label>
                  <select
                    value={editingClass.teacherName}
                    onChange={e => setEditingClass({ ...editingClass, teacherName: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                  >
                    {teachers.map(t => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
                >
                  保存修改
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Add Single Student */}
      {isAddStudentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center">
              <UserPlus className="w-4 h-4 mr-1.5 text-indigo-600" />
              录入新学员档案
            </h3>

            <form onSubmit={handleSaveNewStudent} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">学员姓名 *</label>
                  <input
                    type="text"
                    required
                    value={newStudentForm.name}
                    onChange={e => setNewStudentForm({ ...newStudentForm, name: e.target.value })}
                    placeholder="例如：林子轩"
                    className="w-full p-2.5 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">性别</label>
                  <select
                    value={newStudentForm.gender}
                    onChange={e =>
                      setNewStudentForm({ ...newStudentForm, gender: e.target.value as any })
                    }
                    className="w-full p-2.5 border border-slate-200 rounded-lg"
                  >
                    <option value="male">男</option>
                    <option value="female">女</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">分配班级 *</label>
                  <select
                    required
                    value={newStudentForm.classId}
                    onChange={e => setNewStudentForm({ ...newStudentForm, classId: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-lg"
                  >
                    <option value="">请选择班级...</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">初始级别 (Level)</label>
                  <select
                    value={newStudentForm.currentLevel}
                    onChange={e =>
                      setNewStudentForm({ ...newStudentForm, currentLevel: e.target.value })
                    }
                    className="w-full p-2.5 border border-slate-200 rounded-lg"
                  >
                    {levels.map(l => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">学员学号 (可选)</label>
                  <input
                    type="text"
                    value={newStudentForm.studentNo}
                    onChange={e => setNewStudentForm({ ...newStudentForm, studentNo: e.target.value })}
                    placeholder="留空自动生成"
                    className="w-full p-2.5 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">家长联系方式</label>
                  <input
                    type="text"
                    value={newStudentForm.parentContact}
                    onChange={e =>
                      setNewStudentForm({ ...newStudentForm, parentContact: e.target.value })
                    }
                    placeholder="例如：林妈妈 (13800138000)"
                    className="w-full p-2.5 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">学习习惯与特点备注</label>
                <textarea
                  value={newStudentForm.notes}
                  onChange={e => setNewStudentForm({ ...newStudentForm, notes: e.target.value })}
                  rows={2}
                  placeholder="例如：听力语感好，语法基础需加强；性格开朗。"
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddStudentModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
                >
                  保存学员档案
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Batch Import Students */}
      {isBatchAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center">
              <Sparkles className="w-4 h-4 mr-1.5 text-indigo-600" />
              批量快速粘贴导入学员名单
            </h3>

            <form onSubmit={handleBatchImport} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">导入至目标班级 *</label>
                <select
                  required
                  value={batchClassId}
                  onChange={e => setBatchClassId(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs font-medium"
                >
                  <option value="">请选择目标班级...</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.level})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  粘贴学员姓名列表 (每行一位学员姓名):
                </label>
                <textarea
                  required
                  value={batchNamesText}
                  onChange={e => setBatchNamesText(e.target.value)}
                  rows={8}
                  placeholder={`例如直接复制粘贴学生名单：
张子涵
李俊宇
王梓萱
陈奕辰
赵浩然`}
                  className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="text-[11px] text-slate-500">
                💡 提示：系统将自动为每位学员生成专属学号，并分配至该班级默认考核级别。
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsBatchAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
                >
                  立即批量导入
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 5: Edit Student */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              编辑学员档案: {editingStudent.name}
            </h3>

            <form
              onSubmit={e => {
                e.preventDefault();
                updateStudent(editingStudent.id, editingStudent);
                setEditingStudent(null);
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">姓名</label>
                  <input
                    type="text"
                    value={editingStudent.name}
                    onChange={e =>
                      setEditingStudent({ ...editingStudent, name: e.target.value })
                    }
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">性别</label>
                  <select
                    value={editingStudent.gender}
                    onChange={e =>
                      setEditingStudent({ ...editingStudent, gender: e.target.value as any })
                    }
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  >
                    <option value="male">男</option>
                    <option value="female">女</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">所属班级</label>
                  <select
                    value={editingStudent.classId}
                    onChange={e =>
                      setEditingStudent({ ...editingStudent, classId: e.target.value })
                    }
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  >
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">在读级别</label>
                  <select
                    value={editingStudent.currentLevel}
                    onChange={e =>
                      setEditingStudent({ ...editingStudent, currentLevel: e.target.value })
                    }
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  >
                    {levels.map(l => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">学号</label>
                  <input
                    type="text"
                    value={editingStudent.studentNo || ''}
                    onChange={e =>
                      setEditingStudent({ ...editingStudent, studentNo: e.target.value })
                    }
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">家长联系</label>
                  <input
                    type="text"
                    value={editingStudent.parentContact || ''}
                    onChange={e =>
                      setEditingStudent({ ...editingStudent, parentContact: e.target.value })
                    }
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">备注说明</label>
                <textarea
                  value={editingStudent.notes || ''}
                  onChange={e =>
                    setEditingStudent({ ...editingStudent, notes: e.target.value })
                  }
                  rows={2}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
                >
                  保存修改
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Student Report Card Modal */}
      {selectedStudentForReport && (
        <StudentReportModal
          student={selectedStudentForReport}
          records={scoreRecords.filter(r => r.studentId === selectedStudentForReport.id)}
          onClose={() => setSelectedStudentForReport(null)}
        />
      )}

      {/* Excel Student Batch Import Modal */}
      <ExcelStudentImportModal
        isOpen={isExcelImportModalOpen}
        onClose={() => setIsExcelImportModalOpen(false)}
        defaultClassId={excelImportDefaultClassId}
      />

      {/* Student Transfer / Batch Transfer Modal */}
      <StudentTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => {
          setIsTransferModalOpen(false);
          setTransferTargetStudent(null);
        }}
        targetStudent={transferTargetStudent}
        targetStudents={
          transferTargetStudent
            ? undefined
            : students.filter(s => selectedStudentIds.includes(s.id))
        }
        onSuccess={() => {
          setSelectedStudentIds([]);
        }}
      />

      {/* Global In-App Confirmation Modal */}
      <ConfirmDialog
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
