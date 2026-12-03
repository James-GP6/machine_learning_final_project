import React, { useEffect, useRef, useState } from "react";
import { Save, Send, Sparkles } from "lucide-react";
import type { ChatMessage, TaskItem } from "../types";
import { fetchWithFirebaseAuth } from "../firebaseApi";

interface AcademicAIStudioProps {
  tasks: TaskItem[];
  selectedTaskId: string | null;
  onSelectTask: (taskId: string | null) => void;
  onSaveTaskNotes: (taskId: string, note: string) => void;
}

const MODES = [
  { id: "general", label: "自由問答", prompt: "" },
  { id: "topic_ideation", label: "報告寫作", prompt: "請幫我收斂報告主題、擬章節大綱，並建議中英文文獻檢索關鍵字。" },
  { id: "concept_tutor", label: "觀念與解題", prompt: "請根據我的題目和卡住的步驟，先給提示，再用範例說明相關觀念。" },
  { id: "code_help", label: "程式除錯", prompt: "請根據我的程式碼與錯誤訊息，帶我定位問題並設計測試案例。" },
  { id: "task_breakdown", label: "作業拆解", prompt: "請把這份作業拆成幾個步驟，並給我一個 15 分鐘內就能開始的行動。" },
  { id: "exam_prep", label: "考前複習", prompt: "請整理這個主題的考試重點，並出兩題讓我練習。" },
] as const;

type AssistMode = (typeof MODES)[number]["id"];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        // Heading lines (### or ##)
        const cleanHeading = trimmed.replace(/^#{1,4}\s+/, "");
        const isHeading = /^#{1,4}\s+/.test(trimmed);

        // Split **bold** segments safely
        const parts = (isHeading ? cleanHeading : line).split(/(\*\*[^*]+\*\*)/g);
        const renderedParts = parts.map((part, idx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={idx} className="font-semibold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        });

        if (isHeading) {
          return (
            <div key={i} className="font-bold text-slate-900 pt-1.5">
              {renderedParts}
            </div>
          );
        }
        return (
          <div key={i} className="whitespace-pre-wrap leading-relaxed">
            {renderedParts}
          </div>
        );
      })}
    </div>
  );
}

function TaskNotes({
  task,
  onSave,
}: {
  task: TaskItem;
  onSave: AcademicAIStudioProps["onSaveTaskNotes"];
}) {
  const savedNotes = task.externalAINotes ?? "";
  const [draft, setDraft] = useState(savedNotes);
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="space-y-2 border-t border-slate-200 pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(task.id, draft.trim());
        setSaved(true);
      }}
    >
      <label htmlFor="ai-task-notes" className="block text-xs font-medium text-slate-700">
        任務學習筆記
      </label>
      <textarea
        id="ai-task-notes"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setSaved(false);
        }}
        rows={4}
        placeholder="把報告大綱、解題重點或自己的想法存到這項任務"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
      />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={draft.trim() === savedNotes}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white disabled:opacity-40"
        >
          <Save className="h-3.5 w-3.5" />
          儲存筆記
        </button>
        {saved && <span role="status" className="text-xs text-slate-500">已儲存</span>}
      </div>
    </form>
  );
}

