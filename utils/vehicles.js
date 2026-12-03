// 载具图鉴：6 大类目 × 品牌卡，供「世界 · 载具」视图使用。
//
// 数据与 logo 全部来自开源项目（不伪造 logo）：
//   1) 汽车 / 商用车 logo → github.com/filippofilip95/car-logos-dataset（MIT 代码与元数据，
//      logo 版权归各品牌），经 jsDelivr 分发，pin 到 v2.8.0 保证链接不变。
//   2) 摩托车 / 飞机 / 轨道 / 工程机械 logo → github.com/simple-icons/simple-icons（CC0 图标），
//      同样经 jsDelivr 分发。
//   3) 两个开源库都没收录的品牌 → 首字母标兜底（按类目色生成），不拿相似图冒充。
//
// 品牌介绍与官网由本项目整理，只用于「识别 + 了解」；小程序是个人主体，不能配置业务域名，
// 所以官网以「复制链接 / 长按识别」的方式交给系统浏览器打开，不用 web-view。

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

// 每行：[类目, slug, 中文名, 英文名, 国别, 成立年, 介绍, 官网, logo来源]
// logo 来源：'car:<slug>' 走汽车数据集；'si:<slug>' 走 simple-icons；'' 表示两库都没有，用首字母标
const ROWS = [
  // ===== 汽车 =====
  ['car', 'toyota', '丰田', 'Toyota', '日本', 1937, '全球销量领先的汽车集团，精益生产与混动技术是它的两张名片，卡罗拉是史上最畅销车型。', 'https://global.toyota', 'car:toyota'],
  ['car', 'volkswagen', '大众', 'Volkswagen', '德国', 1937, '德国国民车代表，高尔夫定义了紧凑两厢车；集团旗下还有奥迪、保时捷、兰博基尼。', 'https://www.volkswagen.com', 'car:volkswagen'],
  ['car', 'bmw', '宝马', 'BMW', '德国', 1916, '以「终极驾驶机器」为口号的后驱豪华品牌，直列六缸与 M 性能车是招牌。', 'https://www.bmw.com', 'car:bmw'],
  ['car', 'mercedes-benz', '梅赛德斯-奔驰', 'Mercedes-Benz', '德国', 1926, '汽车的发明者，S 级长期定义豪华轿车标准，AMG 负责性能分支。', 'https://www.mercedes-benz.com', 'car:mercedes-benz'],
  ['car', 'audi', '奥迪', 'Audi', '德国', 1909, '四环标志源自四家车厂合并，quattro 四驱与灯组设计是它的标签。', 'https://www.audi.com', 'car:audi'],
  ['car', 'porsche', '保时捷', 'Porsche', '德国', 1931, '911 的后置水平对置六缸布局坚持了六十年，是跑车工程学的标杆。', 'https://www.porsche.com', 'car:porsche'],
  ['car', 'ferrari', '法拉利', 'Ferrari', '意大利', 1939, 'F1 历史上最成功的车队，把赛道技术下放到公路跑车，红色来自它的国家色。', 'https://www.ferrari.com', 'car:ferrari'],
  ['car', 'tesla', '特斯拉', 'Tesla', '美国', 2003, '用软件定义汽车，把 OTA 升级、超充网络和一体化压铸带进主流。', 'https://www.tesla.com', 'car:tesla'],
  ['car', 'byd', '比亚迪', 'BYD', '中国', 1995, '从电池起家，DM-i 混动与刀片电池推动它成为全球新能源销量冠军。', 'https://www.byd.com', 'car:byd'],
  ['car', 'nio', '蔚来', 'NIO', '中国', 2014, '以换电体系和用户社区著称，EP9 曾刷新纽北电动车纪录。', 'https://www.nio.com', 'car:nio'],
  ['car', 'li-auto', '理想', 'Li Auto', '中国', 2015, '用增程式解决里程焦虑，把「冰箱彩电大沙发」做成家庭车的卖点。', 'https://www.lixiang.com', 'car:li-auto'],
  ['car', 'xiaomi', '小米汽车', 'Xiaomi', '中国', 2021, 'SU7 用消费电子的思路造车，主打生态互联与账面性能。', 'https://www.xiaomiev.com', 'car:xiaomi'],
  ['car', 'geely', '吉利', 'Geely', '中国', 1986, '从摩托车与冰箱配件起家，收购沃尔沃后建立起多品牌矩阵。', 'https://www.geely.com', 'car:geely'],

  // ===== 摩托车 =====
  ['moto', 'honda-motor', '本田摩托', 'Honda', '日本', 1948, '全球最大的摩托车制造商，幼兽 Cub 系列累计产量超过一亿台。', 'https://global.honda', 'si:honda'],
  ['moto', 'yamaha', '雅马哈', 'Yamaha', '日本', 1955, '从乐器起家，YZF-R1 的十字曲轴是日系四缸的技术名片。', 'https://www.yamaha-motor.com', ''],
  ['moto', 'kawasaki', '川崎', 'Kawasaki', '日本', 1954, 'Ninja 与 Z 系列以暴力加速闻名，H2 的机械增压是量产车里的异类。', 'https://www.kawasaki-motors.com', ''],
  ['moto', 'suzuki-motor', '铃木摩托', 'Suzuki', '日本', 1909, '隼 Hayabusa 曾是最快量产摩托，小排量与越野车同样强势。', 'https://www.globalsuzuki.com', 'si:suzuki'],
  ['moto', 'ducati', '杜卡迪', 'Ducati', '意大利', 1926, 'L 型双缸与 Desmo 气门是它的机械信仰，Panigale 是跑车旗舰。', 'https://www.ducati.com', 'si:ducati'],
  ['moto', 'harley', '哈雷戴维森', 'Harley-Davidson', '美国', 1903, 'V 型双缸的怠速马蹄声是一种文化符号，代表美式巡航。', 'https://www.harley-davidson.com', ''],
  ['moto', 'bmw-motorrad', '宝马摩托', 'BMW Motorrad', '德国', 1923, 'GS 系列开创了探险旅行车品类，拳击手发动机辨识度极高。', 'https://www.bmw-motorrad.com', 'car:bmw'],
  ['moto', 'ktm', 'KTM', 'KTM', '奥地利', 1934, '橙色车身，达喀尔拉力赛的常胜军，Duke 系列主打轻量化。', 'https://www.ktm.com', 'si:ktm'],
  ['moto', 'triumph', '凯旋', 'Triumph', '英国', 1902, '英伦三缸代表，Bonneville 把六十年代造型复刻成现代经典。', 'https://www.triumphmotorcycles.com', ''],
  ['moto', 'royal-enfield', '皇家恩菲尔德', 'Royal Enfield', '印度', 1901, '仍在生产的最古老摩托品牌，Bullet 的单缸长行程声浪是活化石。', 'https://www.royalenfield.com', ''],
  ['moto', 'vespa', '伟士牌', 'Vespa', '意大利', 1946, '承载式车身加踏板设计，把摩托车变成了日常时装。', 'https://www.vespa.com', 'si:vespa'],
  ['moto', 'cfmoto', '春风动力', 'CFMOTO', '中国', 1989, '与 KTM 合资后技术反哺，450SR 等车型打开海外市场。', 'https://www.cfmoto.com', ''],

  // ===== 自行车 =====
  ['bike', 'trek', '崔克', 'Trek', '美国', 1976, 'OCLV 碳纤维与 IsoSpeed 减震技术，长期赞助环法车队。', 'https://www.trekbikes.com', ''],
  ['bike', 'giant', '捷安特', 'Giant', '中国台湾', 1972, '全球最大的自行车制造商之一，TCR 是压缩车架的经典。', 'https://www.giant-bicycles.com', ''],
  ['bike', 'specialized', '闪电', 'Specialized', '美国', 1974, '以「Innovate or Die」为信条，Tarmac 与 Epic 是竞赛主力。', 'https://www.specialized.com', ''],
  ['bike', 'bianchi', '比安奇', 'Bianchi', '意大利', 1885, '标志性的 Celeste 青绿色，从 1949 年环法开始就与冠军绑定。', 'https://www.bianchi.com', ''],
  ['bike', 'pinarello', '皮纳瑞罗', 'Pinarello', '意大利', 1952, 'Dogma 系列助天空车队多次拿下环法，非对称车架是识别特征。', 'https://www.pinarello.com', ''],
  ['bike', 'colnago', '梅花', 'Colnago', '意大利', 1954, '梅花标与 C 形后叉，钢架时代的手工标杆，如今仍有 V4Rs 征战环法。', 'https://www.colnago.com', ''],
  ['bike', 'brompton', '小布', 'Brompton', '英国', 1975, '三折结构十几秒收进包，是城市通勤折叠车的标准答案。', 'https://www.brompton.com', ''],
  ['bike', 'canyon', '蚕茧', 'Canyon', '德国', 2002, '直销模式跳过经销商，气动与几何设计在计时赛表现突出。', 'https://www.canyon.com', ''],
  ['bike', 'merida', '美利达', 'Merida', '中国台湾', 1972, '长期为 Specialized 代工，山地车与公路车产品线完整。', 'https://www.merida-bikes.com', ''],
  ['bike', 'shimano', '禧玛诺', 'Shimano', '日本', 1921, '套件市场份额第一，Dura-Ace 与 Di2 电子变速定义公路车配置。', 'https://bike.shimano.com', ''],
  ['bike', 'xds', '喜德盛', 'XDS', '中国', 1995, '国内销量领先的自主品牌，碳纤维车架自研自产。', 'https://www.xdsbike.com', ''],
  ['bike', 'look', '洛克', 'LOOK', '法国', 1951, '1985 年发明自锁踏板，695 系列是一体式车架的代表。', 'https://www.lookcycle.com', ''],

  // ===== 飞机 =====
  ['air', 'boeing', '波音', 'Boeing', '美国', 1916, '737 是民航史上产量最大的客机，787 首次大规模使用复合材料。', 'https://www.boeing.com', 'si:boeing'],
  ['air', 'airbus', '空中客车', 'Airbus', '欧洲', 1970, 'A320 把电传操纵带入单通道市场，A350 主打远程高效。', 'https://www.airbus.com', 'si:airbus'],
  ['air', 'embraer', '巴航工业', 'Embraer', '巴西', 1969, 'E-Jet 支线客机占据全球支线市场的主力位置。', 'https://embraer.com', ''],
  ['air', 'bombardier', '庞巴迪', 'Bombardier', '加拿大', 1942, '公务机领域的挑战者与环球系列，客舱压力高度做到业界最低。', 'https://bombardier.com', 'si:bombardier'],
  ['air', 'comac', '中国商飞', 'COMAC', '中国', 2008, 'C919 于 2023 年投入商业运营，是国产干线客机的起点。', 'https://www.comac.cc', ''],
  ['air', 'cessna', '塞斯纳', 'Cessna', '美国', 1927, '172 是全球产量最高的飞机，也是无数飞行员的初教机。', 'https://cessna.txtav.com', ''],
  ['air', 'gulfstream', '湾流', 'Gulfstream', '美国', 1958, 'G650 曾刷新公务机速度纪录，椭圆形大舷窗是它的标志。', 'https://www.gulfstream.com', ''],
  ['air', 'pilatus', '皮拉图斯', 'Pilatus', '瑞士', 1939, 'PC-12 单发涡桨以短跑道起降著称，PC-24 是能上草地的公务喷气机。', 'https://www.pilatus-aircraft.com', ''],
  ['air', 'atr', 'ATR', 'ATR', '欧洲', 1981, 'ATR 72 涡桨支线机在短途航线的油耗优势明显。', 'https://www.atr-aircraft.com', ''],
  ['air', 'dassault', '达索航空', 'Dassault Aviation', '法国', 1929, '阵风战斗机的制造商，猎鹰公务机以结构强度与操控见长。', 'https://www.dassault-aviation.com', ''],

  // ===== 火车 / 轨道 =====
  ['rail', 'crrc', '中国中车', 'CRRC', '中国', 2015, '全球最大的轨道交通装备制造商，复兴号动车组的主力供应商。', 'https://www.crrcgc.cc', ''],
  ['rail', 'alstom', '阿尔斯通', 'Alstom', '法国', 1928, 'TGV 高速列车的缔造者，收购庞巴迪运输后成为全球第二大轨交厂商。', 'https://www.alstom.com', ''],
  ['rail', 'siemens-mobility', '西门子交通', 'Siemens Mobility', '德国', 2018, 'Velaro 平台与 Mireo 区域列车，信号系统在欧洲市占领先。', 'https://www.mobility.siemens.com', 'si:siemens'],
  ['rail', 'hitachi-rail', '日立轨道', 'Hitachi Rail', '日本', 1910, '新干线车辆与英国 AT300 城际列车，数字信号业务覆盖欧洲。', 'https://www.hitachirail.com', 'si:hitachi'],
  ['rail', 'kawasaki-heavy', '川崎重工', 'Kawasaki Heavy Industries', '日本', 1896, '新干线 E5 与纽约地铁车辆的制造商，也做飞机部件。', 'https://www.khi.co.jp', ''],
  ['rail', 'hyundai-rotem', '现代罗特姆', 'Hyundai Rotem', '韩国', 1999, 'KTX 高速列车与无人驾驶地铁车辆，出口多个国家。', 'https://www.hyundai-rotem.co.kr', 'si:hyundai'],
  ['rail', 'talgo', '塔尔高', 'Talgo', '西班牙', 1942, '可变轨距与自然倾摆技术，Talgo 350 商业运营时速 350 公里。', 'https://www.talgo.com', ''],
  ['rail', 'stadler', '施泰德', 'Stadler', '瑞士', 1942, 'FLIRT 与 KISS 平台在欧洲区域铁路广泛使用，双层车是特色。', 'https://www.stadlerrail.com', ''],
  ['rail', 'caf', '卡夫', 'CAF', '西班牙', 1917, 'Urbos 有轨电车与 Oaris 高速列车，擅长沙盒式储能供电。', 'https://www.caf.net', ''],

  // ===== 综合车辆 =====
  ['multi', 'scania', '斯堪尼亚', 'Scania', '瑞典', 1891, '把模块化生产做到极致的重卡品牌，常被称作「公路之王」。', 'https://www.scania.com', 'car:scania'],
  ['multi', 'man', '曼恩', 'MAN', '德国', 1758, 'TGX 重卡与柴油机技术闻名，同时供应公交车辆与船用发动机。', 'https://www.man.eu', 'car:man'],
  ['multi', 'volvo-trucks', '沃尔沃卡车', 'Volvo Trucks', '瑞典', 1928, 'FH 系列的驾驶室安全性与舒适性长期领先。', 'https://www.volvotrucks.com', 'car:volvo'],
  ['multi', 'iveco', '依维柯', 'IVECO', '意大利', 1975, 'Daily 轻客是欧洲城配主力，重卡 S-Way 主打燃气动力。', 'https://www.iveco.com', 'car:iveco'],
  ['multi', 'caterpillar', '卡特彼勒', 'Caterpillar', '美国', 1925, '黄色涂装的工程机械代名词，挖掘机与矿卡遍布全球工地。', 'https://www.caterpillar.com', 'si:caterpillar'],
  ['multi', 'komatsu', '小松', 'Komatsu', '日本', 1921, '与卡特彼勒并列的工程机械巨头，无人矿卡已在澳洲矿区运行。', 'https://www.komatsu.com', ''],
  ['multi', 'john-deere', '约翰迪尔', 'John Deere', '美国', 1837, '绿色农机王国，从拖拉机做到收割机并延伸至精准农业。', 'https://www.deere.com', ''],
  ['multi', 'sany', '三一重工', 'SANY', '中国', 1989, '混凝土泵车与挖掘机销量居全球前列，也造重卡与风机。', 'https://www.sanygroup.com', 'car:sany'],
  ['multi', 'xcmg', '徐工', 'XCMG', '中国', 1943, '起重机与道路机械的国产龙头，产品出口 190 多个国家。', 'https://www.xcmg.com', 'car:xcmg'],
  ['multi', 'sitrak', '汕德卡', 'SITRAK', '中国', 2010, '中国重汽的高端重卡品牌，引进 MAN 技术平台。', 'https://www.cnhtc.com.cn', 'car:sitrak'],
  ['multi', 'yutong', '宇通客车', 'Yutong', '中国', 1963, '客车出口量领先，新能源公交在海外多个城市运营。', 'https://www.yutong.com', 'car:yutong'],
  ['multi', 'jcb', 'JCB', 'JCB', '英国', 1945, '黄色挖机与「JCB 舞」一起成为工程机械的流行符号。', 'https://www.jcb.com', 'si:jcb'],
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
  'honda-motor': ['本田', 'honda'],
  'suzuki-motor': ['铃木', 'suzuki'],
  'harley': ['哈雷', 'harley davidson', 'harleydavidson'],
  'royal-enfield': ['皇家恩菲尔德', 'enfield'],
  'triumph': ['凯旋', 'triumph motorcycles'],
  'ktm': ['ktm'],
  'cfmoto': ['春风', '春风动力'],
  'giant': ['捷安特', 'giant bicycles'],
  'trek': ['崔克', 'trek bicycles'],
  'specialized': ['闪电', 'specialized bicycle'],
  'colnago': ['梅花', 'colnago'],
  'shimano': ['禧玛诺'],
  'comac': ['中国商飞', '商飞', 'c919'],
  'embraer': ['巴航工业', 'embraer'],
  'dassault': ['达索'],
  'crrc': ['中国中车', '中车', 'crrc'],
  'siemens-mobility': ['西门子', 'siemens'],
  'hitachi-rail': ['日立', 'hitachi'],
  'kawasaki-heavy': ['川崎重工', 'kawasaki heavy'],
  'hyundai-rotem': ['现代罗特姆', 'rotem'],
  'alstom': ['阿尔斯通'],
  'volvo-trucks': ['沃尔沃卡车', 'volvo trucks', 'volvo'],
  'john-deere': ['约翰迪尔', 'deere'],
  'sany': ['三一', '三一重工'],
  'xcmg': ['徐工'],
  'man': ['曼恩', 'man truck'],
  'iveco': ['依维柯'],
  'caterpillar': ['卡特彼勒', 'cat'],
  'komatsu': ['小松'],
  'jcb': ['jcb'],
  'sitrak': ['汕德卡'],
  'yutong': ['宇通'],
  'scania': ['斯堪尼亚'],
  'gulfstream': ['湾流'],
  'cessna': ['塞斯纳'],
  'pilatus': ['皮拉图斯'],
  'bombardier': ['庞巴迪'],
  'airbus': ['空客', '空中客车'],
  'boeing': ['波音'],
}

