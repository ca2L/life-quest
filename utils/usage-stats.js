/**
 * 使用时长埋点（本机 · 不联网）
 *
 * 参考微信读书「阅读时长」的做法，把「打开小程序 → 离开」的真实停留时间
 * 累计下来，按天分桶，供「我的」看板展示累计 / 本月 / 今日 / 活跃天数。
 *
 * 设计：
 *  - key = lifeUsageDays，结构 { 'YYYY-MM-DD': 秒数 }
 *  - 前台时长：页面 onShow 记开始时间，onHide 结算并写回；不后台偷跑。
 *  - 结算时按「散落多段」累加，中途切 tab / 切页面不会重复计。
 *  - 同时记录事件计数（播放 / 写随笔 / 打卡），让看板有行为维度。
 *  - 所有数据只存本机 storage，不上传。
 */
const DAYS_KEY = 'lifeUsageDays'
const EVENTS_KEY = 'lifeUsageEvents'
const MAX_DAYS = 400

function safeWx() { return typeof wx !== 'undefined' ? wx : null }
function read(key, fallback) {
  try {
    const w = safeWx()
    const v = w && typeof w.getStorageSync === 'function' ? w.getStorageSync(key) : null
    return v && typeof v === 'object' ? v : fallback
  } catch (e) { return fallback }
}
function write(key, value) {
  try {
    const w = safeWx()
    if (w && typeof w.setStorageSync === 'function') w.setStorageSync(key, value)
  } catch (e) { /* 存储失败不影响使用 */ }
}
function dayKey(ts) {
  const d = new Date(ts || Date.now())
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
function monthKey(ts) {
  const d = new Date(ts || Date.now())
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
}

// ---------- 会话计时 ----------
let sessionStart = 0
function startSession() {
  const now = Date.now()
  if (!sessionStart) sessionStart = now
}
function endSession() {
  if (!sessionStart) return
  const seconds = Math.max(0, Math.round((Date.now() - sessionStart) / 1000))
  sessionStart = 0
  if (seconds < 1) return
  const days = read(DAYS_KEY, {})
  const key = dayKey()
  days[key] = (Number(days[key]) || 0) + seconds
  // 只留最近 400 天，避免无限增长
  const keys = Object.keys(days).sort()
  if (keys.length > MAX_DAYS) keys.slice(0, keys.length - MAX_DAYS).forEach((k) => { delete days[k] })
  write(DAYS_KEY, days)
}
/** 取当前未结算的秒数（看板只读，不影响计时） */
function pendingSeconds() {
  return sessionStart ? Math.max(0, Math.round((Date.now() - sessionStart) / 1000)) : 0
}

// ---------- 事件计数 ----------
function recordEvent(type, n) {
  const events = read(EVENTS_KEY, {})
  const key = dayKey()
  const slot = events[key] || (events[key] = {})
  slot[type] = (Number(slot[type]) || 0) + (Number(n) || 1)
  const keys = Object.keys(events).sort()
  if (keys.length > MAX_DAYS) keys.slice(0, keys.length - MAX_DAYS).forEach((k) => { delete events[k] })
  write(EVENTS_KEY, events)
}

// ---------- 看板聚合 ----------
function fmtDuration(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0))
  if (s < 60) return s + ' 秒'
  const m = Math.floor(s / 60)
  if (m < 60) return m + ' 分钟'
  const h = Math.floor(m / 60)
  const rest = m % 60
  return h + ' 小时' + (rest ? ' ' + rest + ' 分' : '')
}

/**
 * 看板数据：
 *  total / month / today / activeDays / streak / bestStreak / days(近7天)
 *  events(累计行为次数) / monthEvents(本月行为次数)
 */
function dashboard() {
  const days = read(DAYS_KEY, {})
  const events = read(EVENTS_KEY, {})
  const today = dayKey()
  const mk = monthKey()
  let total = 0
  let month = 0
  let activeDays = 0
  const sorted = []
  Object.keys(days).forEach((k) => {
    const v = Number(days[k]) || 0
    total += v
    if (k.indexOf(mk) === 0) month += v
    if (v > 0) activeDays++
    sorted.push({ date: k, seconds: v })
  })
  sorted.sort((a, b) => a.date.localeCompare(b.date))
  const todaySeconds = (Number(days[today]) || 0) + pendingSeconds()

  // 连续活跃天数（从今天或昨天往回数）
  const daySet = {}
  Object.keys(days).forEach((k) => { if ((Number(days[k]) || 0) > 0) daySet[k] = true })
  const cursor = new Date()
  let streak = 0
  // 今天没用完也先算进来（已产生时长即可）
  for (;;) {
    const k = dayKey(cursor.getTime())
    if (daySet[k]) { streak++; cursor.setDate(cursor.getDate() - 1) } else break
  }
  let bestStreak = 0
  let run = 0
  sorted.forEach((d) => {
    if (d.seconds > 0) { run++; bestStreak = Math.max(bestStreak, run) } else run = 0
  })
  bestStreak = Math.max(bestStreak, streak)

  // 近 7 天时长（用于小柱图）
  const last7 = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const k = dayKey(d.getTime())
    last7.push({ date: k, label: (d.getMonth() + 1) + '/' + d.getDate(), seconds: Number(days[k]) || 0 })
  }

  // 行为事件累计 + 本月
  const eventTotal = {}
  const eventMonth = {}
  Object.keys(events).forEach((k) => {
    const slot = events[k] || {}
    Object.keys(slot).forEach((type) => {
      eventTotal[type] = (eventTotal[type] || 0) + (Number(slot[type]) || 0)
      if (k.indexOf(mk) === 0) eventMonth[type] = (eventMonth[type] || 0) + (Number(slot[type]) || 0)
    })
  })

  return {
    total, month, today: todaySeconds, activeDays, streak, bestStreak, last7,
    totalText: fmtDuration(total), monthText: fmtDuration(month), todayText: fmtDuration(todaySeconds),
    events: eventTotal, monthEvents: eventMonth,
    eventCount: Object.keys(eventTotal).reduce((s, k) => s + eventTotal[k], 0),
  }
}

module.exports = {
  DAYS_KEY, EVENTS_KEY,
  startSession, endSession, pendingSeconds, recordEvent, dashboard, fmtDuration,
}
