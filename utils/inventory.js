// 背包 = 真实人生物品台账（Personal Inventory Ledger）
// 方法论：
// 1. 只登记「我确实拥有、且找得到」的东西：位置 + 状态 + 估值，三项是台账的骨架。
// 2. 分类按生活场景（证件 / 数码 / 居家 / 衣物 / 工具 / 纪念），不按稀有度；
//    每个人分类只是检索维度，不制造收集压力。
// 3. 状态是生老病死：在用 / 闲置 / 待处理 / 已转出，让「断舍离」有明确的动作出口。
// 4. 所有条目由本人录入与维护，不由任务打卡派生；任务不掉落物品，人生不是开箱。
// 5. 统计口径：件数、在用数、待处理数、估值合计；估值仅作参考，不排名不比较。

const KEY = 'lqInventoryLedgerV1'
const LEGACY_KEY = 'lqInventoryV1'

const CATEGORIES = [
  { key: 'doc', name: '证件卡券', icon: '▤', desc: '身份证、护照、驾照、银行卡', color: '#4a7ee8', soft: '#eaf2ff' },
  { key: 'digital', name: '数码设备', icon: '▣', desc: '手机、电脑、相机、耳机', color: '#9a5ae0', soft: '#f3ebff' },
  { key: 'home', name: '居家物品', icon: '⌂', desc: '家具、家电、厨房用品', color: '#2e9e78', soft: '#e8f7f1' },
  { key: 'wear', name: '衣物配饰', icon: '♧', desc: '衣服、鞋包、手表、首饰', color: '#d98b12', soft: '#fff4dc' },
  { key: 'tool', name: '工具器材', icon: '⚒', desc: '运动、维修、办公工具', color: '#4a9ec8', soft: '#e8f5fc' },
  { key: 'memo', name: '纪念收藏', icon: '✦', desc: '有故事的东西，值得单独记一笔', color: '#e07b9a', soft: '#fff0f5' },
]

const STATUSES = [
  { key: 'using', name: '在用', color: '#2e9e78', soft: '#e8f7f1' },
  { key: 'idle', name: '闲置', color: '#8a85a5', soft: '#f2f1f6' },
  { key: 'todo', name: '待处理', color: '#d98b12', soft: '#fff4dc' },
  { key: 'gone', name: '已转出', color: '#b4aec6', soft: '#f6f5fa' },
]

// 录入时的常见物品提示，只是减轻打字负担，点选后仍是可编辑的真实条目。
const SUGGESTIONS = [
  { name: '身份证', cat: 'doc', icon: '▤' },
  { name: '护照', cat: 'doc', icon: '▤' },
  { name: '银行卡', cat: 'doc', icon: '▤' },
  { name: '手机', cat: 'digital', icon: '▣' },
  { name: '笔记本电脑', cat: 'digital', icon: '▣' },
  { name: '耳机', cat: 'digital', icon: '▣' },
  { name: '相机', cat: 'digital', icon: '▣' },
  { name: '钥匙', cat: 'home', icon: '⌂' },
  { name: '雨伞', cat: 'home', icon: '⌂' },
  { name: '常用药', cat: 'home', icon: '⌂' },
  { name: '运动鞋', cat: 'wear', icon: '♧' },
  { name: '通勤包', cat: 'wear', icon: '♧' },
  { name: '眼镜', cat: 'wear', icon: '♧' },
  { name: '充电线', cat: 'tool', icon: '⚒' },
  { name: '工具箱', cat: 'tool', icon: '⚒' },
  { name: '水杯', cat: 'home', icon: '⌂' },
]

function readStore() {
  try {
    if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function') {
      const v = wx.getStorageSync(KEY)
      if (v && typeof v === 'object' && Array.isArray(v.items)) return { items: v.items }
      // 兼容上一版自定义物品：只迁移本人录入的内容，游戏图鉴条目不带过来。
      const old = wx.getStorageSync(LEGACY_KEY)
      if (old && typeof old === 'object' && Array.isArray(old.customs) && old.customs.length) {
        const map = { loot: 'memo', gear: 'tool', material: 'home', keepsake: 'memo' }
        const items = old.customs.map((x) => ({
          id: x.id,
          name: x.name || '未命名',
          icon: x.icon || '✦',
          cat: map[x.cat] || 'memo',
          location: '',
          status: 'using',
          value: '',
          bought: '',
          note: x.desc || '',
          at: new Date().toISOString(),
        }))
        writeStore({ items })
        return { items }
      }
    }
  } catch (e) { /* 存储不可用时当作空台账 */ }
  return { items: [] }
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

