// 微信读书同步 · 官方 Agent Gateway
// 安全约束：API Key 只存本机 storage，绝不写进源码、不提交仓库、不上传云端。
// 用户在小程序里粘贴自己的 Key，换设备需重新绑定。
const GATEWAY = 'https://i.weread.qq.com/api/agent/gateway'
const KEY_STORE = 'lifeWereadKey'
const META_STORE = 'lifeWereadMeta'
const STATS_STORE = 'lifeWereadStats'
const SKILL_VERSION = '1.0.6'

const bs = require('./bookshelf')

function lsGet(key, fallback) {
  try {
    const v = wx.getStorageSync(key)
    return v === '' || v == null ? fallback : v
  } catch (e) {
    return fallback
  }
}

function lsSet(key, value) {
  try { wx.setStorageSync(key, value) } catch (e) { /* 存储不可用时静默 */ }
}

function mkErr(code, message) {
  const e = new Error(message)
  e.code = code
  e.friendly = message
  return e
}

// ===== Key 管理 =====
function getKey() {
  return String(lsGet(KEY_STORE, '') || '').trim()
}

function hasKey() {
  return getKey().length > 8
}

function setKey(raw) {
  const k = String(raw == null ? '' : raw).replace(/\s/g, '')
  if (!k) throw mkErr('EMPTY_KEY', 'Key 不能为空')
  if (!/^wrk-/i.test(k)) throw mkErr('BAD_KEY', 'Key 格式不对，应该以 wrk- 开头')
  if (k.length < 20) throw mkErr('BAD_KEY', 'Key 长度不对，请复制完整')
  lsSet(KEY_STORE, k)
  return k
}

function clearKey() {
  lsSet(KEY_STORE, '')
  lsSet(META_STORE, {})
  lsSet(STATS_STORE, null)
}

// ===== 同步元信息 =====
function getMeta() {
  const m = lsGet(META_STORE, {})
  return m && typeof m === 'object' ? m : {}
}

function setMeta(patch) {
  const next = Object.assign({}, getMeta(), patch || {})
  lsSet(META_STORE, next)
  return next
}

function describeCode(d) {
  const code = Number(d.errcode)
  const raw = String(d.errmsg || '')
  if (code === -2010) return 'Key 对应的账号不存在，请重新获取 Key'
  if (code === -2013) return 'Key 鉴权失败，可能已失效，请重新获取'
  return raw || ('微信读书返回错误 ' + code)
}

// ===== Gateway 请求 =====
function callGateway(apiName, params) {
  return new Promise((resolve, reject) => {
    const key = getKey()
    if (!key) {
      reject(mkErr('NO_KEY', '还没绑定微信读书，先填入 API Key'))
      return
    }
    const body = Object.assign({ api_name: apiName, skill_version: SKILL_VERSION }, params || {})
    wx.request({
      url: GATEWAY,
      method: 'POST',
      header: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
      },
      data: body,
      timeout: 15000,
      success(res) {
        const d = res && res.data
        if (!d || typeof d !== 'object') {
          reject(mkErr('BAD_RESPONSE', '微信读书返回了无法识别的数据'))
          return
        }
        if (d.errcode != null && Number(d.errcode) !== 0) {
          reject(mkErr('WEREAD_' + d.errcode, describeCode(d)))
          return
        }
        resolve(d)
      },
      fail(err) {
        const msg = String((err && err.errMsg) || '')
        if (/domain list|not in domain/i.test(msg)) {
          reject(mkErr('DOMAIN', '小程序还没把 i.weread.qq.com 加进 request 合法域名，暂时连不上（Key 已保留）'))
        } else if (/timeout/i.test(msg)) {
          reject(mkErr('TIMEOUT', '微信读书响应超时，过一会儿再试'))
        } else {
          reject(mkErr('NETWORK', '网络请求失败，检查网络后重试'))
        }
      },
    })
  })
}

// ===== 拉数据 =====
async function pullShelf() {
  const d = await callGateway('/shelf/sync')
  return {
    books: Array.isArray(d.books) ? d.books : [],
    albums: Array.isArray(d.albums) ? d.albums : [],
    archives: Array.isArray(d.archive) ? d.archive : [],
  }
}

// 笔记概览带阅读进度，是唯一能批量拿到进度的接口
async function pullNotebooks() {
  const all = []
  let lastSort = 0
  for (let i = 0; i < 5; i++) {
    const params = { count: 100 }
    if (lastSort) params.lastSort = lastSort
    const d = await callGateway('/user/notebooks', params)
    const list = Array.isArray(d.books) ? d.books : []
    list.forEach((x) => all.push(x))
    if (!Number(d.hasMore)) break
    const last = list[list.length - 1]
    if (!last || !Number(last.sort)) break
    lastSort = Number(last.sort)
  }
  return all
}

