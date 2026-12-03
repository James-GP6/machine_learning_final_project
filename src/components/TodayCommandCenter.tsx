import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Zap,
} from "lucide-react";
import {
  AIScheduledBlock,
  ScheduleAnalysis,
  TaskItem,
  WeeklyBlock,
} from "../types";
import {
  DAY_LABELS,
  computeWeeklyFreeSlots,
  formatDeadlineRelative,
  formatMinutes,
  getDayCombinedTimeline,
  getJsDayToMondayIndex,
} from "../utils/scheduleHelpers";
import { DailyMicroTask } from "./DailyMicroTask";
import { ScheduleAdjustmentChat } from "./ScheduleAdjustmentChat";

interface TodayCommandCenterProps {
  weeklyBlocks: WeeklyBlock[];
  tasks: TaskItem[];
  analysis: ScheduleAnalysis;
  isScheduling: boolean;
  scheduleError: string | null;
  activeTimerTaskId: string | null;
  timerSeconds: number;
  isTimerRunning: boolean;
  onStartTimer: (taskId: string) => void;
  onToggleTimerPause: () => void;
  onStopAndLogTimer: () => void;
  onRunAISchedule: (mode: "initial" | "replan", suddenContext?: string) => void;
  onApplyScheduledBlocks: (blocks: AIScheduledBlock[]) => void;
  onOpenSuddenModal: () => void;
  onOpenManualLog: (taskId?: string) => void;
  onOpenAIStudio: (taskId: string) => void;
  onBreakdownTask: (taskId: string) => void;
  breakingTaskId: string | null;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const TodayCommandCenter: React.FC<TodayCommandCenterProps> = ({
  weeklyBlocks,
  tasks,
  analysis,
  isScheduling,
  scheduleError,
  activeTimerTaskId,
  timerSeconds,
  isTimerRunning,
  onStartTimer,
  onToggleTimerPause,
  onStopAndLogTimer,
  onRunAISchedule,
  onApplyScheduledBlocks,
  onOpenSuddenModal,
  onOpenManualLog,
  onOpenAIStudio,
  onBreakdownTask,
  breakingTaskId,
}) => {
  const todayIdx = getJsDayToMondayIndex();
  const [viewDay, setViewDay] = useState<number>(todayIdx);
  const [suddenNote, setSuddenNote] = useState("");
  const [showMicroTips, setShowMicroTips] = useState(true);

  const timeline = getDayCombinedTimeline(viewDay, weeklyBlocks, analysis.scheduledBlocks);
  const freeSlots = computeWeeklyFreeSlots(weeklyBlocks).filter((s) => s.dayOfWeek === viewDay);
  const totalDayFree = freeSlots.reduce((acc, s) => acc + s.minutes, 0);

  const pendingTasks = tasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => {
      if (a.isSudden !== b.isSudden) return a.isSudden ? -1 : 1;
      const tierWeight = { S: 0, A: 1, B: 2, C: 3 };
      if (tierWeight[a.importance] !== tierWeight[b.importance]) {
        return tierWeight[a.importance] - tierWeight[b.importance];
      }
      return a.deadline.localeCompare(b.deadline);
    });

  const activeTimerTask = tasks.find((t) => t.id === activeTimerTaskId) || null;
  const topPriorityTasks = pendingTasks.slice(0, 3);
  const recommendedFirstTask = topPriorityTasks[0] || null;

  const handleQuickReplan = (e: React.FormEvent) => {
    e.preventDefault();
    onRunAISchedule("replan", suddenNote.trim() || undefined);
    setSuddenNote("");
  };

