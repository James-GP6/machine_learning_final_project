import React, { useState } from "react";
import { LoaderCircle, Send, WandSparkles } from "lucide-react";
import { AIScheduledBlock, TaskItem, WeeklyBlock } from "../types";
import { fetchWithFirebaseAuth } from "../firebaseApi";
import { parseScheduleAdjustmentResponse } from "../utils/scheduleAdjustment";

interface ScheduleAdjustmentChatProps {
  scheduledBlocks: AIScheduledBlock[];
  weeklyBlocks: WeeklyBlock[];
  tasks: TaskItem[];
  onApply: (scheduledBlocks: AIScheduledBlock[]) => void;
}

interface Message {
  role: "user" | "assistant";
  text: string;
}

export const ScheduleAdjustmentChat: React.FC<ScheduleAdjustmentChatProps> = ({
  scheduledBlocks,
  weeklyBlocks,
  tasks,
  onApply,
}) => {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const userMessage = input.trim();
    if (!userMessage || isSending || scheduledBlocks.length === 0) return;

    setIsSending(true);
    setError(null);
    try {
      const response = await fetchWithFirebaseAuth("/api/ai/adjust-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage,
          history: messages.slice(-8),
          currentBlocks: scheduledBlocks,
          weeklyBlocks,
          tasks: tasks.map((task) => ({
            id: task.id,
            title: task.title,
            status: task.status,
          })),
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        shouldChange?: boolean;
        scheduledBlocks?: unknown;
        reply?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Gemini 暫時無法調整排程，請稍後重試。");
      }

      const result = parseScheduleAdjustmentResponse(
        data,
        scheduledBlocks,
        weeklyBlocks
      );
      if (result.shouldChange) onApply(result.scheduledBlocks);
      setMessages((current) => [
        ...current,
        { role: "user", text: userMessage },
        { role: "assistant", text: result.reply },
      ]);
      setInput("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Gemini 調整排程失敗，請稍後重試。"
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="px-5 py-4 border-t border-slate-200 space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
        <WandSparkles className="w-3.5 h-3.5 text-indigo-600" />
        想微調這週的時間規劃？告訴 Gemini 你的想法
      </div>
      {scheduledBlocks.length === 0 && (
        <p className="text-xs text-slate-500">
          目前沒有 AI 排程可調整，請先執行「AI 重算空檔配置」。
        </p>
      )}
      {messages.length > 0 && (
        <div className="space-y-2" aria-live="polite">
          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`max-w-[90%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                message.role === "user"
                  ? "ml-auto bg-blue-50 text-right text-slate-700"
                  : "bg-indigo-50 text-slate-800"
              }`}
            >
              {message.text}
            </div>
          ))}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}
      {isSending && (
        <div className="flex items-center gap-2 text-xs text-slate-500" aria-live="polite">
          <LoaderCircle className="h-3.5 w-3.5 animate-spin text-indigo-600" />
          Gemini 正在分析你的需求與目前排程...
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor="schedule-adjustment-input" className="sr-only">
          描述時間規劃調整需求
        </label>
        <input
          id="schedule-adjustment-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={1000}
          disabled={isSending || scheduledBlocks.length === 0}
          placeholder="例如：週三下午想留給報告，紅黑樹作業提前到週二..."
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim() || scheduledBlocks.length === 0}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {isSending ? "分析中..." : "微調排程"}
        </button>
      </form>
      <p className="text-[11px] text-slate-400">
        Gemini 會參考固定行程與待辦，保留原有任務並檢查時段衝突；請勿輸入敏感資訊。
      </p>
    </div>
  );
};
