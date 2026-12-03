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
import { firebaseAuth, firestore } from "./firebase";
import { normalizeTasksForFirestore } from "./utils/taskData";

enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: firebaseAuth?.currentUser?.uid,
      email: firebaseAuth?.currentUser?.email,
      emailVerified: firebaseAuth?.currentUser?.emailVerified,
      isAnonymous: firebaseAuth?.currentUser?.isAnonymous,
      tenantId: firebaseAuth?.currentUser?.tenantId,
      providerInfo:
        firebaseAuth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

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
  const path = `users/${uid}/appData`;
  try {
    const snapshot = await getDocs(getAccountDataCollection(uid));
    return accountDataFromSnapshot(snapshot);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToAccountData(
  uid: string,
  onData: (data: AccountData) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `users/${uid}/appData`;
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
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrappedError) {
        onError(
          wrappedError instanceof Error
            ? wrappedError
            : new Error(String(wrappedError))
        );
      }
    }
  );
}

export async function saveAccountData(
  uid: string,
  data: AccountData
): Promise<void> {
  if (!firestore) {
    throw new Error("Firebase Firestore 尚未設定。");
  }
  const path = `users/${uid}/appData`;
  try {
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
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function serializeAccountData(data: AccountData): string {
  return JSON.stringify(data);
}
