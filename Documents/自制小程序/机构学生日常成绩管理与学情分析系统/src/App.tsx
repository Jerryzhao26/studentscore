import React, { useState } from 'react';
import { AppProvider } from './context/AppContext';
import { ActiveTab } from './types';
import { NavigationHeader } from './components/NavigationHeader';
import { ScoreEntryView } from './components/ScoreEntryView';
import { ScoreQueryView } from './components/ScoreQueryView';
import { RankingsView } from './components/RankingsView';
import { ClassStudentManager } from './components/ClassStudentManager';
import { SettingsModal } from './components/SettingsModal';
import { GistSyncModal } from './components/GistSyncModal';
import { ShieldCheck, Cloud, Github } from 'lucide-react';

function MainAppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('entry');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isGistModalOpen, setIsGistModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased">
      {/* Top Brand & Navigation Header */}
      <NavigationHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenGistSync={() => setIsGistModalOpen(true)}
      />

      {/* Main View Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'entry' && (
          <ScoreEntryView
            onNavigateToQuery={() => setActiveTab('query')}
            onNavigateToRanking={() => setActiveTab('ranking')}
          />
        )}

        {activeTab === 'query' && <ScoreQueryView />}

        {activeTab === 'ranking' && <RankingsView />}

        {activeTab === 'students' && <ClassStudentManager />}
      </main>

      {/* Geometric Balance Sleek Dark Footer */}
      <footer className="bg-slate-800 text-slate-400 border-t border-slate-700 py-3 px-4 sm:px-6 text-[11px] font-medium shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>本地加密存储及 GitHub Gist 云服务已就绪 · EduTrack Pro v2.4</span>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:inline text-slate-400">支持全级别 BF1~E4 / 公校与机构独立测验排行</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <button
              onClick={() => setIsGistModalOpen(true)}
              className="hover:text-indigo-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Github className="w-3.5 h-3.5 text-slate-300" />
              <span>Gist 云端同步</span>
            </button>
            <span className="text-slate-600">|</span>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="hover:text-white transition-colors underline decoration-slate-600 underline-offset-4 cursor-pointer"
            >
              考项与字典配置
            </button>
            <span className="text-slate-600">|</span>
            <span className="flex items-center gap-1 text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              数据安全自动存档
            </span>
          </div>
        </div>
      </footer>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal onClose={() => setIsSettingsOpen(false)} />
      )}

      {/* GitHub Gist Cloud Sync Modal */}
      <GistSyncModal
        isOpen={isGistModalOpen}
        onClose={() => setIsGistModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}

