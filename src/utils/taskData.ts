import type { TaskItem } from "../types";

export function normalizeTasksForFirestore(tasks: TaskItem[]): TaskItem[] {
  return tasks.map((task) => ({
    ...task,
    subSteps: task.subSteps ?? [],
    externalAINotes: task.externalAINotes ?? "",
  }));
}
