import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  type DocumentSnapshot,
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

const APP_DATA_DOC_IDS = ["weekly", "tasks", "logs", "analysis"] as const;
type AppDataDocId = (typeof APP_DATA_DOC_IDS)[number];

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

function accountDataFromDocMap(
  documents: Map<AppDataDocId, Record<string, unknown> | undefined>
): AccountData | null {
  const hasAnyDocument = APP_DATA_DOC_IDS.some(
    (docId) => documents.get(docId) !== undefined
  );
  if (!hasAnyDocument) return null;

  return {
    weeklyBlocks: readItems<WeeklyBlock>(documents.get("weekly")?.items),
    tasks: readItems<TaskItem>(documents.get("tasks")?.items),
    focusLogs: readItems<FocusLog>(documents.get("logs")?.items),
    analysis: readAnalysis(documents.get("analysis")?.value),
  };
}

function accountDataFromSnapshots(
  snapshots: readonly DocumentSnapshot[]
): AccountData | null {
  const documents = new Map<AppDataDocId, Record<string, unknown> | undefined>();
  APP_DATA_DOC_IDS.forEach((docId, index) => {
    const snap = snapshots[index];
    documents.set(docId, snap?.exists() ? snap.data() : undefined);
  });
  return accountDataFromDocMap(documents);
}

export async function loadAccountData(uid: string): Promise<AccountData | null> {
  const collectionRef = getAccountDataCollection(uid);
  const path = `users/${uid}/appData`;
  try {
    const snapshots = await Promise.all(
      APP_DATA_DOC_IDS.map((docId) => getDoc(doc(collectionRef, docId)))
    );
    return accountDataFromSnapshots(snapshots);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToAccountData(
  uid: string,
  onData: (data: AccountData) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const collectionRef = getAccountDataCollection(uid);
  const documents = new Map<AppDataDocId, Record<string, unknown> | undefined>();
  const initialized = new Set<AppDataDocId>();

  const unsubscribes = APP_DATA_DOC_IDS.map((docId) => {
    const docPath = `users/${uid}/appData/${docId}`;
    return onSnapshot(
      doc(collectionRef, docId),
      (snapshot) => {
        documents.set(docId, snapshot.exists() ? snapshot.data() : undefined);
        initialized.add(docId);
        if (initialized.size < APP_DATA_DOC_IDS.length) return;

        onData(
          accountDataFromDocMap(documents) ?? {
            weeklyBlocks: [],
            tasks: [],
            focusLogs: [],
            analysis: EMPTY_ANALYSIS,
          }
        );
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, docPath);
        } catch (wrappedError) {
          onError(
            wrappedError instanceof Error
              ? wrappedError
              : new Error(String(wrappedError))
          );
        }
      }
    );
  });

  return () => {
    unsubscribes.forEach((unsubscribe) => unsubscribe());
  };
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
