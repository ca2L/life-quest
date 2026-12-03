// 技能 = 真实能力档案（Competence Profile）
// 方法论：
// 1. 能力是「我能做成什么」，不是经验条。熟练度采取四档行为自评（了解/会用/熟练/精通），
//    由本人按行为锚点手动认定；系统不因为打卡次数自动升级。
// 2. 每档写可观察的行为，而不是小时数：能说清、能独立做、能稳定交付、能教别人并改进方法。
// 3. 证据优先：证书、作品、项目、他人评价，都是可回看的材料；没有证据的能力只是自我感觉。
// 4. 实践记录只记「哪天做了什么」，累计次数与最近使用从日志派生，不给经验值、不给加成。
// 5. 任务仍可关联能力：打卡时写一条实践记录，让任务和能力互相印证，但任务不发经验给能力。
// 6. 数据全部存本地 storage；兼容上一版自定义技能与实践日志，不丢已录入内容。

const KEY = 'lqSkillProfileV1'
const LEGACY_KEY = 'lqSkillsV1'

const LEVELS = [
  { key: 'know', name: '了解', mark: '01', color: '#8a85a5', soft: '#f2f1f6',
    anchor: '能说清它是什么、边界在哪；要在指导下才能完成。' },
  { key: 'use', name: '会用', mark: '02', color: '#4a9ec8', soft: '#e8f5fc',
    anchor: '能独立完成常规任务，遇到常见坑知道怎么绕。' },
  { key: 'good', name: '熟练', mark: '03', color: '#2e9e78', soft: '#e8f7f1',
    anchor: '能稳定交付，质量可预期，能判断什么时候不该用。' },
  { key: 'master', name: '精通', mark: '04', color: '#d98b12', soft: '#fff4dc',
    anchor: '能教别人、能改进方法本身，处理别人处理不了的例外。' },
]

const DOMAINS = [
  { key: 'hard', name: '专业能力', icon: '⌘', desc: '靠它吃饭或产出的能力', color: '#4a7ee8', soft: '#eaf2ff' },
  { key: 'soft', name: '通用能力', icon: '◎', desc: '和人或系统打交道的能力', color: '#9a5ae0', soft: '#f3ebff' },
  { key: 'life', name: '生活能力', icon: '❋', desc: '让日子过得好的能力', color: '#2e9e78', soft: '#e8f7f1' },
  { key: 'lang', name: '语言与表达', icon: '✎', desc: '把想法准确送出去的能力', color: '#d98b12', soft: '#fff4dc' },
]

// 预置 12 项真实能力，只作为「起点清单」；是否拥有、处于哪一档，由本人认定。
const CATALOG = [
  { id: 's01', name: '编程与工程', icon: '⌨', domain: 'hard',
    desc: '把模糊需求变成能跑、能测、能维护的东西。' },
  { id: 's02', name: '写作与表达', icon: '✎', domain: 'hard',
    desc: '把复杂的事说清楚，让人愿意读完。' },
  { id: 's03', name: '数据分析', icon: '▤', domain: 'hard',
    desc: '从数字里问出业务问题，再回答它。' },
  { id: 's04', name: '设计与审美', icon: '◫', domain: 'hard',
    desc: '在约束里做取舍，而不是堆元素。' },
  { id: 's05', name: '外语能力', icon: '⌁', domain: 'lang',
    desc: '能用来思考，才算真的会。' },
  { id: 's06', name: '沟通与倾听', icon: '◎', domain: 'soft',
    desc: '听懂对方真正在意什么，再回应。' },
  { id: 's07', name: '项目管理', icon: '⌘', domain: 'soft',
    desc: '把目标拆成能验收的里程碑。' },
  { id: 's08', name: '公众表达', icon: '◉', domain: 'soft',
    desc: '把想法送到别人脑子里，而不只是说出来。' },
  { id: 's09', name: '结构化思考', icon: '⌗', domain: 'soft',
    desc: '先搭骨架，再填内容。' },
  { id: 's10', name: '体能训练', icon: '⚡', domain: 'life',
    desc: '身体是所有事情的载体。' },
  { id: 's11', name: '烹饪', icon: '✿', domain: 'life',
    desc: '一道菜只改一个变量，就能进步。' },
  { id: 's12', name: '正念与专注', icon: '◌', domain: 'life',
    desc: '把注意力拿回来，是底层能力。' },
]

