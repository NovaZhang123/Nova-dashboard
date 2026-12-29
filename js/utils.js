// ╔══════════════════════════════════════════╗
// ║             DATE UTILITIES              ║
// ╚══════════════════════════════════════════╝

function getMonday(d) {
  const d2 = new Date(d);
  const day = d2.getDay();
  const diff = d2.getDate() - day + (day === 0 ? -6 : 1);
  d2.setDate(diff); d2.setHours(0, 0, 0, 0);
  return d2;
}
function getSunday(d) {
  const mon = getMonday(d);
  mon.setDate(mon.getDate() + 6);
  return mon;
}
function getCurrentMonday() { return getMonday(new Date()); }
function getWeekMonday(offset) {
  const m = getCurrentMonday();
  m.setDate(m.getDate() + offset * 7);
  return m;
}
function dateStr(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

// ISO week
function getISOWeekKey(date) {
  const d = new Date(date); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  const weekNum = 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return d.getFullYear() + '-W' + String(weekNum).padStart(2, '0');
}
function getMondayOfISOWeek(weekKey) {
  const [y, w] = weekKey.split('-W').map(Number);
  const jan4 = new Date(y, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const firstMonday = new Date(jan4);
  firstMonday.setDate(jan4.getDate() - (jan4Day - 1));
  const monday = new Date(firstMonday);
  monday.setDate(firstMonday.getDate() + (w - 1) * 7);
  return monday;
}

function getPrevWeekKey(weekKey) {
  const mon = getMondayOfISOWeek(weekKey);
  mon.setDate(mon.getDate() - 7);
  return getISOWeekKey(mon);
}
function getNextWeekKey(weekKey) {
  const mon = getMondayOfISOWeek(weekKey);
  mon.setDate(mon.getDate() + 7);
  return getISOWeekKey(mon);
}

// ╔══════════════════════════════════════════╗
// ║    TEACHING CYCLE HELPERS (VIDEO TAB)   ║
// ╚══════════════════════════════════════════╝
// A cycle = new lesson date (anchor) + its paired review lesson.
function getPairedReviewDate(newDateStr, className) {
  const cls = getSchedule(className, newDateStr);
  const diff = (cls.reviewDay - cls.newLessonDay + 7) % 7;
  const d = new Date(newDateStr + 'T12:00:00');
  d.setDate(d.getDate() + diff);
  return d;
}
function getPairedNewDate(reviewDateStr, className) {
  const cls = getSchedule(className, reviewDateStr);
  const diff = (cls.reviewDay - cls.newLessonDay + 7) % 7;
  const d = new Date(reviewDateStr + 'T12:00:00');
  d.setDate(d.getDate() - diff);
  return d;
}
// Given an anchor date, find the ACTUAL new-lesson date and paired review date for a video cycle.
// This handles schedule changes (e.g. 2班 flipped on 2026-06-20) by using getSchedule()
// to determine which lesson-day mapping applies at the anchor's point in time.
function getVideoCycleDates(anchorDateStr, className) {
  const sched = getSchedule(className, new Date(anchorDateStr + 'T12:00:00'));
  const anchorDow = new Date(anchorDateStr + 'T12:00:00').getDay();
  // Walk backwards from anchor to find the nearest new-lesson day-of-week
  const daysToNew = (anchorDow - sched.newLessonDay + 7) % 7;
  const newDateObj = new Date(anchorDateStr + 'T12:00:00');
  newDateObj.setDate(newDateObj.getDate() - daysToNew);
  const newDateStr = dateStr(newDateObj);
  const reviewDateObj = getPairedReviewDate(newDateStr, className);
  return { newDateStr, newDateObj, reviewDateStr: dateStr(reviewDateObj), reviewDateObj };
}

function getCurrentCycleAnchor() {
  const today = new Date();
  const todayDow = today.getDay();
  const cls = getSchedule(currentClass, today);
  const daysSinceNew = (todayDow - cls.newLessonDay + 7) % 7;
  today.setDate(today.getDate() - daysSinceNew);
  return dateStr(today);
}
function fmtCycleRange(anchorDateStr, className) {
  // Resolve actual lesson dates from anchor (handles schedule changes like 2班 flip)
  const cycle = getVideoCycleDates(anchorDateStr, className);
  const fmt = function(d) { return (d.getMonth()+1) + '月' + d.getDate() + '日'; };
  return fmt(cycle.newDateObj) + ' — ' + fmt(cycle.reviewDateObj);
}

// ╔══════════════════════════════════════════════════════════╗
// ║  报告周 = 月内自然周（周一 → 周日，按当月天数裁切）        ║
// ║  例：2026-09 → 9/1–9/6(6天)、9/7–9/13、9/14–9/20、        ║
// ║                9/21–9/27、9/28–9/30(3天)  ＝ 30 天         ║
// ║  规则：周结束时落在周日；跨月的周被月份边界切开（不跨月） ║
// ╚══════════════════════════════════════════════════════════╝

// 含 date 的那个「月内自然周」的起始日（周一；若跨到上个月则取当月 1 号）
function getReportWeekStart(date) {
  const d = new Date(date); d.setHours(0, 0, 0, 0);
  const mon = getMonday(d);
  const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
  return mon.getTime() < monthStart.getTime() ? monthStart : mon;
}
// 对应周的结束日（周日；若跨到下个月则取当月最后一天）。返回 00:00:00
function getReportWeekEnd(weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  const sun = getSunday(ws);
  const monthEnd = new Date(ws.getFullYear(), ws.getMonth() + 1, 0);
  return sun.getTime() > monthEnd.getTime() ? monthEnd : sun;
}
// 该周的天数（1~7）
function getReportWeekDays(weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  return Math.round((getReportWeekEnd(ws).getTime() - ws.getTime()) / 86400000) + 1;
}
// 上一个 / 下一个报告周（自动跨月）
function getPrevReportWeekStart(weekStart) {
  const d = new Date(weekStart); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1);
  return getReportWeekStart(d);
}
function getNextReportWeekStart(weekStart) {
  const d = getReportWeekEnd(weekStart); d.setDate(d.getDate() + 1);
  return getReportWeekStart(d);
}
// 该周在当月是第几周（1-based）
function getReportWeekIndex(weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  let cur = new Date(ws.getFullYear(), ws.getMonth(), 1), idx = 1;
  while (cur.getTime() < ws.getTime()) { cur = getNextReportWeekStart(cur); idx++; }
  return idx;
}
// 「9月第1周」
function getReportWeekMonthLabel(weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  return (ws.getMonth() + 1) + '月第' + getReportWeekIndex(ws) + '周';
}
// 区间文本「9月1日 - 6日」
function formatReportWeek(weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  const we = getReportWeekEnd(ws);
  return (ws.getMonth() + 1) + '月' + ws.getDate() + '日 - ' + we.getDate() + '日';
}
// 报告周存储键（周报文本 / 补交）：用周起始日，避免 ISO 周在跨月拆周时重复
function getReportWeekKey(weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  return dateStr(ws);
}
// 兼容旧数据：老的 ISO 周键（旧口径是「周日~周六」）
function getLegacyReportWeekKeys(weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  const we = getReportWeekEnd(ws);
  const nextSat = new Date(we); nextSat.setDate(nextSat.getDate() + 6);
  const keys = [getISOWeekKey(ws), getISOWeekKey(we), getISOWeekKey(nextSat)];
  return keys.filter(function(v, i, a) { return v && a.indexOf(v) === i; });
}
// 某个月的全部「月内自然周」（[{start, end}]）
function getMonthReportWeeks(year, month0) {
  const weeks = [];
  const monthEnd = new Date(year, month0 + 1, 0); monthEnd.setHours(0, 0, 0, 0);
  let cur = new Date(year, month0, 1); cur.setHours(0, 0, 0, 0);
  let guard = 0;
  while (cur.getTime() <= monthEnd.getTime() && guard++ < 8) {
    weeks.push({ start: new Date(cur), end: getReportWeekEnd(cur) });
    const nx = getNextReportWeekStart(cur);
    if (nx.getTime() <= cur.getTime()) break;
    cur = nx;
  }
  return weeks;
}

// Schedule date helpers
function getScheduleDate(weekKey, dayOfWeek) {
  const [y, w] = weekKey.split('-W').map(Number);
  const mon = getMondayOfISOWeek(weekKey);
  const offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // JS: 0=Sun, convert to offset from Mon
  const target = new Date(mon);
  target.setDate(mon.getDate() + offset);
  return target;
}

function dateToDayKey(d) {
  const keys = ['sun','mon','tue','wed','thu','fri','sat'];
  return keys[d.getDay()];
}

// 报告周内该班的上课日。周到日不是 7 天时可能缺其中一个（返回 null），
// null 表示「本周没有这节课」——调用方需自行过滤，勿直接 dateStr()。
function getLessonDatesInReportWeek(className, weekStart) {
  const ws = new Date(weekStart); ws.setHours(0, 0, 0, 0);
  const we = getReportWeekEnd(ws);
  const sched = getSchedule(className, we);
  if (!sched) return null;
  const findByDow = function(dow) {
    const d = new Date(ws);
    while (d.getTime() <= we.getTime() && d.getDay() !== dow) d.setDate(d.getDate() + 1);
    return d.getTime() <= we.getTime() ? d : null;
  };
  const nl = findByDow(sched.newLessonDay);
  const rv = findByDow(sched.reviewDay);
  if (!nl && !rv) return null;
  return { newLesson: nl, review: rv, lessons: [nl, rv].filter(Boolean) };
}

// ── 判断某个日期是不是该班的上课日（考虑 2 班课表切换）──
function getLessonDowSet(className) {
  const cls = CLASSES[className];
  if (!cls) return null;
  return { newLessonDay: cls.newLessonDay, reviewDay: cls.reviewDay };
}
// 该日期在指定班级是否为一节课
function isLessonDate(className, dateString) {
  const sched = getSchedule(className, new Date(dateString + 'T12:00:00'));
  if (!sched) return false;
  const dow = new Date(dateString + 'T12:00:00').getDay();
  return dow === sched.newLessonDay || dow === sched.reviewDay;
}
// 该日期属于哪个课程类型（'new' / 'review' / null）
function getLessonTypeOfDate(className, dateString) {
  const sched = getSchedule(className, new Date(dateString + 'T12:00:00'));
  if (!sched) return null;
  const dow = new Date(dateString + 'T12:00:00').getDay();
  if (dow === sched.newLessonDay) return 'new';
  if (dow === sched.reviewDay) return 'review';
  return null;
}

// ═══ 出勤课时权重（2026-12-01）═══
// 1班/2班已是中级班：周末的「新课」实际含 1 课次正课 + 0.5 课次自然拼读，
// 该节课请假按 1.5 课时扣（出勤率分母同步 +0.5）。
// 起算日由班级配置 `attWeightFrom` 控制（1班 2026-08-01 / 2班 2026-11-07）；
// 复习课、未配 attWeightFrom 的班（6班/9班）、起算日之前的课 —— 均按 1 课时。
// ⚠️ 与 `phonics.from` 解耦：那个管的是复述页「指读视频」作业卡何时开始追踪，
//    改它会连带把历史周标成「逾期未交」，所以出勤权重单独用 attWeightFrom。
// ⚠️ 权重只有 1 / 1.5，二进制可精确表示，累加不会产生浮点误差。
const PHONICS_ATT_EXTRA = 0.5; // 自然拼读附加课时

function getAttendanceWeight(className, dateInput) {
  const ds = (typeof dateInput === 'string') ? dateInput : dateStr(dateInput);
  if (getLessonTypeOfDate(className, ds) !== 'new') return 1;
  const cls = (typeof CLASSES !== 'undefined') ? CLASSES[className] : null;
  const from = cls && cls.attWeightFrom;
  if (!from || ds < from) return 1; // 未配置中级班起算日，或早于起算日
  return 1 + PHONICS_ATT_EXTRA;
}

// 出勤数字格式化：整数不带小数点，小数保留一位（如 5.5 / 6）
function fmtAttNum(v) {
  const n = Math.round((Number(v) || 0) * 10) / 10;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

// 判断学生在本报告周是否存在「连续 2 次以上请假」：
//   ① 本周两节课都请假；② 上周最后一节课 + 本周第一节课都请假
function isConsecutiveLeave(className, student, weekStart) {
  const ld = getLessonDatesInReportWeek(className, weekStart);
  if (!ld || ld.lessons.length === 0) return false;

  var getStatus = function(k) {
    var attData = loadAttendance(k);
    return attData[className] ? (attData[className][student] || 'present') : 'present';
  };

  // 本周课程按时间升序
  const thisLessons = ld.lessons.slice().sort(function(a, b) { return a - b; });

  // ① 本周两节都请假
  if (thisLessons.length >= 2 && thisLessons.every(function(d) { return getStatus(dateStr(d)) === 'leave'; })) return true;

  // ② 上周最后一节 + 本周第一节都请假
  if (getStatus(dateStr(thisLessons[0])) !== 'leave') return false;
  const prevStart = getPrevReportWeekStart(weekStart);
  const pld = getLessonDatesInReportWeek(className, prevStart);
  if (!pld || pld.lessons.length === 0) return false;
  const prevLast = pld.lessons.slice().sort(function(a, b) { return a - b; }).pop();
  return getStatus(dateStr(prevLast)) === 'leave';
}

// Ranking window: newLessonDay ~ day before reviewDay
function getRankingWindow(className, refDate) {
  const cls = getSchedule(className, refDate);
  if (!cls) return null;
  // Find the new lesson date that starts the course week containing refDate
  const dayOfWeek = refDate.getDay();
  const daysSinceNewLesson = (dayOfWeek - cls.newLessonDay + 7) % 7;
  const nlDate = new Date(refDate);
  nlDate.setDate(refDate.getDate() - daysSinceNewLesson);
  nlDate.setHours(0, 0, 0, 0);
  // Review day offset from new lesson day
  const reviewOffset = (cls.reviewDay - cls.newLessonDay + 7) % 7;
  let revDate = new Date(nlDate);
  revDate.setDate(nlDate.getDate() + reviewOffset);
  revDate.setHours(0, 0, 0, 0);
  if (revDate.getTime() <= nlDate.getTime()) revDate.setDate(revDate.getDate() + 7);
  const end = new Date(revDate);
  end.setDate(end.getDate() - 1);
  return { start: nlDate, end };
}

function getFullAttendanceWindow(className, refDate) {
  const cls = getSchedule(className, refDate);
  if (!cls) return null;
  // Find the new lesson date that starts the course week containing refDate
  const dayOfWeek = refDate.getDay();
  const daysSinceNewLesson = (dayOfWeek - cls.newLessonDay + 7) % 7;
  const nlDate = new Date(refDate);
  nlDate.setDate(refDate.getDate() - daysSinceNewLesson);
  nlDate.setHours(0, 0, 0, 0);
  const end = new Date(nlDate);
  end.setDate(end.getDate() + 6);
  return { start: nlDate, end };
}

function sumMinutesInWindow(className, name, start, end, listenData) {
  let sum = 0;
  const d = new Date(start);
  while (d.getTime() <= end.getTime()) {
    // 按天口径：流失日之后的天不累加（生效日之前的历史窗口不受影响）
    if (isDailyGrainOn(d) && !wasActiveOn(className, name, d)) { d.setDate(d.getDate() + 1); continue; }
    // 防刷上限只在这里生效：海盗币的「累计分钟数」按单日上限裁（1班 120）
    sum += capListenMinutes(className, loadMinutesForDate(className, name, d, listenData));
    d.setDate(d.getDate() + 1);
  }
  return sum;
}

function isFullAttendance(className, name, start, end, listenData) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(start);
  while (d.getTime() <= end.getTime()) {
    if (isDailyGrainOn(d) && !wasActiveOn(className, name, d)) { d.setDate(d.getDate() + 1); continue; }
    if (d.getTime() <= today.getTime()) {
      if (loadMinutesForDate(className, name, d, listenData) < TARGET) return false;
    }
    d.setDate(d.getDate() + 1);
  }
  return true;
}

function countFullAttendanceDays(className, name, start, end, listenData) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let cnt = 0;
  const d = new Date(start);
  while (d.getTime() <= end.getTime()) {
    if (isDailyGrainOn(d) && !wasActiveOn(className, name, d)) { d.setDate(d.getDate() + 1); continue; }
    if (d.getTime() <= today.getTime()) {
      if (loadMinutesForDate(className, name, d, listenData) >= TARGET) cnt++;
    }
    d.setDate(d.getDate() + 1);
  }
  return cnt;
}

