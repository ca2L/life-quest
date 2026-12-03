// 技能 = Dreyfus 技能习得五阶 × 刻意练习 × 任务联动
// 设计方法论（写在这里，方便以后迭代时不跑偏）：
// 1. 阶位用 Dreyfus 模型（新手 → 进阶新手 → 胜任 → 精通 → 专家），每阶写「行为表现」
//    而不是「学了多少小时」——小时数会骗人，行为不会。
// 2. 经验只来自三种真实动作：任务打卡 +10、任务完成 +30、刻意练习记录 +20。
//    不提供「手动加经验」入口，避免把技能板变成自我感觉的记账本。
// 3. 每个技能配 3 条刻意练习（Ericsson 四要素：明确小目标 / 略超舒适区 / 即时反馈 / 重复），
//    「下一步练习」按日期轮换，打开就知道今天该练什么，降低路径损耗。
// 4. 技能绑定到任务：任务卡显示所属技能，打卡自动把经验灌进技能，三个板块因此联动。
// 5. 数据全部存本地 storage，不新增云端表；技能是个人化的，换机不同步可接受。

const KEY = 'lqSkillsV1'
const XP_STEPS = [0, 100, 300, 700, 1500]

const STAGES = [
  { key: 'novice', name: '新手', mark: 'Ⅰ', threshold: 0,
    behavior: '照着规则做，需要明确步骤；离开教程就卡住。',
    tip: '先照抄一遍完整流程，别急着改。' },
  { key: 'advanced', name: '进阶新手', mark: 'Ⅱ', threshold: 100,
    behavior: '能凭经验识别情境，但仍要把事情拆开想。',
    tip: '开始记录「这次和上次哪里不一样」。' },
  { key: 'competent', name: '胜任者', mark: 'Ⅲ', threshold: 300,
    behavior: '能独立规划与取舍，结果基本可预期。',
    tip: '试着把判断标准写成清单，交给别人也能用。' },
  { key: 'proficient', name: '精通者', mark: 'Ⅳ', threshold: 700,
    behavior: '凭直觉判断，能处理规则之外的例外。',
    tip: '主动去找反面案例，验证直觉的边界。' },
  { key: 'expert', name: '专家', mark: 'Ⅴ', threshold: 1500,
    behavior: '无意识胜任，还能创造新方法。',
    tip: '把方法教给别人，是检验专家的最后一道关。' },
]

const DOMAINS = [
  { key: 'hard', name: '硬技能', icon: '⌘', desc: '能靠作品证明的能力', color: '#4a7ee8', soft: '#eaf2ff' },
  { key: 'soft', name: '软技能', icon: '◎', desc: '和人、和系统打交道的能力', color: '#9a5ae0', soft: '#f3ebff' },
  { key: 'life', name: '生活技能', icon: '❋', desc: '让日子过得好的能力', color: '#2e9e78', soft: '#e8f7f1' },
]

// 预置 12 项。每项 3 条练习，按日期取模轮换，保证「今天练什么」是确定的。
const CATALOG = [
  { id: 's01', name: '编程与工程', icon: '⌨', domain: 'hard',
    desc: '把模糊需求变成能跑、能测、能维护的东西。',
    drills: ['挑一个小需求，先写测试再写实现', '重构一段自己写的旧代码，只改结构不改行为', '把一个 bug 的复现步骤写成别人能照做的清单'] },
  { id: 's02', name: '写作与表达', icon: '✎', domain: 'hard',
    desc: '把复杂的事说清楚，是真本事。',
    drills: ['把一段长文压到 100 字，再扩回 300 字', '同一件事写两个版本：给外行和给同行', '读完一篇好文章，标出它换 topics 的三处结构'] },
  { id: 's03', name: '数据分析', icon: '▤', domain: 'hard',
    desc: '从数字里问出业务问题，再回答它。',
    drills: ['对一个指标做一次分层拆解，写出一条结论', '找一个反常识数字，写出三种解释与验证方法', '把一张图表改到一眼能看懂'] },
  { id: 's04', name: '设计与审美', icon: '◫', domain: 'hard',
    desc: '在约束里做取舍，而不是堆元素。',
    drills: ['临摹一个界面，写下三个取舍理由', '把一屏信息砍掉三分之一，还能用', '给同一个按钮做五个方案，选一个并说为什么'] },
  { id: 's05', name: '外语能力', icon: '⌁', domain: 'hard',
    desc: '能用来思考，才算真的会。',
    drills: ['用目标语言复述刚读的一段', '把一句中文翻成三种语气', '录音两分钟，回听并改掉一个卡壳处'] },
  { id: 's06', name: '沟通与倾听', icon: '◎', domain: 'soft',
    desc: '听懂对方真正在意什么，再回应。',
    drills: ['一次对话后写下对方在意的三件事', '把一句指责改写成一条可执行的请求', '故意复述对方的话，请他确认对不对'] },
  { id: 's07', name: '项目管理', icon: '⌘', domain: 'soft',
    desc: '把目标拆成能验收的里程碑。',
    drills: ['把一个目标拆成三个可验收的里程碑', '给当前项目写一份「停止条件」', '复盘一次延期，找出最早的预警信号'] },
  { id: 's08', name: '公众表达', icon: '◉', domain: 'soft',
    desc: '把想法送到别人脑子里，而不只是说出来。',
    drills: ['录三分钟，回看删掉一个口头禅', '用 30 秒讲清一件事的结论和理由', '给同一段内容准备一个开场问题'] },
  { id: 's09', name: '结构化思考', icon: '⌗', domain: 'soft',
    desc: '先搭骨架，再填内容。',
    drills: ['用 MECE 重写一个问题的拆解', '把一个大问题连续追问五次为什么', '给一个结论补上三条反证'] },
  { id: 's10', name: '体能训练', icon: '⚡', domain: 'life',
    desc: '身体是所有主线的载体。',
    drills: ['记录一次训练的主观强度和第二天反馈', '把训练量提高 5%，观察两周', '给自己的动作录一段视频，找一个可改点'] },
  { id: 's11', name: '烹饪', icon: '✿', domain: 'life',
    desc: '一道菜只改一个变量，就能进步。',
    drills: ['同一道菜只改一个变量，记录差异', '把冰箱现有食材组合成一顿饭', '写出一道拿手菜的精确配方'] },
  { id: 's12', name: '正念与专注', icon: '◌', domain: 'life',
    desc: '把注意力拿回来，是底层能力。',
    drills: ['三分钟呼吸，记下走神的次数', '一次只做一件事，并记录打断来源', '给常用 App 设一个使用边界，观察一天'] },
]

