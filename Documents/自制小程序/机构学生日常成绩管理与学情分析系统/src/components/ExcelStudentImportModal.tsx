import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import { Student, ClassGroup } from '../types';
import confetti from 'canvas-confetti';
import {
  FileSpreadsheet,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
  Sparkles,
  Layers,
  ArrowRight,
  RefreshCw,
  Info,
  X,
  Check
} from 'lucide-react';

interface ParsedStudentRow {
  uid: string;
  selected: boolean;
  name: string;
  classNameRaw: string;
  matchedClassId: string;
  teacherName: string;
  level: string;
  notes: string;
  status: 'valid' | 'warning' | 'error';
  statusMessage: string;
  isNewClass?: boolean;
}

interface ExcelStudentImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultClassId?: string;
}

export const ExcelStudentImportModal: React.FC<ExcelStudentImportModalProps> = ({
  isOpen,
  onClose,
  defaultClassId
}) => {
  const { classes, students, levels, teachers, batchAddStudents, batchAddClasses } = useApp();

  const [step, setStep] = useState<'upload' | 'preview' | 'success'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [globalClassOverride, setGlobalClassOverride] = useState<string>(defaultClassId || '');
  const [filterStatus, setFilterStatus] = useState<'all' | 'valid' | 'warning' | 'error'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<{ count: number; classesCount: number; newClassesCount: number }>({
    count: 0,
    classesCount: 0,
    newClassesCount: 0
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // 1. Download Standard Excel Template
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        '姓名(必填)': '张子涵',
        '所属班级(必填)': classes[0]?.name || 'BF1-核心启蒙周末A班',
        '任课老师(可选)': classes[0]?.teacherName || '张老师',
        '在读级别(如BF1/E2)': classes[0]?.level || 'BF1',
        '学习特点与备注(可选)': '听力语感佳，专注力高'
      },
      {
        '姓名(必填)': '李俊宇',
        '所属班级(必填)': 'NM-新苗探索周中班',
        '任课老师(可选)': '李老师',
        '在读级别(如BF1/E2)': 'NM',
        '学习特点与备注(可选)': '词汇记忆快，表格中若无此班系统将自动新建'
      },
      {
        '姓名(必填)': '王梓萱',
        '所属班级(必填)': classes[0]?.name || 'BF1-核心启蒙周末A班',
        '任课老师(可选)': classes[0]?.teacherName || '张老师',
        '在读级别(如BF1/E2)': 'BF1',
        '学习特点与备注(可选)': '拼读需巩固，需多鼓励'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);

    // Set column widths
    worksheet['!cols'] = [
      { wch: 16 }, // 姓名
      { wch: 30 }, // 所属班级
      { wch: 16 }, // 任课老师
      { wch: 16 }, // 在读级别
      { wch: 36 }  // 学习特点与备注
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '学员花名册导入模板');
    XLSX.writeFile(workbook, 'EduTrack_学员批量导入标准模板.xlsx');
  };

  // 2. Parse Excel File
  const processExcelFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = e => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          setFileError('Excel 文件内未读取到任何有效数据，请检查表格内容！');
          return;
        }

        // Map columns with fuzzy header matching
        const rows: ParsedStudentRow[] = rawJson.map((row, idx) => {
          // Helper to find value by field aliases
          const findVal = (aliases: string[]) => {
            const key = Object.keys(row).find(k =>
              aliases.some(alias => k.toLowerCase().includes(alias.toLowerCase()))
            );
            return key ? String(row[key]).trim() : '';
          };

          const name = findVal(['姓名', '学生姓名', '学员姓名', 'Name', 'Student']);
          const classNameRaw = findVal(['班级', '班级名称', '所属班级', 'Class', 'ClassName']);
          const teacherRaw = findVal(['任课老师', '老师', '教师', '主讲老师', 'Teacher', 'Instructor']);
          const levelRaw = findVal(['级别', '当前级别', '在读级别', 'Level']);
          const notes = findVal(['学习特点与备注', '学习特点', '备注', '特点', 'Notes', 'Remark']);

          // Match class
          let matchedClass: ClassGroup | undefined;
          let isNewClass = false;
          let targetClassId = '';

          if (classNameRaw) {
            matchedClass = classes.find(
              c =>
                c.name.trim().toLowerCase() === classNameRaw.trim().toLowerCase() ||
                c.id.toLowerCase() === classNameRaw.trim().toLowerCase()
            );

            if (matchedClass) {
              targetClassId = matchedClass.id;
            } else {
              // If not found in existing classes, auto create this new class!
              isNewClass = true;
              targetClassId = `__NEW_CLASS__:${classNameRaw.trim()}`;
            }
          } else {
            // Fallback to global class override / defaultClassId / first class
            targetClassId = defaultClassId || globalClassOverride || (classes[0]?.id || '');
          }

          const targetClass = classes.find(c => c.id === targetClassId);
          const finalLevel =
            levelRaw || (targetClass ? targetClass.level : (levels[0] || 'BF1'));
          const finalTeacher =
            teacherRaw || (targetClass ? targetClass.teacherName : (teachers[0] || '主讲老师'));

          // Validation
          let status: 'valid' | 'warning' | 'error' = 'valid';
          let statusMessage = isNewClass
            ? `将自动新建班级「${classNameRaw}」`
            : '校验通过';

          if (!name) {
            status = 'error';
            statusMessage = '缺失必填学员姓名';
          } else {
            // Check duplicate names in class
            if (!isNewClass) {
              const duplicateName = students.some(
                s => s.name === name && s.classId === targetClassId
              );
              if (duplicateName) {
                status = 'warning';
                statusMessage = `班级内已有同名学员「${name}」`;
              }
            }
          }

          return {
            uid: `parsed_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 5)}`,
            selected: status !== 'error',
            name,
            classNameRaw,
            matchedClassId: targetClassId,
            teacherName: finalTeacher,
            level: finalLevel,
            notes: notes || '',
            status,
            statusMessage,
            isNewClass
          };
        });

        setParsedRows(rows);
        setStep('preview');
        setFileError(null);
      } catch (err) {
        console.error('Error parsing Excel file', err);
        setFileError('解析 Excel 文件失败，请确保文件格式正确（支持 .xlsx, .xls, .csv）！');
      }
    };

    reader.readAsBinaryString(file);
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processExcelFile(e.dataTransfer.files[0]);
    }
  };

  // Toggle single row selection
  const handleToggleRow = (uid: string) => {
    setParsedRows(prev =>
      prev.map(r => (r.uid === uid ? { ...r, selected: !r.selected } : r))
    );
  };

  // Toggle all rows selection
  const handleToggleSelectAll = (select: boolean) => {
    setParsedRows(prev =>
      prev.map(r => (r.status !== 'error' ? { ...r, selected: select } : r))
    );
  };

  // Batch update class for selected rows
  const handleBatchSetClass = (classId: string) => {
    if (!classId) return;
    const isNew = classId.startsWith('__NEW_CLASS__:');
    const newName = isNew ? classId.replace('__NEW_CLASS__:', '') : '';
    const targetCls = classes.find(c => c.id === classId);

    setParsedRows(prev =>
      prev.map(r => {
        if (!r.selected) return r;
        return {
          ...r,
          matchedClassId: classId,
          isNewClass: isNew,
          level: isNew ? r.level : (targetCls?.level || r.level),
          teacherName: isNew ? r.teacherName : (targetCls?.teacherName || r.teacherName),
          status: r.name ? 'valid' : 'error',
          statusMessage: r.name
            ? (isNew ? `将自动新建班级「${newName}」` : '已手动指派班级')
            : '缺失必填姓名'
        };
      })
    );
  };

  // Edit row field
  const handleUpdateRow = (uid: string, fields: Partial<ParsedStudentRow>) => {
    setParsedRows(prev =>
      prev.map(r => {
        if (r.uid !== uid) return r;
        const updated = { ...r, ...fields };
        if (fields.matchedClassId) {
          const isNew = fields.matchedClassId.startsWith('__NEW_CLASS__:');
          updated.isNewClass = isNew;
          if (!isNew) {
            const targetCls = classes.find(c => c.id === fields.matchedClassId);
            if (targetCls) {
              updated.level = targetCls.level;
              updated.teacherName = targetCls.teacherName;
            }
          }
        }
        return updated;
      })
    );
  };

  // Execute Import
  const handleExecuteImport = () => {
    const toImport = parsedRows.filter(r => r.selected && r.status !== 'error' && r.name.trim());

    if (toImport.length === 0) {
      setFileError('请至少勾选一条有效的学员数据进行导入！');
      return;
    }
    setFileError(null);

    // 1. Identify and create any new classes that don't exist yet
    const newClassesMap = new Map<string, { name: string; level: string; teacherName: string }>();
    toImport.forEach(r => {
      if (r.matchedClassId.startsWith('__NEW_CLASS__:')) {
        const rawName = r.matchedClassId.replace('__NEW_CLASS__:', '').trim();
        if (rawName && !newClassesMap.has(rawName)) {
          newClassesMap.set(rawName, {
            name: rawName,
            level: r.level || levels[0] || 'BF1',
            teacherName: r.teacherName || teachers[0] || '主讲老师'
          });
        }
      }
    });

    const createdClassIdMap = new Map<string, string>(); // newClassName -> createdClassId
    if (newClassesMap.size > 0) {
      const classesToCreate = Array.from(newClassesMap.values());
      const createdClasses = batchAddClasses(classesToCreate);
      createdClasses.forEach(c => {
        createdClassIdMap.set(c.name, c.id);
      });
    }

    // 2. Map all students with resolved class IDs
    const studentsToAdd: Omit<Student, 'id'>[] = toImport.map((r, idx) => {
      let finalClassId = r.matchedClassId;
      if (r.matchedClassId.startsWith('__NEW_CLASS__:')) {
        const rawName = r.matchedClassId.replace('__NEW_CLASS__:', '').trim();
        finalClassId = createdClassIdMap.get(rawName) || classes[0]?.id || '';
      }

      return {
        name: r.name.trim(),
        gender: 'male',
        studentNo: `ST${Date.now().toString().slice(-4)}${String(idx + 1).padStart(3, '0')}`,
        classId: finalClassId || classes[0]?.id || '',
        currentLevel: r.level || 'BF1',
        enrolledDate: new Date().toISOString().split('T')[0],
        notes: r.notes || ''
      };
    });

    batchAddStudents(studentsToAdd);

    // 3. Calculate summary metrics
    const distinctClassIds = new Set(studentsToAdd.map(s => s.classId)).size;
    setImportSummary({
      count: studentsToAdd.length,
      classesCount: distinctClassIds,
      newClassesCount: newClassesMap.size
    });

    setStep('success');

    // Trigger celebratory confetti
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  // Detected unique new class names in currently parsed rows
  const detectedNewClassNames = Array.from(
    new Set(
      parsedRows
        .filter(r => r.matchedClassId.startsWith('__NEW_CLASS__:'))
        .map(r => r.matchedClassId.replace('__NEW_CLASS__:', '').trim())
        .filter(Boolean)
    )
  );

  // Filtered rows for preview table
  const displayRows = parsedRows.filter(r => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (
      searchQuery.trim() &&
      !r.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !r.teacherName.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !r.classNameRaw.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const selectedCount = parsedRows.filter(r => r.selected && r.status !== 'error').length;
  const validCount = parsedRows.filter(r => r.status === 'valid').length;
  const warningCount = parsedRows.filter(r => r.status === 'warning').length;
  const errorCount = parsedRows.filter(r => r.status === 'error').length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Excel 批量导入学员花名册
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                  智能解析 · 班级自动匹配
                </span>
              </div>
              <p className="text-xs text-slate-500">
                支持 .xlsx / .xls / .csv 格式表格，支持自动识别多班级花名册并校验查重
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* File Error Alert */}
          {fileError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center justify-between">
              <span>{fileError}</span>
              <button
                type="button"
                onClick={() => setFileError(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
          )}

          {/* STEP 1: UPLOAD */}
          {step === 'upload' && (
            <div className="space-y-6 max-w-3xl mx-auto py-4">
              {/* Template Download Card */}
              <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-xl p-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start space-x-3">
                  <div className="p-2 bg-indigo-600 rounded-lg text-white mt-0.5">
                    <Download className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-indigo-950">
                      第一步：下载标准学员导入模板
                    </h4>
                    <p className="text-xs text-indigo-800/80 mt-0.5">
                      下载包含学员姓名、所属班级、任课老师、在读级别及学习特点的 Excel 模板。
                    </p>
                  </div>
                </div>
                <button
                  id="btn-download-excel-template"
                  onClick={handleDownloadTemplate}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs shrink-0 transition"
                >
                  <Download className="w-4 h-4" />
                  下载标准 Excel 模板 (.xlsx)
                </button>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/50 scale-[1.01]'
                    : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                  onChange={e => {
                    if (e.target.files && e.target.files.length > 0) {
                      processExcelFile(e.target.files[0]);
                    }
                  }}
                />
                <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4 shadow-inner">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <h4 className="text-base font-bold text-slate-800">
                  点击选择文件 或 将 Excel 表格拖拽至此处
                </h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  支持 Microsoft Excel (.xlsx, .xls) 及 CSV 格式文件，单次最高支持导入 500+ 学员
                </p>

                <div className="mt-5 flex items-center gap-3">
                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-full text-[11px] font-medium text-slate-600 shadow-2xs">
                    ⚡ 自动表头模糊匹配
                  </span>
                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-full text-[11px] font-medium text-slate-600 shadow-2xs">
                    🔍 同名重复预警
                  </span>
                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-full text-[11px] font-medium text-slate-600 shadow-2xs">
                    🏫 多班级归属自动识别
                  </span>
                </div>
              </div>

              {/* Instructions / Supported Headers */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-indigo-600" />
                  支持识别的 Excel 表头列名：
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-[11px] pt-1">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                    <strong className="text-indigo-600">学员姓名 *</strong>
                    <div className="text-slate-400 mt-0.5">姓名 / 学生 / 学员姓名 / Name</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                    <strong className="text-indigo-600">所属班级 *</strong>
                    <div className="text-slate-400 mt-0.5">班级 / 班级名称 / Class</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                    <strong className="text-indigo-600">任课老师</strong>
                    <div className="text-slate-400 mt-0.5">任课老师 / 老师 / 教师 / Teacher</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                    <strong>在读级别与特点</strong>
                    <div className="text-slate-400 mt-0.5">在读级别 / 学习特点与备注</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PREVIEW & VERIFY */}
          {step === 'preview' && (
            <div className="space-y-4">
              {/* File & Stats Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <span>文件：{fileName}</span>
                      <span className="bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        共解析 {parsedRows.length} 条
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-3 mt-0.5">
                      <span className="text-emerald-600 font-semibold">
                        ✅ 正常: {validCount}
                      </span>
                      <span className="text-amber-600 font-semibold">
                        ⚠️ 警告: {warningCount}
                      </span>
                      <span className="text-rose-600 font-semibold">
                        ❌ 错误: {errorCount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Batch Action Toolbar */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-600 font-medium">
                    批量指派选中项班级:
                  </span>
                  <select
                    className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-800"
                    onChange={e => {
                      if (e.target.value) {
                        handleBatchSetClass(e.target.value);
                        e.target.value = '';
                      }
                    }}
                  >
                    <option value="">选择目标班级快速批量分配...</option>
                    {detectedNewClassNames.length > 0 && (
                      <optgroup label="✨ 表格中将自动新建的班级">
                        {detectedNewClassNames.map(name => (
                          <option key={`__NEW_CLASS__:${name}`} value={`__NEW_CLASS__:${name}`}>
                            ✨ 自动新建班级: {name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="🏫 系统现有班级">
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.teacherName} · {c.level})
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <button
                    onClick={() => {
                      setStep('upload');
                      setParsedRows([]);
                    }}
                    className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-medium flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    重新上传
                  </button>
                </div>
              </div>

              {/* Filter Tabs & Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setFilterStatus('all')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                      filterStatus === 'all'
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    全部 ({parsedRows.length})
                  </button>
                  <button
                    onClick={() => setFilterStatus('valid')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                      filterStatus === 'valid'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    校验正常 ({validCount})
                  </button>
                  <button
                    onClick={() => setFilterStatus('warning')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                      filterStatus === 'warning'
                        ? 'bg-amber-600 text-white'
                        : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                    }`}
                  >
                    有警告 ({warningCount})
                  </button>
                  {errorCount > 0 && (
                    <button
                      onClick={() => setFilterStatus('error')}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                        filterStatus === 'error'
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      错误项 ({errorCount})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="按姓名 / 班级 / 老师过滤..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 sm:w-56"
                  />
                  <div className="flex items-center gap-1 text-[11px]">
                    <button
                      onClick={() => handleToggleSelectAll(true)}
                      className="px-2 py-1 text-indigo-600 hover:bg-indigo-50 rounded"
                    >
                      全选有效项
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      onClick={() => handleToggleSelectAll(false)}
                      className="px-2 py-1 text-slate-500 hover:bg-slate-100 rounded"
                    >
                      全不选
                    </button>
                  </div>
                </div>
              </div>

              {/* Preview Data Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 text-slate-600 sticky top-0 z-10 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={
                            parsedRows.length > 0 &&
                            parsedRows.every(r => r.selected || r.status === 'error')
                          }
                          onChange={e => handleToggleSelectAll(e.target.checked)}
                          className="rounded text-indigo-600"
                        />
                      </th>
                      <th className="py-2.5 px-3 w-28">状态校验</th>
                      <th className="py-2.5 px-3 w-36">学员姓名 *</th>
                      <th className="py-2.5 px-3 w-52">分配班级 *</th>
                      <th className="py-2.5 px-3 w-36">任课老师</th>
                      <th className="py-2.5 px-2 w-28">在读级别</th>
                      <th className="py-2.5 px-3">学习特点与备注</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayRows.map(row => (
                      <tr
                        key={row.uid}
                        className={`transition ${
                          !row.selected
                            ? 'opacity-40 bg-slate-50/50'
                            : row.status === 'error'
                            ? 'bg-rose-50/50'
                            : row.status === 'warning'
                            ? 'bg-amber-50/30'
                            : 'hover:bg-indigo-50/30'
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-2 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            disabled={row.status === 'error'}
                            onChange={() => handleToggleRow(row.uid)}
                            className="rounded text-indigo-600"
                          />
                        </td>

                        {/* Status badge */}
                        <td className="py-2 px-3">
                          {row.isNewClass ? (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200 shadow-2xs"
                              title={row.statusMessage}
                            >
                              <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" />
                              <span className="truncate max-w-[84px]">自动新建班</span>
                            </span>
                          ) : row.status === 'valid' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              正常
                            </span>
                          ) : row.status === 'warning' ? (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200"
                              title={row.statusMessage}
                            >
                              <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              <span className="truncate max-w-[80px]">
                                {row.statusMessage}
                              </span>
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200"
                              title={row.statusMessage}
                            >
                              <XCircle className="w-3 h-3 text-rose-600 shrink-0" />
                              <span className="truncate max-w-[80px]">
                                {row.statusMessage}
                              </span>
                            </span>
                          )}
                        </td>

                        {/* Name */}
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={row.name}
                            onChange={e =>
                              handleUpdateRow(row.uid, {
                                name: e.target.value,
                                status: e.target.value ? 'valid' : 'error',
                                statusMessage: e.target.value ? '已修正' : '缺失必填学员姓名'
                              })
                            }
                            placeholder="必填姓名"
                            className={`w-full px-2 py-1 border rounded text-xs font-bold ${
                              !row.name
                                ? 'border-rose-400 bg-rose-50 text-rose-800'
                                : 'border-slate-200 text-slate-900'
                            }`}
                          />
                        </td>

                        {/* Class selector */}
                        <td className="py-2 px-3">
                          <select
                            value={row.matchedClassId}
                            onChange={e =>
                              handleUpdateRow(row.uid, { matchedClassId: e.target.value })
                            }
                            className={`w-full px-2 py-1 border rounded text-xs font-medium ${
                              row.isNewClass
                                ? 'border-indigo-300 bg-indigo-50/70 text-indigo-900 font-bold'
                                : 'border-slate-200 text-slate-800 bg-white'
                            }`}
                          >
                            {detectedNewClassNames.length > 0 && (
                              <optgroup label="✨ 表格中将自动新建的班级">
                                {detectedNewClassNames.map(name => (
                                  <option key={`__NEW_CLASS__:${name}`} value={`__NEW_CLASS__:${name}`}>
                                    ✨ 自动新建: {name}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            <optgroup label="🏫 系统现有班级">
                              {classes.map(c => (
                                <option key={c.id} value={c.id}>
                                  {c.name} ({c.teacherName})
                                </option>
                              ))}
                            </optgroup>
                          </select>
                          {row.isNewClass && (
                            <div className="text-[10px] text-indigo-600 mt-0.5 flex items-center gap-1 font-semibold">
                              <span>✨ 导入时将直接创建该班级</span>
                            </div>
                          )}
                        </td>

                        {/* Teacher */}
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={row.teacherName}
                            onChange={e =>
                              handleUpdateRow(row.uid, { teacherName: e.target.value })
                            }
                            placeholder="任课老师"
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs font-medium text-slate-800 bg-slate-50/60"
                          />
                        </td>

                        {/* Level */}
                        <td className="py-2 px-2">
                          <select
                            value={row.level}
                            onChange={e =>
                              handleUpdateRow(row.uid, { level: e.target.value })
                            }
                            className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs font-bold text-indigo-700 bg-indigo-50/50"
                          >
                            {levels.map(l => (
                              <option key={l} value={l}>
                                {l}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Notes */}
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={row.notes}
                            onChange={e =>
                              handleUpdateRow(row.uid, { notes: e.target.value })
                            }
                            placeholder="学习特点与备注"
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs text-slate-600"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESS */}
          {step === 'success' && (
            <div className="py-10 text-center max-w-md mx-auto space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Excel 批量导入成功！
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                已成功为机构批量录入{' '}
                <strong className="text-emerald-600 text-base">{importSummary.count}</strong>{' '}
                位学员档案
                {importSummary.newClassesCount > 0 ? (
                  <>
                    ，自动新建了{' '}
                    <strong className="text-indigo-600 font-bold">
                      {importSummary.newClassesCount}
                    </strong>{' '}
                    个班级
                  </>
                ) : null}
                ，共归属至{' '}
                <strong className="text-slate-800 font-bold">{importSummary.classesCount}</strong>{' '}
                个教学班级。
              </p>

              <div className="pt-4 flex justify-center gap-3">
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  完成并返回花名册
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {step !== 'success' && (
          <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              {step === 'preview' && (
                <span>
                  当前已勾选{' '}
                  <strong className="text-indigo-700 font-bold">{selectedCount}</strong> /{' '}
                  {parsedRows.length} 位学员
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold"
              >
                取消
              </button>

              {step === 'upload' ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <UploadCloud className="w-4 h-4" />
                  选择 Excel 文件
                </button>
              ) : (
                <button
                  id="btn-confirm-import"
                  type="button"
                  disabled={selectedCount === 0}
                  onClick={handleExecuteImport}
                  className={`px-6 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition ${
                    selectedCount > 0
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  确认导入选中的 {selectedCount} 位学员
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
