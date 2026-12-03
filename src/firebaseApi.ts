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

export async function postJsonWithFirebaseAuth<T>(
  input: RequestInfo | URL,
  body: unknown,
  fallbackError: string
): Promise<T> {
  const response = await fetchWithFirebaseAuth(input, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  const rawText = await response.text();
  const trimmed = rawText.trim();
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  const looksLikeHtml =
    contentType.includes("text/html") ||
    trimmed.startsWith("<!") ||
    trimmed.startsWith("<html");

  if (looksLikeHtml) {
    if (response.redirected || response.status === 401 || response.status === 403) {
      throw new Error("登入驗證已逾時或需要重新授權，請重新整理頁面後再試。");
    }
    if (response.status >= 500) {
      throw new Error(
        `AI 後端服務暫時忙碌或連線逾時（HTTP ${response.status}），請稍後再試。`
      );
    }
    throw new Error(
      "目前連線的伺服器未回應 AI API（收到網頁 HTML 而非 JSON），請重新整理頁面或確認已連接後端伺服器。"
    );
  }

  let parsed: unknown = {};
  if (trimmed) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error(
        response.ok
          ? "伺服器回傳的資料格式異常，請稍後重試。"
          : `${fallbackError}（HTTP ${response.status}）`
      );
    }
  }

  if (!response.ok) {
    const errorMessage =
      parsed &&
      typeof parsed === "object" &&
      "error" in parsed &&
      typeof parsed.error === "string" &&
      parsed.error.trim()
        ? parsed.error
        : fallbackError;
    throw new Error(errorMessage);
  }

  return parsed as T;
}
