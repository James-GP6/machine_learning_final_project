import { useCallback, useEffect, useState } from "react";
import { Menu, Plus, Settings, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  INITIAL_FOCUS_LOGS,
  INITIAL_SCHEDULE_ANALYSIS,
  INITIAL_TASKS,
  INITIAL_WEEKLY_BLOCKS,
} from "./data/seedData";
import {
  AIScheduledBlock,
  AppView,
  FocusLog,
  ScheduleAnalysis,
  TaskItem,
  WeeklyBlock,
} from "./types";
import {
  computeWeeklyFreeSlots,
  getJsDayToMondayIndex,
} from "./utils/scheduleHelpers";
import { Sidebar } from "./components/Sidebar";
import { TodayCommandCenter } from "./components/TodayCommandCenter";
import { WeeklyTimetable } from "./components/WeeklyTimetable";
import { TaskBacklog } from "./components/TaskBacklog";
import { FocusCalibration } from "./components/FocusCalibration";
import { AcademicAIStudio } from "./components/AcademicAIStudio";
import { TaskModal } from "./components/TaskModal";
import { FocusLogModal } from "./components/FocusLogModal";
import {
  TaskCompletionCelebration,
  TaskCompletionDifficulty,
} from "./components/TaskCompletionCelebration";

const STORAGE_KEYS = {
  weekly: "campusflow_weekly_v1",
  tasks: "campusflow_tasks_v1",
  logs: "campusflow_logs_v1",
  analysis: "campusflow_analysis_v1",
  theme: "campusflow_theme_v1",
};

const THEMES = [
  { value: "forest", label: "森林 Forest" },
  { value: "night", label: "夜色 Night" },
  { value: "light", label: "明亮 Light" },
  { value: "dark", label: "深色 Dark" },
] as const;

type AppTheme = (typeof THEMES)[number]["value"];

function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadTheme(): AppTheme {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    return THEMES.find((theme) => theme.value === savedTheme)?.value ?? "light";
  } catch {
    return "light";
  }
}

