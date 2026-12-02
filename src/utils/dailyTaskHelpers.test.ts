import assert from "node:assert/strict";
import { test } from "node:test";
import { WeeklyBlock } from "../types";
import {
  recommendDailyMicroTask,
  respondToDailyTask,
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
  const alternative = respondToDailyTask("外面下雨了，可以換個任務嗎？", {
    title: "到戶外散步 15 分鐘",
    durationMinutes: 15,
    reason: "室內行程較多",
    setting: "outdoor",
  });

  assert.ok(alternative.task);
  assert.equal(alternative.task.setting, "indoor");
  assert.match(alternative.task.title, /室內/);
  assert.match(alternative.reply, /沒有即時天氣/);
});

test("offers a shorter task when the user says they are tired", () => {
  const alternative = respondToDailyTask("今天有點累", {
    title: "到戶外散步 15 分鐘",
    durationMinutes: 15,
    reason: "室內行程較多",
    setting: "outdoor",
  });

  assert.ok(alternative.task);
  assert.equal(alternative.task.durationMinutes, 3);
  assert.match(alternative.task.title, /深呼吸/);
});

test("keeps the current task for an acknowledgement or unrelated reply", () => {
  const currentTask = {
    title: "到戶外散步 15 分鐘",
    durationMinutes: 15,
    reason: "室內行程較多",
    setting: "outdoor" as const,
  };

  for (const message of ["好的，謝謝", "今天想聽音樂"]) {
    const response = respondToDailyTask(message, currentTask);
    assert.equal(response.task, null);
    assert.match(response.reply, /保留/);
  }
});

test("does not mistake negated weather or fatigue statements for a reason to change", () => {
  const currentTask = {
    title: "到戶外散步 15 分鐘",
    durationMinutes: 15,
    reason: "室內行程較多",
    setting: "outdoor" as const,
  };

  for (const message of ["今天沒有下雨", "我不累，謝謝"]) {
    const response = respondToDailyTask(message, currentTask);
    assert.equal(response.task, null);
  }
});

test("does not replace an indoor task just because the user reports rain", () => {
  const response = respondToDailyTask("外面下雨了", {
    title: "室內伸展並補充水分 10 分鐘",
    durationMinutes: 10,
    reason: "室外行程較多",
    setting: "indoor",
  });

  assert.equal(response.task, null);
  assert.match(response.reply, /先保留/);
});

test("maps time and mobility constraints to matching tasks", () => {
  const currentTask = {
    title: "到戶外散步 15 分鐘",
    durationMinutes: 15,
    reason: "室內行程較多",
    setting: "outdoor" as const,
  };
  const shortOnTime = respondToDailyTask("我只有幾分鐘", currentTask);
  const mobility = respondToDailyTask("我膝蓋痛，不能走路", currentTask);

  assert.equal(shortOnTime.task?.durationMinutes, 2);
  assert.match(shortOnTime.task?.title ?? "", /伸展/);
  assert.match(mobility.task?.title ?? "", /坐姿/);
});

test("replaces the task only when the user explicitly asks for a change", () => {
  const response = respondToDailyTask("我想換一個任務", {
    title: "到戶外散步 15 分鐘",
    durationMinutes: 15,
    reason: "室內行程較多",
    setting: "outdoor",
  });

  assert.equal(response.task?.title, "整理桌面或背包 5 分鐘");
});
