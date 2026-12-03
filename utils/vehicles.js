// 载具图鉴：6 大类目 · 106 个品牌，供「世界 · 载具」视图使用。
//
// 数据分三层：
//   1) utils/vehicle-data.js —— 品牌事实、参数、优势、卖点（本仓库整理）
//   2) 开源 logo 库 —— car-logos-dataset（MIT，logo 版权归品牌）/ simple-icons（CC0）
//   3) utils/vehicle-photos.js —— Wikimedia Commons 实体图索引（CC 授权，带作者与许可）
//
// 两个 logo 库都没收录的品牌 → 首字母标兜底；没有可用实拍图的品牌 → 不写图，
// 卡片降级成「类目色块 + logo」，不拿相似图或渲染图冒充真车。
//
// 个人主体小程序不能配业务域名，官网统一用「复制链接」交给系统浏览器。

const { ROWS } = require('./vehicle-data')
const { PHOTOS } = require('./vehicle-photos')

const CAR_CDN = 'https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@v2.8.0/logos/optimized/'
const CAR_CDN_FALLBACK = 'https://raw.githubusercontent.com/filippofilip95/car-logos-dataset/master/logos/optimized/'
const SI_CDN = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/'

const CATEGORIES = [
  {
    key: 'car', name: '汽车', icon: '🚗', tint: '#6f5ce8', soft: '#efecff',
    desc: '乘用车与豪华品牌',
    source: 'filippofilip95/car-logos-dataset',
    sourceUrl: 'https://github.com/filippofilip95/car-logos-dataset',
    license: 'MIT · logo 为各品牌商标',
  },
  {
    key: 'moto', name: '摩托车', icon: '🏍️', tint: '#e8793f', soft: '#fdeee6',
    desc: '街车 · 巡航 · 探险',
    source: 'simple-icons/simple-icons',
    sourceUrl: 'https://github.com/simple-icons/simple-icons',
    license: 'CC0 图标 · 商标归品牌',
  },
  {
    key: 'bike', name: '自行车', icon: '🚲', tint: '#2f9e8f', soft: '#e6f6f3',
    desc: '公路 · 山地 · 折叠',
    source: 'simple-icons/simple-icons',
    sourceUrl: 'https://github.com/simple-icons/simple-icons',
    license: 'CC0 图标 · 商标归品牌',
  },
  {
    key: 'air', name: '飞机', icon: '✈️', tint: '#5aa9e6', soft: '#e9f4fd',
    desc: '民航 · 公务机 · 支线',
    source: 'simple-icons/simple-icons',
    sourceUrl: 'https://github.com/simple-icons/simple-icons',
    license: 'CC0 图标 · 商标归品牌',
  },
  {
    key: 'rail', name: '火车 / 轨道', icon: '🚄', tint: '#7c6cf0', soft: '#f0edff',
    desc: '高铁 · 城轨 · 机车',
    source: 'simple-icons/simple-icons',
    sourceUrl: 'https://github.com/simple-icons/simple-icons',
    license: 'CC0 图标 · 商标归品牌',
  },
  {
    key: 'multi', name: '综合车辆', icon: '🚚', tint: '#f5a623', soft: '#fdf3e0',
    desc: '卡车 · 客车 · 工程机械',
    source: 'filippofilip95/car-logos-dataset + simple-icons',
    sourceUrl: 'https://github.com/filippofilip95/car-logos-dataset',
    license: 'MIT / CC0 · logo 为各品牌商标',
  },
]