async function pullReadData(mode) {
  const d = await callGateway('/readdata/detail', { mode: mode || 'overall' })
  return {
    totalReadTime: Number(d.totalReadTime || 0),
    readDays: Number(d.readDays || 0),
    dayAverage: Number(d.dayAverageReadTime || 0),
    readStat: Array.isArray(d.readStat) ? d.readStat : [],
    preferCategory: Array.isArray(d.preferCategory) ? d.preferCategory : [],
    readLongest: Array.isArray(d.readLongest) ? d.readLongest : [],
    preferTimeWord: String(d.preferTimeWord || ''),
  }
}

async function pullHighlights(bookId) {
  const d = await callGateway('/book/bookmarklist', { bookId })
  return Array.isArray(d.updated) ? d.updated : []
}

// 校验 Key 是否可用（轻量接口）
async function ping() {
  await callGateway('/_list')
  return true
}

// ===== 字段映射 =====
function pctOf(v) {
  let n = Number(v || 0)
  if (!isFinite(n) || n <= 0) return 0
  if (n > 100) n = n / 100
  return Math.max(0, Math.min(100, Math.round(n)))
}

function dateOfTs(ts) {
  const n = Number(ts || 0)
  if (!n) return ''
  const d = new Date(n * 1000)
  if (isNaN(d.getTime())) return ''
  const p = (x) => String(x).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

function mapShelfBook(b) {
  const read = Number(b.finishReading) === 1
  const touched = Number(b.readUpdateTime || 0) > 0
  return {
    title: String(b.title || '').trim(),
    author: String(b.author || '').trim(),
    cover: String(b.cover || ''),
    status: read ? 'read' : (touched ? 'reading' : 'want'),
    progress: read ? 100 : 0,
    // 读完的书不会再读，最近阅读时间即读完时间；本地已有值时不覆盖
    finishedAt: read ? dateOfTs(b.readUpdateTime) : '',
    tags: b.category ? [String(b.category)] : [],
    source: 'weread',
    wereadBookId: String(b.bookId || ''),
    readUpdateTime: Number(b.readUpdateTime || 0),
    readerLink: String(b.readerLink || b.deepLink || ''),
  }
}

function mapAlbum(a) {
  const info = (a && a.albumInfo) || {}
  const extra = (a && a.albumInfoExtra) || {}
  const done = Number(info.finish) === 1
  return {
    title: String(info.name || '').trim(),
    author: String(info.authorName || '').trim(),
    cover: String(info.cover || ''),
    status: done ? 'read' : 'reading',
    progress: done ? 100 : 0,
    finishedAt: '',
    tags: ['有声书'],
    source: 'weread',
    wereadAlbumId: String(info.albumId || ''),
    readUpdateTime: Number(extra.lectureReadUpdateTime || 0),
  }
}

// ===== 合并进书架 =====
// 规则：先按 bookId 认，再按「书名|作者」认；已存在的只补新信息，
// 绝不覆盖用户手填的读完日期、评分和短评。
function mergeIntoBookshelf(shelf, notebooks) {
  const list = bs.loadBooks()
  const byWid = {}
  const byTitle = {}
  list.forEach((b) => {
    if (b.wereadBookId) byWid[b.wereadBookId] = b
    if (b.wereadAlbumId) byWid[b.wereadAlbumId] = b
    byTitle[(b.title + '|' + b.author).toLowerCase()] = b
  })

  const progressMap = {}
  ;(notebooks || []).forEach((n) => {
    const id = String((n && n.bookId) || '')
    if (id) progressMap[id] = n
  })

  const incoming = []
  ;(shelf.books || []).forEach((b) => incoming.push(mapShelfBook(b)))
  ;(shelf.albums || []).forEach((a) => incoming.push(mapAlbum(a)))

  let added = 0
  let updated = 0
  let skipped = 0

  incoming.forEach((raw) => {
    if (!raw.title) { skipped += 1; return }
    const wid = raw.wereadBookId || raw.wereadAlbumId || ''
    const titleKey = (raw.title + '|' + raw.author).toLowerCase()
    let exist = wid ? byWid[wid] : null
    if (!exist) exist = byTitle[titleKey] || null

    const nb = wid ? progressMap[wid] : null
    const remoteProgress = nb ? pctOf(nb.readingProgress) : 0

    if (exist) {
      const patch = {
        wereadBookId: raw.wereadBookId || exist.wereadBookId || '',
        wereadAlbumId: raw.wereadAlbumId || exist.wereadAlbumId || '',
        readerLink: raw.readerLink || exist.readerLink || '',
        readUpdateTime: raw.readUpdateTime || exist.readUpdateTime || 0,
      }
      if (!exist.cover && raw.cover) patch.cover = raw.cover
      if (!exist.author && raw.author) patch.author = raw.author
      if (raw.status === 'read' && exist.status !== 'read') patch.status = 'read'
      if (raw.status === 'read' && !exist.finishedAt && raw.finishedAt) patch.finishedAt = raw.finishedAt
      if (raw.status === 'reading' && exist.status === 'want') patch.status = 'reading'
      if (remoteProgress > Number(exist.progress || 0) && exist.status !== 'read') patch.progress = remoteProgress

      const merged = Object.assign({}, bs.normalize(Object.assign({}, exist, patch)), {
        createdAt: exist.createdAt,
        updatedAt: new Date().toISOString(),
      })
      Object.keys(merged).forEach((k) => { exist[k] = merged[k] })
      if (wid) byWid[wid] = exist
      byTitle[titleKey] = exist
      updated += 1
      return
    }

    const created = bs.normalize(Object.assign({}, raw, {
      progress: remoteProgress || raw.progress || 0,
    }))
    list.push(created)
    if (wid) byWid[wid] = created
    byTitle[titleKey] = created
    added += 1
  })

  bs.saveBooks(list)
  return { added, updated, skipped, total: list.length }
}

// ===== 主流程：同步书架 =====
async function sync() {
  const shelf = await pullShelf()
  if (!shelf.books.length && !shelf.albums.length) {
    throw mkErr('EMPTY_SHELF', '微信读书书架是空的，或者这个 Key 没有书架权限')
  }
  let notebooks = []
  let notebookError = ''
  try {
    notebooks = await pullNotebooks()
  } catch (e) {
    // 笔记接口失败不该阻断书目同步
    notebookError = e && e.friendly ? e.friendly : '笔记数据没拉到'
  }
  const result = mergeIntoBookshelf(shelf, notebooks)
  const meta = setMeta({
    lastSyncAt: Date.now(),
    shelfBooks: shelf.books.length,
    shelfAlbums: shelf.albums.length,
    noteBooks: notebooks.length,
  })
  return Object.assign({ shelf, meta, notebookError }, result)
}

// ===== 阅读统计（喂给「我的」页看板）=====
async function syncReadStats() {
  const overall = await pullReadData('overall')
  const month = await pullReadData('monthly')
  const stats = {
    totalSeconds: overall.totalReadTime,
    readDays: overall.readDays,
    dayAverage: overall.dayAverage,
    monthSeconds: month.totalReadTime,
    monthDays: month.readDays,
    preferTimeWord: overall.preferTimeWord,
    preferCategory: overall.preferCategory.slice(0, 3).map((c) => ({
      title: String(c.categoryTitle || ''),
      seconds: Number(c.readingTime || 0),
    })).filter((c) => c.title),
    readStat: overall.readStat.map((s) => ({
      stat: String(s.stat || ''),
      counts: String(s.counts || ''),
    })).filter((s) => s.stat),
    updatedAt: Date.now(),
  }
  lsSet(STATS_STORE, stats)
  return stats
}

function getReadStats() {
  const s = lsGet(STATS_STORE, null)
  return s && typeof s === 'object' ? s : null
}

// ===== 划线转随笔 =====
async function highlightsToNotes(options) {
  const opts = options || {}
  const maxBooks = Math.max(1, Number(opts.maxBooks) || 5)
  const perBook = Math.max(1, Number(opts.perBook) || 20)
  const flomo = require('./flomo')

  const existing = new Set()
  flomo.all().forEach((n) => {
    const t = String(n.text || '').slice(0, 80)
    if (t) existing.add(t)
  })

  const notebooks = await pullNotebooks()
  const targets = notebooks.filter((n) => Number(n.noteCount || 0) > 0).slice(0, maxBooks)
  let notes = 0
  let books = 0

  for (let i = 0; i < targets.length; i++) {
    const n = targets[i]
    const bookId = String((n && n.bookId) || '')
    if (!bookId) continue
    const title = String((n.book && n.book.title) || '')
    let marks = []
    try {
      marks = await pullHighlights(bookId)
    } catch (e) {
      continue
    }
    books += 1
    for (let j = 0; j < marks.length && j < perBook; j++) {
      const text = String((marks[j] && marks[j].markText) || '').trim()
      if (!text) continue
      const head = text.slice(0, 80)
      if (existing.has(head)) continue
      existing.add(head)
      flomo.add({
        text: text + (title ? '\n——《' + title + '》' : ''),
        tags: ['微信读书'],
      })
      notes += 1
    }
  }

  setMeta({ lastHighlightSyncAt: Date.now() })
  return { books, notes }
}

// ===== 展示辅助 =====
function fmtSyncTime(ts) {
  const n = Number(ts || 0)
  if (!n) return ''
  const d = new Date(n)
  const p = (x) => String(x).padStart(2, '0')
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes())
}

function statusText() {
  if (!hasKey()) return '未绑定'
  const m = getMeta()
  return m.lastSyncAt ? '上次同步 ' + fmtSyncTime(m.lastSyncAt) : '已绑定，还没同步过'
}

module.exports = {
  GATEWAY,
  getKey, setKey, clearKey, hasKey,
  getMeta, setMeta, statusText, fmtSyncTime,
  ping,
  pullShelf, pullNotebooks, pullReadData, pullHighlights,
  sync, syncReadStats, getReadStats,
  highlightsToNotes,
  mapShelfBook, mapAlbum, mergeIntoBookshelf,
}
