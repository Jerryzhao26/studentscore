import React from 'react';
import { useApp } from '../context/AppContext';
import { ActiveTab } from '../types';
import {
  FileSpreadsheet,
  Search,
  Trophy,
  Users,
  Settings,
  GraduationCap,
  TrendingUp,
  Award,
  Sparkles,
  Layers,
  Database,
  Cloud,
  Github,
  RefreshCw
} from 'lucide-react';

interface NavigationHeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  onOpenGistSync: () => void;
}

export const NavigationHeader: React.FC<NavigationHeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenSettings,
  onOpenGistSync
}) => {
  const { classes, students, scoreRecords, gistConfig, isSyncingGist } = useApp();

  const totalClasses = classes.length;
  const totalStudents = students.length;
  const totalRecords = scoreRecords.length;
  const isGistConnected = Boolean(gistConfig.token && gistConfig.gistId);

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'entry',
      label: '数据录入',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      badge: '快捷'
    },
    {
      id: 'query',
      label: '档案查询',
      icon: <Search className="w-4 h-4" />,
      badge: `${totalRecords}条`
    },
    {
      id: 'ranking',
      label: '统计排行',
      icon: <Trophy className="w-4 h-4" />,
      badge: '实时'
    },
    {
      id: 'students',
      label: '班级学员',
      icon: <Users className="w-4 h-4" />,
      badge: `${totalStudents}人`
    }
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Brand & Status Bar */}
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-xs">
              E
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
                  EduTrack Pro{' '}
                  <span className="hidden sm:inline font-normal text-slate-400 text-sm">
                    | 培训机构成绩管理系统
                  </span>
                </h1>
              </div>
              <p className="text-[11px] text-slate-500 hidden md:block">
                知行智学 · BF1-E4分级考评 · 弱项失分追踪 · 进退步实时研判
              </p>
            </div>
          </div>

          {/* Institutional Status Tags & Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Gist Cloud Sync Status Button */}
            <button
              type="button"
              id="btn-gist-sync-header"
              onClick={onOpenGistSync}
              className={`py-1.5 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                isGistConnected
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
              }`}
              title={
                isGistConnected
                  ? `已绑定 GitHub Gist: ${gistConfig.gistId} (${gistConfig.lastSyncedAt ? '最近同步: ' + new Date(gistConfig.lastSyncedAt).toLocaleTimeString('zh-CN') : '就绪'})`
                  : '点击配置 GitHub Gist 云端数据同步'
              }
            >
              {isSyncingGist ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              ) : (
                <Github className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {isGistConnected ? 'Gist 云同步' : '绑定 Gist 云端'}
              </span>
              <span className="inline-flex items-center">
                {isGistConnected ? (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                )}
              </span>
            </button>

            {/* Settings Button */}
            <div className="flex items-center gap-2 border-l pl-2 sm:pl-3 border-slate-200">
              <button
                id="btn-settings"
                onClick={onOpenSettings}
                className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                title="系统设置与考项配置"
              >
                <Settings className="w-4 h-4 text-slate-500" />
                <span className="hidden md:inline">系统设置</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1.5 border-t border-slate-100 py-2 overflow-x-auto no-scrollbar">
          {navItems.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-nav-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                {tab.icon}
                <span className="ml-2">{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`ml-2 px-2 py-0.5 text-[10px] rounded-full font-semibold ${
                      isActive
                        ? 'bg-indigo-200 text-indigo-800'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
