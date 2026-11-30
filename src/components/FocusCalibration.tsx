import React from "react";
import { Plus, Sparkles } from "lucide-react";
import { FocusLog, ScheduleAnalysis } from "../types";
import { computeEnergyBuckets, computeEstimationRatio } from "../utils/scheduleHelpers";

interface FocusCalibrationProps {
  logs: FocusLog[];
  analysis: ScheduleAnalysis;
  isScheduling: boolean;
  onOpenLogModal: () => void;
  onRecalibrateAI: () => void;
}

export const FocusCalibration: React.FC<FocusCalibrationProps> = ({
  logs,
  analysis,
  isScheduling,
  onOpenLogModal,
  onRecalibrateAI,
}) => {
  const buckets = computeEnergyBuckets(logs);
  const ratio = computeEstimationRatio(logs);
  const totalMinutes = logs.reduce((acc, l) => acc + l.actualMinutes, 0);
  const sortedLogs = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Find peak bucket
  const bestBucket = buckets.reduce(
    (best, cur) => (cur.avgScore > best.avgScore ? cur : best),
    buckets[0]
  );

  // SVG chart coordinates (width 640, height 160)
  const chartW = 640;
  const chartH = 140;
  const padX = 56;
  const padY = 20;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const points = buckets.map((b, i) => {
    const x = padX + (i * innerW) / Math.max(1, buckets.length - 1);
    const y = padY + innerH - ((b.avgScore || 0) / 100) * innerH;
    return { x, y, ...b };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints = `${points[0].x},${padY + innerH} ${polylinePoints} ${
    points[points.length - 1].x
  },${padY + innerH}`;

  return (
    <div className="space-y-6">
      {/* Header + Unified KPI strip */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">個人專注狀態追蹤與 AI 校準模型</h2>
            <p className="text-xs text-slate-500 mt-1">
              系統從你記錄的「實際耗時」與「當下思緒狀態」學習大腦黃金時段，讓下一次時間配置更精準。
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenLogModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              紀錄工作狀態
            </button>
            <button
              onClick={onRecalibrateAI}
              disabled={isScheduling}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isScheduling ? "校準排程中..." : "依最新狀態優化排程"}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-xs text-slate-500">已累積專注樣本</div>
            <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
              {logs.length} 次 · {totalMinutes} 分鐘
            </div>
            <div className="text-xs text-slate-500 mt-1">持續累積可提高排程準確度</div>
          </div>

          <div className="md:border-l md:border-slate-200 md:pl-6">
            <div className="text-xs text-slate-500">實際耗時 / 原預估比值</div>
            <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
              {ratio !== null ? `${ratio}x` : "尚無資料"}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {ratio === null
                ? "需至少 1 筆紀錄以計算偏差"
                : ratio > 1.1
                ? "實作常比預估久，AI 會自動多留緩衝"
                : ratio < 0.9
                ? "通常比預估更快完成，可安排更緊湊"
                : "時間預估相當精準"}
            </div>
          </div>

          <div className="md:border-l md:border-slate-200 md:pl-6">
            <div className="text-xs text-slate-500">偵測到的大腦黃金時段</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {bestBucket.count > 0 ? bestBucket.label : "待累積"}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {bestBucket.count > 0
                ? `${bestBucket.range} · 常見狀態「${bestBucket.dominantState}」`
                : "紀錄不同時段後將顯示"}
            </div>
          </div>
        </div>
      </div>

      {/* Visual Energy Rhythm SVG Chart + 4-bucket breakdown */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">全天四時段認知專注曲線</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              AI 優先將高難度任務（4–5 級）配對至曲線高點，疲憊時段則改排低啟動門檻作業
            </p>
          </div>
          {analysis.calibrationInsights[0] && (
            <span className="text-xs text-blue-700 font-medium">
              {analysis.calibrationInsights[0]}
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH + 28}`}
            className="w-full min-w-[480px] h-44"
            role="img"
            aria-label="各時段認知專注度曲線圖"
          >
            <defs>
              <linearGradient id="focusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal reference lines */}
            {[25, 50, 75, 100].map((val) => {
              const y = padY + innerH - (val / 100) * innerH;
              return (
                <g key={val}>
                  <line
                    x1={padX - 12}
                    y1={y}
                    x2={chartW - padX + 12}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray={val === 50 ? "3 3" : undefined}
                    strokeWidth="1"
                  />
                  <text
                    x={padX - 18}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono-tabular"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Area & Line */}
            <polygon points={areaPoints} fill="url(#focusAreaGrad)" />
            <polyline
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />

            {/* Data nodes & labels */}
            {points.map((p) => {
              const isPeak = p.count > 0 && p.id === bestBucket.id;
              return (
                <g key={p.id}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isPeak ? 6 : 4.5}
                    fill={isPeak ? "#059669" : "#2563EB"}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={p.x}
                    y={p.y - 11}
                    textAnchor="middle"
                    className="fill-slate-800 text-[11px] font-semibold font-mono-tabular"
                  >
                    {p.count > 0 ? `${p.avgScore}分` : "--"}
                  </text>
                  <text
                    x={p.x}
                    y={chartH + 10}
                    textAnchor="middle"
                    className="fill-slate-700 text-[11px] font-medium"
                  >
                    {p.label}
                  </text>
                  <text
                    x={p.x}
                    y={chartH + 24}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-mono-tabular"
                  >
                    {p.range}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">執行時長與當下狀態日誌</h3>
          <span className="text-xs text-slate-500 font-mono-tabular">共 {sortedLogs.length} 筆</span>
        </div>
        {sortedLogs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            目前還沒有紀錄，點擊右上角「紀錄工作狀態」開始建立你的個人專注檔案。
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-5">時段</th>
                  <th className="py-3 px-4">任務項目</th>
                  <th className="py-3 px-4 text-right">難度</th>
                  <th className="py-3 px-4 text-right">預估 / 實際</th>
                  <th className="py-3 px-4">當下狀態</th>
                  <th className="py-3 px-5">自我觀察筆記</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sortedLogs.map((log) => {
                  const diff = log.actualMinutes - log.estimatedMinutes;
                  const isPositiveState =
                    log.cognitiveState === "思路清晰" ||
                    log.cognitiveState === "專注高效" ||
                    log.cognitiveState === "靈感湧現";
                  const isLowState =
                    log.cognitiveState === "略感疲憊" || log.cognitiveState === "容易分心";

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-mono-tabular text-slate-600 whitespace-nowrap">
                        {log.timeLabel}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{log.taskTitle}</td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-700">
                        {log.difficulty}/5
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular whitespace-nowrap">
                        <span className="text-slate-500">{log.estimatedMinutes}m</span>
                        <span className="mx-1 text-slate-300">/</span>
                        <span className="font-semibold text-slate-900">{log.actualMinutes}m</span>
                        <span
                          className={`ml-1.5 text-[11px] ${
                            diff > 5 ? "text-amber-600" : diff < -3 ? "text-emerald-600" : "text-slate-400"
                          }`}
                        >
                          ({diff > 0 ? `+${diff}` : diff}m)
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-4 font-semibold whitespace-nowrap ${
                          isPositiveState
                            ? "text-emerald-700"
                            : isLowState
                            ? "text-amber-700"
                            : "text-slate-700"
                        }`}
                      >
                        {log.cognitiveState}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 max-w-md leading-relaxed">
                        {log.note}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
