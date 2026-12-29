// ╔══════════════════════════════════════════╗
// ║          DATA MODEL & CONFIG            ║
// ╚══════════════════════════════════════════╝

const TARGET = 40;
const DAY_LABELS = ['周一','周二','周三','周四','周五','周六','周日'];
const DAY_KEYS = ['mon','tue','wed','thu','fri','sat','sun'];
const DAY_SHORT = ['一','二','三','四','五','六','日'];

const PIRATE_COINS = [8, 6, 4];

// 自动建视频记录的回看天数（2026-11-03）：排课日一到自动建好记录，省去手动点「+ 添加课程」
// ⚠️ 不要随手调大：评星面板(computeStarRatings→getVideoEntriesInRange)只扫「已存在的记录」，
//    回看越久 = 越多的历史空课被补成「未交」计入评星分母，会把已封账的评星分数拉低。
//    需要补更早的历史，请在复述作业页翻到那一周手动「+ 添加课程」，或在数据体检里单独处理。
const VIDEO_AUTOCREATE_LOOKBACK_DAYS = 14;

// 流失/在班判定「按天口径」的生效日（2026-12-29）：
// 该日期所在周及之后，流失生不再整周剔除，而是按 wasActiveOn 逐日/逐节裁到流失日之前；
// 生效日之前的所有历史周仍走旧的「整周判 isAfterLeftWeek」，11 月及以前的周报/月报/评星数字不变。
// 想让新规则只对更晚的月份生效，改这个日期即可，无需改代码。
const DAILY_GRAIN_FROM = '2026-12-01';

