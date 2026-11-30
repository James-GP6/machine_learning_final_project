export type ImportanceLevel = "S" | "A" | "B" | "C";

export type TaskStatus = "todo" | "in_progress" | "done";

export type ScheduleCategory = "class" | "club" | "job" | "routine";

export type CognitiveState =
  | "思路清晰"
  | "專注高效"
  | "靈感湧現"
  | "平穩一般"
  | "略感疲憊"
  | "容易分心";

export interface WeeklyBlock {
  id: string;
  title: string;
  location?: string;
  category: ScheduleCategory;
  dayOfWeek: number; // 0 = 週一, 6 = 週日
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
}

export interface SubStep {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  course: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  estimatedMinutes: number;
  completedMinutes: number;
  deadline: string; // YYYY-MM-DDTHH:MM
  importance: ImportanceLevel;
  isSudden: boolean;
  status: TaskStatus;
  notes?: string;
  subSteps?: SubStep[];
  externalAINotes?: string;
}

export interface AIScheduledBlock {
  id: string;
  taskId: string;
  taskTitle: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotType: "deep" | "micro" | "buffer";
  reason: string;
  suggestedFirstStep: string;
}

export interface ScheduleAnalysis {
  summary: string;
  calibrationInsights: string[];
  firstStepAdvice: string;
  microGapTips: string[];
  scheduledBlocks: AIScheduledBlock[];
  generatedAt: string;
}

export interface FocusLog {
  id: string;
  taskId: string;
  taskTitle: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  estimatedMinutes: number;
  actualMinutes: number;
  hourOfDay: number; // 0-23
  timeLabel: string; // e.g. "13:00–13:50"
  cognitiveState: CognitiveState;
  note: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}

export type AppView = "today" | "timetable" | "tasks" | "calibration" | "ai_studio";