// 按天口径生效日（2026-12-29）：日期 >= DAILY_GRAIN_FROM 才启用逐日/逐节的在班判定。
// 生效日之前的所有历史数据仍走旧「整周判」，数字一字不变。
function isDailyGrainOn(d) {
  const day = (d && typeof d.getTime === 'function') ? new Date(d.getTime()) : new Date(String(d) + 'T00:00:00');
  day.setHours(0, 0, 0, 0);
  return day.getTime() >= new Date(DAILY_GRAIN_FROM + 'T00:00:00').getTime();
}

// 按天模式下用：该生在 [start,end] 内是否还有在班日（名单过滤，避免整周不在班的人占位）
function hasActiveDayInWindow(className, name, start, end) {
  const d = new Date(start); d.setHours(0, 0, 0, 0);
  const e = new Date(end); e.setHours(0, 0, 0, 0);
  while (d.getTime() <= e.getTime()) {
    if (wasActiveOn(className, name, d)) return true;
    d.setDate(d.getDate() + 1);
  }
  return false;
}

function getDayCountInWindow(start, end) {
  return Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
}

function formatRankingWeekLabel(offset) {
  if (offset === 0) return '本周';
  if (offset === -1) return '上周';
  if (offset === 1) return '下周';
  if (offset < 0) return Math.abs(offset) + '周前';
  return offset + '周后';
}