function AcademicChat({ task, customTopic }: { task: TaskItem | null; customTopic: string }) {
  const [assistMode, setAssistMode] = useState<AssistMode>("general");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<ChatMessage | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const topic = customTopic.trim();
  const promptStarter = MODES.find((mode) => mode.id === assistMode)?.prompt;

  useEffect(() => {
    const list = messageList.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, pending, chatError]);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || pending) return;

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
    };
    const conversation = [...messages, userMessage];
    setPending(userMessage);
    setChatError(null);

    try {
      const response = await fetchWithFirebaseAuth("/api/ai/study-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: task
            ? {
                title: task.title,
                course: task.course,
                difficulty: task.difficulty,
                importance: task.importance,
                deadline: task.deadline,
                notes: task.notes,
              }
            : topic
              ? { title: topic, course: "自訂學習主題" }
              : undefined,
          assistMode,
          messages: conversation.map(({ role, text }) => ({ role, text })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "無法取得 AI 回覆");

      setMessages([
        ...conversation,
        {
          id: `m-${Date.now()}`,
          role: "model",
          text: data.reply,
          timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setInput("");
    } catch (error) {
      setChatError(error instanceof Error ? error.message : "連線異常，請稍後重試");
    } finally {
      setPending(null);
    }
  }

  return (
    <section
      aria-label="AI 問答對話"
      className="xl:col-span-8 flex h-[580px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
    >
      <div className="flex flex-wrap gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6">
        {MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            aria-pressed={assistMode === mode.id}
            disabled={!!pending}
            onClick={() => setAssistMode(mode.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              assistMode === mode.id
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div ref={messageList} role="log" className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
        {!messages.length && !pending && !chatError && (
          <p className="text-sm leading-relaxed text-slate-500">
            貼上題目、寫下報告構想，或說說你卡在哪一步。你可以選擇上方的模式來調整回答方式。
          </p>
        )}
        {(pending ? [...messages, pending] : messages).map((message) => (
          <div
            key={message.id}
            className={`flex flex-col ${message.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[90%] wrap-break-word rounded-2xl px-4 py-3.5 text-sm ${
                message.role === "user"
                  ? "whitespace-pre-wrap bg-blue-600 leading-relaxed text-white"
                  : "border border-slate-200/80 bg-slate-50 text-slate-800"
              }`}
            >
              {message.role === "user" ? message.text : renderFormattedText(message.text)}
            </div>
            <span className="mt-1.5 px-1 text-[11px] text-slate-500">
              {message.role === "user" ? "你" : "AI"} · {message.timestamp}
            </span>
          </div>
        ))}
        {pending && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            AI 正在回答…
          </div>
        )}
        {chatError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
            {chatError}
          </div>
        )}
      </div>

      <form onSubmit={sendMessage} className="space-y-2 border-t border-slate-200 p-4 sm:p-5">
        {promptStarter && (
          <button
            type="button"
            onClick={() => setInput(promptStarter)}
            disabled={!!pending || !!input.trim()}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-200 disabled:opacity-50"
          >
            帶入提問範例
          </button>
        )}
        <div className="flex items-end gap-2.5">
          <textarea
            aria-label="課業問題"
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={!!pending}
            placeholder="輸入課業問題或貼上題目"
            className="min-w-0 flex-1 resize-none rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          <button
            type="submit"
            disabled={!!pending || !input.trim()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            發送
          </button>
        </div>
      </form>
    </section>
  );
}

export function AcademicAIStudio({
  tasks,
  selectedTaskId,
  onSelectTask,
  onSaveTaskNotes,
}: AcademicAIStudioProps) {
  const [customTopic, setCustomTopic] = useState("");
  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
      <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">作業背景</h2>
          <p className="mt-1 text-xs text-slate-500">
            選取任務後，提問時會一併將課程、截止日期與作業描述送給 AI。
          </p>
        </div>

        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => onSelectTask(null)}
            aria-pressed={!selectedTask}
            className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
              selectedTask
                ? "border-slate-200 text-slate-700 hover:bg-slate-50"
                : "border-blue-600 bg-blue-50/70 font-semibold text-blue-800"
            }`}
          >
            不綁定特定作業
          </button>
          {tasks
            .filter((task) => task.status !== "done" || task.id === selectedTask?.id)
            .map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectTask(task.id)}
                aria-pressed={task.id === selectedTask?.id}
                className={`w-full rounded-xl border px-3.5 py-3 text-left transition-colors ${
                  task.id === selectedTask?.id
                    ? "border-blue-600 bg-blue-50/70"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="text-[11px] text-slate-500">
                  {task.course} · {task.importance} 級 · 難度 {task.difficulty}/5
                </div>
                <div className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-900">{task.title}</div>
              </button>
            ))}
        </div>

        {selectedTask ? (
          <TaskNotes key={selectedTask.id} task={selectedTask} onSave={onSaveTaskNotes} />
        ) : (
          <div>
            <label htmlFor="ai-custom-topic" className="mb-1.5 block text-xs font-medium text-slate-700">
              自訂學習主題（選填）
            </label>
            <input
              id="ai-custom-topic"
              value={customTopic}
              onChange={(event) => setCustomTopic(event.target.value)}
              placeholder="例如：機器學習模型評估"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-xs"
            />
          </div>
        )}
      </div>

      <AcademicChat key={selectedTask?.id ?? "unbound"} task={selectedTask} customTopic={customTopic} />
    </div>
  );
}
