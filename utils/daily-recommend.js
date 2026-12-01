/**
 * 每日推荐引擎
 *
 * 池子：云端 music_library（免费曲库 / 管理后台上传 / 小程序上云同步）+ 我的音源（本地上传 + 内置精选 + 外链）
 * 打分（0~100）：
 *  - 分类偏好 40 分：播放历史里该分类的占比
 *  - 近期喜爱 20 分：最近 3 天听过同一 fingerprint 的曲目小加分（听过=喜欢，但连续重复不推）
 *  - 场景匹配 20 分：当前场景 genre/分类与曲目 tags 匹配
 *  - 新鲜度 20 分：从未播过优先；最近 1 天播过的强降权（避免天天重复）
 * 保底：每次推荐先留 3 席给「本地上传」的真实音源；本地上传不足 3 首时有多少留多少，
 *       剩余席位再按分数从全曲池补齐。换一批会重新抽保底曲，而不是只重排同一批。
 * 稳定性：以「当天日期 + 池子指纹 + nonce」做随机种子，同一天同一池子推荐不变；点「换一批」才换。
 *
 * 边界：
 *  - 云端读取失败/未登录时自动降级为仅本地音源推荐，页面不报错
 *  - 播放历史为空时退化为「按 popularity/随机」的冷启动推荐，并如实标注
 */

const musicLib = require('./music-library')
const playHistory = require('./play-history')
const { cloud } = require('./cloud')

const RECOMMEND_SIZE = 5
const MIN_LOCAL_UPLOADS = 3