function readStore() {
  try {
    if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function') {
      const v = wx.getStorageSync(KEY)
      if (v && typeof v === 'object') {
        return {
          customs: Array.isArray(v.customs) ? v.customs : [],
          logs: Array.isArray(v.logs) ? v.logs : [],
          questMap: (v.questMap && typeof v.questMap === 'object') ? v.questMap : {},
        }
      }
    }
  } catch (e) { /* storage 不可用时当作空技能板 */ }
  return { customs: [], logs: [], questMap: {} }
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

function stageOf(xp) {
  const safe = Math.max(0, Number(xp) || 0)
  let index = 0
  STAGES.forEach((s, i) => { if (safe >= s.threshold) index = i })
  const stage = STAGES[index]
  const base = stage.threshold
  const next = STAGES[index + 1]
  const span = next ? next.threshold - base : 1
  return {
    index,
    stage,
    xp: safe,
    currentStageName: stage.name,
    nextStageName: next ? next.name : '已至顶阶',
    stageXp: safe - base,
    stageSpan: span,
    stagePercent: next ? Math.min(100, Math.round(((safe - base) / span) * 100)) : 100,
  }
}

function dateKey(d) {
  const x = d || new Date()
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

// 按日期轮换练习：同一天打开是同一条，跨天换一条。
function drillOf(entry, day) {
  const drills = Array.isArray(entry.drills) && entry.drills.length ? entry.drills : ['把这件事做一遍，并写下哪里还能更好']
  const key = day || dateKey()
  const sum = String(key).split('').reduce((n, ch) => n + ch.charCodeAt(0), 0)
  return drills[sum % drills.length]
}

function all(input) {
  const store = readStore()
  const quests = Array.isArray(input) ? input : ((input && input.quests) || [])
  const xpBySkill = {}
  const lastBySkill = {}
  store.logs.forEach((log) => {
    if (!log || !log.skillId) return
    xpBySkill[log.skillId] = (xpBySkill[log.skillId] || 0) + (Number(log.xp) || 0)
    if (!lastBySkill[log.skillId] || log.at > lastBySkill[log.skillId]) lastBySkill[log.skillId] = log.at
  })
  const linked = {}
  Object.keys(store.questMap).forEach((qid) => {
    const sid = store.questMap[qid]
    linked[sid] = (linked[sid] || 0) + 1
  })
  const day = (input && input.day) || dateKey()
  const base = CATALOG.concat(store.customs)
  const items = base.map((entry) => {
    const xp = xpBySkill[entry.id] || 0
    const info = stageOf(xp)
    const dom = DOMAINS.filter((d) => d.key === entry.domain)[0] || DOMAINS[0]
    return Object.assign({}, entry, {
      xp,
      stageIndex: info.index,
      stageName: info.currentStageName,
      stageMark: info.stage.mark,
      behavior: info.stage.behavior,
      nextStageName: info.nextStageName,
      stagePercent: info.stagePercent,
      stageXp: info.stageXp,
      stageSpan: info.stageSpan,
      domainName: dom.name,
      domainColor: dom.color,
      domainSoft: dom.soft,
      linkedCount: linked[entry.id] || 0,
      lastPractice: lastBySkill[entry.id] || '',
      drill: drillOf(entry, day),
      custom: !!entry.custom,
    })
  })
  const totalXp = items.reduce((n, x) => n + x.xp, 0)
  const active = items.filter((x) => x.xp > 0).length
  const byDomain = {}
  DOMAINS.forEach((d) => {
    const rows = items.filter((x) => x.domain === d.key)
    byDomain[d.key] = {
      total: rows.length,
      active: rows.filter((x) => x.xp > 0).length,
      xp: rows.reduce((n, x) => n + x.xp, 0),
    }
  })
  const practiced = items.filter((x) => x.lastPractice)
    .sort((a, b) => String(b.lastPractice).localeCompare(String(a.lastPractice)))
  const sorted = items.slice().sort((a, b) => b.xp - a.xp)
  const best = sorted[0] || null
  // 预合并每个领域的统计，WXML 直接用 item.active/item.total
  const domains = DOMAINS.map((d) => Object.assign({}, d, byDomain[d.key]))
  return {
    items,
    domains,
    stages: STAGES,
    byDomain,
    stats: {
      total: items.length,
      active,
      totalXp,
      practiced: practiced.length,
      best,
      bestStage: best ? stageOf(best.xp).index : 0,
      recent: practiced.slice(0, 3),
    },
    questMap: store.questMap,
  }
}

function findSkill(id) {
  const store = readStore()
  return CATALOG.filter((x) => x.id === id)[0] || store.customs.filter((x) => x.id === id)[0] || null
}

// 统一记账入口：任何经验变化都留痕，技能板只从日志派生，不接受手填等级。
function appendLog(skillId, xp, reason) {
  const store = readStore()
  if (!findSkill(skillId)) return { ok: false, reason: '技能不存在' }
  store.logs.push({
    id: 'l' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
    skillId,
    xp: Math.max(1, Math.round(Number(xp) || 0)),
    reason: String(reason || '').slice(0, 40),
    at: new Date().toISOString(),
  })
  writeStore(store)
  return { ok: true }
}

function recordPractice(skillId, day) {
  return appendLog(skillId, 20, (day || dateKey()) + ' 刻意练习')
}

// 任务打卡 / 完成时由任务页调用；失败不影响任务主流程。
function recordQuest(questId, skillId, isDone) {
  if (!skillId) return { ok: false, reason: '未关联技能' }
  return appendLog(skillId, isDone ? 30 : 10, '任务' + (isDone ? '完成' : '打卡'))
}

function bindQuest(questId, skillId) {
  const store = readStore()
  if (!skillId) delete store.questMap[questId]
  else {
    if (!findSkill(skillId)) return { ok: false, reason: '技能不存在' }
    store.questMap[questId] = skillId
  }
  writeStore(store)
  return { ok: true }
}

function skillOfQuest(questId) {
  return readStore().questMap[questId] || ''
}

function addCustom(payload) {
  const name = String((payload && payload.name) || '').trim()
  if (!name) return { ok: false, reason: '请填写技能名称' }
  const store = readStore()
  const domain = DOMAINS.some((d) => d.key === payload.domain) ? payload.domain : 'hard'
  const drills = String((payload && payload.drills) || '')
    .split(/[\n；;]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3)
  const item = {
    id: 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
    name: name.slice(0, 20),
    icon: String((payload && payload.icon) || '✦').slice(0, 2),
    domain,
    desc: String((payload && payload.desc) || '').trim().slice(0, 100),
    drills: drills.length ? drills : ['把这件事做一遍，并写下哪里还能更好'],
    custom: true,
  }
  store.customs.unshift(item)
  writeStore(store)
  return { ok: true, item }
}

function removeCustom(id) {
  const store = readStore()
  const before = store.customs.length
  store.customs = store.customs.filter((x) => x.id !== id)
  store.logs = store.logs.filter((x) => x.skillId !== id)
  Object.keys(store.questMap).forEach((qid) => {
    if (store.questMap[qid] === id) delete store.questMap[qid]
  })
  writeStore(store)
  return { ok: store.customs.length < before }
}

function logsOf(skillId, limit) {
  const rows = readStore().logs.filter((x) => !skillId || x.skillId === skillId)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
  return limit ? rows.slice(0, limit) : rows
}

module.exports = {
  KEY,
  XP_STEPS,
  STAGES,
  DOMAINS,
  CATALOG,
  stageOf,
  drillOf,
  all,
  recordPractice,
  recordQuest,
  bindQuest,
  skillOfQuest,
  addCustom,
  removeCustom,
  logsOf,
}
