// 背包 = RPG 物品分类学 × PARA × 图鉴收集心理
// 设计方法论（写在这里，方便以后迭代时不跑偏）：
// 1. 分类：借用 RPG 背包的「战利品 / 装备 / 材料 / 纪念」四类，分别映射 PARA 的
//    Project（正在推进的成果）、Area（长期身份与工具）、Resource（可复用资产）、Archive（高光存档）。
//    这样背包不是「又一个收藏夹」，而是把人生任务系统的产出按用途归位。
// 2. 稀有度：五阶按「解锁条件的稀缺度」预设，不按 XP 线性推导——否则刷时长就把传说贬值。
// 3. 图鉴：未获得的物品显示名字与解锁条件（不藏信息、降低路径损耗），图标置灰作剪影；
//    利用蔡格尼克效应（未完成的事更被记住）驱动收集，而不用惩罚或倒计时施压。
// 4. 装备槽：3 个。装备后产生一条「被动」文案，把一次性的收集转成每天看得见的提醒。
// 5. 数据：解锁状态一律从现有任务 / 打卡 / 徽章 / 其他模块的本地数据派生，不新增云端表列。

const KEY = 'lqInventoryV1'
const EQUIP_LIMIT = 3

const CATEGORIES = [
  { key: 'loot', name: '战利品', icon: '⚔', desc: '任务与打卡掉落的成果', para: 'PROJECT · 正在推进' },
  { key: 'gear', name: '装备', icon: '◈', desc: '身份与工具，装备后提供被动', para: 'AREA · 长期身份' },
  { key: 'material', name: '材料', icon: '✥', desc: '可复用的知识、作品与时间', para: 'RESOURCE · 可用资产' },
  { key: 'keepsake', name: '纪念', icon: '✦', desc: '已经写进履历的高光时刻', para: 'ARCHIVE · 人生存档' },
]

const RARITY = [
  { key: 'common', name: '凡品', color: '#8f8aa6', soft: '#f2f1f6' },
  { key: 'fine', name: '精良', color: '#2e9e78', soft: '#e8f7f1' },
  { key: 'rare', name: '稀有', color: '#4a7ee8', soft: '#eaf2ff' },
  { key: 'epic', name: '史诗', color: '#9a5ae0', soft: '#f3ebff' },
  { key: 'legend', name: '传说', color: '#d98b12', soft: '#fff4dc' },
]

