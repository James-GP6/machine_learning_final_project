import assert from "node:assert/strict";
import { test } from "node:test";
import { WeeklyBlock } from "../types";
import {
  getAlternativeDailyTask,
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

test("changes the task to an indoor alternative when the user reports rain", () => {
  const alternative = getAlternativeDailyTask("外面下雨了，可以換個任務嗎？");

  assert.equal(alternative.task.setting, "indoor");
  assert.match(alternative.task.title, /室內/);
  assert.match(alternative.reply, /沒有即時天氣/);
});

test("offers a shorter task when the user says they are tired", () => {
  const alternative = getAlternativeDailyTask("今天有點累");

  assert.equal(alternative.task.durationMinutes, 3);
  assert.match(alternative.task.title, /深呼吸/);
});
