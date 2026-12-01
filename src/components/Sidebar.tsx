import React from "react";
import {
  CalendarDays,
  CheckSquare,
  Clock,
  Compass,
  Gauge,
  GraduationCap,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AppView } from "../types";

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  pendingCount: number;
  suddenCount: number;
  todayFreeMinutes: number;
  activeTimerTaskTitle: string | null;
  timerSeconds: number;
  isTimerRunning: boolean;
  onResetSampleData: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "today", label: "今日指揮台", sublabel: "排程與計時", icon: Compass },
  { id: "timetable", label: "每週課表與空檔", sublabel: "課程與空檔", icon: CalendarDays },
  { id: "tasks", label: "任務與突發事件", sublabel: "難度與分級", icon: CheckSquare },
  { id: "calibration", label: "狀態紀錄與校準", sublabel: "節律與耗時", icon: Gauge },
  { id: "ai_studio", label: "課業 AI 協作", sublabel: "報告與解題", icon: Sparkles },
];

function formatTimerClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  pendingCount,
  suddenCount,
  todayFreeMinutes,
  activeTimerTaskTitle,
  timerSeconds,
  isTimerRunning,
  onResetSampleData,
  mobileOpen,
  onCloseMobile,
}) => {
  const content = (
    <div className="app-sidebar flex h-full flex-col justify-between bg-slate-900 text-slate-200 border-r border-slate-800 w-[260px] shrink-0">
      <div>
        {/* Brand Zone */}
        <div className="px-5 py-5 border-b border-slate-800/90 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white whitespace-nowrap truncate">
              學程節拍 CampusFlow
            </div>
            <div className="text-[11px] text-slate-400 whitespace-nowrap truncate">
              大學生智慧時間管理
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="px-3 pt-5 pb-2">
          <div className="px-3 pb-2 text-[11px] font-medium text-slate-500">工作區導覽</div>
          <nav className="space-y-1" aria-label="主導覽列">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectView(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors whitespace-nowrap ${
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-white" : "text-slate-400"
                      }`}
                    />
                    <span className="text-sm font-medium truncate">{item.label}</span>
                  </span>
                  {item.id === "tasks" && pendingCount > 0 && (
                    <span
                      className={`font-mono-tabular text-xs ml-2 shrink-0 ${
                        active ? "text-blue-100" : "text-slate-400"
                      }`}
                    >
                      {pendingCount}
                      {suddenCount > 0 ? ` · ${suddenCount}急` : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Weekly Free Time Summary */}
        <div className="mx-3 mt-5 p-4 rounded-xl border border-slate-800 bg-slate-900/70 space-y-1.5">
          <div className="text-xs text-slate-400">本週可用空檔總計</div>
          <div className="text-xl font-bold text-white font-mono-tabular">
            {Math.floor(todayFreeMinutes / 60)} 小時 {todayFreeMinutes % 60} 分
          </div>
          <div className="text-[11px] text-slate-400 leading-relaxed">
            已自動扣除固定課程、社團與午休
          </div>
        </div>

        {/* Active Timer Card */}
        {activeTimerTaskTitle && (
          <button
            onClick={() => {
              onSelectView("today");
              onCloseMobile();
            }}
            className="mx-3 mt-3 w-[calc(100%-1.5rem)] text-left p-4 rounded-xl border border-blue-500/40 bg-blue-950/50 hover:bg-blue-950/80 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-blue-300 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {isTimerRunning ? "專注計時中" : "計時已暫停"}
              </span>
              <span className="font-mono-tabular font-semibold text-white">
                {formatTimerClock(timerSeconds)}
              </span>
            </div>
            <div className="text-xs text-slate-200 font-medium truncate">
              {activeTimerTaskTitle}
            </div>
          </button>
        )}
      </div>

      <div className="p-4 border-t border-slate-800/90">
        <button
          onClick={onResetSampleData}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          恢復預設範例資料
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-screen sticky top-0 shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
