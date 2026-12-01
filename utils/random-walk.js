// 随机漫步日历：每次点击随机抽一条，避免连续重复
// 同时提供「今日一句」：按日期种子取固定一条（flomo 式每日回顾），
// 同一天看到的都是同一条，跨天自动换；不影响原来的 pick 随机接口。
//
// 数据源可插拔：不传 pool 时用内置语料库（飞书表格导入的句子）；
// 传入 pool 时用传入的那份（例如你自己的 flomo 随笔），实现「随机接入 flomo 数据」。
const QUOTES = require('./random-walk-data')

let lastIndex = -1

function poolOf(pool) {
  return Array.isArray(pool) && pool.length ? pool : QUOTES
}

function count(pool) {
  return poolOf(pool).length
}

function normalize(q) {
  if (!q) return null
  if (typeof q === 'string') return { text: q, source: '', from: 'quote', noteId: '' }
  return {
    text: q.text || '',
    source: q.source || '',
    from: q.from === 'note' ? 'note' : 'quote',
    noteId: q.noteId || '',
  }
}

function pick(pool) {
  const list = poolOf(pool)
  if (!list.length) return null
  let i = Math.floor(Math.random() * list.length)
  if (list.length > 1 && i === lastIndex) i = (i + 1) % list.length
  lastIndex = i
  return normalize(list[i])
}

// 按日期字符串取当天固定的一条，稳定哈希，同一天任何时刻结果一致
function daily(dateStr, pool) {
  const list = poolOf(pool)
  if (!list.length) return null
  const key = dateStr || new Date().toISOString().slice(0, 10)
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 1000003
  }
  return normalize(list[hash % list.length])
}

// flomo 随笔 → 卡片条目
// 卡片是居中弹层，所以正文压成单段定长摘要（默认 120 字，约 8 行，不会顶出屏幕）；
// 原文完整保留在随笔页，点「打开这条随笔」可跳过去看全文。
function fromNotes(notes, opts) {
  const max = (opts && opts.maxChars) || 120
  return (notes || [])
    .filter((n) => n && (String(n.text || '').trim() || (n.media || []).length))
    .map((n) => {
      const raw = String(n.text || '').replace(/\s+/g, ' ').trim()
      const text = raw
        ? (raw.length > max ? raw.slice(0, max) + '…' : raw)
        : '（一条只有图片 / 视频的随笔）'
      const tags = (n.tags || []).slice(0, 2).map((t) => '#' + t).join(' ')
      return {
        text,
        source: ['我的随笔', n.timeText, tags].filter(Boolean).join(' · '),
        from: 'note',
        noteId: n.id || '',
      }
    })
}

module.exports = { count, pick, daily, fromNotes }
