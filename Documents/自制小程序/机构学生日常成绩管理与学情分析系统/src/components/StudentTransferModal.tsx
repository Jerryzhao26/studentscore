import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Student } from '../types';
import {
  ArrowRightLeft,
  GraduationCap,
  Users,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Tag,
  X
} from 'lucide-react';

interface StudentTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  // If single student, targetStudent is provided. If batch, targetStudents is provided.
  targetStudent?: Student | null;
  targetStudents?: Student[];
}

const QUICK_REASONS = [
  '升班调级 (完成阶段考核)',
  '上课时间冲突调整',
  '针对性强化辅导转班',
  '跟进主讲老师换班',
  '新开班级建制合并',
  '学员自主申请调班'
];

export const StudentTransferModal: React.FC<StudentTransferModalProps> = ({
  isOpen,
  onClose,
  targetStudent,
  targetStudents = []
}) => {
  const { classes, levels, scoreRecords, transferStudent, batchTransferStudents } = useApp();

  // Active students list
  const studentsToTransfer = targetStudent
    ? [targetStudent]
    : targetStudents;

  const isMultiple = studentsToTransfer.length > 1;

  // Determine current class if all selected students belong to same class
  const originClassIds = Array.from(new Set(studentsToTransfer.map(s => s.classId)));
  const originClass = originClassIds.length === 1 ? classes.find(c => c.id === originClassIds[0]) : null;

  // Target class state
  const availableTargetClasses = classes.filter(c => !originClass || c.id !== originClass.id);
  const [targetClassId, setTargetClassId] = useState<string>(
    availableTargetClasses[0]?.id || classes[0]?.id || ''
  );

  const selectedTargetClass = classes.find(c => c.id === targetClassId);

  // Target level state
  const [targetLevel, setTargetLevel] = useState<string>(
    selectedTargetClass?.level || 'BF1'
  );

  // Auto update level when target class changes
  const handleTargetClassChange = (newClassId: string) => {
    setTargetClassId(newClassId);
    const cls = classes.find(c => c.id === newClassId);
    if (cls) {
      setTargetLevel(cls.level);
    }
  };

  // Sync historical scores
  const [syncScores, setSyncScores] = useState<boolean>(false);

  // Reason
  const [reason, setReason] = useState<string>('升班调级 (完成阶段考核)');
  const [customReason, setCustomReason] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || studentsToTransfer.length === 0) return null;

  const handleConfirmTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClassId) {
      setErrorMessage('请选择目标新班级');
      return;
    }
    setErrorMessage(null);

    const finalReason = customReason.trim() || reason;

    if (isMultiple) {
      batchTransferStudents(
        studentsToTransfer.map(s => s.id),
        targetClassId,
        targetLevel,
        syncScores,
        finalReason
      );
    } else if (targetStudent) {
      transferStudent(
        targetStudent.id,
        targetClassId,
        targetLevel,
        syncScores,
        finalReason
      );
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-xs">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                {isMultiple ? `批量学员换班 / 转班调配 (${studentsToTransfer.length}人)` : `学员换班 / 调班: ${targetStudent?.name}`}
              </h3>
              <p className="text-xs text-slate-500">
                调配学员所属教学班级，支持同步调整考核级别与记录调班档案
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleConfirmTransfer} className="mt-4 space-y-4.5 text-xs">
          {/* 1. Student / Group Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
              <span>当前调配学员对象</span>
              <span className="text-indigo-600">共 {studentsToTransfer.length} 人</span>
            </div>

            {isMultiple ? (
              <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
                {studentsToTransfer.map(s => {
                  const sClass = classes.find(c => c.id === s.classId);
                  return (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs"
                    >
                      <span>{s.name}</span>
                      <span className="text-[10px] text-slate-400">({sClass?.name?.split('-')[0] || s.currentLevel})</span>
                    </span>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                    {targetStudent?.name?.substring(0, 1)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      {targetStudent?.name}{' '}
                      <span className="text-slate-400 text-xs font-normal">
                        ({targetStudent?.studentNo})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      原班级：{originClass?.name || '未知班级'} · 原级别：{targetStudent?.currentLevel}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700">
                    {originClass?.teacherName || '任课老师'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 2. Target Class & Level Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                调入目标新班级 *
              </label>
              <select
                required
                value={targetClassId}
                onChange={e => handleTargetClassChange(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">请选择调入班级...</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.level} · {c.teacherName})
                  </option>
                ))}
              </select>
              {selectedTargetClass && (
                <div className="text-[11px] text-slate-500 mt-1.5 space-y-0.5">
                  <div>👨‍🏫 任课主讲：<strong className="text-slate-700">{selectedTargetClass.teacherName}</strong></div>
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                新阶段考评级别 (Level) *
              </label>
              <select
                required
                value={targetLevel}
                onChange={e => setTargetLevel(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50/50"
              >
                {levels.map(l => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1.5">
                默认已同步目标班级级别 ({selectedTargetClass?.level || 'BF1'})，可根据学员情况微调
              </p>
            </div>
          </div>

          {/* 3. Reason selection & note */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-amber-500" />
              转班调配原因 / 归档备注
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {QUICK_REASONS.map(r => (
                <button
                  type="button"
                  key={r}
                  onClick={() => {
                    setReason(r);
                    setCustomReason('');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                    reason === r && !customReason
                      ? 'bg-amber-100 text-amber-900 border border-amber-300 font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="或者手动输入自定义转班原因备注..."
              value={customReason}
              onChange={e => setCustomReason(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          {/* 4. Score History Handling Option */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              历史成绩记录归档方式
            </div>
            
            <div className="space-y-2 text-xs pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="syncScores"
                  checked={!syncScores}
                  onChange={() => setSyncScores(false)}
                  className="mt-0.5 text-indigo-600"
                />
                <div>
                  <div className="font-semibold text-slate-800">
                    保留原班级历史测验记录 (推荐)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    既往的单元成绩保留在原班级归档中，后续录入的新成绩将归属于新班级。
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="syncScores"
                  checked={syncScores}
                  onChange={() => setSyncScores(true)}
                  className="mt-0.5 text-indigo-600"
                />
                <div>
                  <div className="font-semibold text-slate-800">
                    将过往历史所有测验同步变更至新班级
                  </div>
                  <div className="text-[11px] text-slate-500">
                    将该学员过往所有的测验记录统一更新为新班级名称。
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Transfer Preview comparison pill */}
          {selectedTargetClass && (
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 flex items-center justify-between text-xs text-indigo-950">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{originClass?.name || '原班级'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                <span className="font-bold text-indigo-700">{selectedTargetClass.name}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-200/80 text-indigo-900">
                生效级别: {targetLevel}
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold"
            >
              取消
            </button>
            <button
              id="btn-confirm-transfer"
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              确认调班操作
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
