import type { User } from "firebase/auth";

type SyncStatus = "local" | "loading" | "needs-import" | "synced" | "error";

interface AccountControlsProps {
  configured: boolean;
  authLoading: boolean;
  user: User | null;
  syncStatus: SyncStatus;
  error: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onImport: () => void;
  onRetry: () => void;
}

const SYNC_LABELS: Record<SyncStatus, string> = {
  local: "僅本機",
  loading: "載入帳戶資料…",
  "needs-import": "等待匯入",
  synced: "已同步",
  error: "同步錯誤",
};

export function AccountControls({
  configured,
  authLoading,
  user,
  syncStatus,
  error,
  onSignIn,
  onSignOut,
  onImport,
  onRetry,
}: AccountControlsProps) {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <span
        className="hidden md:inline text-[11px] text-slate-500 max-w-40 truncate"
        title={error || SYNC_LABELS[syncStatus]}
        role={error ? "alert" : "status"}
      >
        {error || SYNC_LABELS[syncStatus]}
      </span>
      {user ? (
        <>
          <span className="hidden 2xl:inline text-xs text-slate-600 max-w-40 truncate">
            {user.displayName || user.email}
          </span>
          {syncStatus === "needs-import" || syncStatus === "local" ? (
            <button
              type="button"
              onClick={onImport}
              className="px-2.5 py-2 text-xs font-medium text-blue-700 border border-blue-200 hover:bg-blue-50 rounded-lg whitespace-nowrap"
            >
              同步本機資料
            </button>
          ) : null}
          {syncStatus === "error" ? (
            <button
              type="button"
              onClick={onRetry}
              className="px-2.5 py-2 text-xs font-medium text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg whitespace-nowrap"
            >
              重試同步
            </button>
          ) : null}
          <button
            type="button"
            onClick={onSignOut}
            className="px-2.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            登出
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onSignIn}
          disabled={!configured || authLoading}
          title={!configured ? "請先完成 Firebase 網頁設定" : undefined}
          className="px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-700 disabled:bg-slate-400 rounded-lg whitespace-nowrap"
        >
          {authLoading
            ? "驗證中…"
            : configured
              ? "Google 登入"
              : "登入設定待完成"}
        </button>
      )}
    </div>
  );
}