const VIEW_TITLES: Record<AppView, { title: string; subtitle: string }> = {
  today: { title: "今日指揮台", subtitle: "空檔排程 · 專注計時 · 突發事件吸納" },
  timetable: { title: "每週課表與空檔", subtitle: "固定課程與 AI 學習時段配置" },
  tasks: { title: "任務與突發事件", subtitle: "難度初評 · 預估時間 · 重要性分級" },
  calibration: { title: "狀態紀錄與 AI 校準", subtitle: "實際耗時與生理節律學習曲線" },
  ai_studio: { title: "課業 AI 協作中心", subtitle: "期中報告發想 · 觀念拆解 · Claude & ChatGPT 橋接" },
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>("today");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<AppTheme>(loadTheme);

  const [weeklyBlocks, setWeeklyBlocks] = useState<WeeklyBlock[]>(() =>
    loadState(STORAGE_KEYS.weekly, INITIAL_WEEKLY_BLOCKS)
  );
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    loadState(STORAGE_KEYS.tasks, INITIAL_TASKS)
  );
  const [focusLogs, setFocusLogs] = useState<FocusLog[]>(() =>
    loadState(STORAGE_KEYS.logs, INITIAL_FOCUS_LOGS)
  );
  const [analysis, setAnalysis] = useState<ScheduleAnalysis>(() =>
    loadState(STORAGE_KEYS.analysis, INITIAL_SCHEDULE_ANALYSIS)
  );

  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [breakingTaskId, setBreakingTaskId] = useState<string | null>(null);

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskModalSudden, setTaskModalSudden] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalTaskId, setLogModalTaskId] = useState<string | null>(null);
  const [logModalMinutes, setLogModalMinutes] = useState<number | undefined>(undefined);
  const [logModalStartHour, setLogModalStartHour] = useState<number | undefined>(undefined);
  const [celebration, setCelebration] = useState<{
    key: string;
    taskTitle: string;
    difficulty: TaskCompletionDifficulty;
  } | null>(null);

  // Focus Timer
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerStartedHour, setTimerStartedHour] = useState<number>(new Date().getHours());

  // AI Studio task link
  const [studioTaskId, setStudioTaskId] = useState<string | null>(INITIAL_TASKS[1]?.id || null);

  // Persist changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.weekly, JSON.stringify(weeklyBlocks));
  }, [weeklyBlocks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(focusLogs));
  }, [focusLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.analysis, JSON.stringify(analysis));
  }, [analysis]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  // Timer tick
  useEffect(() => {
    if (!isTimerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isTimerRunning]);

  const runAISchedule = async (
    mode: "initial" | "replan",
    suddenContext?: string,
    overrideTasks?: TaskItem[],
    overrideBlocks?: WeeklyBlock[],
    overrideLogs?: FocusLog[]
  ) => {
    setIsScheduling(true);
    setScheduleError(null);
    const currentBlocks = overrideBlocks ?? weeklyBlocks;
    const currentTasks = overrideTasks ?? tasks;
    const currentLogs = overrideLogs ?? focusLogs;
    const freeSlotsSummary = computeWeeklyFreeSlots(currentBlocks);
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    try {
      const res = await fetch("/api/ai/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weeklyBlocks: currentBlocks,
          tasks: currentTasks,
          focusLogs: currentLogs,
          mode,
          suddenContext,
          currentDayOfWeek: getJsDayToMondayIndex(now),
          currentTime,
          freeSlotsSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "AI 排程請求失敗");
      }
      setAnalysis(data);
    } catch (err) {
      setScheduleError(err instanceof Error ? err.message : "AI 排程發生錯誤");
    } finally {
      setIsScheduling(false);
    }
  };

  const handleSaveTask = (
    taskData: Omit<TaskItem, "id" | "completedMinutes" | "status">,
    triggerReplan: boolean
  ) => {
    let nextTasks: TaskItem[];
    if (editingTask) {
      nextTasks = tasks.map((t) =>
        t.id === editingTask.id ? { ...t, ...taskData } : t
      );
    } else {
      const created: TaskItem = {
        ...taskData,
        id: `task-${Date.now()}`,
        completedMinutes: 0,
        status: "todo",
      };
      nextTasks = [created, ...tasks];
    }
    setTasks(nextTasks);
    setEditingTask(null);

    if (triggerReplan) {
      runAISchedule(
        "replan",
        `剛新增${taskData.isSudden ? "突發" : ""}任務「${taskData.title}」（重要性 ${
          taskData.importance
        }、難度 ${taskData.difficulty}、預估 ${taskData.estimatedMinutes} 分鐘、截止 ${
          taskData.deadline
        }）`,
        nextTasks
      );
    }
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
    setAnalysis((prev) => ({
      ...prev,
      scheduledBlocks: prev.scheduledBlocks.filter((block) => block.taskId !== taskId),
    }));
  };

  const handleBreakdownTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    setBreakingTaskId(taskId);
    try {
      const res = await fetch("/api/ai/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "拆解失敗");
      }
      const steps = Array.isArray(data.steps)
        ? data.steps.map((s: { title: string; minutes: number }, idx: number) => ({
            id: `step-${Date.now()}-${idx}`,
            title: s.title,
            minutes: s.minutes,
            done: false,
          }))
        : [];
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, subSteps: steps } : t))
      );
    } catch (err) {
      setScheduleError(err instanceof Error ? err.message : "步驟拆解失敗");
    } finally {
      setBreakingTaskId(null);
    }
  };

  const handleStartTimer = (taskId: string) => {
    setActiveTimerTaskId(taskId);
    setTimerSeconds(0);
    setTimerStartedHour(new Date().getHours());
    setIsTimerRunning(true);
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId && t.status === "todo" ? { ...t, status: "in_progress" } : t))
    );
    setActiveView("today");
  };

  const handleStopAndLogTimer = () => {
    setIsTimerRunning(false);
    const elapsedMinutes = Math.max(1, Math.round(timerSeconds / 60));
    setLogModalTaskId(activeTimerTaskId);
    setLogModalMinutes(elapsedMinutes);
    setLogModalStartHour(timerStartedHour);
    setLogModalOpen(true);
  };

  const handleSaveFocusLog = (
    logData: Omit<FocusLog, "id" | "createdAt">,
    markTaskDone: boolean
  ) => {
    const newLog: FocusLog = {
      ...logData,
      id: `log-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const nextLogs = [newLog, ...focusLogs];
    setFocusLogs(nextLogs);

    const nextTasks = tasks.map((t) => {
      if (t.id !== logData.taskId) return t;
      const updatedCompleted = t.completedMinutes + logData.actualMinutes;
      return {
        ...t,
        completedMinutes: updatedCompleted,
        status: markTaskDone ? ("done" as const) : ("in_progress" as const),
      };
    });
    setTasks(nextTasks);

    if (activeTimerTaskId === logData.taskId) {
      setActiveTimerTaskId(null);
      setTimerSeconds(0);
      setIsTimerRunning(false);
    }

    const completedTask = tasks.find((task) => task.id === logData.taskId);
    if (markTaskDone && completedTask) {
      triggerTaskCelebration(completedTask.title, completedTask.difficulty);
    }
  };

  const triggerTaskCelebration = useCallback(
    (taskTitle: string, difficulty: TaskCompletionDifficulty) => {
      setCelebration({
        key: `${Date.now()}-${taskTitle}`,
        taskTitle,
        difficulty,
      });
    },
    []
  );

  const handleCelebrationFinish = useCallback(() => {
    setCelebration(null);
  }, []);

  const handleResetSampleData = () => {
    setWeeklyBlocks(INITIAL_WEEKLY_BLOCKS);
    setTasks(INITIAL_TASKS);
    setFocusLogs(INITIAL_FOCUS_LOGS);
    setAnalysis(INITIAL_SCHEDULE_ANALYSIS);
    setActiveTimerTaskId(null);
    setIsTimerRunning(false);
    setTimerSeconds(0);
    setScheduleError(null);
  };

  const pendingTasks = tasks.filter((t) => t.status !== "done");
  const suddenCount = pendingTasks.filter((t) => t.isSudden).length;
  const totalWeeklyFreeMinutes = computeWeeklyFreeSlots(weeklyBlocks).reduce(
    (acc, s) => acc + s.minutes,
    0
  );
  const activeTimerTask = tasks.find((t) => t.id === activeTimerTaskId) || null;
  const headerMeta = VIEW_TITLES[activeView];

  return (
    <div className="app-shell min-h-screen flex bg-slate-50 text-slate-900" data-theme={theme}>
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        pendingCount={pendingTasks.length}
        suddenCount={suddenCount}
        todayFreeMinutes={totalWeeklyFreeMinutes}
        activeTimerTaskTitle={activeTimerTask?.title || null}
        timerSeconds={timerSeconds}
        isTimerRunning={isTimerRunning}
        onResetSampleData={handleResetSampleData}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Context title left, 1-2 crisp actions right */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="開啟側邊選單"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 truncate">
                {headerMeta.title}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {headerMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((open) => !open)}
                aria-label="開啟設定"
                aria-expanded={settingsOpen}
                aria-controls="theme-settings"
                className="inline-flex items-center justify-center p-2 text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
              {settingsOpen && (
                <div
                  id="theme-settings"
                  className="absolute right-0 top-full mt-2 z-40 w-56 p-4 bg-white border border-slate-200 rounded-xl shadow-lg"
                >
                  <label
                    htmlFor="app-theme"
                    className="block text-xs font-semibold text-slate-700 mb-2"
                  >
                    外觀主題
                  </label>
                  <select
                    id="app-theme"
                    value={theme}
                    onChange={(event) => {
                      const selectedTheme = THEMES.find(
                        (option) => option.value === event.target.value
                      );
                      if (selectedTheme) setTheme(selectedTheme.value);
                    }}
                    className="w-full px-3 py-2 text-sm bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {THEMES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <button
              onClick={() => runAISchedule("initial")}
              disabled={isScheduling}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              {isScheduling ? "AI 排程運算中..." : "更新 AI 時間建議"}
            </button>
            <button
              onClick={() => {
                setEditingTask(null);
                setTaskModalSudden(true);
                setTaskModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              新增任務 / 突發事項
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === "today" && (
            <TodayCommandCenter
              weeklyBlocks={weeklyBlocks}
              tasks={tasks}
              analysis={analysis}
              isScheduling={isScheduling}
              scheduleError={scheduleError}
              activeTimerTaskId={activeTimerTaskId}
              timerSeconds={timerSeconds}
              isTimerRunning={isTimerRunning}
              onStartTimer={handleStartTimer}
              onToggleTimerPause={() => setIsTimerRunning((r) => !r)}
              onStopAndLogTimer={handleStopAndLogTimer}
              onRunAISchedule={(mode, ctx) => runAISchedule(mode, ctx)}
              onApplyScheduledBlocks={(scheduledBlocks) =>
                setAnalysis((previous) => ({
                  ...previous,
                  summary: "已依你的需求微調時間規劃。",
                  scheduledBlocks,
                  generatedAt: new Date().toISOString(),
                }))
              }
              onOpenSuddenModal={() => {
                setEditingTask(null);
                setTaskModalSudden(true);
                setTaskModalOpen(true);
              }}
              onOpenManualLog={(tid) => {
                setLogModalTaskId(tid ?? null);
                setLogModalMinutes(undefined);
                setLogModalStartHour(undefined);
                setLogModalOpen(true);
              }}
              onOpenAIStudio={(tid) => {
                setStudioTaskId(tid);
                setActiveView("ai_studio");
              }}
              onBreakdownTask={handleBreakdownTask}
              breakingTaskId={breakingTaskId}
            />
          )}

          {activeView === "timetable" && (
            <WeeklyTimetable
              weeklyBlocks={weeklyBlocks}
              aiBlocks={analysis.scheduledBlocks}
              isScheduling={isScheduling}
              onAddBlock={(blk) =>
                setWeeklyBlocks((prev) => [...prev, { ...blk, id: `wb-${Date.now()}` }])
              }
              onDeleteBlock={(id) =>
                setWeeklyBlocks((prev) => prev.filter((b) => b.id !== id))
              }
              onRunAISchedule={(mode) => runAISchedule(mode)}
              onSelectAIBlock={(tid) => {
                setStudioTaskId(tid);
                setActiveView("ai_studio");
              }}
            />
          )}

          {activeView === "tasks" && (
            <TaskBacklog
              tasks={tasks}
              breakingTaskId={breakingTaskId}
              onAddTask={(isSudden) => {
                setEditingTask(null);
                setTaskModalSudden(isSudden);
                setTaskModalOpen(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setTaskModalSudden(task.isSudden);
                setTaskModalOpen(true);
              }}
              onToggleDone={(tid) =>
                setTasks((prev) => {
                  const target = prev.find((task) => task.id === tid);
                  if (target && target.status !== "done") {
                    triggerTaskCelebration(target.title, target.difficulty);
                  }
                  return prev.map((t) =>
                    t.id === tid
                      ? { ...t, status: t.status === "done" ? "todo" : "done" }
                      : t
                  );
                })
              }
              onDeleteTask={handleDeleteTask}
              onStartTimer={handleStartTimer}
              onBreakdownTask={handleBreakdownTask}
              onToggleSubStep={(tid, sid) =>
                setTasks((prev) =>
                  prev.map((t) =>
                    t.id === tid
                      ? {
                          ...t,
                          subSteps: (t.subSteps || []).map((s) =>
                            s.id === sid ? { ...s, done: !s.done } : s
                          ),
                        }
                      : t
                  )
                )
              }
              onOpenAIStudio={(tid) => {
                setStudioTaskId(tid);
                setActiveView("ai_studio");
              }}
            />
          )}

          {activeView === "calibration" && (
            <FocusCalibration
              logs={focusLogs}
              analysis={analysis}
              isScheduling={isScheduling}
              onOpenLogModal={() => {
                setLogModalTaskId(null);
                setLogModalMinutes(undefined);
                setLogModalStartHour(undefined);
                setLogModalOpen(true);
              }}
              onRecalibrateAI={() => runAISchedule("initial")}
            />
          )}

          {activeView === "ai_studio" && (
            <AcademicAIStudio
              tasks={tasks}
              selectedTaskId={studioTaskId}
              onSelectTask={setStudioTaskId}
            onSaveExternalNotes={(tid, note) =>
                setTasks((prev) =>
                  prev.map((t) => (t.id === tid ? { ...t, externalAINotes: note } : t))
                )
              }
            />
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <TaskModal
        isOpen={taskModalOpen}
        initialIsSudden={taskModalSudden}
        editingTask={editingTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <FocusLogModal
        isOpen={logModalOpen}
        tasks={tasks}
        defaultTaskId={logModalTaskId}
        defaultActualMinutes={logModalMinutes}
        defaultHour={logModalStartHour}
        onClose={() => setLogModalOpen(false)}
        onSaveLog={handleSaveFocusLog}
      />

      {celebration && (
        <TaskCompletionCelebration
          key={celebration.key}
          taskTitle={celebration.taskTitle}
          difficulty={celebration.difficulty}
          onFinish={handleCelebrationFinish}
        />
      )}
    </div>
  );
}