function settle(item) {
  const cat = findMeta(CATEGORIES, item.cat, CATEGORIES[0])
  const status = findMeta(STATUSES, item.status, STATUSES[0])
  const value = Number(item.value)
  return Object.assign({}, item, {
    catName: cat.name,
    catColor: cat.color,
    catSoft: cat.soft,
    statusName: status.name,
    statusColor: status.color,
    statusSoft: status.soft,
    valueText: Number.isFinite(value) && value > 0 ? `¥${Math.round(value).toLocaleString('zh-CN')}` : '',
  })
}

function normalize(payload) {
  const p = payload || {}
  return {
    name: String(p.name || '').trim().slice(0, 30),
    icon: String(p.icon || '✦').slice(0, 2),
    cat: CATEGORIES.some((c) => c.key === p.cat) ? p.cat : 'home',
    location: String(p.location || '').trim().slice(0, 40),
    status: STATUSES.some((s) => s.key === p.status) ? p.status : 'using',
    value: String(p.value || '').trim().slice(0, 12),
    bought: String(p.bought || '').trim().slice(0, 10),
    note: String(p.note || '').trim().slice(0, 200),
  }
}

function all() {
  const store = readStore()
  const items = store.items.map(settle).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
  const categories = CATEGORIES.map((c) => Object.assign({}, c, {
    total: items.filter((x) => x.cat === c.key).length,
  }))
  const statuses = STATUSES.map((s) => Object.assign({}, s, {
    total: items.filter((x) => x.status === s.key).length,
  }))
  const valued = items.map((x) => Number(x.value) || 0).reduce((a, b) => a + b, 0)
  return {
    items,
    categories,
    statuses,
    suggestions: SUGGESTIONS.map((s) => Object.assign({}, s, {
      catName: findMeta(CATEGORIES, s.cat, CATEGORIES[0]).name,
    })),
    stats: {
      total: items.length,
      using: items.filter((x) => x.status === 'using').length,
      idle: items.filter((x) => x.status === 'idle').length,
      todo: items.filter((x) => x.status === 'todo').length,
      gone: items.filter((x) => x.status === 'gone').length,
      located: items.filter((x) => x.location).length,
      valued: valued > 0 ? `¥${Math.round(valued).toLocaleString('zh-CN')}` : '',
    },
  }
}

function add(payload) {
  const item = normalize(payload)
  if (!item.name) return { ok: false, reason: '请填写物品名称' }
  const store = readStore()
  const entry = Object.assign({ id: 'i' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36), at: new Date().toISOString() }, item)
  store.items.unshift(entry)
  writeStore(store)
  return { ok: true, item: settle(entry) }
}

function update(id, payload) {
  const store = readStore()
  const at = store.items.findIndex((x) => x.id === id)
  if (at < 0) return { ok: false, reason: '物品不存在' }
  const item = normalize(Object.assign({}, store.items[at], payload))
  if (!item.name) return { ok: false, reason: '请填写物品名称' }
  store.items[at] = Object.assign({}, store.items[at], item)
  writeStore(store)
  return { ok: true, item: settle(store.items[at]) }
}

function setStatus(id, status) {
  if (!STATUSES.some((s) => s.key === status)) return { ok: false, reason: '状态无效' }
  return update(id, { status })
}

function remove(id) {
  const store = readStore()
  const before = store.items.length
  store.items = store.items.filter((x) => x.id !== id)
  writeStore(store)
  return { ok: store.items.length < before }
}

function itemOf(id) {
  const hit = readStore().items.filter((x) => x.id === id)[0]
  return hit ? settle(hit) : null
}

module.exports = {
  KEY,
  CATEGORIES,
  STATUSES,
  SUGGESTIONS,
  all,
  add,
  update,
  setStatus,
  remove,
  itemOf,
}
