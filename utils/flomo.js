/**
 * flomo 随笔 · 本地数据层
 *
 * 设计原则（对齐 flomo 产品魂）：
 *  - 输入零门槛：正文不设字数上限，文本原样存本地，不做截断。
 *  - 多模态：图片 / 视频 / 音频以附件形式跟随笔记，文件落 USER_DATA_PATH
 *    持久目录（与 pdf-library 同一套路，不受 saveFile 10MB 总额限制）。
 *  - 数据归属本机：个人主体小程序不配业务域名，全部本地持久化、离线可用。
 *
 * 存储结构：一条笔记 = { id, text, tags[], media[], createdAt, updatedAt }
 *  media item = { id, type: image|video|audio, path, name, size, duration }
 */
const NOTES_KEY = 'flomoNotes'
const MEDIA_DIR = 'flomo-media'
const MAX_IMAGES = 9
const MAX_VIDEO_BYTES = 200 * 1024 * 1024 // 单视频 200MB 上限，超出微信自身也难处理

function safeWx() { return typeof wx !== 'undefined' ? wx : null }
function baseDir() {
  const w = safeWx()
  return (w && w.env && w.env.USER_DATA_PATH ? w.env.USER_DATA_PATH : '') + '/' + MEDIA_DIR
}
function uid(prefix) {
  return (prefix || 'n') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}
function fmtTime(ts) {
  const d = new Date(ts || Date.now())
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}
function fmtSize(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB'
  return (n / 1024 / 1024).toFixed(1) + ' MB'
}

// ---------- 笔记 CRUD ----------
function all() {
  try {
    const w = safeWx()
    if (!w || typeof w.getStorageSync !== 'function') return []
    const list = w.getStorageSync(NOTES_KEY)
    if (!Array.isArray(list)) return []
    return list.map(decorate).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  } catch (e) { return [] }
}

function decorate(n) {
  const text = String(n.text || '')
  const preview = text.replace(/\s+/g, ' ').slice(0, 90)
  return Object.assign({}, n, {
    text,
    tags: Array.isArray(n.tags) ? n.tags : [],
    media: Array.isArray(n.media) ? n.media : [],
    timeText: fmtTime(n.createdAt),
    preview: preview + (text.length > 90 ? '…' : ''),
    charCount: text.length,
  })
}

function saveList(list) {
  try {
    const w = safeWx()
    if (!w || typeof w.setStorageSync !== 'function') return false
    w.setStorageSync(NOTES_KEY, list)
    return true
  } catch (e) { return false }
}

/** 新建笔记：{text, tags, media} → 返回装饰后的笔记 */
function add(input) {
  const now = Date.now()
  const note = {
    id: uid('memo-'),
    text: String((input && input.text) || ''),
    tags: normalizeTags((input && input.tags) || []),
    media: (input && input.media) || [],
    createdAt: now,
    updatedAt: now,
  }
  const list = all()
  list.unshift(note)
  saveList(list)
  // 使用埋点：记一条「写随笔」行为（本机，不联网）
  try { require('./usage-stats').recordEvent('note') } catch (e) { /* 忽略 */ }
  return decorate(note)
}

function update(id, input) {
  let result = null
  const list = all().map((n) => {
    if (n.id !== id) return n
    result = Object.assign({}, n, {
      text: input && 'text' in input ? String(input.text || '') : n.text,
      tags: input && 'tags' in input ? normalizeTags(input.tags) : n.tags,
      media: input && 'media' in input ? input.media : n.media,
      updatedAt: Date.now(),
    })
    return result
  })
  saveList(list.map(strip))
  return result ? decorate(result) : null
}

/** 删除笔记，并尽力清理其媒体文件 */
function remove(id) {
  const note = all().find((n) => n.id === id)
  const list = all().filter((n) => n.id !== id)
  saveList(list.map(strip))
  if (note) (note.media || []).forEach((m) => removeMediaFile(m.path))
  return !!note
}

function byId(id) {
  return all().find((n) => n.id === id) || null
}

