import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import {
  Cloud,
  CloudUpload,
  CloudDownload,
  Key,
  Database,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  X,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  FileCode,
  Github
} from 'lucide-react';

interface GistSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GistSyncModal: React.FC<GistSyncModalProps> = ({ isOpen, onClose }) => {
  const {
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

  const [tokenInput, setTokenInput] = useState(gistConfig.token || '');
  const [gistIdInput, setGistIdInput] = useState(gistConfig.gistId || '');
  const [autoSyncInput, setAutoSyncInput] = useState(gistConfig.autoSync || false);
  const [showToken, setShowToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Confirm Dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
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

  if (!isOpen) return null;

  const isConfigured = Boolean(gistConfig.token && gistConfig.gistId);

  const handleSaveConfig = () => {
    updateGistConfig({
      token: tokenInput.trim(),
      gistId: gistIdInput.trim(),
      autoSync: autoSyncInput
    });
    setFeedback({ type: 'success', text: '✅ GitHub Gist 配置已保存到本地存储！' });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleCreateNewGist = async () => {
    const cleanToken = tokenInput.trim() || gistConfig.token;
    if (!cleanToken) {
      setFeedback({ type: 'error', text: '请先在下方输入 GitHub Personal Access Token (PAT) 密钥！' });
      return;
    }

    setFeedback({ type: 'info', text: '正在 GitHub 上创建专属 Secret Gist 数据库...' });
    const res = await createAndLinkGist(cleanToken);
    if (res.success && res.gistId) {
      setGistIdInput(res.gistId);
      setFeedback({
        type: 'success',
        text: `🎉 成功创建并绑定 Gist 仓库！Gist ID: ${res.gistId}`
      });
    } else {
      setFeedback({
        type: 'error',
        text: res.message || '创建失败，请检查 Token 是否有效并拥有 gist 权限'
      });
    }
  };

  const handlePush = async () => {
    const cleanToken = tokenInput.trim() || gistConfig.token;
    const cleanGistId = gistIdInput.trim() || gistConfig.gistId;

    if (!cleanToken || !cleanGistId) {
      setFeedback({ type: 'error', text: '请先填写 GitHub Token 和 Gist ID' });
      return;
    }

    // Save inputs first
    updateGistConfig({
      token: cleanToken,
      gistId: cleanGistId,
      autoSync: autoSyncInput
    });

    const res = await pushToGist(cleanToken, cleanGistId);
    if (res.success) {
      setFeedback({
        type: 'success',
        text: `✅ 成功将本地 ${classes.length} 个班级、${students.length} 位学员、${scoreRecords.length} 条成绩推送到 Gist！`
      });
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const handlePullConfirm = () => {
    const cleanToken = tokenInput.trim() || gistConfig.token;
    const cleanGistId = gistIdInput.trim() || gistConfig.gistId;

    if (!cleanGistId) {
      setFeedback({ type: 'error', text: '请先提供 Gist ID' });
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title: '确认从 GitHub Gist 拉取并覆盖本地数据？',
      message: (
        <div className="space-y-2 text-xs text-slate-600">
          <p>
            拉取操作将<strong>从远程 GitHub Gist 下载最新的学员档案与成绩记录</strong>，并覆盖当前浏览器中的本地数据。
          </p>
          <div className="p-2.5 bg-amber-50 rounded-lg text-amber-800 border border-amber-200">
            ⚠️ 提示：若本地有未推送到 Gist 的新成绩，请先点击【推送到 Gist】进行保存，避免数据被远程版本覆盖。
          </div>
        </div>
      ),
      confirmText: '确认拉取并同步',
      variant: 'warning',
      onConfirm: async () => {
        const res = await pullFromGist(cleanToken, cleanGistId);
        if (res.success) {
          setFeedback({
            type: 'success',
            text: '🎉 已成功从 GitHub Gist 拉取并加载最新学情档案！'
          });
        } else {
          setFeedback({ type: 'error', text: res.message });
        }
      }
    });
  };

  const handleCopyGistId = () => {
    if (gistConfig.gistId) {
      navigator.clipboard.writeText(gistConfig.gistId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <Github className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center gap-2">
                GitHub Gist 云端数据同步
                {isConfigured ? (
                  <span className="text-[11px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    已连接
                  </span>
                ) : (
                  <span className="text-[11px] font-medium bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">
                    未绑定
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                使用 GitHub Gist 保存与拉取全套班级、学员、历次测验与失分档案
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Feedback alert */}
          {feedback && (
            <div
              className={`p-3 rounded-xl border flex items-start gap-2.5 transition ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : feedback.type === 'error'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-indigo-50 text-indigo-800 border-indigo-200'
              }`}
            >
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
              {feedback.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
              {feedback.type === 'info' && <RefreshCw className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5 animate-spin" />}
              <span className="text-xs font-medium leading-relaxed">{feedback.text}</span>
            </div>
          )}

          {/* Cloud Action Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Push Card */}
            <div className="p-4 bg-indigo-50/70 border border-indigo-200/80 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-950 flex items-center text-sm">
                    <CloudUpload className="w-4 h-4 mr-1.5 text-indigo-600" />
                    推送到 Gist (上传保存)
                  </span>
                  <span className="text-[10px] bg-indigo-100 text-indigo-800 font-semibold px-2 py-0.5 rounded">
                    本地 ➔ Gist
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] mt-1 leading-relaxed">
                  将当前本地录入的所有班级、学生档案及全部考评成绩上传覆盖到绑定的 Gist 文件中。
                </p>
              </div>
              <button
                type="button"
                id="btn-gist-push"
                onClick={handlePush}
                disabled={isSyncingGist}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold rounded-lg transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isSyncingGist ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    正在同步...
                  </>
                ) : (
                  <>
                    <CloudUpload className="w-3.5 h-3.5" />
                    一键推送到 Gist 云端
                  </>
                )}
              </button>
            </div>

            {/* Pull Card */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 flex items-center text-sm">
                    <CloudDownload className="w-4 h-4 mr-1.5 text-emerald-600" />
                    从 Gist 拉取 (下载还原)
                  </span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
                    Gist ➔ 本地
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] mt-1 leading-relaxed">
                  从 GitHub Gist 获取最新云端数据并更新到当前设备，适合多教师协同或跨设备换机恢复。
                </p>
              </div>
              <button
                type="button"
                id="btn-gist-pull"
                onClick={handlePullConfirm}
                disabled={isSyncingGist || !gistConfig.gistId && !gistIdInput}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isSyncingGist ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    正在读取...
                  </>
                ) : (
                  <>
                    <CloudDownload className="w-3.5 h-3.5" />
                    一键从 Gist 拉取数据
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Connection Status & Last Sync Banner */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="text-slate-500 text-[11px]">当前绑定 Gist 状态：</div>
              <div className="font-semibold text-slate-800 flex items-center gap-2">
                {gistConfig.gistId ? (
                  <>
                    <code className="bg-white px-2 py-0.5 rounded border border-slate-200 text-indigo-600 text-xs">
                      {gistConfig.gistId}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyGistId}
                      className="text-slate-500 hover:text-slate-800 p-1"
                      title="复制 Gist ID"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <a
                      href={`https://gist.github.com/${gistConfig.gistId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 hover:underline flex items-center gap-0.5 text-xs"
                    >
                      <span>在线查看</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                ) : (
                  <span className="text-slate-400">尚未绑定 Gist ID，可点击下方按钮自动创建</span>
                )}
              </div>
            </div>

            {gistConfig.lastSyncedAt && (
              <div className="text-[11px] text-slate-500 sm:text-right">
                最近同步时间：
                <span className="font-medium text-slate-700 block">
                  {new Date(gistConfig.lastSyncedAt).toLocaleString('zh-CN')}
                </span>
              </div>
            )}
          </div>

          {/* GitHub Gist Configuration Form */}
          <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3.5">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-slate-600" />
              GitHub 访问凭证与 Gist 参数配置
            </h4>

            {/* Token Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700 text-xs">
                  GitHub Personal Access Token (PAT)
                </label>
                <a
                  href="https://github.com/settings/tokens/new?scopes=gist&description=EduTrack-Scores-Database"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-indigo-600 hover:underline flex items-center gap-1"
                >
                  <span>🔑 点击前往 GitHub 快速生成 Token (勾选 gist)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="relative">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={tokenInput}
                  onChange={e => setTokenInput(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx 或 github_pat_..."
                  className="w-full p-2.5 pr-20 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="absolute right-2 top-2 px-2 py-1 text-[11px] text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded"
                >
                  {showToken ? '隐藏' : '显示'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Token 仅保存在您当前浏览器的本地存储中，直接与 GitHub 官方 API 通信，绝不会泄露给第三方。
              </p>
            </div>

            {/* Gist ID Input & Auto-create */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 text-xs mb-1">
                  Gist ID (已有 Gist ID 可直接填入)
                </label>
                <input
                  type="text"
                  value={gistIdInput}
                  onChange={e => setGistIdInput(e.target.value)}
                  placeholder="例如：a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <button
                  type="button"
                  id="btn-create-gist"
                  onClick={handleCreateNewGist}
                  disabled={isSyncingGist || !tokenInput.trim()}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg text-xs transition flex items-center justify-center gap-1 cursor-pointer"
                  title="自动在您的 GitHub 账号中新建一个私有 Secret Gist 并初始化数据"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>自动创建新 Gist</span>
                </button>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                数据文件名：<code className="text-slate-700">{gistConfig.filename}</code>
              </span>
              <button
                type="button"
                onClick={handleSaveConfig}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold text-xs transition cursor-pointer"
              >
                保存配置信息
              </button>
            </div>
          </div>

          {/* Quick Guide / Help */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
              如何配合 GitHub Pages 与 Gist 实现 100% 永久免费独立部署？
            </h5>
            <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
              <li>
                <strong>代码托管</strong>：将本项目代码推送到 GitHub 仓库（或使用一键 Fork/Export）。
              </li>
              <li>
                <strong>启用 GitHub Pages</strong>：在仓库 <code className="bg-white px-1 py-0.5 rounded border border-slate-200">Settings -&gt; Pages</code> 中选择 <code className="bg-white px-1 py-0.5 rounded border border-slate-200">GitHub Actions</code> 或分支构建，即可获得专属于机构的在线访问网址。
              </li>
              <li>
                <strong>云端数据库</strong>：在任意设备打开网页，在上方填入您的 GitHub Token，点击<strong>「自动创建新 Gist」</strong>即可拥有专属云端数据库。后续输入成绩后点击<strong>「推送到 Gist」</strong>即可全自动上云！
              </li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {gistLastMessage || 'GitHub Gist 数据协议就绪'}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold text-xs hover:bg-slate-800 transition cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>

      {/* Confirmation modal */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        variant={confirmDialog.variant}
        onConfirm={confirmDialog.onConfirm}
        onClose={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
