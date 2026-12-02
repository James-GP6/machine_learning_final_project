interface ImportLocalDataDialogProps {
  taskCount: number;
  weeklyBlockCount: number;
  focusLogCount: number;
  taskTitles: string[];
  weeklyBlockTitles: string[];
  focusLogTitles: string[];
  importing: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ImportLocalDataDialog({
  taskCount,
  weeklyBlockCount,
  focusLogCount,
  taskTitles,
  weeklyBlockTitles,
  focusLogTitles,
  importing,
  error,
  onConfirm,
  onCancel,
}: ImportLocalDataDialogProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-local-data-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2
          id="import-local-data-title"
          className="text-lg font-bold text-slate-900"
        >
          預覽並匯入本機資料
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          此 Google 帳戶目前沒有雲端資料。確認後，會把這個瀏覽器的資料複製到你的雲端帳戶並開始同步。
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <div className="text-xl font-bold text-slate-900">{taskCount}</div>
            <div className="text-xs text-slate-500">項任務</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <div className="text-xl font-bold text-slate-900">
              {weeklyBlockCount}
            </div>
            <div className="text-xs text-slate-500">個固定時段</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <div className="text-xl font-bold text-slate-900">{focusLogCount}</div>
            <div className="text-xs text-slate-500">筆專注紀錄</div>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <PreviewList title="任務" items={taskTitles} />
          <PreviewList title="固定時段" items={weeklyBlockTitles} />
          <PreviewList title="專注紀錄" items={focusLogTitles} />
        </div>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          本機內容可能包含平台預設範例資料；範例資料不會自動上傳。請先確認上方內容，再選擇是否匯入。
        </p>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={importing}
            className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            稍後再說
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={importing}
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {importing ? "匯入中…" : "確認匯入並同步"}
          </button>
        </div>
      </section>
    </div>
  );
}

function PreviewList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 p-3">
      <h3 className="text-xs font-semibold text-slate-700">{title}預覽</h3>
      {items.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {items.map((item, index) => (
            <li
              key={`${index}-${item}`}
              className="truncate text-xs text-slate-600"
              title={item}
            >
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-slate-400">目前沒有資料</p>
      )}
    </div>
  );
}