// 图鉴 24 件。check(ctx) 全部为派生判定，前端不手填「已获得」。
// pas = 装备后的被动提示，用来把收藏转化为日常可见的反馈。
const CATALOG = [
  // ---------- 战利品：任务与打卡的直接产出 ----------
  { id: 'l01', name: '启程之火', icon: '✦', cat: 'loot', rarity: 'common',
    desc: '第一件事做完时，火就点着了。后面所有的章节都从这簇小火开始。',
    how: '完成第一个任务', pas: '开始比完美更重要',
    check: (c) => c.done >= 1 },
  { id: 'l02', name: '坚持碎片', icon: '▪', cat: 'loot', rarity: 'common',
    desc: '七次打卡拼成的一块碎片。习惯不是靠意志，是靠可累积的证据。',
    how: '累计打卡 7 次', pas: '看到碎片，就想起连续的那几天',
    check: (c) => c.checkins >= 7 },
  { id: 'l03', name: '百炼钢', icon: '⛏', cat: 'loot', rarity: 'rare',
    desc: '三十次重复之后，做事的方式开始长进身体里。',
    how: '累计打卡 30 次', pas: '重复不是消耗，是复利',
    check: (c) => c.checkins >= 30 },
  { id: 'l04', name: '主线徽记', icon: '⚔', cat: 'loot', rarity: 'rare',
    desc: '主线没有捷径。三枚徽记代表你已经能独立推进一件事。',
    how: '完成 3 个主线任务', pas: '遇到难关卡时，先看已通关的证据',
    check: (c) => c.doneMain >= 3 },
  { id: 'l05', name: '支线星尘', icon: '✧', cat: 'loot', rarity: 'fine',
    desc: '那些「不是必须」的事，往往决定了生活的质感。',
    how: '完成 5 个支线任务', pas: '给生活留一点非必要的余地',
    check: (c) => c.doneSide >= 5 },
  { id: 'l06', name: '传说之冠', icon: '♛', cat: 'loot', rarity: 'legend',
    desc: '等级不是终点，是你把长期主义兑现之后留下的刻度。',
    how: '达到 Lv.10', pas: '满级之后，关卡由你自己定义',
    check: (c) => c.level >= 10 },

  // ---------- 装备：长期身份与工具 ----------
  { id: 'g01', name: '时间罗盘', icon: '◷', cat: 'gear', rarity: 'fine',
    desc: '知道起点在哪，才知道这一程走了多远。',
    how: '在「我的」里设置生日', pas: '每天多一次回望起点的机会',
    check: (c) => !!c.birthday },
  { id: 'g02', name: '专注头灯', icon: '◉', cat: 'gear', rarity: 'rare',
    desc: '连续七天没有熄灯。它照亮的不是路，是你不肯放弃的那件事。',
    how: '连续打卡 7 天', pas: '连击快断时会想起这盏灯',
    check: (c) => c.streakBest >= 7 },
  { id: 'g03', name: '行动腰包', icon: '▣', cat: 'gear', rarity: 'fine',
    desc: '任务多到装不下，说明你已经在认真规划人生了。',
    how: '创建 10 个任务', pas: '任务再多也有地方放',
    check: (c) => c.questsTotal >= 10 },
  { id: 'g04', name: '反思手记', icon: '✎', cat: 'gear', rarity: 'rare',
    desc: '随手记下的那一句，半年后往往是线索。',
    how: '写下第一条随笔', pas: '想到就能记，不必等整块时间',
    check: (c) => c.notes >= 1 },
  { id: 'g05', name: '阅读眼镜', icon: '◫', cat: 'gear', rarity: 'fine',
    desc: '书架上有书，等于给未来的自己留了入口。',
    how: '书架加入第一本书', pas: '碎片时间自动变成书页',
    check: (c) => c.books >= 1 },
  { id: 'g06', name: '探索靴', icon: '⇢', cat: 'gear', rarity: 'epic',
    desc: '走过的地方会留下坐标，人生地图因此不再空白。',
    how: '记录第一个足迹', pas: '每个去过的地方都有坐标',
    check: (c) => c.footprints >= 1 },

  // ---------- 材料：可复用的资产 ----------
  { id: 'm01', name: '知识结晶', icon: '◈', cat: 'material', rarity: 'fine',
    desc: '读完一篇指南，知识从别人的仓库搬进了你的。',
    how: '读完第一篇指南', pas: '读过的卡片随时能翻回',
    check: (c) => c.readCards >= 1 },
  { id: 'm02', name: '技能火种', icon: '❖', cat: 'material', rarity: 'rare',
    desc: '把一件事命名为「技能」，它就开始可以被练习和积累。',
    how: '让第一个技能产生经验', pas: '每次打卡都在给火种添柴',
    check: (c) => c.skills >= 1 },
  { id: 'm03', name: '墨水瓶', icon: '✒', cat: 'material', rarity: 'common',
    desc: '十条随笔，是你和自己的十次对话。',
    how: '写下 10 条随笔', pas: '素材够多，随机漫步才走得出新路',
    check: (c) => c.notes >= 10 },
  { id: 'm04', name: '地图残片', icon: '⌖', cat: 'material', rarity: 'fine',
    desc: '五处足迹，拼出一张只属于你的小地图。',
    how: '记录 5 个足迹', pas: '世界模块的地图不再只有默认色',
    check: (c) => c.footprints >= 5 },
  { id: 'm05', name: '书页书签', icon: '❧', cat: 'material', rarity: 'common',
    desc: '书架成型之后，选书本身就是一种自我描述。',
    how: '书架加入 5 本书', pas: '不知道读什么时，就从自己的书架挑',
    check: (c) => c.books >= 5 },
  { id: 'm06', name: '时长沙漏', icon: '⧖', cat: 'material', rarity: 'epic',
    desc: '使用七天，说明它已经从「试试看」变成日常。',
    how: '累计使用 7 天', pas: '看板里的柱子，是时间给的答案',
    check: (c) => c.usageDays >= 7 },

  // ---------- 纪念：达成过的成就存档 ----------
  { id: 'k01', name: '初出茅庐徽章', icon: '✦', cat: 'keepsake', rarity: 'common',
    desc: '所有传说都有同一行开头。',
    how: '成就「初出茅庐」', pas: '别忘了第一件事是什么',
    check: (c) => c.badgeIds.indexOf('first') >= 0 },
  { id: 'k02', name: '时间旅人徽章', icon: '◷', cat: 'keepsake', rarity: 'common',
    desc: '把生日写进系统，人生才有了一条可以回看的时间轴。',
    how: '成就「时间旅人」', pas: '时间轴已经就绪',
    check: (c) => c.badgeIds.indexOf('time') >= 0 },
  { id: 'k03', name: '持之以恒徽章', icon: '♨', cat: 'keepsake', rarity: 'rare',
    desc: '七天连击的凭证。断续是常态，接上才算本事。',
    how: '成就「持之以恒」', pas: '断了也能接上',
    check: (c) => c.badgeIds.indexOf('streak7') >= 0 },
  { id: 'k04', name: '百炼成钢徽章', icon: '⚒', cat: 'keepsake', rarity: 'epic',
    desc: '三十次打卡，足以把一件事从「要做」变成「在做」。',
    how: '成就「百炼成钢」', pas: '积累看得见',
    check: (c) => c.badgeIds.indexOf('checkin30') >= 0 },
  { id: 'k05', name: '主线先锋徽章', icon: '⚔', cat: 'keepsake', rarity: 'epic',
    desc: '三枚主线徽记换来的一枚总章。',
    how: '成就「主线先锋」', pas: '主线推进器已点亮',
    check: (c) => c.badgeIds.indexOf('main3') >= 0 },
  { id: 'k06', name: '满级传说徽章', icon: '♛', cat: 'keepsake', rarity: 'legend',
    desc: '到这一级，称号已经不再重要，重要的是你走过的路。',
    how: '成就「满级传说」', pas: '传说只是副产品',
    check: (c) => c.badgeIds.indexOf('lv10') >= 0 },
]

