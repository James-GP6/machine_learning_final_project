import { WeeklyBlock } from "../types";
import { timeToMinutes } from "./scheduleHelpers";

export interface DailyMicroTask {
  title: string;
  durationMinutes: number;
  reason: string;
  setting: "indoor" | "outdoor";
}

function getSetting(block: WeeklyBlock): DailyMicroTask["setting"] | null {
  const details = `${block.location ?? ""} ${block.title}`;
  if (/室外|戶外|操場|球場|公園|河濱|露天/.test(details)) return "outdoor";
  if (/室內|教室|教學館|資訊館|數學館|設計館|語文中心|圖書館|系辦|宿舍|咖啡廳|實驗室/.test(details)) {
    return "indoor";
  }
  return null;
}

export function recommendDailyMicroTask(
  weeklyBlocks: WeeklyBlock[],
  dayOfWeek: number
): DailyMicroTask {
  let indoorMinutes = 0;
  let outdoorMinutes = 0;

  for (const block of weeklyBlocks) {
    if (block.dayOfWeek !== dayOfWeek) continue;
    const duration = Math.max(
      0,
      timeToMinutes(block.endTime) - timeToMinutes(block.startTime)
    );
    const setting = getSetting(block);
    if (setting === "indoor") indoorMinutes += duration;
    if (setting === "outdoor") outdoorMinutes += duration;
  }

  if (indoorMinutes > outdoorMinutes) {
    return {
      title: "到戶外散步 15 分鐘",
      durationMinutes: 15,
      reason: `依今天已填寫地點的行程，你有較多時間在室內（約 ${indoorMinutes} 分鐘）；安排一段短散步轉換一下。`,
      setting: "outdoor",
    };
  }

  if (outdoorMinutes > indoorMinutes) {
    return {
      title: "室內伸展並補充水分 10 分鐘",
      durationMinutes: 10,
      reason: `依今天已填寫地點的行程，戶外活動時間較多（約 ${outdoorMinutes} 分鐘）；用短暫室內伸展作為休息。`,
      setting: "indoor",
    };
  }

  return {
    title: "起身伸展並喝一杯水 5 分鐘",
    durationMinutes: 5,
    reason: "目前行程地點不足以判斷室內外比例，先推薦不受天氣影響的輕量任務。",
    setting: "indoor",
  };
}

export function getAlternativeDailyTask(userReply: string): {
  task: DailyMicroTask;
  reply: string;
} {
  if (/雨|下雨|天氣|不想出門|不方便出門|不方便外出|不能出門|無法外出|不想走|太熱|太冷/.test(userReply)) {
    return {
      task: {
        title: "室內伸展並補充水分 10 分鐘",
        durationMinutes: 10,
        reason: "依你的回覆改成室內任務；目前沒有即時天氣資料，天氣狀況以你的回報為準。",
        setting: "indoor",
      },
      reply: "了解，外面下雨或不方便出門的話，就改在室內伸展 10 分鐘、喝杯水。這裡沒有即時天氣資訊，我會依照你的回報調整。",
    };
  }

  if (/累|疲倦|沒精神|很忙|沒時間|時間不夠/.test(userReply)) {
    return {
      task: {
        title: "慢慢深呼吸並放鬆肩頸 3 分鐘",
        durationMinutes: 3,
        reason: "依你的狀態換成不需外出、幾分鐘就能完成的放鬆任務。",
        setting: "indoor",
      },
      reply: "沒問題，今天改成 3 分鐘的深呼吸和肩頸放鬆，不需要外出，也不用準備器材。",
    };
  }

  return {
    task: {
      title: "整理桌面或背包 5 分鐘",
      durationMinutes: 5,
      reason: "依你的回覆換成簡單、可在室內完成的小任務。",
      setting: "indoor",
    },
    reply: "好，幫你換一個：花 5 分鐘整理桌面或背包，完成後就可以收工。",
  };
}