// Unified class & student definitions
const CLASSES = {
  '1班': {
    newLessonDay: 0, reviewDay: 5, // Sun new, Fri review
    listenCap: 120, // 防刷时长：单日听录音超过 120 分钟的部分不计（2026-11-13）
    phonics: { from: '2026-11-15', level: 4 }, // 自然拼读指读视频：每周一次，周末新课前交完（2026-11-20 起，已到 4 级）
    attWeightFrom: '2026-08-01', // 中级班周末新课含 0.5 课时自然拼读 → 出勤按 1.5 课时（2026-12-01，Nova 指定 8 月起）
    students: [
      { name: '董彭芃', en: 'Mark', syncWith: null },
      { name: '彭恰恰', en: 'Mike', syncWith: '董彭芃', leftDate: '2026-12-25' }, // 2026-12-25 停课（周五复习课当天起不计）：12 月按天口径 → 12/21~12/27 周保留 12/21~12/24，12/28 起不占位；syncWith 照旧取董彭芃的听录音
      { name: '郭知瑶', en: 'Lumi', syncWith: null },
      { name: '王娜',   en: 'Emma', syncWith: null, leftDate: '2026-10-26' }, // 2026-10-30 正式结课，但 Nova 决定最后一周不计：统计到 10-19~10-25 周，10-26 起不计
      { name: '李明泽', en: 'Yolanda', syncWith: null },
      // ── 2026-11-13 合班加入：有历史打卡记录 → 海盗币/全勤金币照常参与 ──
      // 注意：不要给这批学生加 joinedDate（那会连奖励一起按"新生"剔除）；
      //      KPI（听录音/视频率）用 kpiFrom 单独卡，从 2026-11-14 起才算。
      { name: '全薪宇', en: 'Aria',  syncWith: null, kpiFrom: '2026-11-14' },
      { name: '朱泓睿', en: 'Henry', syncWith: null, kpiFrom: '2026-11-14' },
      { name: '王鹤潼', en: 'Lyra',  syncWith: null, kpiFrom: '2026-11-14' },
      { name: '张佳颐', en: 'Ella',  syncWith: null, kpiFrom: '2026-11-14' },
      { name: '刘馨媛', en: 'Alice', syncWith: null, kpiFrom: '2026-11-14' },
      { name: '王书易', en: 'Ula',   syncWith: null, kpiFrom: '2026-11-14', leftDate: '2026-11-19' }, // 2026-11-19 起流失（合班生，KPI 自 11-14 起）：11-19 为周四 → 11/16~11/22 整周不计，历史周 KPI 保留
      { name: '罗妙熙', en: 'Mia',   syncWith: null, kpiFrom: '2026-11-14' },
      { name: '刘翼梦', en: 'Iris', exemptListening: true, leftDate: '2026-12-18' }, // 2026-12-18 停课（周五复习课当天起不计）：12 月按天口径 → 保留 12/14~12/17，12/21 起不占位
    ]
  },
  '2班': {
    newLessonDay: 6, reviewDay: 2, // Sat new, Tue review
    phonics: { from: '2026-11-14', level: 4 }, // 自然拼读指读视频：每周一次，周六新课前交完（2026-11-20 起，已到 4 级）
    attWeightFrom: '2026-11-07', // 中级班周末新课含 0.5 课时自然拼读 → 出勤按 1.5 课时（2026-12-01，Nova 指定 11/07 起）
    students: [
      { name: '赵千祎', en: 'Anna', syncWith: null },
      { name: '孙晓霖', en: 'Amy', syncWith: null },
      { name: '徐提珈', en: 'Lucas', syncWith: null },
      { name: '陈宗楷', en: 'Alex', syncWith: null },
      { name: '陈熙',   en: 'Ada', syncWith: null },
      { name: '尹续菲', en: 'Molly', syncWith: null, leftDate: '2026-06-20' },
      { name: '吕政尚', en: 'Oscar', syncWith: null, joinedDate: '2026-10-06', listeningTarget: 40 },
    ]
  },
  '9班': {
    newLessonDay: 0, reviewDay: 4, // Sun new, Thu review
    countFrom: '2026-10-11', // 计入考核/周报/排名起始周（含）；此前各周不计入本班
    students: [
      { name: '周骏楷', en: 'Simon',  syncWith: null },
      { name: '吕谦',   en: 'Eric',   syncWith: null },
      { name: '刘知乐', en: 'Felix',  syncWith: null },
      { name: '李沐青', en: 'Mason',  syncWith: null },
      { name: '崔云博', en: 'Zane',   syncWith: null },
      // 2026-11-13：免 KPI 但保留奖励——复述作业可打卡、海盗币/全勤照常参与排名，只是不进周报/月报/评星分母
      { name: '刘嘉诚', en: 'Justin', syncWith: null, exemptKPI: true, rewardOnly: true },
      { name: '贾伊伊', en: 'Rosie',  syncWith: null },
      { name: '李书悦', en: 'Serena', syncWith: null },
      { name: '王晟迪', en: 'Freya',  syncWith: null },
      { name: '郭佳瑶', en: 'Jasmine', syncWith: null, joinedDate: '2026-10-22', listeningTarget: 40 },
      { name: '郭佳林', en: 'Julian',  syncWith: null, joinedDate: '2026-10-22', listeningTarget: 40 },
      { name: '王钰喆', en: 'Arthur',  syncWith: null, joinedDate: '2026-11-01' }, // 上周日(11-01)起计入KPI
    ]
  },
  '6班': {
    newLessonDay: 6, reviewDay: 3, // Sat new, Wed review
    students: [
      { name: '王俊朔', en: 'Edward', syncWith: null, transferredDate: '2026-05-13', leftDate: '2026-11-01' }, // 2026-10-31 结课离开：统计到 10-26~10-31 周，11-01 起不计
      { name: '李艺明', en: 'Eva', syncWith: null, transferredDate: '2026-05-13' },
      { name: '张宸滋', en: 'Daisy', syncWith: null, transferredDate: '2026-05-13' },
      { name: '张毓君', en: 'Hannah', syncWith: null, transferredDate: '2026-05-13' },
      { name: '杨景煦', en: 'Willian', syncWith: null, leftDate: '2026-11-28' }, // 2026-11-28 起不计入 6班数据：11-28 为周六 → 11/23~11/29 整周 KPI 不计，历史周 KPI 保留
      { name: '刘敬斌', en: 'Daniel', syncWith: null },
      { name: '陈文楷', en: 'Leo', syncWith: null, leftDate: '2026-11-18' }, // 2026-11-18 起流失：不再统计/显示；历史周 KPI 保留
      { name: '田俊杰', en: 'Matt', syncWith: null },
      { name: '朱昱颖', en: 'Luna', syncWith: null },
      { name: '刘秋昀', en: 'Samson', syncWith: null, joinedDate: '2026-05-06' },
      { name: '李元祁', en: 'Rex',    syncWith: null, joinedDate: '2026-06-21' },
      { name: '朱传柠', en: null,    syncWith: null, leftDate: '2026-04-08' },
      { name: '罗浠潼', en: null,    syncWith: null, leftDate: '2026-04-15' },
    ]
  }
};