function strip(n) {
  return {
    id: n.id, text: n.text, tags: n.tags, media: n.media,
    createdAt: n.createdAt, updatedAt: n.updatedAt,
  }
}

/** 标签：去 #、去空、去重、限 12 个 */
function normalizeTags(input) {
  let arr = []
  if (Array.isArray(input)) arr = input
  else if (typeof input === 'string') arr = input.split(/[\s,，]+/)
  const out = []
  arr.forEach((t) => {
    const tag = String(t || '').trim().replace(/^#/, '')
    if (tag && tag.length <= 16 && out.indexOf(tag) < 0 && out.length < 12) out.push(tag)
  })
  return out
}

/** 搜索：正文 + 标签，大小写不敏感 */
function search(keyword) {
  const k = String(keyword || '').trim().toLowerCase()
  if (!k) return all()
  return all().filter((n) =>
    n.text.toLowerCase().indexOf(k) >= 0 ||
    n.tags.some((t) => t.toLowerCase().indexOf(k) >= 0)
  )
}

function byTag(tag) {
  if (!tag) return all()
  return all().filter((n) => n.tags.indexOf(tag) >= 0)
}

/** 所有标签及计数，按出现次数降序 */
function tagStats() {
  const map = {}
  all().forEach((n) => n.tags.forEach((t) => { map[t] = (map[t] || 0) + 1 }))
  return Object.keys(map).map((tag) => ({ tag, count: map[tag] }))
    .sort((a, b) => b.count - a.count)
}

/** 统计：本月 / 累计 / 字数 / 标签数 / 最近 30 天活跃天数 */
function stats() {
  const list = all()
  const now = new Date()
  const ym = now.getFullYear() + '-' + (now.getMonth() + 1)
  let monthCount = 0
  let chars = 0
  let mediaCount = 0
  const activeDays = {}
  list.forEach((n) => {
    const d = new Date(n.createdAt || 0)
    if (d.getFullYear() + '-' + (d.getMonth() + 1) === ym) monthCount++
    chars += (n.text || '').length
    mediaCount += (n.media || []).length
    const key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()
    activeDays[key] = true
  })
  return {
    total: list.length,
    monthCount,
    chars,
    mediaCount,
    tagCount: tagStats().length,
    activeDays: Object.keys(activeDays).length,
  }
}

/** 随机取一条（每日回顾 / 随机漫步） */
function randomOne() {
  const list = all()
  if (!list.length) return null
  return list[Math.floor(Math.random() * list.length)]
}

/** 导出：纯文本 / JSON（供复制或备份，不联网） */
function exportText() {
  return all().map((n) => {
    const head = '—— ' + fmtTime(n.createdAt) + (n.tags.length ? ' #' + n.tags.join(' #') : '')
    return head + '\n' + n.text
  }).join('\n\n')
}
function exportJson() { return JSON.stringify(all().map(strip), null, 2) }

// ---------- 多模态附件 ----------
function persistMedia(tempPath, type, meta, done) {
  const finish = (path, persisted) => {
    if (typeof done === 'function') done({
      id: uid('media-'),
      type,
      path,
      name: String((meta && meta.name) || '') || (type === 'image' ? '图片' : type === 'video' ? '视频' : '音频'),
      size: Number((meta && meta.size) || 0) || 0,
      duration: Number((meta && meta.duration) || 0) || 0,
      persisted: !!persisted,
    })
  }
  const w = safeWx()
  const fsm = w && typeof w.getFileSystemManager === 'function' ? w.getFileSystemManager() : null
  const base = baseDir()
  if (!fsm || typeof fsm.copyFile !== 'function' || !base) { finish(tempPath, false); return }
  try {
    try { if (fsm.mkdirSync) fsm.mkdirSync(base, true) } catch (e) { /* 目录已存在 */ }
    const ext = type === 'image' ? 'jpg' : type === 'video' ? 'mp4' : 'audio'
    const target = base + '/' + uid('a-') + '.' + ext
    fsm.copyFile({
      srcPath: tempPath, destPath: target,
      success: () => finish(target, true),
      fail: () => finish(tempPath, false),
    })
  } catch (e) { finish(tempPath, false) }
}

/**
 * 从相册 / 拍摄选图片与视频（chooseMedia 一次可混选）。
 * success 回调返回 media 数组，直接并入编辑器的 attachments。
 */
function chooseMedia(done, opts) {
  const w = safeWx()
  const o = opts || {}
  if (!w || typeof w.chooseMedia !== 'function') {
    if (w && typeof w.showModal === 'function') {
      w.showModal({ title: '当前环境不支持选媒体', content: '请在微信里打开小程序后重试。', showCancel: false })
    }
    if (typeof done === 'function') done([])
    return
  }
  const mediaType = o.mediaType || ['image', 'video']
  w.chooseMedia({
    count: o.count || (mediaType.length === 1 && mediaType[0] === 'video' ? 1 : MAX_IMAGES),
    mediaType,
    sourceType: o.sourceType || ['album', 'camera'],
    success: (res) => {
      const files = (res && res.tempFiles) || []
      const result = []
      let pending = files.length
      if (!pending) { if (typeof done === 'function') done([]); return }
      files.forEach((f) => {
        const p = f.tempFilePath || f.path
        const isVideo = !!f.fileType && f.fileType === 'video'
        if (isVideo && Number(f.size) > MAX_VIDEO_BYTES) {
          if (w.showToast) w.showToast({ title: '视频超过 200MB，请换一个', icon: 'none' })
          pending--; if (!pending && typeof done === 'function') done(result)
          return
        }
        persistMedia(p, isVideo ? 'video' : 'image', {
          name: isVideo ? '视频' : '图片', size: f.size, duration: f.duration,
        }, (item) => {
          result.push(item)
          pending--
          if (!pending && typeof done === 'function') done(result)
        })
      })
    },
    fail: (err) => {
      if (err && String(err.errMsg || '').indexOf('cancel') >= 0) {
        if (typeof done === 'function') done([])
        return
      }
      if (w.showToast) w.showToast({ title: '读取媒体失败', icon: 'none' })
      if (typeof done === 'function') done([])
    },
  })
}

/** 从聊天会话导入音频文件（个人主体不走录音转文字，保留原始音频附件） */
function chooseAudio(done) {
  const w = safeWx()
  if (!w || typeof w.chooseMessageFile !== 'function') {
    if (typeof done === 'function') done([])
    return
  }
  w.chooseMessageFile({
    count: 1, type: 'file', extension: ['mp3', 'm4a', 'aac', 'wav', 'ogg'],
    success: (res) => {
      const f = res && res.tempFiles && res.tempFiles[0]
      if (!f) { if (typeof done === 'function') done([]); return }
      persistMedia(f.path, 'audio', { name: f.name || '音频', size: f.size }, (item) => {
        if (typeof done === 'function') done([item])
      })
    },
    fail: () => { if (typeof done === 'function') done([]) },
  })
}

/** 预览图片（微信自带查看器，可保存 / 转发） */
function previewImage(paths, current) {
  const w = safeWx()
  if (!w || typeof w.previewImage !== 'function') return
  const list = (paths || []).filter(Boolean)
  if (!list.length) return
  w.previewImage({ urls: list, current: current || list[0] })
}

function removeMediaFile(path) {
  const w = safeWx()
  if (!path) return
  const base = baseDir()
  if (path.indexOf(base) !== 0) return
  const fsm = w && typeof w.getFileSystemManager === 'function' ? w.getFileSystemManager() : null
  if (!fsm || typeof fsm.unlink !== 'function') return
  try { fsm.unlink({ filePath: path, fail: () => {} }) } catch (e) { /* 忽略 */ }
}

module.exports = {
  NOTES_KEY, MAX_IMAGES,
  all, add, update, remove, byId, search, byTag, tagStats, stats, randomOne,
  exportText, exportJson, chooseMedia, chooseAudio, previewImage,
  normalizeTags, fmtTime, fmtSize,
}
