import assert from "node:assert/strict";
import { test } from "node:test";
import { WeeklyBlock } from "../types";
import {
  DailyMicroTask,
  parseDailyTaskAIResponse,
  recommendDailyMicroTask,
} from "./dailyTaskHelpers";

const block = (
  id: string,
  location: string,
  startTime: string,
  endTime: string
): WeeklyBlock => ({
  id,
  title: "行程",
  location,
  category: "class",
  dayOfWeek: 0,
  startTime,
  endTime,
});

test("recommends an outdoor walk when known indoor schedule time dominates", () => {
  const task = recommendDailyMicroTask(
    [
      block("indoor-1", "資訊館 204", "09:00", "12:00"),
      block("indoor-2", "圖書館", "13:00", "15:00"),
      block("outdoor", "室外球場", "16:00", "17:00"),
    ],
    0
  );

  assert.equal(task.setting, "outdoor");
  assert.match(task.title, /散步 15 分鐘/);
});

test("avoids inferring weather and indoor/outdoor ratio when locations are unknown", () => {
  const task = recommendDailyMicroTask(
    [block("unknown", "", "09:00", "12:00")],
    0
  );

  assert.equal(task.setting, "indoor");
  assert.match(task.reason, /不足以判斷/);
});

const currentTask: DailyMicroTask = {
  title: "到戶外散步 15 分鐘",
  durationMinutes: 15,
  reason: "室內行程較多",
  setting: "outdoor",
};

test("keeps the current task when Gemini says the reply does not warrant a change", () => {
  const response = parseDailyTaskAIResponse(
    {
      shouldChange: false,
      task: {
        title: "這個內容應該被忽略",
        durationMinutes: 1,
        reason: "not used",
        setting: "indoor",
      },
      reply: "我還不確定你想調整什麼，可以多告訴我一些情況嗎？",
    },
    currentTask
  );

  assert.equal(response.shouldChange, false);
  assert.deepEqual(response.task, currentTask);
});

test("accepts a personalized Gemini task adjustment", () => {
  const response = parseDailyTaskAIResponse(
    {
      shouldChange: true,
      task: {
        title: "在室內跟著影片做 8 分鐘低衝擊伸展",
        durationMinutes: 8,
        reason: "依照使用者提到下雨且不想淋濕，提供室內且較短的活動。",
        setting: "indoor",
      },
      reply: "下雨天就不必出門，我幫你改成室內低衝擊伸展。",
    },
    currentTask
  );

  assert.equal(response.shouldChange, true);
  assert.equal(response.task.durationMinutes, 8);
  assert.match(response.task.title, /低衝擊伸展/);
});

test("rejects malformed or out-of-range Gemini task suggestions", () => {
  assert.throws(
    () =>
      parseDailyTaskAIResponse(
        {
          shouldChange: true,
          task: {
            title: "超長任務",
            durationMinutes: 120,
            reason: "不符合每日微任務時長",
            setting: "indoor",
          },
          reply: "我幫你調整了。",
        },
        currentTask
      ),
    /格式不正確/
  );
});
