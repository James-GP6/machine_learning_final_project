import type { WeeklyBlock } from "../types.ts";
import { timeToMinutes } from "./scheduleHelpers.ts";

export interface DailyMicroTask {
  title: string;
  durationMinutes: number;
  reason: string;
  setting: "indoor" | "outdoor";
}

function getSetting(block: WeeklyBlock): DailyMicroTask["setting"] | null {
  const details = `${block.location ?? ""} ${block.title}`;
  if (/室外|戶外|操場|球場|公園|河濱|露天/.test(details)) return "outdoor";
  if (/室內|教室|教學館|資訊館|數學館|設計館|語文中心|圖書館|系辦|宿舍|咖啡廳|實驗室/.test(details)) {
    return "indoor";
  }
  return null;
}

export function recommendDailyMicroTask(
  weeklyBlocks: WeeklyBlock[],
  dayOfWeek: number
): DailyMicroTask {
  let indoorMinutes = 0;
  let outdoorMinutes = 0;

  for (const block of weeklyBlocks) {
    if (block.dayOfWeek !== dayOfWeek) continue;
    const duration = Math.max(
      0,
      timeToMinutes(block.endTime) - timeToMinutes(block.startTime)
    );
    const setting = getSetting(block);
    if (setting === "indoor") indoorMinutes += duration;
    if (setting === "outdoor") outdoorMinutes += duration;
  }

  if (indoorMinutes > outdoorMinutes) {
    return {
      title: "到戶外散步 15 分鐘",
      durationMinutes: 15,
      reason: `依今天已填寫地點的行程，你有較多時間在室內（約 ${indoorMinutes} 分鐘）；安排一段短散步轉換一下。`,
      setting: "outdoor",
    };
  }

  if (outdoorMinutes > indoorMinutes) {
    return {
      title: "室內伸展並補充水分 10 分鐘",
      durationMinutes: 10,
      reason: `依今天已填寫地點的行程，戶外活動時間較多（約 ${outdoorMinutes} 分鐘）；用短暫室內伸展作為休息。`,
      setting: "indoor",
    };
  }

  return {
    title: "起身伸展並喝一杯水 5 分鐘",
    durationMinutes: 5,
    reason: "目前行程地點不足以判斷室內外比例，先推薦不受天氣影響的輕量任務。",
    setting: "indoor",
  };
}

export interface DailyTaskAIResponse {
  shouldChange: boolean;
  task: DailyMicroTask;
  reply: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function parseDailyTaskAIResponse(
  value: unknown,
  currentTask: DailyMicroTask
): DailyTaskAIResponse {
  const result = asRecord(value);
  if (!result || typeof result.shouldChange !== "boolean" || typeof result.reply !== "string" || !result.reply.trim()) {
    throw new Error("Gemini 回覆格式不正確，請稍後再試。");
  }

  if (!result.shouldChange) {
    return {
      shouldChange: false,
      task: currentTask,
      reply: result.reply.trim(),
    };
  }

  const suggestedTask = asRecord(result.task);
  if (
    !suggestedTask ||
    typeof suggestedTask.title !== "string" ||
    !suggestedTask.title.trim() ||
    suggestedTask.title.length > 120 ||
    typeof suggestedTask.reason !== "string" ||
    !suggestedTask.reason.trim() ||
    (suggestedTask.setting !== "indoor" && suggestedTask.setting !== "outdoor") ||
    typeof suggestedTask.durationMinutes !== "number" ||
    !Number.isInteger(suggestedTask.durationMinutes) ||
    suggestedTask.durationMinutes < 1 ||
    suggestedTask.durationMinutes > 30
  ) {
    throw new Error("Gemini 建議的任務格式不正確，請重試。");
  }

  return {
    shouldChange: true,
    task: {
      title: suggestedTask.title.trim(),
      durationMinutes: suggestedTask.durationMinutes,
      reason: suggestedTask.reason.trim(),
      setting: suggestedTask.setting,
    },
    reply: result.reply.trim(),
  };
}
