import type { AIScheduledBlock, FocusLog, TaskItem, WeeklyBlock } from "../types.ts";

export const DAY_LABELS = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(mins: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} 分鐘`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} 小時` : `${h} 小時 ${m} 分`;
}

export function getJsDayToMondayIndex(date = new Date()): number {
  const jsDay = date.getDay(); // 0=Sun, 1=Mon
  return jsDay === 0 ? 6 : jsDay - 1;
}

export interface FreeSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  minutes: number;
}

/**
 * Computes free gaps between 08:00 and 22:30 for each day of the week,
 * subtracting fixed WeeklyBlocks.
 */
export function computeWeeklyFreeSlots(
  weeklyBlocks: WeeklyBlock[],
  dayStart = "08:00",
  dayEnd = "22:30",
  minGapMinutes = 20
): FreeSlot[] {
  const startLimit = timeToMinutes(dayStart);
  const endLimit = timeToMinutes(dayEnd);
  const allSlots: FreeSlot[] = [];

  for (let d = 0; d < 7; d++) {
    const dayBlocks = weeklyBlocks
      .filter((b) => b.dayOfWeek === d)
      .map((b) => ({
        start: Math.max(startLimit, timeToMinutes(b.startTime)),
        end: Math.min(endLimit, timeToMinutes(b.endTime)),
      }))
      .filter((b) => b.end > b.start)
      .sort((a, b) => a.start - b.start);

    let cursor = startLimit;
    for (const blk of dayBlocks) {
      if (blk.start - cursor >= minGapMinutes) {
        allSlots.push({
          dayOfWeek: d,
          startTime: minutesToTime(cursor),
          endTime: minutesToTime(blk.start),
          minutes: blk.start - cursor,
        });
      }
      cursor = Math.max(cursor, blk.end);
    }
    if (endLimit - cursor >= minGapMinutes) {
      allSlots.push({
        dayOfWeek: d,
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(endLimit),
        minutes: endLimit - cursor,
      });
    }
  }

  return allSlots;
}

export function formatDeadlineRelative(isoStr: string): {
  label: string;
  urgency: "overdue" | "soon" | "normal";
} {
  const target = new Date(isoStr);
  if (Number.isNaN(target.getTime())) {
    return { label: isoStr, urgency: "normal" };
  }
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));

  const mm = String(target.getMonth() + 1).padStart(2, "0");
  const dd = String(target.getDate()).padStart(2, "0");
  const hh = String(target.getHours()).padStart(2, "0");
  const min = String(target.getMinutes()).padStart(2, "0");
  const dateText = `${mm}/${dd} ${hh}:${min}`;

  if (diffMs < 0) {
    return { label: `已逾時 (${dateText})`, urgency: "overdue" };
  }
  if (diffHours <= 24) {
    return { label: `剩 ${Math.max(1, diffHours)} 小時 (${dateText})`, urgency: "overdue" };
  }
  const diffDays = Math.ceil(diffHours / 24);
  if (diffDays <= 3) {
    return { label: `剩 ${diffDays} 天 (${dateText})`, urgency: "soon" };
  }
  return { label: `${dateText}`, urgency: "normal" };
}

export interface EnergyBucket {
  id: string;
  label: string;
  range: string;
  avgScore: number; // 0 to 100
  count: number;
  dominantState: string;
}

const STATE_SCORE: Record<string, number> = {
  思路清晰: 95,
  專注高效: 90,
  靈感湧現: 92,
  平穩一般: 70,
  略感疲憊: 45,
  容易分心: 35,
};

export function computeEnergyBuckets(logs: FocusLog[]): EnergyBucket[] {
  const definitions = [
    { id: "morning", label: "上午時段", range: "07:00–12:00", min: 7, max: 11 },
    { id: "afternoon", label: "午後黃金窗", range: "12:00–17:00", min: 12, max: 16 },
    { id: "evening", label: "傍晚時段", range: "17:00–21:00", min: 17, max: 20 },
    { id: "night", label: "夜間時段", range: "21:00–02:00", min: 21, max: 26 },
  ];

  return definitions.map((def) => {
    const matched = logs.filter((l) => {
      const h = l.hourOfDay < 5 ? l.hourOfDay + 24 : l.hourOfDay;
      return h >= def.min && h <= def.max;
    });
    if (matched.length === 0) {
      return {
        id: def.id,
        label: def.label,
        range: def.range,
        avgScore: 0,
        count: 0,
        dominantState: "尚無紀錄",
      };
    }
    const total = matched.reduce((acc, l) => acc + (STATE_SCORE[l.cognitiveState] ?? 65), 0);
    const stateCounts = new Map<string, number>();
    for (const l of matched) {
      stateCounts.set(l.cognitiveState, (stateCounts.get(l.cognitiveState) ?? 0) + 1);
    }
    let dominantState: string = matched[0].cognitiveState;
    let maxCount = 0;
    for (const [state, c] of stateCounts.entries()) {
      if (c > maxCount) {
        maxCount = c;
        dominantState = state;
      }
    }
    return {
      id: def.id,
      label: def.label,
      range: def.range,
      avgScore: Math.round(total / matched.length),
      count: matched.length,
      dominantState,
    };
  });
}