// Load minutes for a specific date (cross-week lookup)
// ⚠️ 返回的是原始分钟数，**不做防刷裁剪**——防刷上限只作用于海盗币累计（sumMinutesInWindow）。
//    KPI 听录音率是「是否 ≥ 目标」的二值判断，跟上限无关，永远不受影响（2026-11-13 定稿）
function loadMinutesForDate(className, name, date, listenData) {
  const srcName = resolveListenName(className, name);
  const mon = getMonday(date);
  const key = getListenKey(mon);
  const dk = dateToDayKey(date);

  // First check passed-in listenData if available
  if (listenData) {
    if (listenData[className] && listenData[className][srcName] !== undefined) {
      return listenData[className][srcName][dk] || 0;
    }
  }

  // Fall back to localStorage
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const weekData = JSON.parse(raw);
      if (weekData[className] && weekData[className][srcName] !== undefined) {
        return weekData[className][srcName][dk] || 0;
      }
    }
  } catch (e) {}

  // Fall back to DEFAULT_LISTENING
  if (key === DEFAULT_MONDAY_KEY && DEFAULT_LISTENING[className] && DEFAULT_LISTENING[className][srcName]) {
    return DEFAULT_LISTENING[className][srcName][dk] || 0;
  }
  return 0;
}

// ╔══════════════════════════════════════════════════════════╗
// ║  防刷时长 / KPI 起算日  （2026-11-13）                      ║
// ║  这两个 helper 放在 utils.js 而不是 config.js：             ║
// ║  colleague-checkin/build.py 会用自带的 CONFIG 整段替换      ║
// ║  config.js，只有 utils.js 的函数才会被一起内联进去。        ║
// ╚══════════════════════════════════════════════════════════╝