// ── 日期种子随机（mulberry32）──────────────────────────────
function seedOfDay(dateStr) {
  let h = 1779033703 ^ 0
  const s = String(dateStr)
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function todayStr() {
  const d = new Date()
  const p = (x) => String(x).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

function fingerprintOf(t) {
  return String(t.source_url || t.url || t.cloudPath || t.path || t.id || t.name || '').slice(0, 120)
}

/** 反复起播失败的外链（播放器写入的 health 黑名单）：本地/上云曲目不受影响 */
function isBadSource(t) {
  if (!t || t.source === 'local' || t.cloudPath) return false
  try {
    const map = (typeof wx !== 'undefined' && wx.getStorageSync && wx.getStorageSync('lifeAudioUnhealthy')) || {}
    const key = String(t.source_url || t.url || t.file || t.id || t.name || '')
    return (map[key] || 0) >= 2
  } catch (e) { return false }
}

/** 真正的「本地上传」：从聊天/相册导入的音频，不含内置精选、外链、云端后台曲目 */
function isUserUploaded(t) {
  return !!(t && t.source === 'local' && t.kind !== 'video' && !t.missing && (t.path || t.cloudPath))
}

/** 从数仓拉共享曲库（enabled 只取启用行），失败返回 null */
async function loadLibraryTracks() {
  try {
    const res = await cloud.database.from('music_library')
      .select('id,title,artist,category,tags,source_url,cloud_path,enabled')
      .order('created_at', { ascending: false })
    if (res.error || !Array.isArray(res.data)) return null
    return res.data
      .filter((r) => r && r.enabled !== false && (r.source_url || r.cloud_path))
      .map((r) => ({
        id: 'lib' + r.id,
        name: r.title || '未命名曲目',
        artist: r.artist || '',
        category: r.category || '未分类',
        tags: String(r.tags || ''),
        source_url: r.source_url || '',
        cloudPath: r.cloud_path || '',
        source: 'external',
        kind: 'audio',
        path: '',
        size: 0,
      }))
  } catch (e) {
    return null
  }
}

/** 本地音源转为候选（内置精选也算本地候选，但保底席只给真正上传的曲目） */
function localCandidates() {
  return musicLib.loadTracks()
    .filter((t) => t && t.kind !== 'video' && !t.missing && (t.path || t.url || t.cloudPath))
    .map((t) => Object.assign({}, t, {
      category: t.category || (t.source === 'external' ? '外部音源' : '我的音源'),
    }))
}

function sceneTagMatch(track, scene) {
  if (!scene) return 0
  const hay = (String(track.tags || '') + ' ' + String(track.category || '') + ' ' + String(track.genre || '')).toLowerCase()
  if (!hay) return 0
  const table = {
    focus: ['ambient', 'electronic', 'lounge', '免费曲库', 'jamendo', 'classical', 'piano'],
    commute: ['pop', 'electronic', 'dance', '免费曲库'],
    workout: ['electronic', 'dance', 'rock'],
    calm: ['piano', 'ambient', 'classical', '免费曲库', 'baroque', 'strings'],
    cook: ['jazz', 'lounge', 'soul', 'bossa'],
    country: ['country', '乡村', 'folk', 'americana', 'acoustic'],
    gaming: ['game', 'ost', 'chiptune', '游戏bgm', '主机', 'orchestral', 'epic', 'arcade', 'piano', 'retro', 'jrpg', 'ending', '电子'],
    zelda: ['zelda', 'hyrule', 'orchestral', 'epic', '塞尔达'],
    classical: ['classical', 'piano', 'orchestral', 'baroque', 'strings', 'chamber', '古典'],
    jazz: ['jazz', 'swing', 'blues', 'ragtime', 'dixieland', 'bigband', 'lounge', '爵士'],
  }
  const keys = table[scene] || []
  return keys.some((k) => hay.indexOf(k) >= 0) ? 1 : 0
}

function scoreTrack(track, ctx) {
  const fp = fingerprintOf(track)
  let score = 0
  const reasons = []
  // 分类偏好（40）
  const pref = ctx.catRank[track.category] || 0
  if (pref > 0) { score += Math.round(40 * pref); reasons.push('你常听「' + track.category + '」') }
  // 近期喜爱（20）
  const rec = ctx.recent[fp] || 0
  if (rec > 0) { score += 20; reasons.push('最近听过') }
  // 场景匹配（20）
  if (sceneTagMatch(track, ctx.scene)) { score += 20; if (ctx.scene) reasons.push('适合当前场景') }
  // 新鲜度（20）
  if (rec === 0) { score += 20; reasons.push('还没听过的') }
  // 随机因子 0~10 打散
  score += Math.round(ctx.rand() * 10)
  // 惩罚：昨天听太多
  if (rec >= 2) score -= 15
  return {
    track,
    score: Math.max(1, score),
    reason: reasons.slice(0, 2).join(' · ') || (ctx.historyEmpty ? '冷启动精选' : '为你挑选'),
  }
}

function byScore(a, b) {
  return b.score - a.score
}

/**
 * 生成每日推荐。
 * opts: { scene: '' }
 * nonce: 换批次序号，不传则按当天日期稳定推荐
 * 返回 { ok, items: [{ track, score, reason, localUpload }], degraded, reason, localReserved }
 */
async function recommend(opts, nonce) {
  const options = opts || {}
  const scene = options.scene || ''
  const [lib, local] = await Promise.all([loadLibraryTracks(), Promise.resolve(localCandidates())])

  // 先锁定本地上传曲目：它们既参与打分，又单独占保底席，不跟全池重复占位
  const uploaded = local.filter(isUserUploaded)
  const uploadedFps = new Set(uploaded.map(fingerprintOf).filter(Boolean))

  // 合并去重：fingerprint 相同的以云端为准；本地上传不再混进普通池
  const seen = new Set()
  const pool = []
  ;(lib || []).forEach((t) => {
    const fp = fingerprintOf(t)
    if (fp && !seen.has(fp)) { seen.add(fp); pool.push(t) }
  })
  local.forEach((t) => {
    const fp = fingerprintOf(t)
    if (fp && uploadedFps.has(fp)) return
    if (fp && !seen.has(fp)) { seen.add(fp); pool.push(t) }
  })

  if (!pool.length && !uploaded.length) {
    return { ok: false, items: [], degraded: true, reason: '曲库为空：可先在音乐页导入音源或等待免费曲库同步', localReserved: 0 }
  }

  // 偏好数据
  const catRank = {}
  playHistory.categoryTop(6).forEach((c, i) => { catRank[c.category] = (6 - i) / 6 }) // 1.0 ~ 0.17
  const recent = {}
  playHistory.recentFingerprints().forEach((fp) => { recent[fp] = (recent[fp] || 0) + 1 })
  const historyEmpty = playHistory.summary().empty

  const dateKey = todayStr() + '|' + pool.length + '|' + uploaded.length + (nonce ? '|shuffle' + nonce : '')
  const rand = mulberry32(seedOfDay(dateKey))
  const ctx = { catRank, recent, scene, rand, historyEmpty }

  // 坏源降权：健康曲目在前，曾反复失败的外链排到后面（不删除，网络恢复后仍可听）
  const scoredUploaded = uploaded.map((t) => scoreTrack(t, ctx)).sort(byScore)
  const scoredPool = pool.map((t) => scoreTrack(t, ctx)).sort((a, b) => {
    const badA = isBadSource(a.track) ? 1 : 0
    const badB = isBadSource(b.track) ? 1 : 0
    return badA - badB || byScore(a, b)
  })

  const localReserved = Math.min(MIN_LOCAL_UPLOADS, scoredUploaded.length)
  const items = scoredUploaded.slice(0, localReserved)
    .concat(scoredPool.slice(0, RECOMMEND_SIZE - localReserved))

  items.forEach((it) => {
    if (isUserUploaded(it.track)) {
      it.localUpload = true
      it.reason = '本地上传 · 保底' + (it.reason ? ' · ' + it.reason : '')
    }
  })

  return {
    ok: true,
    items,
    degraded: !lib,
    reason: !lib ? '云端曲库暂不可用，已用本机音源推荐' : '',
    localReserved,
    localAvailable: uploaded.length,
  }
}

/** 换一批：换随机种子重跑，保底曲目也会重新抽 */
function recommendShuffle(opts, nonce) {
  return recommend(opts, nonce)
}

module.exports = { recommend, recommendShuffle, RECOMMEND_SIZE, MIN_LOCAL_UPLOADS }
