import { firebaseAuth, firebaseConfigured } from "./firebase";

export async function fetchWithFirebaseAuth(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  if (!firebaseConfigured || !firebaseAuth) {
    throw new Error("Firebase 登入尚未設定，AI 服務目前無法使用。");
  }

  const user = firebaseAuth.currentUser;
  if (!user) {
    throw new Error("請先登入 Google 帳戶以使用 AI 服務。");
  }

  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return fetch(input, { ...init, headers });
}
