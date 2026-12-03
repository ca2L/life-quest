// 美日游戏速递 · 数据与信源
//
// 为什么是「快照」而不是实时抓取：
//   小程序个人主体只能请求「已备案 + 加到后台 request 合法域名」的接口，每次改动每月还有次数限制。
//   4Gamer / AUTOMATON / PC Gamer / VGC / Gematsu 都是境外站点，个人主体无法备案，
//   所以这里内置一份带原文链接的速递快照（标题、摘要、来源、日期、原文直链），
//   点开任意一条都能复制链接到浏览器看原文；需要更新时重新生成这份文件即可，不影响已上线的版本。
//
// 信源清单参考开源项目 Skongy/AIHOT（docs/sources.md，2026-10-18 核验过的 8 家海外媒体），
// 只取其中美/日两地的游戏媒体；RSS 这种订阅方式是公开标准，任何阅读器都能直接订阅。
//   美：PC Gamer、VGC（Video Games Chronicle）、Gematsu（英文报道日系游戏）
//   日：4Gamer.net、AUTOMATON（日文版）
//
// 每条：{ id, ch: 'us'|'jp', title 中文标题, orig 原文标题, summary 中文摘要,
//        source 站点, sourceName 显示名, date 'MM-DD', tag 分类, url 原文链接 }

const UPDATED_AT = '2026-12-03'

const CHANNELS = [
  { key: 'us', name: '美服', icon: '🇺🇸', desc: 'PC Gamer · VGC · Gematsu' },
  { key: 'jp', name: '日服', icon: '🇯🇵', desc: '4Gamer · AUTOMATON · Gematsu' },
]

const TAGS = ['主机', 'PC', '独立', '行业', '攻略', '手游']

const SOURCES = [
  { name: 'PC Gamer', url: 'https://www.pcgamer.com', region: '美', kind: '媒体' },
  { name: 'VGC', url: 'https://www.videogameschronicle.com', region: '美', kind: '媒体' },
  { name: 'Gematsu', url: 'https://www.gematsu.com', region: '美', kind: '媒体（日系为主）' },
  { name: '4Gamer.net', url: 'https://www.4gamer.net', region: '日', kind: '媒体' },
  { name: 'AUTOMATON', url: 'https://automaton-media.com', region: '日', kind: '媒体' },
]

