import React, { useState } from "react";
import { Check, Copy, ExternalLink, Save, Send, Sparkles } from "lucide-react";
import { ChatMessage, TaskItem } from "../types";
import { buildExternalAIPrompt } from "../utils/scheduleHelpers";
import { fetchWithFirebaseAuth } from "../firebaseApi";

interface AcademicAIStudioProps {
  tasks: TaskItem[];
  selectedTaskId: string | null;
  onSelectTask: (taskId: string | null) => void;
  onSaveExternalNotes: (taskId: string, note: string) => void;
}

type StudioTab = "builtin" | "claude" | "chatgpt";
type AssistMode = "topic_ideation" | "concept_tutor" | "task_breakdown" | "exam_prep";
type ExternalGoal = "paper" | "concept" | "code" | "outline";

const MODE_LABELS: Array<{ id: AssistMode; label: string; promptStarter: string }> = [
  {
    id: "topic_ideation",
    label: "期中報告主題發想",
    promptStarter: "請幫我針對這門課發想 3 個有深度的期中報告主題切角與大綱。",
  },
  {
    id: "concept_tutor",
    label: "觀念拆解教學",
    promptStarter: "這部分觀念我有點卡住，請用生活化比喻加上步驟範例帶我理解。",
  },
  {
    id: "task_breakdown",
    label: "克服拖延第一步",
    promptStarter: "這份作業看起來好大，請給我現在 15 分鐘內能立刻做完的起手式。",
  },
  {
    id: "exam_prep",
    label: "考前重點與測驗",
    promptStarter: "請幫我濃縮這個主題最常考的觀念，並出 2 題隨堂測驗考我。",
  },
];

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
          <div key={i} className="leading-relaxed">
            {renderedParts}
          </div>
        );
      })}
    </div>
  );
}

