import React, { useState, useEffect } from "react";
import { AlertTriangle, Sparkles, X } from "lucide-react";
import { ImportanceLevel, TaskItem } from "../types";

interface TaskModalProps {
  isOpen: boolean;
  initialIsSudden?: boolean;
  editingTask?: TaskItem | null;
  onClose: () => void;
  onSave: (taskData: Omit<TaskItem, "id" | "completedMinutes" | "status">, triggerReplan: boolean) => void;
}

function defaultDeadlineValue(isSudden: boolean): string {
  const d = new Date();
  if (!isSudden) {
    d.setDate(d.getDate() + 3);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hr = isSudden ? "18:00" : "23:59";
  return `${y}-${m}-${day}T${hr}`;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  initialIsSudden = false,
  editingTask,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [estimatedMinutes, setEstimatedMinutes] = useState(60);
  const [deadline, setDeadline] = useState(defaultDeadlineValue(initialIsSudden));
  const [importance, setImportance] = useState<ImportanceLevel>("A");
  const [isSudden, setIsSudden] = useState(initialIsSudden);
  const [notes, setNotes] = useState("");
  const [triggerReplan, setTriggerReplan] = useState(initialIsSudden);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setCourse(editingTask.course);
      setDifficulty(editingTask.difficulty);
      setEstimatedMinutes(editingTask.estimatedMinutes);
      setDeadline(editingTask.deadline);
      setImportance(editingTask.importance);
      setIsSudden(editingTask.isSudden);
      setNotes(editingTask.notes || "");
      setTriggerReplan(false);
    } else {
      setTitle("");
      setCourse(initialIsSudden ? "突發交辦" : "");
      setDifficulty(3);
      setEstimatedMinutes(initialIsSudden ? 40 : 90);
      setDeadline(defaultDeadlineValue(initialIsSudden));
      setImportance(initialIsSudden ? "S" : "A");
      setIsSudden(initialIsSudden);
      setNotes("");
      setTriggerReplan(initialIsSudden);
    }
  }, [isOpen, initialIsSudden, editingTask]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(
      {
        title: title.trim(),
        course: course.trim() || "一般課業",
        difficulty,
        estimatedMinutes: Math.max(10, Number(estimatedMinutes) || 30),
        deadline,
        importance,
        isSudden,
        notes: notes.trim(),
        subSteps: editingTask?.subSteps ?? [],
        externalAINotes: editingTask?.externalAINotes ?? "",
      },
      triggerReplan
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div
        className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="task-modal-title" className="text-base font-bold text-slate-900">
            {editingTask
              ? "編輯任務資訊"
              : isSudden
              ? "加入突發事項（即時重排空檔）"
              : "新增課業或個人任務"}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="關閉視窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className={`w-4 h-4 ${isSudden ? "text-amber-600" : "text-slate-400"}`} />
              <div>
                <div className="text-sm font-medium text-slate-900">這是突然得知的新增事項</div>
                <div className="text-xs text-slate-500">標記後可請 AI 立即重新吸收進今日與本週空檔</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isSudden}
              onChange={(e) => {
                setIsSudden(e.target.checked);
                if (e.target.checked && !editingTask) {
                  setTriggerReplan(true);
                }
              }}
              className="w-4 h-4 accent-blue-600 rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              任務 / 作業名稱
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：計算機網路 Lab 2 封包分析 / 突然要交的實驗預報"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                課程或分類
              </label>
              <input
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="例如：線性代數、通識、社團"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                截止日期與時間
              </label>
              <input
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                對自己的難度初評 (1 輕鬆 – 5 極燒腦)
              </label>
              <div className="grid grid-cols-5 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`py-1.5 text-xs font-mono-tabular font-semibold rounded-md transition-colors ${
                      difficulty === lvl
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                預估完成總時間（分鐘）
              </label>
              <input
                type="number"
                min={10}
                max={1200}
                step={5}
                required
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              重要性分級
            </label>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: "S", label: "S 核心必做" },
                  { id: "A", label: "A 重要" },
                  { id: "B", label: "B 一般" },
                  { id: "C", label: "C 選做" },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setImportance(tier.id)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    importance === tier.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              補充說明 / 作業要求（選填）
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例如：需要引用 3 篇文獻、或是這部分我不熟需要較多專注時間"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          {!editingTask && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={triggerReplan}
                onChange={(e) => setTriggerReplan(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span>儲存後立即呼叫 AI 重新規劃今日與本週空檔</span>
            </label>
          )}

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
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              {triggerReplan && <Sparkles className="w-4 h-4" />}
              {editingTask ? "儲存變更" : triggerReplan ? "加入並重排時間" : "加入任務"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
