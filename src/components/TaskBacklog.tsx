import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { ImportanceLevel, TaskItem } from "../types";
import { formatDeadlineRelative, formatMinutes } from "../utils/scheduleHelpers";

interface TaskBacklogProps {
  tasks: TaskItem[];
  breakingTaskId: string | null;
  onAddTask: (isSudden: boolean) => void;
  onEditTask: (task: TaskItem) => void;
  onToggleDone: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onStartTimer: (taskId: string) => void;
  onBreakdownTask: (taskId: string) => void;
  onToggleSubStep: (taskId: string, stepId: string) => void;
  onOpenAIStudio: (taskId: string) => void;
}

export const TaskBacklog: React.FC<TaskBacklogProps> = ({
  tasks,
  breakingTaskId,
  onAddTask,
  onEditTask,
  onToggleDone,
  onDeleteTask,
  onStartTimer,
  onBreakdownTask,
  onToggleSubStep,
  onOpenAIStudio,
}) => {
  const [search, setSearch] = useState("");
  const [filterTier, setFilterTier] = useState<"all" | ImportanceLevel | "sudden">("all");
  const [showCompleted, setShowCompleted] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filtered = tasks
    .filter((t) => (showCompleted ? true : t.status !== "done"))
    .filter((t) => {
      if (filterTier === "sudden") return t.isSudden;
      if (filterTier !== "all") return t.importance === filterTier;
      return true;
    })
    .filter((t) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.course.toLowerCase().includes(q) ||
        (t.notes || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.status === "done" && b.status !== "done") return 1;
      if (a.status !== "done" && b.status === "done") return -1;
      if (a.isSudden !== b.isSudden) return a.isSudden ? -1 : 1;
      const tierWeight = { S: 0, A: 1, B: 2, C: 3 };
      if (tierWeight[a.importance] !== tierWeight[b.importance]) {
        return tierWeight[a.importance] - tierWeight[b.importance];
      }
      return a.deadline.localeCompare(b.deadline);
    });

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">作業、報告與突發事項管理</h2>
          <p className="text-xs text-slate-500 mt-1">
            每項任務可設定自評難度 (1–5)、預估時長、重要性分級 (S/A/B/C) 與截止日期；大作業可一鍵拆解成小步驟。
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onAddTask(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            新增課業任務
          </button>
          <button
            onClick={() => onAddTask(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5" />
            突發急件插單
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {(
            [
              { id: "all", label: "全部待辦" },
              { id: "sudden", label: "突發事項" },
              { id: "S", label: "S 級核心" },
              { id: "A", label: "A 級重要" },
              { id: "B", label: "B 級一般" },
              { id: "C", label: "C 級選做" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTier(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filterTier === tab.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={showCompleted}
              onChange={(e) => setShowCompleted(e.target.checked)}
              className="w-3.5 h-3.5 accent-blue-600 rounded"
            />
            顯示已完成
          </label>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋作業名稱或課程..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Task List */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-14 text-center space-y-3">
            <div className="text-sm font-medium text-slate-700">目前沒有符合條件的任務</div>
            <button
              onClick={() => onAddTask(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              新增第一項任務
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80">
            {filtered.map((task) => {
              const dl = formatDeadlineRelative(task.deadline);
              const isDone = task.status === "done";
              const progressPct = Math.min(
                100,
                Math.round((task.completedMinutes / Math.max(1, task.estimatedMinutes)) * 100)
              );
              const hasSteps = Boolean(task.subSteps && task.subSteps.length > 0);
              const isExpanded = Boolean(expandedIds[task.id]);
              const doneStepsCount = task.subSteps?.filter((s) => s.done).length ?? 0;

              return (
                <div
                  key={task.id}
                  className={`p-5 transition-colors ${
                    isDone ? "bg-slate-50/70 opacity-75" : "hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <button
                        onClick={() => onToggleDone(task.id)}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isDone
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-slate-300 hover:border-blue-600 bg-white"
                        }`}
                        aria-label={isDone ? "標記為未完成" : "標記為已完成"}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                          <span className="font-semibold text-slate-700">{task.course}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {task.importance} 級
                          </span>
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
                            截止 {dl.label}
                          </span>
                          {task.isSudden && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                突發事項
                              </span>
                            </>
                          )}
                        </div>

                        <div
                          className={`text-[15px] font-bold ${
                            isDone ? "line-through text-slate-500" : "text-slate-900"
                          }`}
                        >
                          {task.title}
                        </div>

                        {task.notes && (
                          <div className="text-xs text-slate-500 leading-relaxed">{task.notes}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0 pl-8 lg:pl-0">
                      <div className="w-40">
                        <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-600 mb-1.5">
                          <span>進度 {progressPct}%</span>
                          <span>
                            {task.completedMinutes}/{formatMinutes(task.estimatedMinutes)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isDone ? "bg-emerald-600" : "bg-blue-600"
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {!isDone && (
                          <>
                            <button
                              onClick={() => onStartTimer(task.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <Play className="w-3 h-3" />
                              計時
                            </button>
                            <button
                              onClick={() => {
                                if (hasSteps) {
                                  toggleExpand(task.id);
                                } else {
                                  onBreakdownTask(task.id);
                                  setExpandedIds((prev) => ({ ...prev, [task.id]: true }));
                                }
                              }}
                              disabled={breakingTaskId === task.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                            >
                              {hasSteps ? (
                                isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )
                              ) : (
                                <Sparkles className="w-3 h-3 text-blue-600" />
                              )}
                              {breakingTaskId === task.id
                                ? "拆解中..."
                                : hasSteps
                                ? `步驟 (${doneStepsCount}/${task.subSteps!.length})`
                                : "AI 拆解步驟"}
                            </button>
                            <button
                              onClick={() => onOpenAIStudio(task.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                            >
                              問課業 AI
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => onEditTask(task)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                          aria-label="編輯任務"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          aria-label="刪除任務"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Collapsible AI Sub-steps list */}
                  {hasSteps && isExpanded && (
                    <div className="mt-4 ml-8 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 grid grid-cols-1 md:grid-cols-2 gap-2">
                      {task.subSteps!.map((step) => (
                        <label
                          key={step.id}
                          className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer hover:bg-white p-2 rounded-lg transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={step.done}
                            onChange={() => onToggleSubStep(task.id, step.id)}
                            className="mt-0.5 w-3.5 h-3.5 accent-blue-600 rounded"
                          />
                          <span className={step.done ? "line-through text-slate-400" : ""}>
                            {step.title}{" "}
                            <span className="font-mono-tabular text-slate-400">
                              ({step.minutes}m)
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