function readStore() {
  try {
    if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function') {
      const v = wx.getStorageSync(KEY)
      if (v && typeof v === 'object' && Array.isArray(v.items)) {
        return {
          items: v.items,
          logs: Array.isArray(v.logs) ? v.logs : [],
          questMap: (v.questMap && typeof v.questMap === 'object') ? v.questMap : {},
        }
      }
      // 兼容上一版：只迁移本人创建的技能与日志，旧的 XP 不再参与任何计算。
      const old = wx.getStorageSync(LEGACY_KEY)
      if (old && typeof old === 'object' && Array.isArray(old.customs)) {
        const items = old.customs.map((x) => ({
          id: x.id,
          name: x.name || '未命名',
          icon: x.icon || '✦',
          domain: DOMAINS.some((d) => d.key === x.domain) ? x.domain : 'hard',
          desc: x.desc || '',
          level: 'know',
          evidence: '',
          custom: true,
        }))
        const logs = (Array.isArray(old.logs) ? old.logs : []).map((l) => ({
          id: l.id, skillId: l.skillId, reason: String(l.reason || '实践').replace(/\s*\+\d+$/, ''), at: l.at,
        }))
        const state = { items, logs, questMap: old.questMap && typeof old.questMap === 'object' ? old.questMap : {} }
        writeStore(state)
        return state
      }
    }
  } catch (e) { /* 存储不可用时当作空档案 */ }
  return { items: [], logs: [], questMap: {} }
}

function writeStore(state) {
  try {
    if (typeof wx !== 'undefined' && typeof wx.setStorageSync === 'function') {
      wx.setStorageSync(KEY, state)
      return true
    }
  } catch (e) { /* 忽略写入失败 */ }
  return false
}

function findMeta(list, key, fallback) {
  return list.filter((x) => x.key === key)[0] || fallback
}

