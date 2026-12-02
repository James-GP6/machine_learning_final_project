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

export interface DailyTaskReply {
  task: DailyMicroTask | null;
  reply: string;
}

function createTask(
  title: string,
  durationMinutes: number,
  reason: string
): DailyMicroTask {
  return { title, durationMinutes, reason, setting: "indoor" };
}

export function respondToDailyTask(
  userReply: string,
  currentTask: DailyMicroTask
): DailyTaskReply {
  const text = userReply.trim();
  const weatherIsFine =
    /(?:並沒有|沒有|沒|不會|不)\s*(?:在)?(?:下雨|降雨)|雨停了|天氣(?:很好|不錯)/.test(text);
  const weatherConstraint =
    !weatherIsFine && /下雨|雨天|降雨|暴雨|雷雨|颱風|天氣不好|天候不佳|太熱|太冷|風太大|空氣品質差|空污/.test(text);
  const mobilityConstraint =
    /行動不便|走不動|不能走|無法步行|膝蓋.{0,4}(?:痛|受傷)|(?:腳|腿).{0,3}痛/.test(text);
  const cannotGoOutside =
    /不想出門|不方便出門|不能出門|無法外出|不方便外出|不想走|不想散步|不想去戶外|不太想出去|不方便出去|不能出去|不適合外出/.test(text);

  if (/不需要換|不用換|不想換|不想改|不用改|先不換|先不用|不用替換/.test(text)) {
    return {
      task: null,
      reply: `好，保留目前的「${currentTask.title}」，不做更換。`,
    };
  }

  if (mobilityConstraint) {
    return {
      task: createTask(
        "坐姿肩頸與手臂伸展 5 分鐘",
        5,
        "依你的回覆改成不需走動的坐姿伸展。"
      ),
      reply: "了解，改成坐著做 5 分鐘肩頸與手臂伸展，不需要走動。",
    };
  }

  if (weatherConstraint || cannotGoOutside) {
    if (currentTask.setting === "indoor") {
      return {
        task: null,
        reply: `收到。不過目前的「${currentTask.title}」已經可以在室內完成，先保留這項任務；我沒有即時天氣資料，天氣狀況以你的回報為準。`,
      };
    }
    return {
      task: createTask(
        "室內伸展並補充水分 10 分鐘",
        10,
        "依你的回覆改成不需外出的室內任務。"
      ),
      reply: `了解，${weatherConstraint ? "我沒有即時天氣資料，會依你回報的狀況" : "既然不方便外出"}，把「${currentTask.title}」改成室內伸展 10 分鐘並補充水分。`,
    };
  }

  if (
    /累|疲倦|疲憊|沒精神|精力不足|好睏|很睏/.test(text) &&
    !/(?:不|沒|沒有|不是).{0,3}(?:累|疲倦|疲憊|沒精神)/.test(text)
  ) {
    return {
      task: createTask(
        "慢慢深呼吸並放鬆肩頸 3 分鐘",
        3,
        "依你的狀態換成不需外出、幾分鐘就能完成的放鬆任務。"
      ),
      reply: "聽起來你今天比較累，改成 3 分鐘的深呼吸和肩頸放鬆，不需要外出或準備器材。",
    };
  }

  if (/沒時間|沒有時間|時間不夠|來不及|趕時間|很忙|太忙|只有.{0,4}分鐘/.test(text)) {
    return {
      task: createTask(
        "起身伸展 2 分鐘",
        2,
        "依你可用的時間，改成兩分鐘就能完成的輕量任務。"
      ),
      reply: "了解你時間有限，改成 2 分鐘的起身伸展，做完就能回去忙。",
    };
  }

  if (/想換|換一個|換個任務|換任務|換成|改成|更換|替換|另一個任務|其他任務|不想做這個|不要這個|不喜歡這個/.test(text)) {
    return {
      task: createTask(
        "整理桌面或背包 5 分鐘",
        5,
        "依你的要求換成簡單、可在室內完成的小任務。"
      ),
      reply: "好，幫你換成整理桌面或背包 5 分鐘；如果你有特定偏好或限制，也可以告訴我。",
    };
  }

  return {
    task: null,
    reply: `我還不確定你想調整什麼，所以先保留「${currentTask.title}」。可以告訴我原因，例如「下雨不方便出門」、「今天很累」或「我只有幾分鐘」。`,
  };
}
