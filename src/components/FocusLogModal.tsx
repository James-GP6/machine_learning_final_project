import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { CognitiveState, FocusLog, TaskItem } from "../types";

interface FocusLogModalProps {
  isOpen: boolean;
  tasks: TaskItem[];
  defaultTaskId?: string | null;
  defaultActualMinutes?: number;
  defaultHour?: number;
  onClose: () => void;
  onSaveLog: (log: Omit<FocusLog, "id" | "createdAt">, markTaskDone: boolean) => void;
}

const COGNITIVE_STATES: CognitiveState[] = [
  "思路清晰",
  "專注高效",
  "靈感湧現",
  "平穩一般",
  "略感疲憊",
  "容易分心",
];

export const FocusLogModal: React.FC<FocusLogModalProps> = ({
  isOpen,
  tasks,
  defaultTaskId,
  defaultActualMinutes,
  defaultHour,
  onClose,
  onSaveLog,
}) => {
  const activeTasks = tasks.filter((t) => t.status !== "done");
  const fallbackTask = activeTasks[0] || tasks[0];

  const [selectedTaskId, setSelectedTaskId] = useState<string>(fallbackTask?.id || "");
  const [actualMinutes, setActualMinutes] = useState<number>(defaultActualMinutes || 45);
  const [estimatedSlice, setEstimatedSlice] = useState<number>(45);
  const [hourOfDay, setHourOfDay] = useState<number>(defaultHour ?? new Date().getHours());
  const [cognitiveState, setCognitiveState] = useState<CognitiveState>("思路清晰");
  const [note, setNote] = useState("");
  const [markDone, setMarkDone] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const tid = defaultTaskId || fallbackTask?.id || "";
    setSelectedTaskId(tid);
    const task = tasks.find((t) => t.id === tid);
    const est = task ? Math.min(90, Math.max(15, task.estimatedMinutes - task.completedMinutes)) : 45;
    setEstimatedSlice(est);
    setActualMinutes(defaultActualMinutes || est);
    setHourOfDay(defaultHour ?? new Date().getHours());
    setCognitiveState("思路清晰");
    setNote("");
    setMarkDone(false);
  }, [isOpen, defaultTaskId, defaultActualMinutes, defaultHour, tasks, fallbackTask?.id]);

  if (!isOpen) return null;

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || fallbackTask;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    const endMinTotal = hourOfDay * 60 + actualMinutes;
    const endH = Math.floor(endMinTotal / 60) % 24;
    const endM = endMinTotal % 60;
    const timeLabel = `${String(hourOfDay).padStart(2, "0")}:00–${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;

    onSaveLog(
      {
        taskId: selectedTask.id,
        taskTitle: selectedTask.title,
        difficulty: selectedTask.difficulty,
        estimatedMinutes: Math.max(5, estimatedSlice),
        actualMinutes: Math.max(1, actualMinutes),
        hourOfDay,
        timeLabel,
        cognitiveState,
        note: note.trim() || `${hourOfDay}點執行，狀態：${cognitiveState}`,
      },
      markDone
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div
        className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="focus-log-title"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="focus-log-title" className="text-base font-bold text-slate-900">
            紀錄執行時長與當下狀態
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="關閉視窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            紀錄每次真實耗時與腦力狀態，AI 下次排程會自動把高難度任務放在你的黃金清晰時段，並修正估時誤差。
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              執行的任務項目
            </label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.importance}級 · 難度{t.difficulty}] {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                開始時段（小時）
              </label>
              <select
                value={hourOfDay}
                onChange={(e) => setHourOfDay(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono-tabular bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                原預估這段（分）
              </label>
              <input
                type="number"
                min={5}
                max={360}
                value={estimatedSlice}
                onChange={(e) => setEstimatedSlice(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                實際花費（分）
              </label>
              <input
                type="number"
                min={1}
                max={360}
                required
                value={actualMinutes}
                onChange={(e) => setActualMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              當下做事狀態（供 AI 學習個人生理節律）
            </label>
            <div className="grid grid-cols-3 gap-2">
              {COGNITIVE_STATES.map((state) => (
                <button
                  key={state}
                  type="button"
                  onClick={() => setCognitiveState(state)}
                  className={`py-2 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    cognitiveState === state
                      ? "bg-blue-50 border-blue-600 text-blue-700"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {state}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              狀態補充筆記（例如：下午一點喝咖啡後思路清晰）
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例如：下午一點，思路清晰，寫程式沒卡關"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={markDone}
              onChange={(e) => setMarkDone(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>將此任務標記為「已全部完成」</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              儲存狀態紀錄
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