// 班级防刷上限：CLASSES[cn].listenCap（如 1班 120）→ 单日超过部分不计
// 没配 = 不设上限（返回 null）。
// ⚠️ 只作用于「海盗币累计分钟数」（sumMinutesInWindow），不动原始数据、不进 KPI：
//    KPI/全勤/评星/需关注都是「是否 ≥ 目标」的判断，120 上限远高于 20-40 的目标，
//    在结构上就不可能影响打卡率（Nova 2026-11-13 明确要求）。
function getListenCap(className) {
  const cls = (typeof CLASSES !== 'undefined') ? CLASSES[className] : null;
  return (cls && cls.listenCap) ? cls.listenCap : null;
}
// 单日分钟数按上限裁剪
function capListenMinutes(className, v) {
  const cap = getListenCap(className);
  const n = Number(v) || 0;
  if (cap == null) return n;
  return Math.min(n, cap);
}

// KPI 起算日：学生加 `kpiFrom: 'YYYY-MM-DD'` → 听录音/视频率只从这天起算；
// 海盗币 / 全勤金币（奖励）不受影响，照常用全部历史数据。
function getKPIFrom(className, name) {
  const cfg = getStudentCfg(className, name);
  return (cfg && cfg.kpiFrom) ? cfg.kpiFrom : null;
}
// 该生在这天是否已进入 KPI 统计（没有 kpiFrom 一律 true）
function isKPIActiveOn(className, name, d) {
  const from = getKPIFrom(className, name);
  if (!from) return true;
  // 用 duck-typing 而不是 instanceof Date：跨 realm/测试替身也能正确判断
  const day = (d && typeof d.getTime === 'function')
    ? new Date(d.getTime())
    : new Date(String(d) + 'T00:00:00');
  day.setHours(0, 0, 0, 0);
  return day.getTime() >= new Date(from + 'T00:00:00').getTime();
}