const BRANDS = ROWS.map((r) => ({
  cat: r[0], slug: r[1], name: r[2], nameEn: r[3], country: r[4], founded: r[5],
  intro: r[6], site: r[7], logoSpec: r[8],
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
    // 数据集里个别文件是 jpg，按 data.json 约定统一用 png 路径；失败再退 raw 域
    return [CAR_CDN + s.slug + '.png', CAR_CDN_FALLBACK + s.slug + '.png']
  }
  if (s.kind === 'si') return [SI_CDN + s.slug + '.svg']
  return []
}

// 字标：多词品牌取两个词首字母（Rolls-Royce → RR），单词品牌取首字母（Toyota → T），
// 没有拉丁名时退回中文首字。字标是「没有开源 logo」时的诚实兜底，不冒充真 logo。
function monogramOf(brand) {
  const en = String(brand.nameEn || '').replace(/[^A-Za-z\s-]/g, ' ').trim()
  const words = en.split(/[\s-]+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  if (words.length === 1) return words[0][0].toUpperCase()
  return String(brand.name || '').slice(0, 1)
}

// 品牌 → 视图卡片（带 logo 候选、当前 logo、字标、类目色）
function decorate(brand) {
  if (!brand) return null
  const cat = CAT_MAP[brand.cat] || { tint: '#6f5ce8', soft: '#efecff', name: '', icon: '' }
  const urls = logoUrls(brand.logoSpec)
  return Object.assign({}, brand, {
    id: brand.slug,
    catName: cat.name,
    catIcon: cat.icon,
    tint: cat.tint,
    soft: cat.soft,
    logoUrls: urls,
    // 当前要显示的 logo：加载失败时页面会把它换成下一个候选，全部失败则置空走字标
    logo: urls[0] || '',
    mono: monogramOf(brand),
    foundedText: brand.founded ? brand.founded + ' 年' : '',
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
    const hay = [b.name, b.nameEn, b.slug, b.country].concat(b.aliases).join(' ').toLowerCase()
    return hay.indexOf(kw) >= 0
  }).map(decorate)
}

// 识别结果 → 本地品牌（slug 精确匹配优先，其次中英文名与别名包含匹配）
function matchGuess(guess) {
  if (!guess) return null
  const g = typeof guess === 'string' ? { slug: guess } : guess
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
}