export function computeEstimationRatio(logs: FocusLog[]): number | null {
  const valid = logs.filter((l) => l.estimatedMinutes > 0 && l.actualMinutes > 0);
  if (valid.length === 0) return null;
  const sumEst = valid.reduce((a, b) => a + b.estimatedMinutes, 0);
  const sumAct = valid.reduce((a, b) => a + b.actualMinutes, 0);
  return Number((sumAct / sumEst).toFixed(2));
}

export function buildExternalAIPrompt(
  provider: "claude" | "chatgpt",
  task: TaskItem | null,
  customTopic: string,
  goal: "paper" | "concept" | "code" | "outline"
): string {
  const subject = task ? `《${task.course}》— ${task.title}` : customTopic || "大學期中報告 / 課業學習";
  const details = task
    ? `主觀難度：${task.difficulty}/5 ｜ 預估時間：${task.estimatedMinutes} 分鐘 ｜ 截止日期：${task.deadline.replace("T", " ")}\n補充筆記：${task.notes || "無"}`
    : `自訂討論主題：${customTopic || "尚未填寫具體題目"}`;

  const goalText: Record<string, string> = {
    paper: "請協助發想 3 個具學術原創性與可執行性的期中/期末報告主題切入點，並比較各自的資料蒐集難度與論述架構。",
    concept: "請扮演耐心的教學助教，用直覺比喻加上具體範例講解核心觀念，並出 2 題自我檢核問題讓我確認是否真的理解。",
    code: "請幫我分析這個實作任務的系統架構、常見邊界條件（Edge Cases）以及分階段測試策略，不要一次貼出完整答案，請引導我思考。",
    outline: "請為這份作業設計一份詳細的章節大綱與參考文獻檢索關鍵字（中英文各 3 組），讓我可以直接開始動筆。",
  };

  if (provider === "claude") {
    return `<role>你是一位擅長深度學術寫作、批判性思考與結構化分析的大學課業導師。</role>
<assignment>
任務/課程：${subject}
${details}
</assignment>
<request>
${goalText[goal]}
請使用條理分明的繁體中文回覆，先給核心結構，再展開具體建議。
</request>`;
  }

  return `你現在是我的專屬大學課業與解題導師，請用繁體中文協助我完成以下學習任務：

【課程與任務】${subject}
${details}

【我的需求】
${goalText[goal]}

請先給我看得懂的步驟化切入建議，最後給我一個「現在馬上能做完的 15 分鐘起手式」。`;
}

export function getDayCombinedTimeline(
  dayOfWeek: number,
  weeklyBlocks: WeeklyBlock[],
  aiBlocks: AIScheduledBlock[]
) {
  const fixed = weeklyBlocks
    .filter((b) => b.dayOfWeek === dayOfWeek)
    .map((b) => ({
      kind: "fixed" as const,
      id: b.id,
      title: b.title,
      subtitle: b.location || categoryLabel(b.category),
      category: b.category,
      startTime: b.startTime,
      endTime: b.endTime,
      startMin: timeToMinutes(b.startTime),
      endMin: timeToMinutes(b.endTime),
    }));

  const ai = aiBlocks
    .filter((b) => b.dayOfWeek === dayOfWeek)
    .map((b) => ({
      kind: "ai" as const,
      id: b.id,
      taskId: b.taskId,
      title: b.taskTitle,
      subtitle: b.reason,
      suggestedFirstStep: b.suggestedFirstStep,
      slotType: b.slotType,
      startTime: b.startTime,
      endTime: b.endTime,
      startMin: timeToMinutes(b.startTime),
      endMin: timeToMinutes(b.endTime),
    }));

  return [...fixed, ...ai].sort((a, b) => a.startMin - b.startMin);
}

export function categoryLabel(cat: WeeklyBlock["category"]): string {
  switch (cat) {
    case "class":
      return "固定課程";
    case "club":
      return "社團活動";
    case "job":
      return "打工助教";
    case "routine":
      return "休息日常";
  }
}
