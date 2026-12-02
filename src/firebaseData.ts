import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  type QuerySnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import {
  FocusLog,
  ScheduleAnalysis,
  TaskItem,
  WeeklyBlock,
  AIScheduledBlock,
} from "./types";
import { firestore } from "./firebase";
import { normalizeTasksForFirestore } from "./utils/taskData";

export interface AccountData {
  weeklyBlocks: WeeklyBlock[];
  tasks: TaskItem[];
  focusLogs: FocusLog[];
  analysis: ScheduleAnalysis;
}

export const EMPTY_ANALYSIS: ScheduleAnalysis = {
  summary: "",
  calibrationInsights: [],
  firstStepAdvice: "",
  microGapTips: [],
  scheduledBlocks: [],
  generatedAt: "",
};

function getAccountDataCollection(uid: string) {
  if (!firestore) {
    throw new Error("Firebase Firestore 尚未設定。");
  }
  return collection(firestore, "users", uid, "appData");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readItems<T extends { id: string }>(value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is T => isRecord(item) && typeof item.id === "string"
  );
}

function readAnalysis(value: unknown): ScheduleAnalysis {
  if (!isRecord(value)) return EMPTY_ANALYSIS;
  return {
    summary: typeof value.summary === "string" ? value.summary : "",
    calibrationInsights: Array.isArray(value.calibrationInsights)
      ? value.calibrationInsights.filter(
          (item): item is string => typeof item === "string"
        )
      : [],
    firstStepAdvice:
      typeof value.firstStepAdvice === "string" ? value.firstStepAdvice : "",
    microGapTips: Array.isArray(value.microGapTips)
      ? value.microGapTips.filter(
          (item): item is string => typeof item === "string"
        )
      : [],
    scheduledBlocks: readItems<AIScheduledBlock>(value.scheduledBlocks),
    generatedAt: typeof value.generatedAt === "string" ? value.generatedAt : "",
  };
}

function accountDataFromSnapshot(
  snapshot: QuerySnapshot
): AccountData | null {
  if (snapshot.empty) return null;

  const documents = new Map(snapshot.docs.map((item) => [item.id, item.data()]));
  return {
    weeklyBlocks: readItems<WeeklyBlock>(documents.get("weekly")?.items),
    tasks: readItems<TaskItem>(documents.get("tasks")?.items),
    focusLogs: readItems<FocusLog>(documents.get("logs")?.items),
    analysis: readAnalysis(documents.get("analysis")?.value),
  };
}

export async function loadAccountData(uid: string): Promise<AccountData | null> {
  const snapshot = await getDocs(getAccountDataCollection(uid));
  return accountDataFromSnapshot(snapshot);
}

export function subscribeToAccountData(
  uid: string,
  onData: (data: AccountData) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    getAccountDataCollection(uid),
    (snapshot) => {
      onData(accountDataFromSnapshot(snapshot) ?? {
        weeklyBlocks: [],
        tasks: [],
        focusLogs: [],
        analysis: EMPTY_ANALYSIS,
      });
    },
    onError
  );
}

export async function saveAccountData(
  uid: string,
  data: AccountData
): Promise<void> {
  if (!firestore) {
    throw new Error("Firebase Firestore 尚未設定。");
  }
  const collectionRef = getAccountDataCollection(uid);
  const batch = writeBatch(firestore);
  batch.set(doc(collectionRef, "weekly"), {
    items: data.weeklyBlocks,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collectionRef, "tasks"), {
    items: normalizeTasksForFirestore(data.tasks),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collectionRef, "logs"), {
    items: data.focusLogs,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collectionRef, "analysis"), {
    value: data.analysis,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export function serializeAccountData(data: AccountData): string {
  return JSON.stringify(data);
}