// 2班课表切分：2026-06-20 之前旧课表（周二新课、周六复习），之后新课表（周六新课、周二复习）
const SCHEDULE_CUTOVER_2BAN = new Date('2026-06-20T00:00:00');
function getSchedule(className, dateInput) {
  if (className !== '2班') return CLASSES[className];
  const sched = CLASSES[className];
  if (!sched) return sched;
  let d;
  if (dateInput instanceof Date) { d = dateInput; }
  else { d = new Date(dateInput + 'T00:00:00'); }
  if (d < SCHEDULE_CUTOVER_2BAN) {
    return { newLessonDay: 2, reviewDay: 6, students: sched.students };
  }
  return { newLessonDay: 6, reviewDay: 2, students: sched.students };
}

// Helper: get student config by name
function getStudentCfg(className, name) {
  const cls = CLASSES[className];
  if (!cls) return null;
  return cls.students.find(s => s.name === name) || null;
}

// Class-level "count from" gate: a class can be excluded from 考核/周报/排名
// until a given week. Set `countFrom: 'YYYY-MM-DD'` on the class (周末为周日).
function getClassCountFrom(cn) {
  const cls = CLASSES[cn];
  if (!cls || !cls.countFrom) return null;
  return new Date(cls.countFrom + 'T00:00:00');
}

// Returns true if this report week is before the class's countFrom week
function isBeforeCountStart(cn, reportSunday) {
  const from = getClassCountFrom(cn);
  if (!from) return false;
  return reportSunday.getTime() < from.getTime();
}

// New student helpers: graduated listening targets & join-date exemption
// Returns true if a report week is before this student's join/transfer date
// (also true for every week before the class's countFrom week)
function isBeforeJoinWeek(cn, name, reportSunday) {
  const cfg = getStudentCfg(cn, name);
  if (!cfg) return false;
  if (isBeforeCountStart(cn, reportSunday)) return true;
  const cutoffDate = cfg.joinedDate || cfg.transferredDate;
  if (!cutoffDate) return false;
  const cutoff = new Date(cutoffDate + 'T00:00:00');
  return reportSunday.getTime() < cutoff.getTime();
}

// Returns true if a report week is after this student's left date (退学/停课)
// Rule: if the week's END (周日 / 月末) >= leftDate, the student is exempt for that week
function isAfterLeftWeek(cn, name, reportSunday) {
  const cfg = getStudentCfg(cn, name);
  if (!cfg || !cfg.leftDate) return false;
  const left = new Date(cfg.leftDate + 'T00:00:00');
  const we = getReportWeekEnd(reportSunday);
  return we.getTime() >= left.getTime();
}

// Combined check: student is exempt if before join OR after left
function isStudentInactive(cn, name, reportSunday) {
  return isBeforeJoinWeek(cn, name, reportSunday) || isAfterLeftWeek(cn, name, reportSunday);
}

// 日期级判断：这名学生在这一天是否仍在班（leftDate 当天起即不在）
// 周报口径用 isAfterLeftWeek（整周判），卡片/课节等按天展示的地方用这个
function wasActiveOn(cn, name, d) {
  const cfg = getStudentCfg(cn, name);
  if (!cfg || !cfg.leftDate) return true;
  const day = (d instanceof Date) ? new Date(d) : new Date(String(d) + 'T00:00:00');
  day.setHours(0, 0, 0, 0);
  return day.getTime() < new Date(cfg.leftDate + 'T00:00:00').getTime();
}

// Returns graduated listening target (minutes) based on how long student has been enrolled
// Month 1 (0-30 days): 20 min | Month 2 (31-60 days): 30 min | Month 3+ (>60 days): 40 min
// Exception: 若学生配了 `listeningTarget`（如"从今天开始就算 40 分钟"的新生），直接用它，不走阶梯
function getStudentTarget(cn, name, refDate) {
  const cfg = getStudentCfg(cn, name);
  if (!cfg) return TARGET; // normal target
  if (cfg.listeningTarget) return cfg.listeningTarget;
  if (!cfg.joinedDate) return TARGET; // normal target
  const joined = new Date(cfg.joinedDate + 'T00:00:00');
  const daysSinceJoin = Math.floor((refDate.getTime() - joined.getTime()) / 86400000);
  if (daysSinceJoin < 31) return 20;
  if (daysSinceJoin < 61) return 30;
  return TARGET; // month 3+: same as everyone
}

// 免打卡学生（exemptKPI）：打卡追踪界面仍显示、下载图片仍包含，
// 但不计入 KPI/周报/月报/评星/需关注（听录音 + 复述视频都不计，出勤照常）
function isKPIExempt(cn, name) {
  const cfg = getStudentCfg(cn, name);
  return !!(cfg && cfg.exemptKPI);
}

