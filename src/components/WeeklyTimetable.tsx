import React, { useState } from "react";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { AIScheduledBlock, ScheduleCategory, WeeklyBlock } from "../types";
import {
  DAY_LABELS,
  categoryLabel,
  computeWeeklyFreeSlots,
  formatMinutes,
  getJsDayToMondayIndex,
} from "../utils/scheduleHelpers";

interface WeeklyTimetableProps {
  weeklyBlocks: WeeklyBlock[];
  aiBlocks: AIScheduledBlock[];
  isScheduling: boolean;
  onAddBlock: (block: Omit<WeeklyBlock, "id">) => void;
  onDeleteBlock: (id: string) => void;
  onRunAISchedule: (mode: "initial" | "replan") => void;
  onSelectAIBlock: (taskId: string) => void;
}

export const WeeklyTimetable: React.FC<WeeklyTimetableProps> = ({
  weeklyBlocks,
  aiBlocks,
  isScheduling,
  onAddBlock,
  onDeleteBlock,
  onRunAISchedule,
  onSelectAIBlock,
}) => {
  const todayIdx = getJsDayToMondayIndex();
  const [selectedDay, setSelectedDay] = useState<number>(todayIdx);
  const [displayMode, setDisplayMode] = useState<"schedule" | "gaps">("schedule");
  const [showAddModal, setShowAddModal] = useState(false);

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<ScheduleCategory>("class");
  const [dayOfWeek, setDayOfWeek] = useState<number>(todayIdx);
  const [startTime, setStartTime] = useState("10:10");
  const [endTime, setEndTime] = useState("12:00");

  const freeSlots = computeWeeklyFreeSlots(weeklyBlocks);

  const handleOpenAdd = (day?: number, presetStart?: string, presetEnd?: string) => {
    setTitle("");
    setLocation("");
    setCategory("class");
    setDayOfWeek(day ?? selectedDay);
    setStartTime(presetStart || "10:10");
    setEndTime(presetEnd || "12:00");
    setShowAddModal(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddBlock({
      title: title.trim(),
      location: location.trim() || undefined,
      category,
      dayOfWeek,
      startTime,
      endTime,
    });
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900">每週固定行程與 AI 空檔配置</h2>
          <p className="text-xs text-slate-500">
            可切換檢視每週課表或純空檔時間清單，點擊任一天即可加入固定課程、社團或打工時段。
          </p>
          {/* Clear visual legend */}
          <div className="flex items-center gap-4 text-[11px] text-slate-600 pt-1 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 border border-slate-300" />
              固定課程
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-stone-200 border border-stone-300" />
              社團 / 打工
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-100 border border-blue-300" />
              AI 學習安排
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setDisplayMode("schedule")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                displayMode === "schedule"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              課表模式
            </button>
            <button
              onClick={() => setDisplayMode("gaps")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                displayMode === "gaps"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              空檔時間清單
            </button>
          </div>

          <button
            onClick={() => handleOpenAdd()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            新增行程
          </button>
          <button
            onClick={() => onRunAISchedule("initial")}
            disabled={isScheduling}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isScheduling ? "AI 排程中..." : "AI 重算空檔配置"}
          </button>
        </div>
      </div>

      {/* Mobile day tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto lg:hidden">
        {DAY_LABELS.map((label, idx) => (
          <button
            key={label}
            onClick={() => setSelectedDay(idx)}
            className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              selectedDay === idx
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
            {idx === todayIdx ? " (今)" : ""}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-7 gap-3">
        {DAY_LABELS.map((dayName, dayIdx) => {
          const dayFixed = weeklyBlocks
            .filter((b) => b.dayOfWeek === dayIdx)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          const dayAI = aiBlocks
            .filter((b) => b.dayOfWeek === dayIdx)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          const dayFree = freeSlots.filter((s) => s.dayOfWeek === dayIdx);
          const totalFreeMin = dayFree.reduce((acc, s) => acc + s.minutes, 0);

          const merged = [
            ...dayFixed.map((f) => ({ kind: "fixed" as const, data: f, start: f.startTime })),
            ...dayAI.map((a) => ({ kind: "ai" as const, data: a, start: a.startTime })),
          ].sort((a, b) => a.start.localeCompare(b.start));

          return (
            <div
              key={dayName}
              className={`${
                selectedDay === dayIdx ? "block" : "hidden lg:flex"
              } bg-white rounded-2xl border ${
                dayIdx === todayIdx ? "border-blue-400 shadow-xs" : "border-slate-200/90"
              } flex-col overflow-hidden`}
            >
              <div
                className={`px-3.5 py-3 border-b flex items-center justify-between ${
                  dayIdx === todayIdx
                    ? "bg-blue-50/60 border-blue-200/80"
                    : "bg-slate-50/60 border-slate-200"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-900">{dayName}</span>
                  {dayIdx === todayIdx && (
                    <span className="text-[11px] font-semibold text-blue-600">今天</span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500 font-mono-tabular">
                  {formatMinutes(totalFreeMin)}
                </span>
              </div>

              <div className="p-2.5 space-y-2 flex-1">
                {displayMode === "gaps" ? (
                  dayFree.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">無連續空檔</div>
                  ) : (
                    dayFree.map((slot, sIdx) => (
                      <button
                        key={sIdx}
                        onClick={() => handleOpenAdd(dayIdx, slot.startTime, slot.endTime)}
                        className="w-full text-left p-3 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs font-mono-tabular font-semibold text-slate-800">
                          <span>
                            {slot.startTime}–{slot.endTime}
                          </span>
                          <span className="text-blue-600">{slot.minutes}m</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {slot.minutes < 50 ? "適合瑣碎微任務" : "適合深度專注時段"}
                        </div>
                      </button>
                    ))
                  )
                ) : merged.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    全天無固定課表
                  </div>
                ) : (
                  merged.map((entry) => {
                    if (entry.kind === "fixed") {
                      const blk = entry.data;
                      const styleMap: Record<ScheduleCategory, string> = {
                        class: "bg-slate-100 border-slate-200 text-slate-900",
                        club: "bg-stone-100 border-stone-200 text-stone-900",
                        job: "bg-stone-100 border-stone-200 text-stone-900",
                        routine: "bg-white border-slate-200/70 text-slate-500",
                      };
                      return (
                        <div
                          key={blk.id}
                          className={`group p-2.5 rounded-xl border text-left transition-colors ${styleMap[blk.category]}`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="text-[11px] font-mono-tabular text-slate-500">
                              {blk.startTime}–{blk.endTime}
                            </span>
                            <button
                              onClick={() => onDeleteBlock(blk.id)}
                              className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-600 transition-opacity p-0.5"
                              title="刪除"
                              aria-label="刪除固定行程"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-xs font-semibold mt-0.5 leading-snug">
                            {blk.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {categoryLabel(blk.category)}
                            {blk.location ? ` · ${blk.location}` : ""}
                          </div>
                        </div>
                      );
                    }

                    const aiBlk = entry.data;
                    return (
                      <button
                        key={aiBlk.id}
                        onClick={() => onSelectAIBlock(aiBlk.taskId)}
                        className="w-full text-left p-2.5 rounded-xl border border-blue-200 bg-indigo-50/60 hover:bg-indigo-50 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-blue-700">
                          <span>
                            {aiBlk.startTime}–{aiBlk.endTime}
                          </span>
                          <span>{aiBlk.slotType === "micro" ? "微任務" : "深度"}</span>
                        </div>
                        <div className="text-xs font-semibold text-slate-900 mt-0.5 leading-snug line-clamp-2">
                          {aiBlk.taskTitle}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="p-2 border-t border-slate-100 bg-slate-50/40">
                <button
                  onClick={() => handleOpenAdd(dayIdx)}
                  className="w-full py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  ＋ 加入行程
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">新增每週固定行程</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  課程或行程名稱
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例如：微積分(一)、校隊練球、便利商店打工"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">星期幾</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {DAY_LABELS.map((d, idx) => (
                      <option key={d} value={idx}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">類型</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="class">固定課程</option>
                    <option value="club">社團活動</option>
                    <option value="job">打工助教</option>
                    <option value="routine">午休/通勤/固定日常</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">開始時間</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">結束時間</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  教室 / 地點（選填）
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="例如：博雅教學館 201"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  儲存固定行程
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