export const AcademicAIStudio: React.FC<AcademicAIStudioProps> = ({
  tasks,
  selectedTaskId,
  onSelectTask,
  onSaveExternalNotes,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>("builtin");
  const [assistMode, setAssistMode] = useState<AssistMode>("topic_ideation");
  const [customTopic, setCustomTopic] = useState("");
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-msg",
      role: "model",
      text: "你好！我是內建的大學課業協作導師。請先在左側選擇一項待辦作業，或直接輸入期中報告構想與難懂的課業問題，我會立即提供主題切角、大綱與學習步驟。",
      timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [externalGoal, setExternalGoal] = useState<ExternalGoal>("paper");
  const [copiedProvider, setCopiedProvider] = useState<"claude" | "chatgpt" | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  const handleSendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput("");
    setIsSending(true);
    setChatError(null);

    try {
      const res = await fetchWithFirebaseAuth("/api/ai/study-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: selectedTask
            ? {
                title: selectedTask.title,
                course: selectedTask.course,
                difficulty: selectedTask.difficulty,
                importance: selectedTask.importance,
                deadline: selectedTask.deadline,
                notes: selectedTask.notes,
              }
            : customTopic
            ? { title: customTopic, course: "自訂學習主題" }
            : undefined,
          assistMode,
          messages: nextMessages
            .filter((m) => m.id !== "welcome-msg")
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "無法取得 AI 回覆");
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: "model",
          text: data.reply,
          timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "連線異常，請稍後重試");
    } finally {
      setIsSending(false);
    }
  };

  const generatedPrompt =
    activeTab === "claude"
      ? buildExternalAIPrompt("claude", selectedTask, customTopic, externalGoal)
      : buildExternalAIPrompt("chatgpt", selectedTask, customTopic, externalGoal);

  const handleCopyPrompt = async (provider: "claude" | "chatgpt") => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedProvider(provider);
      setTimeout(() => setCopiedProvider(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSaveTaskNote = () => {
    if (!selectedTask || !noteDraft.trim()) return;
    onSaveExternalNotes(selectedTask.id, noteDraft.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Task Context Selector */}
      <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">選擇要協助的作業</h2>
          <p className="text-xs text-slate-500 mt-1">
            綁定任務後，內建 AI 導師與 Claude / ChatGPT 提示詞都會自動帶入課程與截止細節。
          </p>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          <button
            onClick={() => onSelectTask(null)}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
              selectedTaskId === null
                ? "border-blue-600 bg-blue-50/70 text-blue-800 font-semibold"
                : "border-slate-200 hover:bg-slate-50 text-slate-700"
            }`}
          >
            不綁定特定作業（自由課業發想）
          </button>
          {tasks
            .filter((t) => t.status !== "done")
            .map((task) => {
              const active = selectedTaskId === task.id;
              return (
                <button
                  key={task.id}
                  onClick={() => {
                    onSelectTask(task.id);
                    setNoteDraft(task.externalAINotes || "");
                  }}
                  className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors ${
                    active
                      ? "border-blue-600 bg-blue-50/70"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-[11px] text-slate-500">
                    {task.course} · {task.importance} 級 · 難度 {task.difficulty}/5
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-0.5 line-clamp-2">
                    {task.title}
                  </div>
                </button>
              );
            })}
        </div>

        {!selectedTask && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              自訂報告或學習主題
            </label>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="例如：生成式 AI 對大學生學習動機的影響"
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        )}

        {selectedTask && selectedTask.externalAINotes && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
            <div className="font-semibold text-slate-800">已保存的 AI 討論筆記</div>
            <p className="text-slate-600 whitespace-pre-wrap line-clamp-4 leading-relaxed">
              {selectedTask.externalAINotes}
            </p>
          </div>
        )}
      </div>

      {/* Right: Multi-AI Workspace */}
      <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              onClick={() => setActiveTab("builtin")}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === "builtin"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              內建課業導師（即時對話）
            </button>
            <button
              onClick={() => setActiveTab("claude")}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === "claude"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Claude 報告寫作橋接
            </button>
            <button
              onClick={() => setActiveTab("chatgpt")}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === "chatgpt"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ChatGPT 解題學習橋接
            </button>
          </div>
        </div>

        {activeTab === "builtin" ? (
          <div className="flex flex-col h-[580px]">
            <div className="px-6 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2 overflow-x-auto">
              {MODE_LABELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setAssistMode(m.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    assistMode === m.id
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3.5 text-sm ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white leading-relaxed whitespace-pre-wrap"
                        : "bg-slate-50 text-slate-800 border border-slate-200/80"
                    }`}
                  >
                    {msg.role === "user" ? msg.text : renderFormattedText(msg.text)}
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono-tabular mt-1.5 px-1">
                    {msg.role === "user" ? "你" : "課業 AI 導師"} · {msg.timestamp}
                  </span>
                </div>
              ))}
              {isSending && (
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  正在整理課業建議與架構...
                </div>
              )}
              {chatError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {chatError}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-200 bg-white space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {MODE_LABELS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => handleSendMessage(m.promptStarter)}
                    disabled={isSending}
                    className="px-3 py-1.5 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    一鍵提問：{m.label}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="輸入期中報告構想、卡住的題目或想釐清的觀念..."
                  className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={isSending || !input.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  發送
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                {activeTab === "claude"
                  ? "Claude 深度報告與結構化寫作橋接"
                  : "ChatGPT 互動解題與跨域發想橋接"}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {activeTab === "claude"
                  ? "一鍵複製下方為 Claude 最佳化的 XML 結構化提示詞並開啟討論，完成後可將重點貼回下方保存。"
                  : "一鍵複製下方為 ChatGPT 最佳化的蘇格拉底式解題提示詞並開啟討論，完成後可將重點貼回下方保存。"}
              </p>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 mb-2">選擇本次課業協助目標</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: "paper", label: "報告主題發想" },
                    { id: "outline", label: "章節大綱與文獻" },
                    { id: "concept", label: "觀念直覺講解" },
                    { id: "code", label: "程式與邏輯除錯" },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setExternalGoal(g.id)}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      externalGoal === g.id
                        ? "bg-blue-50 border-blue-600 text-blue-700"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-medium text-slate-700">自動組裝的專屬提示詞</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopyPrompt(activeTab)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {copiedProvider === activeTab ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        已複製提示詞
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        複製提示詞
                      </>
                    )}
                  </button>
                  <a
                    href={activeTab === "claude" ? "https://claude.ai/new" : "https://chatgpt.com/"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    開啟 {activeTab === "claude" ? "Claude" : "ChatGPT"}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
              <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                {generatedPrompt}
              </pre>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">
                  將 {activeTab === "claude" ? "Claude" : "ChatGPT"} 討論精華存回此任務筆記
                </label>
                {savedNotice && (
                  <span className="text-xs font-medium text-emerald-600">已保存至任務筆記</span>
                )}
              </div>
              <textarea
                rows={4}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder={
                  selectedTask
                    ? `貼上 ${activeTab === "claude" ? "Claude" : "ChatGPT"} 給你的報告大綱或解題關鍵...`
                    : "請先在左側選取一項作業，即可將討論結果保存至該作業。"
                }
                disabled={!selectedTask}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleSaveTaskNote}
                  disabled={!selectedTask || !noteDraft.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  儲存為任務課業筆記
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