// 2026-11-13：`rewardOnly` = 只免 KPI，不缺席奖励。
// 这类学生（9班 刘嘉诚）复述作业照常打卡、海盗币/全勤照常参与排名，
// 但听录音率/视频率/评星/周报/月报的分母里没有他。
function isRewardOnly(cn, name) {
  const cfg = getStudentCfg(cn, name);
  return !!(cfg && cfg.exemptKPI && cfg.rewardOnly);
}

// UI / 卡片层面是否要「禁用打卡操作」——只有纯免打卡（不含 rewardOnly）才禁用
function isCheckinDisabled(cn, name) {
  return isKPIExempt(cn, name) && !isRewardOnly(cn, name);
}

// Get listening-eligible students for a class (exclude exempt)
function getListeningStudents(className) {
  const cls = CLASSES[className];
  if (!cls) return [];
  return cls.students.filter(s => !s.exemptListening);
}

// Get display students for a class — excludes left students (退学/停课)
// Used in UI tabs: 打卡追踪, 排名奖励, 周报, 出勤
function getDisplayStudents(className) {
  const cls = CLASSES[className];
  if (!cls) return [];
  return cls.students.filter(s => {
    const cfg = s;
    return !cfg.leftDate;
  });
}

// Get all students for a class
function getAllStudents(className) {
  return (CLASSES[className] || {}).students || [];
}

// Resolve sync: if student has syncWith, return the source name
function resolveListenName(className, name) {
  const cfg = getStudentCfg(className, name);
  if (cfg && cfg.syncWith) return cfg.syncWith;
  return name;
}

// Default listening data (one example week)
const DEFAULT_LISTENING = {
  '1班': {
    '董彭芃': { mon: 78, tue: 65, wed: 38, thu: 57, fri: 91, sat: 99, sun: 36 },
    '郭知瑶': { mon: 120, tue: 46, wed: 30, thu: 74, fri: 79, sat: 51, sun: 40 },
    '王娜':   { mon: 44, tue: 46, wed: 51, thu: 92, fri: 2, sat: 65, sun: 50 },
    '李明泽': { mon: 17, tue: 23, wed: 0, thu: 0, fri: 38, sat: 93, sun: 37 },
  },
  '2班': {
    '赵千祎': { mon: 50, tue: 102, wed: 43, thu: 41, fri: 49, sat: 73, sun: 38 },
    '孙晓霖': { mon: 89, tue: 51, wed: 94, thu: 92, fri: 92, sat: 115, sun: 97 },
    '徐提珈': { mon: 0, tue: 0, wed: 0, thu: 80, fri: 0, sat: 0, sun: 0 },
    '陈宗楷': { mon: 42, tue: 43, wed: 43, thu: 49, fri: 43, sat: 49, sun: 0 },
    '陈熙':   { mon: 176, tue: 88, wed: 172, thu: 163, fri: 105, sat: 82, sun: 154 },
    '尹续菲': { mon: 55, tue: 45, wed: 71, thu: 52, fri: 46, sat: 40, sun: 48 },
  },
  '6班': {
    '王俊朔': { mon: 119, tue: 95, wed: 62, thu: 88, fri: 74, sat: 14, sun: 44 },
    '李艺明': { mon: 187, tue: 52, wed: 47, thu: 104, fri: 35, sat: 20, sun: 108 },
    '张宸滋': { mon: 175, tue: 45, wed: 54, thu: 61, fri: 67, sat: 0, sun: 46 },
    '张毓君': { mon: 0, tue: 21, wed: 0, thu: 44, fri: 45, sat: 72, sun: 89 },
    '杨景煦': { mon: 0, tue: 41, wed: 42, thu: 43, fri: 44, sat: 130, sun: 481 },
    '刘敬斌': { mon: 19, tue: 27, wed: 36, thu: 32, fri: 9, sat: 9, sun: 0 },
    '陈文楷': { mon: 96, tue: 97, wed: 38, thu: 130, fri: 134, sat: 13, sun: 87 },
    '田俊杰': { mon: 48, tue: 43, wed: 0, thu: 54, fri: 46, sat: 93, sun: 98 },
    '朱昱颖': { mon: 47, tue: 49, wed: 49, thu: 44, fri: 22, sat: 46, sun: 45 },
    '刘秋昀': { mon: 70, tue: 40, wed: 88, thu: 51, fri: 0, sat: 52, sun: 42 },
    '李元祁': { mon: 0,  tue: 0,  wed: 0,  thu: 0,  fri: 0, sat: 0,  sun: 0  },
  }
};
