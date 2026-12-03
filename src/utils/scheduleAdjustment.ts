import { AIScheduledBlock, WeeklyBlock } from "../types";
import { computeWeeklyFreeSlots, timeToMinutes } from "./scheduleHelpers";

export interface ScheduleAdjustmentResponse {
  shouldChange: boolean;
  scheduledBlocks: AIScheduledBlock[];
  reply: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseScheduleAdjustmentResponse(
  value: unknown,
  currentBlocks: AIScheduledBlock[],
  weeklyBlocks: WeeklyBlock[]
): ScheduleAdjustmentResponse {
  if (!isRecord(value) || typeof value.shouldChange !== "boolean") {
    throw new Error("Gemini 回覆格式不正確，請稍後再試。");
  }
  if (typeof value.reply !== "string" || !value.reply.trim()) {
    throw new Error("Gemini 未提供調整說明，請重試。");
  }
  if (!value.shouldChange) {
    return {
      shouldChange: false,
      scheduledBlocks: currentBlocks,
      reply: value.reply.trim(),
    };
  }
  if (!Array.isArray(value.scheduledBlocks) || value.scheduledBlocks.length !== currentBlocks.length) {
    throw new Error("Gemini 回傳的排程區塊不完整，為保護原排程，沒有套用變更。");
  }

  const originalById = new Map(currentBlocks.map((block) => [block.id, block]));
  const freeSlots = computeWeeklyFreeSlots(weeklyBlocks, "08:00", "22:30", 1);
  const seenIds = new Set<string>();
  const adjustedBlocks: AIScheduledBlock[] = [];

  for (const candidate of value.scheduledBlocks) {
    if (!isRecord(candidate) || typeof candidate.id !== "string") {
      throw new Error("Gemini 回傳的排程區塊格式不正確。");
    }
    const original = originalById.get(candidate.id);
    if (!original || seenIds.has(candidate.id)) {
      throw new Error("Gemini 回傳了不屬於原排程的區塊，沒有套用變更。");
    }
    seenIds.add(candidate.id);

    const startTime = candidate.startTime;
    const endTime = candidate.endTime;
    const dayOfWeek = candidate.dayOfWeek;
    const slotType = candidate.slotType;
    if (
      typeof candidate.taskId !== "string" ||
      candidate.taskId !== original.taskId ||
      typeof candidate.taskTitle !== "string" ||
      candidate.taskTitle !== original.taskTitle ||
      !Number.isInteger(dayOfWeek) ||
      typeof dayOfWeek !== "number" ||
      dayOfWeek < 0 ||
      dayOfWeek > 6 ||
      typeof startTime !== "string" ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      typeof endTime !== "string" ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
      timeToMinutes(endTime) - timeToMinutes(startTime) < 5 ||
      timeToMinutes(endTime) - timeToMinutes(startTime) > 180 ||
      (slotType !== "deep" && slotType !== "micro" && slotType !== "buffer") ||
      typeof candidate.reason !== "string" ||
      !candidate.reason.trim() ||
      typeof candidate.suggestedFirstStep !== "string" ||
      !candidate.suggestedFirstStep.trim()
    ) {
      throw new Error("Gemini 建議的排程欄位不正確，沒有套用變更。");
    }

    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);
    const fitsFreeSlot = freeSlots.some(
      (slot) =>
        slot.dayOfWeek === dayOfWeek &&
        start >= timeToMinutes(slot.startTime) &&
        end <= timeToMinutes(slot.endTime)
    );
    if (!fitsFreeSlot) {
      throw new Error("Gemini 建議的時段與固定行程重疊或超出可安排時間，沒有套用變更。");
    }

    adjustedBlocks.push({
      id: original.id,
      taskId: original.taskId,
      taskTitle: original.taskTitle,
      dayOfWeek,
      startTime,
      endTime,
      slotType,
      reason: candidate.reason.trim(),
      suggestedFirstStep: candidate.suggestedFirstStep.trim(),
    });
  }

  for (const dayOfWeek of new Set(adjustedBlocks.map((block) => block.dayOfWeek))) {
    const dayBlocks = adjustedBlocks
      .filter((block) => block.dayOfWeek === dayOfWeek)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (let index = 1; index < dayBlocks.length; index += 1) {
      if (timeToMinutes(dayBlocks[index].startTime) < timeToMinutes(dayBlocks[index - 1].endTime)) {
        throw new Error("Gemini 建議的時段彼此重疊，沒有套用變更。");
      }
    }
  }

  return {
    shouldChange: true,
    scheduledBlocks: adjustedBlocks,
    reply: value.reply.trim(),
  };
}