const NEWS = [
  // ================= 美服 =================
  {
    id: 'us-01', ch: 'us', tag: '行业', date: '12-03',
    title: 'Rockstar 联合创始人 Dan Houser 的「GTA 式」新作进入全面开发',
    orig: "Rockstar co-founder Dan Houser's new GTA-like game is in 'full-scale development'",
    summary: 'Dan Houser 离开 Rockstar 后创办的 Absurd Ventures，其开放世界新作已进入全面开发阶段。此前 Smilegate 已宣布代理发行这款未定名的 AAA 讽刺向开放世界动作冒险游戏。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/games/action/rockstar-co-founder-dan-housers-new-gta-like-game-is-in-full-scale-development/',
  },
  {
    id: 'us-02', ch: 'us', tag: '行业', date: '12-03',
    title: '拒绝加入工会的 Rockstar 员工：对现状满意，但对工会的喊话失望',
    orig: "Rockstar employees who rejected union say they're happy with conditions, disappointed by some union messaging",
    summary: 'Rockstar 工会投票后的余波：投反对票的员工公开表示对当前待遇满意，同时认为部分工会宣传方式让他们不适。这轮投票是英美游戏行业工会化浪潮的一部分。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/games/grand-theft-auto/rockstar-employees-who-rejected-union-say-theyre-happy-with-conditions-disappointed-by-some-union-messaging/',
  },
  {
    id: 'us-03', ch: 'us', tag: 'PC', date: '12-02',
    title: '《Marathon》撤离模式终于加入「安全口袋」，但限定 Rook 角色',
    orig: 'Bungie finally adds safe pockets to Marathon\'s extraction mode, but only if you play Rook',
    summary: 'Bungie 为《Marathon》的撤离玩法补上了玩家呼吁已久的保险格（死亡不掉落），但只有使用 Rook 这一角色时才生效，等于把功能的可用性和角色选择绑在一起。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/games/fps/bungie-finally-adds-safe-pockets-to-marathons-extraction-mode-but-only-if-you-play-rook/',
  },
  {
    id: 'us-04', ch: 'us', tag: '行业', date: '12-03',
    title: 'Twitch CEO Dan Clancy 将卸任',
    orig: 'Twitch CEO Dan Clancy is stepping down',
    summary: 'Dan Clancy 在任内主导了 Twitch 的移动端改版与成本收缩，如今宣布卸任。直播平台的商业模式与创作者分成仍是行业最受关注的问题之一。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/hardware/streaming/twitch-ceo-dan-clancy-is-stepping-down/',
  },
  {
    id: 'us-05', ch: 'us', tag: '行业', date: '12-02',
    title: 'Xbox 据称已为 Arkane 找到买家，让其完成《Blade》',
    orig: 'Xbox has reportedly found a buyer for Arkane, allowing it to finish Blade',
    summary: '在微软大规模重组后，Arkane 的去向有了新说法：报道称已找到买方，交易前提是让工作室把手上的《Blade》做完。工作室归属变动正成为这一轮裁员潮的常见处理方式。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/games/sim/xbox-has-reportedly-found-a-buyer-for-arkane-allowing-it-to-finish-blade/',
  },
  {
    id: 'us-06', ch: 'us', tag: 'PC', date: '12-02',
    title: '《使命召唤：现代战争 4》给 DMZ 加了 PvE 模式，但激励少于 PvP',
    orig: "Call of Duty: Modern Warfare 4 has added a PvE option to DMZ, but it'll have fewer incentives than its PvP counterpart",
    summary: 'MW4 的 DMZ 模式新增纯 PvE 选项，适合不想被真人偷袭的玩家；但奖励与进度激励低于 PvP 版本，官方仍在用收益差引导玩家进入对抗玩法。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/games/call-of-duty/call-of-duty-modern-warfare-4-has-added-a-pve-option-to-dmz-but-itll-have-fewer-incentives-than-its-pvp-counterpart/',
  },
  {
    id: 'us-07', ch: 'us', tag: '独立', date: '12-02',
    title: '《神偷：暗黑计划 重制版》评测：给重制立了新标准',
    orig: 'Thief: The Dark Project Remastered review: A new standard for remasters',
    summary: 'PC Gamer 认为这次重制在保留 1998 年原版潜行设计的前提下，重做了光照、材质与操作手感，而不是简单拉伸分辨率——这被视作重制应有的样子。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/games/third-person-shooter/thief-the-dark-project-remastered-review/',
  },
  {
    id: 'us-08', ch: 'us', tag: '行业', date: '12-03',
    title: 'GameStop 拍卖《Game Informer》库藏 14,889 件，前员工不满',
    orig: "GameStop is auctioning off a 'Game Informer Vault' with 14,889 items",
    summary: 'GameStop 把《Game Informer》杂志积累了三十多年的藏品整体拍卖，包括硬件、软件与纪念品。多位前员工公开反对，认为这些东西应该捐给博物馆或归还编辑部。',
    source: 'PC Gamer', sourceName: 'PC Gamer',
    url: 'https://www.pcgamer.com/gaming-industry/gamestop-is-auctioning-off-a-game-informer-vault-with-14-889-items-of-videogame-memorabilia-hardware-and-games-collected-by-the-long-running-magazine-and-former-staff-arent-happy-donate-it-or-give-it-back-to-us-so-we-can/',
  },
  {
    id: 'us-09', ch: 'us', tag: '行业', date: '12-02',
    title: 'EA Sports FC 为已故球员迪奥戈·若塔免费发放英雄卡',
    orig: "EA Sports FC is marking late footballer Diogo Jota's return to Ultimate Team by giving every player his hero card for free",
    summary: 'EA 在 Ultimate Team 里以免费英雄卡的形式纪念今年去世的迪奥戈·若塔，所有玩家都能领取。体育游戏如何处理现实中的逝者，一直是社区敏感话题。',
    source: 'VGC', sourceName: 'VGC',
    url: 'https://www.videogameschronicle.com/news/ea-sports-fc-is-marking-late-footballer-diogo-jotas-return-to-ultimate-team-by-giving-every-player-his-hero-card-for-free/',
  },
  {
    id: 'us-10', ch: 'us', tag: '行业', date: '12-02',
    title: '前 id Software 开发者：Xbox 这轮裁员「令人震惊」，团队已无处可减',
    orig: "Former id Software devs say Xbox's layoffs were 'just shocking' because it was a lean studio with nowhere to cut",
    summary: '几位前 id Software 员工谈到微软裁员时表示，id 本来就是精简团队，没有冗余可裁，因此这轮调整对一线开发者冲击格外大。',
    source: 'VGC', sourceName: 'VGC',
    url: 'https://www.videogameschronicle.com/news/former-id-software-devs-say-xboxs-layoffs-were-just-shocking-because-it-was-a-lean-studio-with-nowhere-to-cut/',
  },
  {
    id: 'us-11', ch: 'us', tag: '攻略', date: '12-03',
    title: '《GTA 6》Nova Auto 废车场保险箱密码与开箱位置',
    orig: 'GTA 6 Nova Auto Junkyard safe code: How to find and open the safe',
    summary: 'VGC 的 GTA 6 攻略：Nova Auto 废车场的保险箱在哪、密码怎么拿。上线后攻略内容已成为海外游戏媒体的主要流量来源。',
    source: 'VGC', sourceName: 'VGC',
    url: 'https://www.videogameschronicle.com/guide/gta-6-nova-auto-junkyard-safe-code/',
  },
  {
    id: 'us-12', ch: 'us', tag: '主机', date: '12-02',
    title: '《漫威钢铁侠》正式公布，登 PS5 / Xbox Series / PC',
    orig: "Marvel's Iron Man announced for PS5, Xbox Series, and PC",
    summary: '漫威 IP 改编的单人动作游戏《Marvel\'s Iron Man》官宣，登陆本世代主机与 PC。此前一天 AUTOMATON 已提前放出「12 月 4 日正式发表」的风声。',
    source: 'Gematsu', sourceName: 'Gematsu',
    url: 'https://www.gematsu.com/2026/12/marvels-iron-man-announced-for-ps5-xbox-series-and-pc',
  },
  {
    id: 'us-13', ch: 'us', tag: '主机', date: '12-02',
    title: 'Xbox 公布面向开发者的性能、发货与测试流程更新',
    orig: 'Xbox announces developer updates for performance, shipping, and testing',
    summary: 'Xbox 对开发者工具链做了一轮更新，涉及性能分析、提交流程与测试环节。这类底层改动通常比发布会更能影响第三方游戏的上线节奏。',
    source: 'Gematsu', sourceName: 'Gematsu',
    url: 'https://www.gematsu.com/2026/12/xbox-announces-developer-updates-for-performance-shipping-and-testing',
  },
  {
    id: 'us-14', ch: 'us', tag: '主机', date: '12-02',
    title: '《AKIBA LOST》登陆 Xbox Series / Xbox One',
    orig: 'AKIBA LOST now available for Xbox Series, Xbox One',
    summary: '以秋叶原为舞台的《AKIBA LOST》正式上架 Xbox 平台。日系中小体量作品持续通过 Xbox 商店扩大海外曝光。',
    source: 'Gematsu', sourceName: 'Gematsu',
    url: 'https://www.gematsu.com/2026/12/akiba-lost-now-available-for-xbox-series-xbox-one',
  },

  // ================= 日服 =================
  {
    id: 'jp-01', ch: 'jp', tag: 'PC', date: '12-03',
    title: '《腐烂国度 3》2027 年 3 月开启抢先体验，公布六年半后终于要出',
    orig: '注目の大作ゾンビサバイバル『State of Decay 3』来年3月3日に早期アクセス配信へ',
    summary: 'AUTOMATON 报道：公布至今六年半的僵尸生存大作《State of Decay 3》将于 2027 年 3 月 3 日进入抢先体验（Gematsu 记为 3 月 2 日，时区差异）。期间工作室经历过存续危机。',
    source: 'AUTOMATON', sourceName: 'AUTOMATON',
    url: 'https://automaton-media.com/articles/newsjp/20261203-482315/',
  },
  {
    id: 'jp-02', ch: 'jp', tag: 'PC', date: '12-03',
    title: '《鸣潮》开发商 KURO GAMES 公布新作《Burn Nor Blaze》',
    orig: '『鳴潮』開発元の新作は「協力アクション」、『バーン・ノア・ブレイズ』発表',
    summary: 'KURO GAMES 新作《バーン・ノア・ブレイズ / Burn Nor Blaze》定位四人联机合作动作：分工定位 + 立体机动，强调对巨型 Boss 打连携技。首支 PV 已公开。',
    source: 'AUTOMATON', sourceName: 'AUTOMATON',
    url: 'https://automaton-media.com/articles/newsjp/20261203-482273/',
  },
  {
    id: 'jp-03', ch: 'jp', tag: 'PC', date: '12-03',
    title: 'Steam Machine 12 月 10 日起在 Edion 门店线下开卖，可试玩',
    orig: '「Steam Machine」が12月10日よりエディオンにて“初の実店舗販売”へ',
    summary: 'Valve 的客厅 PC「Steam Machine」将在日本家电连锁 Edion 首次进店销售，店内可实机试玩。此前长期缺货，线下铺货意味着产能与渠道都在改善。',
    source: 'AUTOMATON', sourceName: 'AUTOMATON',
    url: 'https://automaton-media.com/articles/newsjp/steam-machine-20261203-482276/',
  },
  {
    id: 'jp-04', ch: 'jp', tag: '独立', date: '12-03',
    title: 'Steam Next Fest 取消后，itch.io 立刻办「新作与试玩版节」',
    orig: 'Steam Nextフェス中止を受け、itch.ioが即座に「新作・デモ版フェス」開催決定',
    summary: 'Steam Next Fest 宣布取消后，itch.io 当天就宣布自办新作与 Demo 节，同时明确拒绝大量「AI slop」投稿。平台间的活动争夺与 AI 内容治理同时摆上台面。',
    source: 'AUTOMATON', sourceName: 'AUTOMATON',
    url: 'https://automaton-media.com/articles/newsjp/20261203-482268/',
  },
  {
    id: 'jp-05', ch: 'jp', tag: 'PC', date: '12-03',
    title: '《Gate of Gates》封测开始，带领「战术义体」少女打末日世界',
    orig: '「戦術義体」の少女たちを率いて終末世界を戦い抜く「Gate of Gates」，クローズドβテストを開始',
    summary: '4Gamer 报道：以「战术义体」少女小队为核心的《Gate of Gates》开启封闭 β 测试，测试期到 12 月 9 日。末日题材 + 小队战术是近期日系新作的密集方向。',
    source: '4Gamer.net', sourceName: '4Gamer',
    url: 'https://www.4gamer.net/games/059/G105911/20261202044/',
  },
  {
    id: 'jp-06', ch: 'jp', tag: '手游', date: '12-03',
    title: '《胜利女神：NIKKE》上新圣诞 SSR，圣诞活动同步开启',
    orig: '「勝利の女神：NIKKE」，新SSRニケ「ブレッディ：サンタシュトーレン」「キリ：ブラインドルドルフ」が登場',
    summary: 'NIKKE 推出两位圣诞主题 SSR（ブレッディ：圣诞果脯面包 / キリ：盲眼鲁道夫），并开启圣诞活动。节日限定卡池仍是二次元手游最稳定的营收节奏。',
    source: '4Gamer.net', sourceName: '4Gamer',
    url: 'https://www.4gamer.net/games/456/G045622/20261203008/',
  },
  {
    id: 'jp-07', ch: 'jp', tag: '独立', date: '12-03',
    title: '收银打工游戏《カゴつめ！バイトマスター》PC / Switch 上线',
    orig: 'レジのお仕事を体験できるゲーム「カゴつめ！バイトマスター」，PC/Switch向けに配信開始',
    summary: '一款模拟便利店装袋与收银的打工游戏，按 5 个项目给你的熟练度打分。日系「体验型」小体量作品持续在 Switch 上找到自己的受众。',
    source: '4Gamer.net', sourceName: '4Gamer',
    url: 'https://www.4gamer.net/games/063/G106331/20261203006/',
  },
  {
    id: 'jp-08', ch: 'jp', tag: '主机', date: '12-03',
    title: '《如龙》系列 20 周年特别节目 12 月 7 日 20:00 播出',
    orig: '「『龍が如く』シリーズ満20年ありがとうスペシャル」，12月7日20：00より配信決定',
    summary: '世嘉宣布《如龙》20 周年特别节目将于 12 月 7 日晚 8 点播出，分三个环节。系列新作与衍生作动向预计是重点。',
    source: '4Gamer.net', sourceName: '4Gamer',
    url: 'https://www.4gamer.net/games/865/G086590/20261203009/',
  },
  {
    id: 'jp-09', ch: 'jp', tag: '主机', date: '12-03',
    title: '《勇者斗恶龙怪物篇 4》今日发售，公开新影像',
    orig: '「ドラゴンクエストモンスターズ4　枯れ木の国のビアンカ・フローラ」，本日発売',
    summary: '《DQM4 枯木之国的比安卡与芙萝拉》正式发售，官方同步放出新的配合（配种）演示影像。怪物收集类在 Switch 上仍有稳定基本盘。',
    source: '4Gamer.net', sourceName: '4Gamer',
    url: 'https://www.4gamer.net/games/010/G101055/20261203005/',
  },
  {
    id: 'jp-10', ch: 'jp', tag: '主机', date: '12-02',
    title: '《铁甲飞龙 II Zwei 重制版》2027 年 1 月 21 日发售',
    orig: '『パンツァードラグーン ツヴァイ：リメイク』来年1月21日配信へ',
    summary: '世嘉经典轨道射击《铁甲飞龙 II Zwei》重制版定档 2027 年 1 月 21 日，登陆 PS5 / Xbox Series / Switch 2 / PC。距原作约 30 年。',
    source: 'AUTOMATON', sourceName: 'AUTOMATON',
    url: 'https://automaton-media.com/articles/newsjp/20261202-482205/',
  },
  {
    id: 'jp-11', ch: 'jp', tag: '主机', date: '12-03',
    title: '《Zaleste》日本地区延期至 2027 年',
    orig: 'Zaleste delayed to 2027 in Japan',
    summary: 'Gematsu 报道：《Zaleste》日版延期到 2027 年，具体档期未定。年末档期拥挤时，中小作品选择错峰是常见做法。',
    source: 'Gematsu', sourceName: 'Gematsu',
    url: 'https://www.gematsu.com/2026/12/zaleste-delayed-to-2027-in-japan',
  },
  {
    id: 'jp-12', ch: 'jp', tag: '主机', date: '12-03',
    title: '《Funghi Days》2027 年 4 月 22 日登陆 Switch 2',
    orig: 'Funghi Days launches April 22, 2027 for Switch 2',
    summary: '以「蘑菇人」为主角的《Funghi Days》定档 Switch 2。Switch 2 的第三方阵容正在从首发期的大作，转向这类差异化的小体量作品。',
    source: 'Gematsu', sourceName: 'Gematsu',
    url: 'https://www.gematsu.com/2026/12/funghi-days-launches-april-22-2027-for-switch-2',
  },
  {
    id: 'jp-13', ch: 'jp', tag: '独立', date: '12-03',
    title: '《评论员》：靠新闻评论操纵舆论，三次出镜就被炒了',
    orig: 'ニュース番組で世論を操るゲーム『コメンテーター』で、わずか3回の出演でクビになった',
    summary: 'AUTOMATON 的试玩记录：《コメンテーター》让玩家在新闻节目里选话题、带节奏，同时要讨好观众与赞助商。作者三次出镜就被解雇，正好演示了这套「自由报道」的生存难度。',
    source: 'AUTOMATON', sourceName: 'AUTOMATON',
    url: 'https://automaton-media.com/articles/reportjp/the-commentator-20261203-482136/',
  },
  {
    id: 'jp-14', ch: 'jp', tag: '独立', date: '12-03',
    title: '《Million Depth》Switch 版：独特系统里藏着一个孤独少女的 SF',
    orig: 'Switch版が出た『ミリオンデプス』はどんな作品なのか',
    summary: 'AUTOMATON 的体验文：Switch 版《Million Depth》用一套非常独特的系统让人沉迷，玩着玩着会被「孤独少女」的情感线突袭。属于机制与叙事错位得很巧的独立作品。',
    source: 'AUTOMATON', sourceName: 'AUTOMATON',
    url: 'https://automaton-media.com/articles/impressionjp/million-depth-20261203-482278/',
  },
]

function channelOf(key) {
  return CHANNELS.find((c) => c.key === key) || CHANNELS[0]
}

function byChannel(key) {
  const ch = key || 'us'
  return NEWS.filter((n) => n.ch === ch).map((n) => Object.assign({}, n, {
    chName: channelOf(ch).name,
    chIcon: channelOf(ch).icon,
  }))
}

function counts() {
  const out = {}
  CHANNELS.forEach((c) => { out[c.key] = NEWS.filter((n) => n.ch === c.key).length })
  return out
}

// 头条：每个频道最新的一条（date 降序，同日按数组顺序）
function headline(key) {
  const list = NEWS.filter((n) => n.ch === (key || 'us'))
  if (!list.length) return null
  return list.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0]
}

function search(keyword) {
  const kw = String(keyword || '').trim().toLowerCase()
  if (!kw) return []
  return NEWS.filter((n) => {
    const hay = [n.title, n.orig, n.summary, n.source, n.tag].join(' ').toLowerCase()
    return hay.indexOf(kw) >= 0
  })
}

module.exports = {
  UPDATED_AT, CHANNELS, TAGS, SOURCES, NEWS,
  channelOf, byChannel, counts, headline, search,
}