// 识别用的别名：模型可能返回中文简称、英文常用名或旧称
const ALIAS = {
  'mercedes-benz': ['奔驰', 'benz', 'mercedes'],
  bmw: ['宝马'],
  'bmw-motorrad': ['宝马摩托', 'bmw motorrad'],
  audi: ['奥迪'],
  volkswagen: ['大众', 'vw'],
  'li-auto': ['理想', 'lixiang'],
  nio: ['蔚来'],
  byd: ['比亚迪'],
  xiaomi: ['小米', '小米汽车', 'su7'],
  geely: ['吉利'],
  zeekr: ['极氪'],
  xpeng: ['小鹏'],
  'honda-motor': ['本田', 'honda'],
  'suzuki-motor': ['铃木', 'suzuki'],
  harley: ['哈雷', 'harley davidson', 'harleydavidson'],
  'royal-enfield': ['皇家恩菲尔德', 'enfield'],
  triumph: ['凯旋', 'triumph motorcycles'],
  ktm: ['ktm'],
  cfmoto: ['春风', '春风动力'],
  qjmotor: ['钱江', 'qj'],
  haojue: ['豪爵', 'suzuki china'],
  zero: ['零式', 'zero motorcycles'],
  giant: ['捷安特', 'giant bicycles'],
  trek: ['崔克', 'trek bicycles'],
  specialized: ['闪电', 'specialized bicycle'],
  colnago: ['梅花', 'colnago'],
  shimano: ['禧玛诺'],
  cervelo: ['塞尔维洛', 'cervélo'],
  decathlon: ['迪卡侬'],
  comac: ['中国商飞', '商飞', 'c919'],
  embraer: ['巴航工业', 'embraer'],
  dassault: ['达索'],
  crrc: ['中国中车', '中车', 'crrc'],
  'siemens-mobility': ['西门子', 'siemens'],
  'hitachi-rail': ['日立', 'hitachi'],
  'kawasaki-heavy': ['川崎重工', 'kawasaki heavy'],
  'hyundai-rotem': ['现代罗特姆', 'rotem'],
  alstom: ['阿尔斯通'],
  'volvo-trucks': ['沃尔沃卡车', 'volvo trucks', 'volvo'],
  'john-deere': ['约翰迪尔', 'deere'],
  sany: ['三一', '三一重工'],
  xcmg: ['徐工'],
  man: ['曼恩', 'man truck'],
  iveco: ['依维柯'],
  caterpillar: ['卡特彼勒', 'cat'],
  komatsu: ['小松'],
  jcb: ['jcb'],
  sitrak: ['汕德卡'],
  yutong: ['宇通'],
  foton: ['福田', '欧曼'],
  scania: ['斯堪尼亚'],
  'daimler-truck': ['戴姆勒卡车', 'actros', '奔驰重卡'],
  daf: ['达夫'],
  hino: ['日野'],
  liebherr: ['利勃海尔'],
  gulfstream: ['湾流'],
  cessna: ['塞斯纳'],
  pilatus: ['皮拉图斯'],
  bombardier: ['庞巴迪'],
  airbus: ['空客', '空中客车'],
  boeing: ['波音'],
  lockheed: ['洛马', 'f-35'],
  antonov: ['安东诺夫'],
  saab: ['萨博', 'gripen', '鹰狮'],
  'mitsubishi-heavy': ['三菱重工', 'mhi', 'h3'],
  pesa: ['佩萨'],
  wabtec: ['西屋制动', 'ge 机车'],
  talgo: ['塔尔高'],
  stadler: ['施泰德', 'kiss'],
  caf: ['卡夫'],
}

const BRANDS = ROWS.map((r) => ({
  cat: r[0], slug: r[1], name: r[2], nameEn: r[3], country: r[4], founded: r[5],
  intro: r[6], site: r[7], logoSpec: r[8],
  perf: r[9], edgesRaw: r[10], sell: r[11], modelsRaw: r[12],
  aliases: ALIAS[r[1]] || [],
}))

const CAT_MAP = {}
CATEGORIES.forEach((c) => { CAT_MAP[c.key] = c })

// ===== logo：给出多级候选，页面加载失败时依次降级，最后落到首字母标 =====
function logoSpecOf(spec) {
  const raw = String(spec || '')
  const idx = raw.indexOf(':')
  if (idx < 0) return null
  return { kind: raw.slice(0, idx), slug: raw.slice(idx + 1) }
}

function logoUrls(spec) {
  const s = logoSpecOf(spec)
  if (!s || !s.slug) return []
  if (s.kind === 'car') {
    return [CAR_CDN + s.slug + '.png', CAR_CDN_FALLBACK + s.slug + '.png']
  }
  if (s.kind === 'si') return [SI_CDN + s.slug + '.svg']
  return []
}