  return (
    <div className="space-y-6">
      {/* Unified Hero Focus Cockpit: Clear Single Dominant Visual Anchor */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Start Here Guidance */}
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-blue-600">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI 建議當下起手式</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-500">{DAY_LABELS[viewDay]}空檔 {formatMinutes(totalDayFree)}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug text-balance">
                {recommendedFirstTask
                  ? recommendedFirstTask.title
                  : "目前待辦任務已全數完成"}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                {analysis.firstStepAdvice}
              </p>
            </div>

            {/* Clean inline KPI strip with vertical dividers (no repetitive card boxes) */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-slate-500">待辦 / 突發急件</div>
                <div className="text-lg font-bold text-slate-900 font-mono-tabular mt-0.5">
                  {pendingTasks.length} 項
                  {pendingTasks.filter((t) => t.isSudden).length > 0 && (
                    <span className="text-xs font-medium text-amber-600 ml-1.5">
                      ({pendingTasks.filter((t) => t.isSudden).length} 突發)
                    </span>
                  )}
                </div>
              </div>
              <div className="border-l border-slate-200 pl-4">
                <div className="text-xs text-slate-500">AI 已安排時段</div>
                <div className="text-lg font-bold text-blue-700 font-mono-tabular mt-0.5">
                  {analysis.scheduledBlocks.length} 段
                </div>
              </div>
              <div className="border-l border-slate-200 pl-4">
                <div className="text-xs text-slate-500">今日可運用空檔</div>
                <div className="text-lg font-bold text-slate-900 font-mono-tabular mt-0.5">
                  {formatMinutes(totalDayFree)}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Sleek Dark Slate Focus Timer Console */}
          <div className="app-feature-panel lg:col-span-5 bg-slate-900 text-white p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                {activeTimerTask ? "正在專注執行" : "專注計時與狀態回饋"}
              </span>
              <button
                onClick={() => onOpenManualLog()}
                className="text-xs text-slate-300 hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                手動補登狀態
              </button>
            </div>

            {activeTimerTask ? (
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-blue-300">
                    {activeTimerTask.course} · 難度 {activeTimerTask.difficulty}/5
                  </div>
                  <div className="text-sm font-semibold text-white mt-1 line-clamp-1">
                    {activeTimerTask.title}
                  </div>
                </div>
                <div className="text-4xl font-bold font-mono-tabular tracking-tight text-white">
                  {formatClock(timerSeconds)}
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={onToggleTimerPause}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
                  >
                    {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isTimerRunning ? "暫停" : "繼續"}
                  </button>
                  <button
                    onClick={onStopAndLogTimer}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5" />
                    結束並紀錄狀態
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-4xl font-bold font-mono-tabular tracking-tight text-slate-400">
                  00:00
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  完成後紀錄實際耗時與當下思緒（如：下午一點思路清晰），讓 AI 持續優化下次排程。
                </p>
                <div className="flex items-center gap-2.5">
                  {recommendedFirstTask && (
                    <button
                      onClick={() => onStartTimer(recommendedFirstTask.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      立即開始第一項任務
                    </button>
                  )}
                  <button
                    onClick={onOpenSuddenModal}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    突發插單
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <DailyMicroTask weeklyBlocks={weeklyBlocks} dayOfWeek={todayIdx} />

      {scheduleError && (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800 flex items-center justify-between gap-4">
          <span>{scheduleError}</span>
          <button
            onClick={() => onRunAISchedule("initial")}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-red-200 rounded-lg hover:bg-red-100 whitespace-nowrap"
          >
            重試排程
          </button>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Clean Day Timeline */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {DAY_LABELS[viewDay]}時間軸
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                灰色為固定課程與日常，藍色區塊為 AI 配置的專注與瑣碎時間任務
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {DAY_LABELS.map((label, idx) => (
                <button
                  key={label}
                  onClick={() => setViewDay(idx)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    viewDay === idx
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 space-y-2.5">
            {timeline.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="text-sm font-medium text-slate-700">
                  {DAY_LABELS[viewDay]}尚無排定課程或 AI 學習時段
                </div>
                <button
                  onClick={() => onRunAISchedule("initial")}
                  disabled={isScheduling}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  立即讓 AI 安排空檔
                </button>
              </div>
            ) : (
              timeline.map((item) => {
                if (item.kind === "fixed") {
                  return (
                    <div
                      key={item.id}
                      className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="w-24 shrink-0 font-mono-tabular text-xs text-slate-500">
                          {item.startTime}–{item.endTime}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-700 truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-slate-400 truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 whitespace-nowrap">
                        固定行程
                      </span>
                    </div>
                  );
                }

                const isRunningThis = activeTimerTaskId === item.taskId;
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      isRunningThis
                        ? "bg-blue-50 border-blue-400"
                        : "bg-indigo-50/45 border-blue-200/80 hover:border-blue-300"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-24 shrink-0 pt-0.5">
                          <div className="font-mono-tabular text-xs font-semibold text-blue-700">
                            {item.startTime}–{item.endTime}
                          </div>
                          <div className="text-[11px] text-blue-600/80 mt-0.5">
                            {item.slotType === "micro" ? "瑣碎微任務" : "深度專注"}
                          </div>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-bold text-slate-900 leading-snug">
                            {item.title}
                          </div>
                          <div className="text-xs text-slate-600 leading-relaxed">
                            起手式：{item.suggestedFirstStep}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 sm:pl-2">
                        <button
                          onClick={() => onStartTimer(item.taskId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Play className="w-3 h-3" />
                          專注
                        </button>
                        <button
                          onClick={() => onOpenAIStudio(item.taskId)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                        >
                          問 AI
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-5 py-4 bg-slate-50/80 border-t border-slate-200">
            <form onSubmit={handleQuickReplan} className="flex items-center gap-2.5">
              <input
                type="text"
                value={suddenNote}
                onChange={(e) => setSuddenNote(e.target.value)}
                placeholder="臨時被打亂計畫？（例：下午三點突然要開社團會議一小時）"
                className="flex-1 px-3.5 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={isScheduling}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScheduling ? "animate-spin" : ""}`} />
                {isScheduling ? "重排中..." : "AI 動態重排"}
              </button>
            </form>
          </div>
          <ScheduleAdjustmentChat
            scheduledBlocks={analysis.scheduledBlocks}
            weeklyBlocks={weeklyBlocks}
            tasks={tasks}
            onApply={onApplyScheduledBlocks}
          />
        </div>

        {/* Right: Priority Queue + Anti-Doomscroll Guide */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">優先行動佇列</h3>
              <span className="text-xs text-slate-500">依急迫度與重要分級排序</span>
            </div>

            <div className="divide-y divide-slate-100">
              {topPriorityTasks.map((task, idx) => {
                const dl = formatDeadlineRelative(task.deadline);
                const remaining = Math.max(0, task.estimatedMinutes - task.completedMinutes);
                return (
                  <div key={task.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono-tabular font-semibold text-blue-600">
                            0{idx + 1}
                          </span>
                          <span>{task.importance} 級</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">難度 {task.difficulty}/5</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              dl.urgency === "overdue"
                                ? "text-red-600 font-medium"
                                : dl.urgency === "soon"
                                ? "text-amber-600 font-medium"
                                : "text-slate-500"
                            }
                          >
                            {dl.label}
                          </span>
                          {task.isSudden && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium inline-flex items-center gap-0.5">
                                <AlertTriangle className="w-3 h-3" />
                                突發
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-sm font-bold text-slate-900 leading-snug">
                          {task.title}
                        </div>
                      </div>
                      <span className="text-xs font-mono-tabular text-slate-500 shrink-0 pt-0.5">
                        剩 {remaining}m
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onStartTimer(task.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        開始
                      </button>
                      <button
                        onClick={() => onBreakdownTask(task.id)}
                        disabled={breakingTaskId === task.id}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {breakingTaskId === task.id ? "拆解中..." : "拆解第一步"}
                      </button>
                      <button
                        onClick={() => onOpenAIStudio(task.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        課業 AI
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <button
              onClick={() => setShowMicroTips((v) => !v)}
              className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">AI 排程策略與瑣碎時間建議</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  結合你過去的專注紀錄所生成的空檔運用方式
                </div>
              </div>
              {showMicroTips ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {showMicroTips && (
              <div className="px-6 pb-5 pt-1 space-y-3 border-t border-slate-100">
                <p className="text-xs text-slate-600 leading-relaxed pt-2">{analysis.summary}</p>
                <div className="space-y-2">
                  {analysis.microGapTips.map((tip, i) => (
                    <div key={i} className="text-xs text-slate-700 leading-relaxed flex gap-2.5">
                      <span className="font-mono-tabular text-blue-600 font-semibold shrink-0">
                        0{i + 1}.
                      </span>
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
                {analysis.calibrationInsights.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500">個人節律校準</div>
                    {analysis.calibrationInsights.map((ins, i) => (
                      <div key={i} className="text-xs text-slate-600 leading-relaxed">
                        · {ins}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