function readStore() {
  try {
    if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function') {
      const v = wx.getStorageSync(KEY)
      if (v && typeof v === 'object') {
        return {
          customs: Array.isArray(v.customs) ? v.customs : [],
          equipped: Array.isArray(v.equipped) ? v.equipped.slice(0, EQUIP_LIMIT) : [],
        }
      }
    }
  } catch (e) { /* storage 不可用时当作空背包 */ }
  return { customs: [], equipped: [] }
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

function localCount(key) {
  try {
    if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function') {
      const v = wx.getStorageSync(key)
      if (Array.isArray(v)) return v.length
      if (v && typeof v === 'object') return Object.keys(v).length
    }
  } catch (e) { /* 忽略 */ }
  return 0
}

// 把外部传入的云端数据与各模块本地数据合成判定上下文。
function buildContext(input) {
  const src = input || {}
  const quests = Array.isArray(src.quests) ? src.quests : []
  const checkins = Array.isArray(src.checkins) ? src.checkins : []
  const done = quests.filter((q) => q && q.status === 'done')
  const badges = src.badges || {}
  const badgeIds = Array.isArray(badges.list)
    ? badges.list.filter((b) => b && b.unlocked).map((b) => b.id)
    : []
  return {
    done: done.length,
    doneMain: done.filter((q) => q.quest_type === 'main').length,
    doneSide: done.filter((q) => q.quest_type === 'side').length,
    questsTotal: quests.length,
    checkins: checkins.length,
    streakBest: (src.streak && src.streak.best) || 0,
    level: (src.level && src.level.level) || Number(src.level) || 1,
    birthday: !!(src.profile && src.profile.birthday),
    badgeIds,
    notes: localCount('flomoNotes'),
    books: localCount('lifeBookshelf@1'),
    readCards: localCount('lifeReadCards'),
    usageDays: localCount('lifeUsageDays'),
    footprints: Array.isArray(src.footprints) ? src.footprints.length : 0,
    skills: (src.skillActive && Number(src.skillActive)) || 0,
  }
}

