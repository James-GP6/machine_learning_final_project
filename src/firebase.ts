import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { doc, getDocFromServer, getFirestore } from "firebase/firestore";
import appletFirebaseConfig from "../firebase-applet-config.json";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletFirebaseConfig.apiKey,
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletFirebaseConfig.authDomain,
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || appletFirebaseConfig.projectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletFirebaseConfig.appId,
};

const firestoreDatabaseId =
  import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ||
  appletFirebaseConfig.firestoreDatabaseId;

export const firebaseConfigured = Object.values(firebaseConfig).every(
  (value) => typeof value === "string" && value.trim().length > 0
);

const app = firebaseConfigured
  ? getApps().some((existing) => existing.name === "campusflow")
    ? getApp("campusflow")
    : initializeApp(firebaseConfig, "campusflow")
  : null;

export const firebaseAuth = app ? getAuth(app) : null;
export const firestore = app
  ? firestoreDatabaseId && firestoreDatabaseId !== "(default)"
    ? getFirestore(app, firestoreDatabaseId)
    : getFirestore(app)
  : null;

async function testConnection() {
  if (!firestore) return;
  try {
    await getDocFromServer(doc(firestore, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

void testConnection();
