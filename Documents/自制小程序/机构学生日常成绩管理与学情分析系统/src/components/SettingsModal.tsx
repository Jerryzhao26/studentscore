import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import {
  Settings,
  X,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Layers,
  BookOpen,
  Tag,
  Users,
  CheckCircle,
  Database,
  Cloud,
  Github,
  CloudUpload,
  CloudDownload,
  Key,
  ExternalLink,
  Sparkles,
  RefreshCw,
  Copy,
  Check
} from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
  defaultTab?: 'levels' | 'units' | 'tags' | 'teachers' | 'data' | 'gist';
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, defaultTab = 'levels' }) => {
  const {
    levels,
    units,
    teachers,
    weakPointCategories,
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
    gistConfig,
    updateGistConfig,
    isSyncingGist,
    gistLastMessage,
    pushToGist,
    pullFromGist,
    createAndLinkGist,
    classes,
    students,
    scoreRecords
  } = useApp();

  const [activeTab, setActiveTab] = useState<'levels' | 'units' | 'tags' | 'teachers' | 'data' | 'gist'>(defaultTab);

  // Input states
  const [newLevelInput, setNewLevelInput] = useState('');
  const [newUnitInput, setNewUnitInput] = useState('');
  const [newTeacherInput, setNewTeacherInput] = useState('');

  const [selectedTagCategory, setSelectedTagCategory] = useState(weakPointCategories[0]?.category || '语法与句型');
  const [newTagInput, setNewTagInput] = useState('');

  // Gist state
  const [tokenInput, setTokenInput] = useState(gistConfig.token || '');
  const [gistIdInput, setGistIdInput] = useState(gistConfig.gistId || '');
  const [showToken, setShowToken] = useState(false);
  const [copied, setCopied] = useState(false);

  // Import JSON status
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // In-App Confirm Dialog State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string | React.ReactNode;
    confirmText?: string;
    variant?: 'danger' | 'warning' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const handleAddLevel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLevelInput.trim()) return;
    addLevel(newLevelInput.trim());
    setNewLevelInput('');
  };

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnitInput.trim()) return;
    addUnit(newUnitInput.trim());
    setNewUnitInput('');
  };

  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherInput.trim()) return;
    addTeacher(newTeacherInput.trim());
    setNewTeacherInput('');
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    addWeakPointTag(selectedTagCategory, newTagInput.trim());
    setNewTagInput('');
  };

  const handleDownloadBackup = () => {
    const json = exportDataToJson();
    const blob = new Blob([json], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `机构成绩系统完整备份_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      if (content) {
        const success = importDataFromJson(content);
        if (success) {
          setImportStatus('备份数据恢复成功！');
          setTimeout(() => setImportStatus(null), 3000);
        } else {
          setImportStatus('恢复失败：JSON 格式不合规');
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-base">考项字典配置与数据备份</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Submenu */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('levels')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
              activeTab === 'levels'
                ? 'border-indigo-600 text-indigo-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 inline mr-1" />
            级别字典 ({levels.length})
          </button>

          <button
            onClick={() => setActiveTab('units')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
              activeTab === 'units'
                ? 'border-indigo-600 text-indigo-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 inline mr-1" />
            考核单元 ({units.length})
          </button>

          <button
            onClick={() => setActiveTab('tags')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
              activeTab === 'tags'
                ? 'border-indigo-600 text-indigo-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5 inline mr-1" />
            失分点标签库
          </button>

          <button
            onClick={() => setActiveTab('teachers')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
              activeTab === 'teachers'
                ? 'border-indigo-600 text-indigo-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5 inline mr-1" />
            教师名录 ({teachers.length})
          </button>

          <button
            onClick={() => setActiveTab('data')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
              activeTab === 'data'
                ? 'border-indigo-600 text-indigo-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5 inline mr-1" />
            数据备份/还原
          </button>

          <button
            onClick={() => setActiveTab('gist')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
              activeTab === 'gist'
                ? 'border-indigo-600 text-indigo-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Github className="w-3.5 h-3.5 inline mr-1 text-slate-700" />
            GitHub Gist 云同步
            {gistConfig.token && gistConfig.gistId && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block ml-1"></span>
            )}
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {/* 1. LEVELS TAB */}
          {activeTab === 'levels' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">考评级别字典 (如 BF1, BF2, BF3, NM, E1, E2, E3, E4)</h4>
                <p className="text-slate-500 mt-0.5">
                  机构可自由添加或删除考评体系级别，录入成绩和分段排行榜时均可直接调用。
                </p>
              </div>

              {/* Add form */}
              <form onSubmit={handleAddLevel} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newLevelInput}
                  onChange={e => setNewLevelInput(e.target.value)}
                  placeholder="例如：BF4, 高考强化, 雅思核心..."
                  className="flex-1 p-2 border border-slate-200 rounded-lg text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
                >
                  添加级别
                </button>
              </form>

              {/* Levels chips */}
              <div className="flex flex-wrap gap-2 pt-2">
                {levels.map(lvl => (
                  <span
                    key={lvl}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200/80 text-indigo-900 font-bold"
                  >
                    {lvl}
                    <button
                      type="button"
                      onClick={() => deleteLevel(lvl)}
                      className="ml-2 text-indigo-400 hover:text-rose-600"
                      title="删除级别"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 2. UNITS TAB */}
          {activeTab === 'units' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">考评单元字典 (如 U1-U6, 期中, 期末)</h4>
                <p className="text-slate-500 mt-0.5">
                  支持定制机构各阶段测验的单元名称与测验节点。
                </p>
              </div>

              <form onSubmit={handleAddUnit} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newUnitInput}
                  onChange={e => setNewUnitInput(e.target.value)}
                  placeholder="例如：U7 (Unit 7), 语法专项通关..."
                  className="flex-1 p-2 border border-slate-200 rounded-lg text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
                >
                  添加单元
                </button>
              </form>

              <div className="flex flex-wrap gap-2 pt-2">
                {units.map(u => (
                  <span
                    key={u}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 font-medium"
                  >
                    {u}
                    <button
                      type="button"
                      onClick={() => deleteUnit(u)}
                      className="ml-2 text-slate-400 hover:text-rose-600"
                      title="删除单元"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 3. WEAK POINT TAGS */}
          {activeTab === 'tags' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">薄弱失分点标签库分类管理</h4>
                <p className="text-slate-500 mt-0.5">
                  在录入成绩时可一键点击打标，系统将自动汇总各学员的失分点词云与短板频次。
                </p>
              </div>

              <form onSubmit={handleAddTag} className="flex flex-col sm:flex-row items-center gap-2">
                <select
                  value={selectedTagCategory}
                  onChange={e => setSelectedTagCategory(e.target.value)}
                  className="w-full sm:w-44 p-2 border border-slate-200 rounded-lg font-medium"
                >
                  {weakPointCategories.map(c => (
                    <option key={c.category} value={c.category}>
                      {c.category}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={newTagInput}
                  onChange={e => setNewTagInput(e.target.value)}
                  placeholder="输入新增的失分短板标签..."
                  className="w-full sm:flex-1 p-2 border border-slate-200 rounded-lg text-xs"
                />

                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 whitespace-nowrap"
                >
                  添加标签
                </button>
              </form>

              <div className="space-y-3 pt-2">
                {weakPointCategories.map(cat => (
                  <div key={cat.category} className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                    <div className="font-bold text-slate-700 mb-1.5">{cat.category}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.tags.map(t => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200 text-[11px]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. TEACHERS TAB */}
          {activeTab === 'teachers' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">执教主讲教师名录</h4>
                <p className="text-slate-500 mt-0.5">配置在教任课教师名录，用于班级指派与成绩查询关联。</p>
              </div>

              <form onSubmit={handleAddTeacher} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newTeacherInput}
                  onChange={e => setNewTeacherInput(e.target.value)}
                  placeholder="例如：周老师 (Sarah)"
                  className="flex-1 p-2 border border-slate-200 rounded-lg text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
                >
                  添加教师
                </button>
              </form>

              <div className="flex flex-wrap gap-2 pt-2">
                {teachers.map(t => (
                  <span
                    key={t}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 font-medium"
                  >
                    👨‍🏫 {t}
                    <button
                      type="button"
                      onClick={() => deleteTeacher(t)}
                      className="ml-2 text-slate-400 hover:text-rose-600"
                      title="删除教师"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 5. DATA BACKUP & RESET */}
          {activeTab === 'data' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">系统数据备份、迁移与恢复</h4>
                <p className="text-slate-500 mt-0.5">
                  支持导出完整机构成绩与学生数据库 JSON 备份文件，或在更换设备时一键导入还原。
                </p>
              </div>

              {importStatus && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-semibold">
                  {importStatus}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Export JSON */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="font-bold text-slate-900 flex items-center">
                    <Download className="w-4 h-4 mr-1 text-indigo-600" />
                    导出全部数据备份
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    将班级、学员、历次成绩、失分标签等所有档案打包为 JSON 文件下载保存。
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="w-full py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
                  >
                    下载完整备份 JSON
                  </button>
                </div>

                {/* Import JSON */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="font-bold text-slate-900 flex items-center">
                    <Upload className="w-4 h-4 mr-1 text-emerald-600" />
                    导入恢复备份数据
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    从之前导出的 JSON 备份文件中还原完整数据。
                  </p>
                  <label className="block w-full py-2 bg-emerald-600 text-white font-semibold text-center rounded-lg hover:bg-emerald-700 transition cursor-pointer">
                    选择备份文件导入
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Data Clear & Reset Actions */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                {/* Clear Students and Classes */}
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-rose-900 flex items-center gap-1.5">
                      <Trash2 className="w-4 h-4 text-rose-600" />
                      清空学生名单与班级数据
                    </div>
                    <p className="text-[11px] text-rose-700 mt-0.5 max-w-md">
                      设定为<strong>仅清空所有学员花名册与班级档案</strong>（包含关联考评记录），系统将完整保留考核级别、单元字典、教师名录与失分点标签等基础配置。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmModal({
                        isOpen: true,
                        title: '确定清空学生名单与班级数据？',
                        message: '提示：系统将清空全部学员花名册与班级档案（包含历史成绩记录），但会完整保留考评级别、单元字典、教师名录等基础系统配置。\n\n此操作不可逆，确认清空吗？',
                        confirmText: '确认清空名单与班级',
                        variant: 'danger',
                        onConfirm: () => {
                          clearStudentsAndClasses();
                          setImportStatus('✅ 已成功清空所有学员名单与班级档案！现在可以直接新建或批量导入真实名单。');
                          setTimeout(() => setImportStatus(null), 4000);
                        }
                      });
                    }}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shrink-0 text-xs shadow-xs transition flex items-center"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline mr-1" />
                    清空学生与班级
                  </button>
                </div>

                {/* Reset to Demo Data */}
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-amber-900 flex items-center gap-1.5">
                      <RotateCcw className="w-4 h-4 text-amber-600" />
                      重新加载演示数据集
                    </div>
                    <p className="text-[11px] text-amber-700 mt-0.5 max-w-md">
                      重置为包含 BF1, BF2, NM, E2 四个班级、多名学员及 U1-U2 历次测验的样本数据。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmModal({
                        isOpen: true,
                        title: '确定恢复预设机构演示数据？',
                        message: '系统将重置并覆盖当前数据，恢复包含 BF1, BF2, NM, E2 演示班级与历次测验记录的完整预设数据集。\n\n确定执行重置吗？',
                        confirmText: '确认恢复演示数据',
                        variant: 'warning',
                        onConfirm: () => {
                          resetToDemoData();
                          setImportStatus('✅ 已恢复预设机构演示数据！');
                          setTimeout(() => setImportStatus(null), 3000);
                        }
                      });
                    }}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shrink-0 text-xs shadow-xs transition flex items-center"
                  >
                    <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
                    恢复演示数据
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 6. GIST TAB */}
          {activeTab === 'gist' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                  <Github className="w-4 h-4 text-indigo-600" />
                  GitHub Gist 远程云数据库同步
                </h4>
                <p className="text-slate-500 mt-0.5 text-[11px] leading-relaxed">
                  利用 GitHub Gist 提供的免费 REST API，将机构的班级、学员、历次测验及失分档案实时存储至云端，并在任意设备间一键拉取同步。
                </p>
              </div>

              {/* Status & Sync Notification */}
              {importStatus && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-xl font-medium text-xs">
                  {importStatus}
                </div>
              )}

              {/* Push & Pull Actions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Push to Gist */}
                <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2 flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-indigo-950 flex items-center">
                      <CloudUpload className="w-4 h-4 mr-1 text-indigo-600" />
                      推送到 Gist 云端
                    </div>
                    <p className="text-slate-600 text-[11px] mt-1">
                      将本地最新的 {classes.length} 个班级、{students.length} 位学员、{scoreRecords.length} 条成绩上传保存到 Gist。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const cleanToken = tokenInput.trim() || gistConfig.token;
                      const cleanGistId = gistIdInput.trim() || gistConfig.gistId;
                      if (!cleanToken || !cleanGistId) {
                        setImportStatus('❌ 请先在下方填写 GitHub Token 与 Gist ID');
                        return;
                      }
                      updateGistConfig({ token: cleanToken, gistId: cleanGistId });
                      const res = await pushToGist(cleanToken, cleanGistId);
                      if (res.success) {
                        setImportStatus(`✅ 数据已成功同步到 GitHub Gist！`);
                        setTimeout(() => setImportStatus(null), 4000);
                      } else {
                        setImportStatus(`❌ 同步失败: ${res.message}`);
                      }
                    }}
                    disabled={isSyncingGist}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold rounded-lg transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isSyncingGist ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        同步中...
                      </>
                    ) : (
                      <>
                        <CloudUpload className="w-3.5 h-3.5" />
                        一键推送到 Gist
                      </>
                    )}
                  </button>
                </div>

                {/* Pull from Gist */}
                <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2 flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-emerald-950 flex items-center">
                      <CloudDownload className="w-4 h-4 mr-1 text-emerald-600" />
                      从 Gist 拉取数据
                    </div>
                    <p className="text-slate-600 text-[11px] mt-1">
                      从云端下载最新数据并覆盖当前浏览器数据，适合在不同电脑间交接或恢复备份。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const cleanToken = tokenInput.trim() || gistConfig.token;
                      const cleanGistId = gistIdInput.trim() || gistConfig.gistId;
                      if (!cleanGistId) {
                        setImportStatus('❌ 请先填写 Gist ID');
                        return;
                      }
                      setConfirmModal({
                        isOpen: true,
                        title: '确认从 GitHub Gist 拉取并更新本地数据？',
                        message: '该操作将从云端下载最新的班级名单与成绩档案，并覆盖当前本地存储。\n\n确认继续拉取吗？',
                        confirmText: '确认拉取覆盖',
                        variant: 'warning',
                        onConfirm: async () => {
                          const res = await pullFromGist(cleanToken, cleanGistId);
                          if (res.success) {
                            setImportStatus('🎉 成功从 GitHub Gist 拉取并更新最新数据！');
                            setTimeout(() => setImportStatus(null), 4000);
                          } else {
                            setImportStatus(`❌ 拉取失败: ${res.message}`);
                          }
                        }
                      });
                    }}
                    disabled={isSyncingGist || (!gistConfig.gistId && !gistIdInput)}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isSyncingGist ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        拉取中...
                      </>
                    ) : (
                      <>
                        <CloudDownload className="w-3.5 h-3.5" />
                        一键拉取并还原
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* GitHub Credentials Configuration */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1">
                    <Key className="w-3.5 h-3.5 text-slate-600" />
                    GitHub Token 与 Gist 仓库绑定
                  </h5>
                  <a
                    href="https://github.com/settings/tokens/new?scopes=gist&description=EduTrack-Scores-Database"
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:underline text-[11px] flex items-center gap-1"
                  >
                    <span>🔑 获取 GitHub Token</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                    GitHub Personal Access Token (PAT)
                  </label>
                  <div className="relative">
                    <input
                      type={showToken ? 'text' : 'password'}
                      value={tokenInput}
                      onChange={e => setTokenInput(e.target.value)}
                      placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                      className="w-full p-2 pr-16 bg-white border border-slate-300 rounded text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken(!showToken)}
                      className="absolute right-1.5 top-1.5 px-2 py-0.5 text-[10px] text-slate-500 bg-slate-100 border border-slate-200 rounded"
                    >
                      {showToken ? '隐藏' : '显示'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                      Gist ID (32位十六进制字符串)
                    </label>
                    <input
                      type="text"
                      value={gistIdInput}
                      onChange={e => setGistIdInput(e.target.value)}
                      placeholder="例如：a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
                      className="w-full p-2 bg-white border border-slate-300 rounded text-xs font-mono"
                    />
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={async () => {
                        const cleanToken = tokenInput.trim() || gistConfig.token;
                        if (!cleanToken) {
                          setImportStatus('❌ 请先输入有效的 GitHub Token');
                          return;
                        }
                        const res = await createAndLinkGist(cleanToken);
                        if (res.success && res.gistId) {
                          setGistIdInput(res.gistId);
                          setImportStatus(`🎉 成功在 GitHub 创建私有 Gist 数据库 (ID: ${res.gistId})！`);
                        } else {
                          setImportStatus(`❌ 创建失败: ${res.message}`);
                        }
                      }}
                      disabled={isSyncingGist || !tokenInput.trim()}
                      className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded text-xs transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      自动新建 Gist
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-200">
                  <span className="text-[11px] text-slate-500">
                    {gistConfig.gistId && (
                      <>
                        当前已绑定：
                        <code className="text-indigo-600 font-mono ml-1">{gistConfig.gistId}</code>
                        <a
                          href={`https://gist.github.com/${gistConfig.gistId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 hover:underline ml-2 inline-flex items-center gap-0.5"
                        >
                          在线查看 <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateGistConfig({
                        token: tokenInput.trim(),
                        gistId: gistIdInput.trim()
                      });
                      setImportStatus('✅ Gist 绑定参数已保存！');
                      setTimeout(() => setImportStatus(null), 3000);
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded font-semibold text-xs transition cursor-pointer"
                  >
                    保存配置
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 text-white rounded-lg font-semibold text-xs hover:bg-slate-900 transition"
          >
            完成并关闭
          </button>
        </div>
      </div>

      {/* In-App Confirmation Modal */}
      <ConfirmDialog
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
