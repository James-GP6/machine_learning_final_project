import assert from "node:assert/strict";
import { test } from "node:test";
import { AIScheduledBlock, WeeklyBlock } from "../types";
import { parseScheduleAdjustmentResponse } from "./scheduleAdjustment";

const fixedBlocks: WeeklyBlock[] = [
  {
    id: "fixed-1",
    title: "上課",
    location: "教室",
    category: "class",
    dayOfWeek: 0,
    startTime: "10:00",
    endTime: "12:00",
  },
];

const currentBlocks: AIScheduledBlock[] = [
  {
    id: "ai-1",
    taskId: "task-1",
    taskTitle: "準備報告",
    dayOfWeek: 0,
    startTime: "13:00",
    endTime: "14:00",
    slotType: "deep",
    reason: "下午空檔",
    suggestedFirstStep: "打開文件",
  },
  {
    id: "ai-2",
    taskId: "task-2",
    taskTitle: "閱讀課文",
    dayOfWeek: 0,
    startTime: "15:00",
    endTime: "15:30",
    slotType: "micro",
    reason: "課間短任務",
    suggestedFirstStep: "讀第一節",
  },
];

function response(
  blocks: AIScheduledBlock[],
  shouldChange = true
): Record<string, unknown> {
  return {
    shouldChange,
    scheduledBlocks: blocks,
    reply: shouldChange ? "已依照你的偏好微調時間。" : "目前需求不清楚，請再說明。",
  };
}

test("accepts a revised schedule that fits free time and preserves task IDs", () => {
  const adjusted = currentBlocks.map((block, index) => ({
    ...block,
    startTime: index === 0 ? "08:30" : "09:15",
    endTime: index === 0 ? "09:00" : "09:45",
  }));
  const result = parseScheduleAdjustmentResponse(
    response(adjusted),
    currentBlocks,
    fixedBlocks
  );

  assert.equal(result.shouldChange, true);
  assert.equal(result.scheduledBlocks[0].startTime, "08:30");
  assert.equal(result.scheduledBlocks[1].taskId, "task-2");
});

test("keeps the existing schedule when Gemini asks for clarification", () => {
  const result = parseScheduleAdjustmentResponse(
    response([], false),
    currentBlocks,
    fixedBlocks
  );

  assert.equal(result.shouldChange, false);
  assert.deepEqual(result.scheduledBlocks, currentBlocks);
});

test("rejects a revised block that conflicts with a fixed appointment", () => {
  const adjusted = currentBlocks.map((block, index) => ({
    ...block,
    startTime: index === 0 ? "11:00" : "13:00",
    endTime: index === 0 ? "11:30" : "13:30",
  }));

  assert.throws(
    () =>
      parseScheduleAdjustmentResponse(
        response(adjusted),
        currentBlocks,
        fixedBlocks
      ),
    /固定行程重疊/
  );
});

test("rejects overlapping AI blocks and replaced task identities", () => {
  const overlapping = currentBlocks.map((block) => ({
    ...block,
    startTime: "13:00",
    endTime: "14:00",
  }));
  assert.throws(
    () =>
      parseScheduleAdjustmentResponse(
        response(overlapping),
        currentBlocks,
        fixedBlocks
      ),
    /彼此重疊/
  );

  const replacedTask = currentBlocks.map((block, index) => ({
    ...block,
    taskId: index === 0 ? "different-task" : block.taskId,
    startTime: index === 0 ? "08:30" : "09:15",
    endTime: index === 0 ? "09:00" : "09:45",
  }));
  assert.throws(
    () =>
      parseScheduleAdjustmentResponse(
        response(replacedTask),
        currentBlocks,
        fixedBlocks
      ),
    /欄位不正確/
  );
});
