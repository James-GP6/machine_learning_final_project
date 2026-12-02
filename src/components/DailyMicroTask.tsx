import React, { useState } from "react";
import { Check, CloudRain, Leaf, LoaderCircle, Send, Sparkles } from "lucide-react";
import { WeeklyBlock } from "../types";
import {
  DailyMicroTask as DailyMicroTaskData,
  parseDailyTaskAIResponse,
  recommendDailyMicroTask,
} from "../utils/dailyTaskHelpers";
import { fetchWithFirebaseAuth } from "../firebaseApi";

interface DailyMicroTaskProps {
  weeklyBlocks: WeeklyBlock[];
  dayOfWeek: number;
}

interface ConversationMessage {
  role: "user" | "assistant";
  text: string;
}

interface SavedDailyTaskState {
  date: string;
  task: DailyMicroTaskData;
  conversation: ConversationMessage[];
  completed: boolean;
}

const STORAGE_KEY = "campusflow_daily_micro_task_v1";

function getLocalDateKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function loadDailyTaskState(
  weeklyBlocks: WeeklyBlock[],
  dayOfWeek: number
): SavedDailyTaskState {
  const fallback: SavedDailyTaskState = {
    date: getLocalDateKey(),
    task: recommendDailyMicroTask(weeklyBlocks, dayOfWeek),
    conversation: [],
    completed: false,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as SavedDailyTaskState;
    return saved.date === fallback.date ? saved : fallback;
  } catch {
    return fallback;
  }
}

export const DailyMicroTask: React.FC<DailyMicroTaskProps> = ({
  weeklyBlocks,
  dayOfWeek,
}) => {
  const [initialState] = useState(() => loadDailyTaskState(weeklyBlocks, dayOfWeek));
  const [task, setTask] = useState<DailyMicroTaskData>(initialState.task);
  const [conversation, setConversation] = useState<ConversationMessage[]>(
    initialState.conversation
  );
  const [input, setInput] = useState("");
  const [completed, setCompleted] = useState(initialState.completed);
  const [isSending, setIsSending] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  React.useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        date: getLocalDateKey(),
        task,
        conversation,
        completed,
      } satisfies SavedDailyTaskState)
    );
  }, [task, conversation, completed]);

  const handleReply = async (text: string) => {
    const userReply = text.trim();
    if (!userReply || isSending) return;

    setIsSending(true);
    setRequestError(null);
    try {
      const res = await fetchWithFirebaseAuth("/api/ai/daily-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage: userReply, currentTask: task }),
      });
      const data = (await res.json()) as {
        error?: string;
        shouldChange?: boolean;
        task?: unknown;
        reply?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Gemini 暫時無法分析，請稍後重試。");
      }

      const response = parseDailyTaskAIResponse(data, task);
      if (response.shouldChange) {
        setTask(response.task);
        setCompleted(false);
      }
      setConversation((messages) => [
        ...messages,
        { role: "user", text: userReply },
        { role: "assistant", text: response.reply },
      ]);
      setInput("");
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Gemini 分析失敗，請稍後重試。"
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Leaf className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <Sparkles className="w-3.5 h-3.5" />
                每日小任務 · 約 {task.durationMinutes} 分鐘
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900">{task.title}</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{task.reason}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCompleted((value) => !value)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              completed
                ? "bg-emerald-100 text-emerald-800"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            {completed ? "已完成" : "完成任務"}
          </button>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          {requestError && (
            <div
              role="alert"
              className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {requestError}
            </div>
          )}
          {conversation.length > 0 && (
            <div className="mb-3 space-y-2" aria-live="polite">
              {conversation.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`text-xs leading-relaxed ${
                    message.role === "user"
                      ? "ml-auto max-w-[85%] text-right text-slate-600"
                      : "max-w-[85%] rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900"
                  }`}
                >
                  {message.text}
                </div>
              ))}
            </div>
          )}
          {isSending && (
            <div
              className="mb-3 flex items-center gap-2 text-xs text-slate-500"
              aria-live="polite"
            >
              <LoaderCircle className="h-3.5 w-3.5 animate-spin text-emerald-600" />
              Gemini 正在理解你的情況並調整任務...
            </div>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleReply(input);
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="daily-task-reply" className="sr-only">
              回覆每日小任務
            </label>
            <input
              id="daily-task-reply"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={1000}
              disabled={isSending}
              placeholder="描述你的情況、限制或偏好，Gemini 會依內容調整..."
              className="min-w-0 flex-1 px-3.5 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              {isSending ? "分析中..." : "請 Gemini 調整"}
            </button>
          </form>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
            <CloudRain className="w-3 h-3" />
            回覆會送至 Gemini 分析；不會取得即時天氣，請避免輸入個人敏感資訊。
          </div>
        </div>
      </div>
    </section>
  );
};