// ╔══════════════════════════════════════════════════════════╗
// ║  自然拼读 · 指读视频（2026-11-20）                        ║
// ║  班级级开关 CLASSES[cn].phonics = { from, level }          ║
// ║  每周交一次，截止 = 下一周期新课日（+7天，1班即下周日）    ║
// ║  数据独立存 nd-PH-*，不进 KPI/周报/月报/排名/评星         ║
// ╚══════════════════════════════════════════════════════════╝
function getPhonicsCfg(cn) {
  const cls = (typeof CLASSES !== 'undefined') ? CLASSES[cn] : null;
  return (cls && cls.phonics) ? cls.phonics : null;
}
// 该班该周期是否启用自然拼读作业（周期以「新课日 YYYY-MM-DD」标识）
function isPhonicsEnabled(cn, cycleNewDateStr) {
  const cfg = getPhonicsCfg(cn);
  if (!cfg) return false;
  if (!cfg.from) return true;
  return String(cycleNewDateStr) >= cfg.from; // YYYY-MM-DD 字典序 = 时间序
}
// 截止日 = 下一周期的新课日（本周期新课日 + 7 天）
// 2026-11-24：原口径「本周期新课日之前交完」逻辑倒挂（作业那天才布置，周二打开就全标逾期）。
// 改为本周布置、下一周新课前交完；1班周日新课 => 下周日，2班周六新课 => 下周六。
// 数据键仍用 nd-PH-{班}-{本周期新课日}（weekOf），不受此改动影响。
function getPhonicsDueDate(cn, cycleNewDateStr) {
  const d = new Date(String(cycleNewDateStr) + 'T12:00:00');
  d.setDate(d.getDate() + 7);
  return dateStr(d);
}
// 是否已过截止（严格大于：截止日当天仍可交）
function isPhonicsOverdue(cycleNewDateStr) {
  // cn 未参与截止日计算，传 null 即可
  return dateStr(new Date()) > getPhonicsDueDate(null, cycleNewDateStr);
}
// 截止文案「11月29日 周日」——只给日期，前后缀由 UI 拼
function getPhonicsDueLabel(cn, cycleNewDateStr) {
  const d = new Date(getPhonicsDueDate(cn, cycleNewDateStr) + 'T12:00:00');
  const dow = ['周日','周一','周二','周三','周四','周五','周六'][d.getDay()];
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + dow;
}

function escHtml(s) {
  if (!s) return '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