function dateKey(d) {
  const x = d || new Date()
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

function recentDay(iso) {
  if (!iso) return ''
  return String(iso).slice(0, 10)
}

function all() {
  const store = readStore()
  // 用户档案覆盖同名预置项：已认领/编辑过的预置能力必须显示本人设定的等级与证据。
  const items = CATALOG.map((p) => store.items.filter((x) => x.id === p.id)[0] || p)
    .concat(store.items.filter((x) => !CATALOG.some((p) => p.id === x.id)))
  const linked = {}
  Object.keys(store.questMap).forEach((qid) => {
    const sid = store.questMap[qid]
    linked[sid] = (linked[sid] || 0) + 1
  })
  const logsBySkill = {}
  store.logs.forEach((log) => {
    if (!log || !log.skillId) return
    if (!logsBySkill[log.skillId]) logsBySkill[log.skillId] = []
    logsBySkill[log.skillId].push(log)
  })
  const today = dateKey()
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString()
  const rows = items.map((entry) => {
    const dom = findMeta(DOMAINS, entry.domain, DOMAINS[0])
    const lv = findMeta(LEVELS, entry.level, LEVELS[0])
    const logs = (logsBySkill[entry.id] || []).slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
    return Object.assign({}, entry, {
      domainName: dom.name,
      domainColor: dom.color,
      domainSoft: dom.soft,
      levelName: lv.name,
      levelMark: lv.mark,
      levelColor: lv.color,
      levelSoft: lv.soft,
      anchor: lv.anchor,
      evidence: entry.evidence || '',
      hasEvidence: !!(entry.evidence || '').trim(),
      practices: logs.length,
      lastUsed: logs.length ? recentDay(logs[0].at) : '',
      practicedRecently: logs.some((l) => String(l.at || '') >= thirtyDaysAgo),
      linkedCount: linked[entry.id] || 0,
      isMine: store.items.some((x) => x.id === entry.id),
    })
  })
  const domains = DOMAINS.map((d) => Object.assign({}, d, {
    total: rows.filter((x) => x.domain === d.key).length,
    used: rows.filter((x) => x.domain === d.key && x.practices > 0).length,
  }))
  const active = rows.filter((x) => x.practices > 0)
  const stats = {
    total: rows.length,
    used: active.length,
    withEvidence: rows.filter((x) => x.hasEvidence).length,
    recent: rows.filter((x) => x.practicedRecently).length,
    practices: store.logs.length,
  }
  return {
    items: rows,
    domains,
    levels: LEVELS,
    stats,
    today,
    questMap: store.questMap,
  }
}

function findSkill(id) {
  const store = readStore()
  return CATALOG.filter((x) => x.id === id)[0] || store.items.filter((x) => x.id === id)[0] || null
}

// 把预置能力「认领」进档案：只有本人认领后才算拥有，可再改等级和证据。
function claim(id) {
  const store = readStore()
  const preset = CATALOG.filter((x) => x.id === id)[0]
  if (!preset) return { ok: false, reason: '能力不存在' }
  if (store.items.some((x) => x.id === id)) return { ok: true, item: preset }
  store.items.unshift(Object.assign({}, preset, { custom: true, level: 'know', evidence: '' }))
  writeStore(store)
  return { ok: true, item: preset }
}

function update(id, payload) {
  const store = readStore()
  const p = payload || {}
  let at = store.items.findIndex((x) => x.id === id)
  if (at < 0) {
    const preset = CATALOG.filter((x) => x.id === id)[0]
    if (!preset) return { ok: false, reason: '能力不存在' }
    store.items.unshift(Object.assign({}, preset, { custom: true, level: 'know', evidence: '' }))
    at = 0
  }
  const cur = store.items[at]
  const name = String(p.name === undefined ? cur.name : p.name).trim()
  if (!name) return { ok: false, reason: '请填写能力名称' }
  const next = Object.assign({}, cur, {
    name: name.slice(0, 20),
    icon: String(p.icon === undefined ? cur.icon : p.icon).slice(0, 2) || '✦',
    domain: DOMAINS.some((d) => d.key === p.domain) ? p.domain : (cur.domain || 'hard'),
    desc: String(p.desc === undefined ? (cur.desc || '') : p.desc).trim().slice(0, 140),
    level: LEVELS.some((l) => l.key === p.level) ? p.level : (cur.level || 'know'),
    evidence: String(p.evidence === undefined ? (cur.evidence || '') : p.evidence).trim().slice(0, 300),
    custom: true,
  })
  store.items[at] = next
  writeStore(store)
  return { ok: true, item: next }
}

function setLevel(id, level) {
  return update(id, { level })
}

function addCustom(payload) {
  const p = payload || {}
  const name = String(p.name || '').trim()
  if (!name) return { ok: false, reason: '请填写能力名称' }
  const store = readStore()
  const item = {
    id: 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
    name: name.slice(0, 20),
    icon: String(p.icon || '✦').slice(0, 2),
    domain: DOMAINS.some((d) => d.key === p.domain) ? p.domain : 'hard',
    desc: String(p.desc || '').trim().slice(0, 140),
    level: LEVELS.some((l) => l.key === p.level) ? p.level : 'know',
    evidence: String(p.evidence || '').trim().slice(0, 300),
    custom: true,
  }
  store.items.unshift(item)
  writeStore(store)
  return { ok: true, item }
}

function remove(id) {
  const store = readStore()
  const before = store.items.length
  store.items = store.items.filter((x) => x.id !== id)
  store.logs = store.logs.filter((x) => x.skillId !== id)
  Object.keys(store.questMap).forEach((qid) => {
    if (store.questMap[qid] === id) delete store.questMap[qid]
  })
  writeStore(store)
  return { ok: store.items.length < before }
}

// 记一次实践：reason 写清「做了什么」，不给经验值。
function recordPractice(id, reason) {
  const store = readStore()
  if (!findSkill(id)) return { ok: false, reason: '能力不存在' }
  const text = String(reason || '').trim().slice(0, 60) || '一次实践'
  store.logs.unshift({
    id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
    skillId: id,
    reason: text,
    at: new Date().toISOString(),
  })
  writeStore(store)
  return { ok: true }
}

function recordQuest(questId, skillId, title) {
  if (!skillId) return { ok: false, reason: '未关联能力' }
  return recordPractice(skillId, '任务：' + String(title || questId).slice(0, 40))
}

function logsOf(skillId, limit) {
  const rows = readStore().logs.filter((x) => !skillId || x.skillId === skillId)
    .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
    .map((x) => Object.assign({}, x, { atText: recentDay(x.at) }))
  return limit ? rows.slice(0, limit) : rows
}

function bindQuest(questId, skillId) {
  const store = readStore()
  if (!skillId) delete store.questMap[questId]
  else {
    if (!findSkill(skillId)) return { ok: false, reason: '能力不存在' }
    store.questMap[questId] = skillId
  }
  writeStore(store)
  return { ok: true }
}

function skillOfQuest(questId) {
  return readStore().questMap[questId] || ''
}

function skillOf(id) {
  const data = all()
  return data.items.filter((x) => x.id === id)[0] || null
}

module.exports = {
  KEY,
  LEVELS,
  DOMAINS,
  CATALOG,
  all,
  claim,
  update,
  setLevel,
  addCustom,
  remove,
  recordPractice,
  recordQuest,
  logsOf,
  bindQuest,
  skillOfQuest,
  skillOf,
}
