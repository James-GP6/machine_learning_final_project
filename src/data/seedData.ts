import { FocusLog, ScheduleAnalysis, TaskItem, WeeklyBlock } from "../types";

export const INITIAL_WEEKLY_BLOCKS: WeeklyBlock[] = [
  // 週一
  { id: "wb-1", title: "資料結構與演算法", location: "資訊館 204", category: "class", dayOfWeek: 0, startTime: "09:10", endTime: "12:00" },
  { id: "wb-2", title: "午餐與午休", category: "routine", dayOfWeek: 0, startTime: "12:00", endTime: "13:00" },
  { id: "wb-3", title: "科技與社會通識", location: "綜教館 102", category: "class", dayOfWeek: 0, startTime: "14:20", endTime: "16:10" },
  { id: "wb-4", title: "熱音社團練習", location: "活大 301", category: "club", dayOfWeek: 0, startTime: "19:00", endTime: "21:00" },
  // 週二
  { id: "wb-5", title: "線性代數", location: "數學館 101", category: "class", dayOfWeek: 1, startTime: "10:10", endTime: "12:00" },
  { id: "wb-6", title: "午餐與休息", category: "routine", dayOfWeek: 1, startTime: "12:00", endTime: "13:00" },
  { id: "wb-7", title: "人機互動設計", location: "設計館 305", category: "class", dayOfWeek: 1, startTime: "13:20", endTime: "16:10" },
  // 週三
  { id: "wb-8", title: "資料結構實驗課", location: "電資 105", category: "class", dayOfWeek: 2, startTime: "09:10", endTime: "11:00" },
  { id: "wb-9", title: "午餐與通勤", category: "routine", dayOfWeek: 2, startTime: "12:00", endTime: "13:00" },
  { id: "wb-10", title: "英文簡報實務", location: "語文中心 202", category: "class", dayOfWeek: 2, startTime: "15:20", endTime: "17:10" },
  { id: "wb-11", title: "系上助教工讀", location: "系辦", category: "job", dayOfWeek: 2, startTime: "18:00", endTime: "20:00" },
  // 週四
  { id: "wb-12", title: "線性代數習題課", location: "數學館 101", category: "class", dayOfWeek: 3, startTime: "10:10", endTime: "11:00" },
  { id: "wb-13", title: "午餐時間", category: "routine", dayOfWeek: 3, startTime: "12:00", endTime: "13:00" },
  { id: "wb-14", title: "計算機網路概論", location: "資訊館 302", category: "class", dayOfWeek: 3, startTime: "13:20", endTime: "16:10" },
  // 週五
  { id: "wb-15", title: "統計學應用", location: "社科館 208", category: "class", dayOfWeek: 4, startTime: "09:10", endTime: "12:00" },
  { id: "wb-16", title: "午餐與休息", category: "routine", dayOfWeek: 4, startTime: "12:00", endTime: "13:00" },
  { id: "wb-17", title: "咖啡廳打工", location: "公館門市", category: "job", dayOfWeek: 4, startTime: "14:00", endTime: "18:00" },
  // 週六
  { id: "wb-18", title: "系籃練習", location: "室外球場", category: "club", dayOfWeek: 5, startTime: "09:00", endTime: "11:30" },
];