// 图鉴 + 自建物品 → 统一卡片。owned 一律由 check 派生，自建物品恒为已拥有。
function all(input) {
  const ctx = buildContext(input)
  const store = readStore()
  const equipped = store.equipped.filter((id) => {
    return CATALOG.some((x) => x.id === id && x.check(ctx)) || store.customs.some((x) => x.id === id)
  })
  const catalogItems = CATALOG.map((item) => {
    const owned = !!item.check(ctx)
    const r = RARITY.filter((x) => x.key === item.rarity)[0] || RARITY[0]
    return Object.assign({}, item, {
      owned,
      equipped: equipped.indexOf(item.id) >= 0,
      custom: false,
      rarityName: r.name,
      rarityColor: r.color,
      raritySoft: r.soft,
      categoryName: (CATEGORIES.filter((c) => c.key === item.cat)[0] || {}).name || '',
    })
  })
  const customItems = store.customs.map((item) => {
    const r = RARITY.filter((x) => x.key === item.rarity)[0] || RARITY[0]
    return Object.assign({}, item, {
      owned: true,
      equipped: equipped.indexOf(item.id) >= 0,
      custom: true,
      desc: item.desc || '你自己放进行囊的东西。',
      how: '手动收藏',
      pas: item.pas || '放在背包里，想起来就看一眼',
      rarityName: r.name,
      rarityColor: r.color,
      raritySoft: r.soft,
      categoryName: (CATEGORIES.filter((c) => c.key === item.cat)[0] || {}).name || '',
    })
  })
  const items = catalogItems.concat(customItems)
  const byCat = {}
  const categories = CATEGORIES.map((c) => {
    const rows = items.filter((x) => x.cat === c.key)
    byCat[c.key] = { total: rows.length, owned: rows.filter((x) => x.owned).length }
    // 预合并计数，WXML 直接用 item.owned/item.total，不做 byCat[item.key] 动态下标
    return Object.assign({}, c, byCat[c.key])
  })
  const ownedCount = items.filter((x) => x.owned).length
  return {
    items,
    equipped,
    byCat,
    categories,
    rarity: RARITY,
    stats: {
      owned: ownedCount,
      locked: items.length - ownedCount,
      total: items.length,
      percent: items.length ? Math.round((ownedCount / items.length) * 100) : 0,
      equipSlots: EQUIP_LIMIT,
      equipUsed: equipped.length,
    },
  }
}

function findEntry(id) {
  const store = readStore()
  return CATALOG.filter((x) => x.id === id)[0] || store.customs.filter((x) => x.id === id)[0] || null
}

// 装备/卸下：只能装备已拥有的物品，最多 3 个；重复点击即卸下。
function toggleEquip(id, input) {
  const ctx = buildContext(input)
  const store = readStore()
  const entry = findEntry(id)
  if (!entry) return { ok: false, reason: '物品不存在', equipped: store.equipped }
  const owned = store.customs.some((x) => x.id === id) || !!(entry.check && entry.check(ctx))
  if (!owned) return { ok: false, reason: '还没解锁这件物品', equipped: store.equipped }
  const at = store.equipped.indexOf(id)
  if (at >= 0) store.equipped.splice(at, 1)
  else {
    if (store.equipped.length >= EQUIP_LIMIT) return { ok: false, reason: `最多装备 ${EQUIP_LIMIT} 件`, equipped: store.equipped }
    store.equipped.push(id)
  }
  writeStore(store)
  return { ok: true, equipped: store.equipped, equippedNow: at < 0 }
}

function addCustom(payload) {
  const name = String((payload && payload.name) || '').trim()
  if (!name) return { ok: false, reason: '请填写物品名称' }
  const store = readStore()
  const cat = CATEGORIES.some((c) => c.key === payload.cat) ? payload.cat : 'material'
  const rarity = RARITY.some((r) => r.key === payload.rarity) ? payload.rarity : 'common'
  const item = {
    id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
    name: name.slice(0, 24),
    icon: String((payload && payload.icon) || '✦').slice(0, 2),
    cat,
    rarity,
    desc: String((payload && payload.desc) || '').trim().slice(0, 140),
    pas: String((payload && payload.pas) || '').trim().slice(0, 60),
  }
  store.customs.unshift(item)
  writeStore(store)
  return { ok: true, item }
}

function removeCustom(id) {
  const store = readStore()
  const before = store.customs.length
  store.customs = store.customs.filter((x) => x.id !== id)
  store.equipped = store.equipped.filter((x) => x !== id)
  writeStore(store)
  return { ok: store.customs.length < before }
}

function equippedList(input) {
  const data = all(input)
  return data.equipped.map((id) => data.items.filter((x) => x.id === id)[0]).filter(Boolean)
}

module.exports = {
  KEY,
  EQUIP_LIMIT,
  CATEGORIES,
  RARITY,
  CATALOG,
  buildContext,
  all,
  toggleEquip,
  addCustom,
  removeCustom,
  equippedList,
}
