import assert from "node:assert/strict";
import { test } from "node:test";
import type { TaskItem } from "../types";
import { normalizeTasksForFirestore } from "./taskData";

const task: TaskItem = {
  id: "task-1",
  title: "Test task",
  course: "Testing",
  difficulty: 3,
  estimatedMinutes: 45,
  completedMinutes: 0,
  deadline: "2026-12-10T12:00",
  importance: "A",
  isSudden: false,
  status: "todo",
};

test("normalizes missing optional Firestore fields", () => {
  const [normalized] = normalizeTasksForFirestore([task]);

  assert.deepEqual(normalized.subSteps, []);
  assert.equal(normalized.externalAINotes, "");
  assert.equal(normalized.title, task.title);
});

test("preserves existing optional Firestore fields", () => {
  const [normalized] = normalizeTasksForFirestore([
    {
      ...task,
      externalAINotes: "Keep this note",
      subSteps: [{ id: "step-1", title: "First step", minutes: 10, done: false }],
    },
  ]);

  assert.deepEqual(normalized.subSteps, [
    { id: "step-1", title: "First step", minutes: 10, done: false },
  ]);
  assert.equal(normalized.externalAINotes, "Keep this note");
});