function futureDateStr(daysFromNow: number, hour = "23:59"): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}T${hour}`;
}

export const INITIAL_TASKS: TaskItem[] = [
  {
    id: "task-1",
    title: "資料結構紅黑樹實作作業 #3",
    course: "資料結構與演算法",
    difficulty: 5,
    estimatedMinutes: 180,
    completedMinutes: 45,
    deadline: futureDateStr(2, "23:59"),
    importance: "S",
    isSudden: false,
    status: "in_progress",
    notes: "需通過 OJ 所有測資，插入與左旋/右旋邊界條件容易寫錯。",
    subSteps: [
      { id: "s1", title: "先複習課本旋轉規則並畫出 3 種 Case 示意圖", minutes: 20, done: true },
      { id: "s2", title: "完成 Node 結構與 Left/Right Rotate 函式", minutes: 45, done: false },
      { id: "s3", title: "撰寫 Insert Fixup 邏輯並跑基礎測資", minutes: 60, done: false },
      { id: "s4", title: "針對刪除節點與極端測資除錯", minutes: 55, done: false },
    ],
  },
  {
    id: "task-2",
    title: "科技與社會期中報告：主題發想與大綱",
    course: "科技與社會通識",
    difficulty: 3,
    estimatedMinutes: 90,
    completedMinutes: 0,
    deadline: futureDateStr(4, "18:00"),
    importance: "A",
    isSudden: false,
    status: "todo",
    notes: "老師要求交 1 頁 A4 的主題提案與 3 篇學術文獻引用。",
  },
  {
    id: "task-3",
    title: "線性代數第五章習題（特徵值與對角化）",
    course: "線性代數",
    difficulty: 4,
    estimatedMinutes: 120,
    completedMinutes: 0,
    deadline: futureDateStr(3, "10:00"),
    importance: "A",
    isSudden: false,
    status: "todo",
    notes: "共 8 題手寫證明與計算，第 6 題難度較高。",
  },
  {
    id: "task-4",
    title: "英文簡報 3 分鐘逐字稿與投影片",
    course: "英文簡報實務",
    difficulty: 2,
    estimatedMinutes: 60,
    completedMinutes: 0,
    deadline: futureDateStr(1, "15:00"),
    importance: "A",
    isSudden: false,
    status: "todo",
    notes: "主題是 Campus Sustainability，可拆成課間空檔完成。",
  },
  {
    id: "task-5",
    title: "突發：補交系辦獎學金申請心得與成績單掃描",
    course: "行政突發",
    difficulty: 1,
    estimatedMinutes: 30,
    completedMinutes: 0,
    deadline: futureDateStr(0, "17:30"),
    importance: "S",
    isSudden: true,
    status: "todo",
    notes: "助教剛寄信通知今天下午五點半前補齊。",
  },
];

export const INITIAL_FOCUS_LOGS: FocusLog[] = [
  {
    id: "log-1",
    taskId: "task-1",
    taskTitle: "資料結構紅黑樹實作作業 #3",
    difficulty: 5,
    estimatedMinutes: 40,
    actualMinutes: 45,
    hourOfDay: 13,
    timeLabel: "13:15–14:00",
    cognitiveState: "思路清晰",
    note: "下午一點午休剛醒、喝完黑咖啡後思路很清楚，推導旋轉邏輯一次就懂。",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "log-2",
    taskId: "task-3",
    taskTitle: "線性代數第四章筆記整理",
    difficulty: 4,
    estimatedMinutes: 60,
    actualMinutes: 75,
    hourOfDay: 22,
    timeLabel: "22:00–23:15",
    cognitiveState: "略感疲憊",
    note: "晚上十點後在宿舍精神下降，證明題卡住多花了 15 分鐘。",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "log-3",
    taskId: "task-4",
    taskTitle: "英文課前單字與文章預習",
    difficulty: 2,
    estimatedMinutes: 25,
    actualMinutes: 20,
    hourOfDay: 11,
    timeLabel: "11:15–11:35",
    cognitiveState: "專注高效",
    note: "善用課間 30 分鐘在圖書館角落讀完，沒有滑手機。",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "log-4",
    taskId: "task-2",
    taskTitle: "通識文獻關鍵字初步搜尋",
    difficulty: 3,
    estimatedMinutes: 30,
    actualMinutes: 38,
    hourOfDay: 16,
    timeLabel: "16:20–16:58",
    cognitiveState: "容易分心",
    note: "剛下課有點想滑社群軟體，前 8 分鐘才進入狀態。",
    createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
];

export const INITIAL_SCHEDULE_ANALYSIS: ScheduleAnalysis = {
  summary:
    "已優先為你吸納今日 17:30 截止的「突發獎學金補件」，並將難度 5 的資料結構紅黑樹集中配置於你過去表現最佳的「下午 13:00 思路清晰時段」。",
  calibrationInsights: [
    "黃金專注窗：你在 13:00–15:00 標記「思路清晰」，處理高難度演算法效率最高。",
    "估時校準提醒：難度 4–5 的任務實際耗時平均比預估多 18%，已自動為數理作業預留緩衝。",
    "夜間效能提醒：22:00 後易疲憊分心，建議改排難度 1–2 的收尾或資料整理。",
  ],
  firstStepAdvice:
    "建議現在先用 30 分鐘解決今天 17:30 到期的「突發：獎學金申請補件」（直接打開信件範本填寫聯絡資訊即可完成），消除急迫焦慮後再切換至主線作業。",
  microGapTips: [
    "課間 30 分鐘短空檔（如 11:05–11:55）直接開啟英文簡報投影片大綱，設定 20 分鐘不看手機。",
    "下課後 16:15–17:00 先花 15 分鐘用 AI 導師產生通識報告 3 個研究切角，降低明天動筆門檻。",
  ],
  scheduledBlocks: [
    {
      id: "ai-init-1",
      taskId: "task-5",
      taskTitle: "突發：補交系辦獎學金申請心得與成績單掃描",
      dayOfWeek: 0,
      startTime: "13:05",
      endTime: "13:35",
      slotType: "micro",
      reason: "S 級突發急件且今日 17:30 截止，利用午休後 30 分鐘立即清零。",
      suggestedFirstStep: "先將成績單 PDF 下載並命名好，再貼上先前草稿修改 150 字心得。",
    },
    {
      id: "ai-init-2",
      taskId: "task-1",
      taskTitle: "資料結構紅黑樹實作作業 #3",
      dayOfWeek: 0,
      startTime: "16:20",
      endTime: "17:50",
      slotType: "deep",
      reason: "放學後社團前有 90 分鐘完整空檔，適合推進紅黑樹 Rotate 程式碼。",
      suggestedFirstStep: "直接開啟 IDE，先把 LeftRotate 與 RightRotate 兩個函式寫完並編譯。",
    },
    {
      id: "ai-init-3",
      taskId: "task-4",
      taskTitle: "英文簡報 3 分鐘逐字稿與投影片",
      dayOfWeek: 1,
      startTime: "08:30",
      endTime: "09:30",
      slotType: "micro",
      reason: "早上課前 60 分鐘空檔，難度 2 適合在上午完成簡報初稿。",
      suggestedFirstStep: "先列出 3 張投影片標題與每張 2 句英文核心句。",
    },
    {
      id: "ai-init-4",
      taskId: "task-3",
      taskTitle: "線性代數第五章習題（特徵值與對角化）",
      dayOfWeek: 1,
      startTime: "16:20",
      endTime: "18:00",
      slotType: "deep",
      reason: "難度 4 需深度推導，避開深夜疲憊時段，排在下午下課後整塊時間。",
      suggestedFirstStep: "先寫第 1–3 題基礎特徵多項式計算熱身，再挑戰第 6 題證明。",
    },
    {
      id: "ai-init-5",
      taskId: "task-2",
      taskTitle: "科技與社會期中報告：主題發想與大綱",
      dayOfWeek: 2,
      startTime: "13:10",
      endTime: "14:40",
      slotType: "deep",
      reason: "結合你在 13:00 時段「思路清晰」的歷史紀錄，用來完成報告提案與文獻定錨。",
      suggestedFirstStep: "到「課業 AI 協作中心」讓 AI 協助收斂出 1 個明確的研究問題。",
    },
  ],
  generatedAt: new Date().toISOString(),
};