// 字标：多词品牌取两个词首字母（Rolls-Royce → RR），单词品牌取首字母（Toyota → T）。
// 没有开源 logo 时的诚实兜底，不冒充真 logo。
function monogramOf(brand) {
  const en = String(brand.nameEn || '').replace(/[^A-Za-z\s-]/g, ' ').trim()
  const words = en.split(/[\s-]+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  if (words.length === 1) return words[0][0].toUpperCase()
  return String(brand.name || '').slice(0, 1)
}

function splitList(raw, sep) {
  return String(raw || '').split(sep).map((s) => s.trim()).filter(Boolean)
}

// 实体图候选：代理优先（部分网络直连 wikimedia 不稳），原图兜底
function photoOf(slug) {
  const p = PHOTOS[slug]
  if (!p || !p.u) return null
  const urls = []
  if (p.p) urls.push(p.p)
  if (p.u) urls.push(p.u)
  return {
    urls: urls,
    photo: urls[0] || '',
    credit: p.c || '',
    license: p.l || '',
    file: p.s || '',
  }
}

// 品牌 → 视图卡片
function decorate(brand) {
  if (!brand) return null
  const cat = CAT_MAP[brand.cat] || { tint: '#6f5ce8', soft: '#efecff', name: '', icon: '' }
  const urls = logoUrls(brand.logoSpec)
  const photo = photoOf(brand.slug)
  return Object.assign({}, brand, {
    id: brand.slug,
    catName: cat.name,
    catIcon: cat.icon,
    tint: cat.tint,
    soft: cat.soft,
    logoUrls: urls,
    logo: urls[0] || '',
    mono: monogramOf(brand),
    foundedText: brand.founded ? brand.founded + ' 年' : '',
    perf: brand.perf || '',
    edges: splitList(brand.edgesRaw, ';'),
    models: splitList(brand.modelsRaw, '/'),
    sell: brand.sell || '',
    photo: photo ? photo.photo : '',
    photoUrls: photo ? photo.urls : [],
    photoCredit: photo ? photo.credit : '',
    photoLicense: photo ? photo.license : '',
    photoFile: photo ? photo.file : '',
    hasPhoto: !!(photo && photo.photo),
  })
}

function categories() {
  return CATEGORIES.map((c) => Object.assign({}, c, {
    count: BRANDS.filter((b) => b.cat === c.key).length,
  }))
}

function all() {
  return BRANDS.map(decorate)
}

function brandsOf(cat) {
  return BRANDS.filter((b) => !cat || b.cat === cat).map(decorate)
}

function bySlug(slug) {
  return decorate(BRANDS.find((b) => b.slug === slug) || null)
}

function countOf(cat) {
  return BRANDS.filter((b) => !cat || b.cat === cat).length
}

// ===== 每日推荐：按「日期 + 类目」定种子，同一天刷新结果不变，跨天自动换 =====
function hashOf(str) {
  let h = 2166136261
  const s = String(str)
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) % 4294967296
  }
  return Math.abs(h >>> 0)
}

function seededShuffle(list, seed) {
  const arr = list.slice()
  let state = seed || 1
  for (let i = arr.length - 1; i > 0; i--) {
    state = (state * 1103515245 + 12345) % 2147483648
    const j = state % (i + 1)
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t
  }
  return arr
}

function todayKey(d) {
  const t = d || new Date()
  const m = String(t.getMonth() + 1).padStart(2, '0')
  const day = String(t.getDate()).padStart(2, '0')
  return t.getFullYear() + '-' + m + '-' + day
}

// 每日 5 个：不足 5 个时按实际数量返回，不重复
function daily(cat, dateStr, n) {
  const size = Math.max(1, Number(n) || 5)
  const pool = BRANDS.filter((b) => !cat || b.cat === cat)
  if (!pool.length) return []
  const key = (dateStr || todayKey()) + '|' + (cat || 'all')
  const picked = seededShuffle(pool, hashOf(key)).slice(0, Math.min(size, pool.length))
  return picked.map(decorate)
}

function search(keyword) {
  const kw = String(keyword || '').trim().toLowerCase()
  if (!kw) return []
  return BRANDS.filter((b) => {
    const hay = [b.name, b.nameEn, b.slug, b.country, b.modelsRaw].concat(b.aliases).join(' ').toLowerCase()
    return hay.indexOf(kw) >= 0
  }).map(decorate)
}

// 识别结果 → 本地品牌（slug 精确匹配优先，其次中英文名与别名包含匹配）
function matchGuess(guess) {
  if (!guess) return null
  const g = typeof guess === 'string' ? { slug: guess, brand: guess } : guess
  const slug = String(g.slug || g.id || '').trim().toLowerCase()
  if (slug) {
    const hit = BRANDS.find((b) => b.slug === slug)
    if (hit) return decorate(hit)
  }
  const words = [g.brand, g.name, g.brandEn, g.title].filter(Boolean).map((x) => String(x).toLowerCase().trim())
  if (!words.length) return null
  for (const w of words) {
    const hit = BRANDS.find((b) => {
      if (b.name.toLowerCase() === w || b.nameEn.toLowerCase() === w) return true
      return b.aliases.some((a) => a.toLowerCase() === w || w.indexOf(a.toLowerCase()) >= 0)
    })
    if (hit) return decorate(hit)
  }
  return null
}

// 给识别模型的白名单：(slug) 中文名 / 英文名，帮助它只在已知品牌里选
function recognitionCatalog() {
  return CATEGORIES.map((c) => ({
    key: c.key,
    name: c.name,
    brands: BRANDS.filter((b) => b.cat === c.key).map((b) => b.slug + '(' + b.name + '/' + b.nameEn + ')'),
  }))
}

module.exports = {
  CATEGORIES,
  categories,
  all,
  brandsOf,
  bySlug,
  countOf,
  daily,
  search,
  matchGuess,
  recognitionCatalog,
  decorate,
  logoUrls,
  monogramOf,
  todayKey,
  hashOf,
  photoOf,
}
