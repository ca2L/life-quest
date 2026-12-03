const {
  questAccess, checkinAccess, profileAccess, footprintAccess,
  levelFromXp, checkInQuest,
} = require('../../utils/store')
const { CHAPTERS, chapterStats, calcStreak, buildBadges } = require('../../utils/gamification')
// 三个并列板块共用同一份任务/打卡数据：背包看产出，技能看积累，任务看推进。
const inventory = require('../../utils/inventory')
const skills = require('../../utils/skills')

// 从标题里解析次数：识别「1次 / 三次 / 每天2遍」这类写法，让标题数字与打卡目标同步。
// 只匹配紧跟 次/遍/回 量词的数字，避免把「Python3」等误判为次数。
const CN_DIGITS = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }
function parseCountFromTitle(title) {
  const text = String(title || '')
  const arabic = text.match(/(\d+)\s*[次遍回]/)
  if (arabic) {
    const n = parseInt(arabic[1], 10)
    if (n > 0 && n <= 999) return n
  }
  const cn = text.match(/([一二两三四五六七八九十])\s*[次遍回]/)
  if (cn && CN_DIGITS[cn[1]]) return CN_DIGITS[cn[1]]
  return null
}

const TEMPLATES = [
  { quest_type: 'main', chapter: '第一章 · 启程', title: '找到真正想做的事', description: '用三个月尝试三个方向，写下结论', xp_reward: 200, target: 1 },
  { quest_type: 'main', chapter: '第二章 · 成长', title: '掌握一项核心技能', description: '每天 1 小时，坚持 100 天', xp_reward: 300, target: 100 },
  { quest_type: 'side', chapter: '第二章 · 成长', title: '每周运动三次', description: '身体是主线的载体', xp_reward: 20, target: 3 },
  { quest_type: 'side', chapter: '序章', title: '读一本一直想读的书', description: '', xp_reward: 60, target: 1 },
  { quest_type: 'main', chapter: '第三章 · 深耕', title: '完成一个代表作', description: '把技能变成可以被看见的作品', xp_reward: 500, target: 1 },
]

Page({
  data: {
    authState: 'checking',
    // 未登录时可直接浏览背包和技能（本地空数据），登录流程不受影响
    guestPreview: false,
    loadError: '',
    // 三个并列板块：quest / bag / skill
    boardTab: 'quest',
    boardTabs: [
      { key: 'quest', name: '任务', icon: '⚔', sub: '推进主线' },
      { key: 'bag', name: '背包', icon: '◈', sub: '查看收获' },
      { key: 'skill', name: '技能', icon: '❖', sub: '刻意练习' },
    ],
    invData: null,
    equippedView: [null, null, null],
    passiveText: '',
    skillData: null,
    skillOptions: [],
    badgeSummary: null,
    checkins: [],
    profile: null,
    streakBest: 0,
    footprintCount: 0,
    // 背包弹层
    invItem: null,
    invFormOpen: false,
    invForm: { name: '', icon: '✦', cat: 'material', rarity: 'common', desc: '', pas: '' },
    invFormError: '',
    invCats: inventory.CATEGORIES,
    invRarity: inventory.RARITY,
    // 技能弹层
    skillItem: null,
    skillFormOpen: false,
    skillForm: { name: '', icon: '✦', domain: 'hard', drills: '', desc: '' },
    skillFormError: '',
    skillDomains: skills.DOMAINS,
    skillStages: skills.STAGES,
    skillLogs: [],
    bindQuestId: '',
    bindQuestTitle: '',
    quests: [],
    groups: [],
    chapterStats: [],
    filter: 'all',
    showForm: false,
    showTemplates: false,
    templates: TEMPLATES,
    editingId: null,
    chapters: CHAPTERS.map((c) => c.key),
    form: { quest_type: 'main', chapter: CHAPTERS[0].key, title: '', description: '', xp_reward: 50, target: 1, due_date: '', skillId: '' },
    formError: '',
    submitting: false,
    streak: 0,
    doneCount: 0,
    activeCount: 0,
    donePercent: 0,
    dashRingStyle: '',
    totalXp: 0,
    level: 1,
  },

  onShow() {
    this.restore()
  },

  async restore() {
    if (this.data.guestPreview) return
    this.setData({ authState: 'checking', loadError: '' })
    const { data: session, error } = await getApp().ensureSession()
    if (error || !session) {
      getApp().resetSession()
      if (error && getApp().isTransientError(error) && getApp().wasSignedIn()) {
        this.setData({
          authState: 'signed-in',
          loadError: '云服务暂时不稳定，任务列表仍是最近一次的内容',
        })
        return
      }
      this.setData({ authState: 'signed-out', quests: [] })
      return
    }
    this.setData({ authState: 'signed-in' })
    await this.loadQuests()
  },

  async onSignedIn() {
    getApp().resetSession()
    await this.restore()
  },

  // 未登录先体验：不碰云端，用本地空数据渲染三个板块，看过了再登录。
  enterGuestPreview() {
    // 必须在同一帧把 invData/skillData 给全，否则 boardTab 先切到背包时模板会读到 null。
    const sk = skills.all({ quests: [] })
    const inv = inventory.all({
      quests: [], checkins: [], profile: null,
      streak: { best: 0 }, level: levelFromXp(0), badges: { list: [] },
      footprints: [], skillActive: sk.stats.active,
    })
    this.setData({
      guestPreview: true,
      authState: 'guest',
      boardTab: 'bag',
      quests: [],
      checkins: [],
      profile: null,
      streakBest: 0,
      footprintCount: 0,
      totalXp: 0,
      level: 1,
      invData: inv,
      equippedView: [null, null, null],
      passiveText: '',
      skillData: sk,
      skillOptions: sk.items.map((x) => ({ id: x.id, name: x.name, icon: x.icon })),
    }, () => this.refreshBoards())
  },

  requireSignIn() {
    wx.showToast({ title: '登录后可用，先看看也可以', icon: 'none' })
  },

  async loadQuests() {
    this.setData({ loadError: '' })
    const [questRes, checkinRes, profileRes, footRes] = await Promise.all([
      questAccess.list(),
      checkinAccess.list(),
      profileAccess.list(),
      footprintAccess.list(),
    ])
    if (questRes.error) {
      this.setData({ loadError: questRes.error.message || '加载失败' })
      return
    }
    const quests = (questRes.data || []).map((q) => Object.assign({}, q, {
      progressPercent: Math.min(100, Math.round((q.progress / (q.target || 1)) * 100)),
      typeLabel: q.quest_type === 'main' ? '主线' : '支线',
    }))
    const profile = (profileRes.data && profileRes.data[0]) || null
    const streak = calcStreak(checkinRes.data || [])
    const doneCount = quests.filter((q) => q.status === 'done').length
    const donePercent = quests.length ? Math.round((doneCount / quests.length) * 100) : 0
    const levelInfo = levelFromXp(profile ? profile.xp : 0)
    this.setData({
      quests,
      chapterStats: chapterStats(quests),
      streak: streak.current,
      streakBest: streak.best,
      doneCount,
      activeCount: quests.filter((q) => q.status !== 'done').length,
      donePercent,
      // 总完成度环：conic-gradient 完整串注入（避开小程序 CSS 变量兼容坑）
      dashRingStyle: `background: conic-gradient(#8f7bf5 ${donePercent}%, rgba(255,255,255,0.12) ${donePercent}% 100%);`,
      totalXp: (profile && profile.xp) || 0,
      level: levelInfo.level,
      checkins: checkinRes.data || [],
      profile,
      footprintCount: (footRes && !footRes.error && Array.isArray(footRes.data)) ? footRes.data.length : 0,
    }, () => {
      this.buildGroups()
      this.refreshBoards()
    })
  },

  // 背包与技能全部从当前任务数据派生，不额外发请求，也不手填解锁状态。
  refreshBoards() {
    const levelInfo = levelFromXp(this.data.totalXp)
    const badges = buildBadges({
      quests: this.data.quests,
      checkins: this.data.checkins,
      profile: this.data.profile,
      streak: { current: this.data.streak, best: this.data.streakBest },
      level: this.data.level,
    })
    const sk = skills.all({ quests: this.data.quests })
    const inv = inventory.all({
      quests: this.data.quests,
      checkins: this.data.checkins,
      profile: this.data.profile,
      streak: { best: this.data.streakBest },
      level: levelInfo,
      badges,
      footprints: new Array(this.data.footprintCount),
      skillActive: sk.stats.active,
    })
    const questMap = sk.questMap
    const quests = this.data.quests.map((q) => {
      const sid = questMap[q.id]
      const linked = sid ? sk.items.filter((x) => x.id === sid)[0] : null
      return Object.assign({}, q, {
        skillName: linked ? linked.name : '',
        skillIcon: linked ? linked.icon : '',
      })
    })
    // 三个装备槽预先展开成物品对象，WXML 不做动态下标（真机不可靠）
    const equippedView = [0, 1, 2].map((i) => {
      const id = inv.equipped[i]
      return id ? (inv.items.filter((x) => x.id === id)[0] || null) : null
    })
    this.setData({
      quests,
      invData: inv,
      equippedView,
      passiveText: equippedView.filter(Boolean).map((x) => x.pas).filter(Boolean).join(' · '),
      skillData: sk,
      badgeSummary: { unlockedCount: badges.unlockedCount, total: badges.total },
      skillOptions: sk.items.map((x) => ({ id: x.id, name: x.name, icon: x.icon })),
    }, () => this.buildGroups())
  },

  switchBoardTab(event) {
    const key = event.currentTarget.dataset.key
    if (!key || key === this.data.boardTab) return
    this.setData({ boardTab: key })
  },

  buildGroups() {
    const filter = this.data.filter
    const visible = this.data.quests.filter((q) => {
      if (filter === 'all') return true
      if (filter === 'done') return q.status === 'done'
      return q.quest_type === filter && q.status !== 'done'
    })
    const existing = {}
    this.data.groups.forEach((g) => { existing[g.key] = g.expanded })
    const groups = CHAPTERS.map((ch) => {
      const items = visible.filter((q) => (q.chapter || '序章') === ch.key)
      return {
        key: ch.key,
        name: ch.name,
        subtitle: ch.subtitle,
        icon: ch.icon,
        quests: items,
        expanded: existing[ch.key] !== false,
      }
    }).filter((g) => g.quests.length)
    this.setData({ groups })
  },

  handleRetry() { this.loadQuests() },

  setFilter(event) {
    this.setData({ filter: event.currentTarget.dataset.filter }, () => this.buildGroups())
  },

  toggleGroup(event) {
    const key = event.currentTarget.dataset.key
    const groups = this.data.groups.map((g) => (g.key === key ? Object.assign({}, g, { expanded: !g.expanded }) : g))
    this.setData({ groups })
  },

  openCreate() {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    this.setData({
      showForm: true, editingId: null, formError: '',
      form: { quest_type: 'main', chapter: CHAPTERS[0].key, title: '', description: '', xp_reward: 50, target: 1, due_date: '', skillId: '' },
    })
  },

  openEdit(event) {
    const id = event.currentTarget.dataset.id
    const q = this.data.quests.find((item) => item.id === id)
    if (!q) return
    this.setData({
      showForm: true, editingId: id, formError: '',
      form: {
        quest_type: q.quest_type,
        chapter: q.chapter,
        title: q.title,
        description: q.description || '',
        xp_reward: q.xp_reward,
        target: q.target,
        due_date: q.due_date || '',
        skillId: skills.skillOfQuest(q.id),
      },
    })
  },

  closeForm() { this.setData({ showForm: false, editingId: null, formError: '' }) },
  noop() {},

  onFieldInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: event.detail.value, formError: '' })
  },

  selectType(event) { this.setData({ 'form.quest_type': event.currentTarget.dataset.type }) },
  selectChapter(event) { this.setData({ 'form.chapter': event.currentTarget.dataset.chapter }) },
  selectSkill(event) {
    const id = event.currentTarget.dataset.id || ''
    this.setData({ 'form.skillId': this.data.form.skillId === id ? '' : id })
  },

  async submitForm() {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    if (this.data.submitting) return
    const f = this.data.form
    const title = (f.title || '').trim()
    if (!title) { this.setData({ formError: '请输入任务名称' }); return }
    // 标题里的次数（如「每周运动1次」）优先作为打卡目标，保证标题与进度始终一致
    const parsedCount = parseCountFromTitle(title)
    const target = parsedCount || Math.max(1, Number(f.target) || 1)
    const payload = {
      quest_type: f.quest_type,
      chapter: f.chapter,
      title,
      description: (f.description || '').trim(),
      xp_reward: Math.max(1, Number(f.xp_reward) || 50),
      target,
      due_date: f.due_date || '',
    }
    const editing = !!this.data.editingId
    this.setData({ submitting: true, formError: '' })
    const res = editing
      ? await questAccess.update(this.data.editingId, payload)
      : await questAccess.create(payload)
    this.setData({ submitting: false })
    if (res.error) { this.setData({ formError: res.error.message || '保存失败' }); return }
    // 技能关联存本地映射，不写云端表列；换技能时打卡经验会流向新的技能。
    try {
      const qid = editing ? this.data.editingId : (res.data && res.data.id)
      if (qid) skills.bindQuest(qid, f.skillId || '')
    } catch (e) { /* 绑定失败不影响任务保存 */ }
    this.closeForm()
    await this.loadQuests()
    wx.showToast({ title: editing ? '已更新' : '任务已创建', icon: 'success' })
  },

  confirmDelete(event) {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    const id = event.currentTarget.dataset.id
    wx.showModal({
      title: '删除任务',
      content: '确定要删除这个任务吗？打卡记录会保留。',
      success: async (r) => {
        if (!r.confirm) return
        const res = await questAccess.remove(id)
        if (res.error) { wx.showToast({ title: res.error.message || '删除失败', icon: 'none' }); return }
        await this.loadQuests()
      },
    })
  },

  async checkIn(event) {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    // 打卡涉及进度写入与奖励发放，连点必须串行，否则同一任务会被重复计次/重复发奖
    if (this._checkingIn) return
    this._checkingIn = true
    try {
      const id = event.currentTarget.dataset.id
      const q = this.data.quests.find((item) => item.id === id)
      if (!q) return
      const res = await checkInQuest(q)
      if (res.error) { wx.showToast({ title: res.error.message || '打卡失败', icon: 'none' }); return }
      if (res.justCompleted && res.claim && !res.claim.error) {
        const c = res.claim
        const title = c.reward.label ? `${c.reward.label} +${c.reward.xp} XP` : `+${c.reward.xp} XP`
        wx.showModal({
          title: c.leveledUp ? `升级！Lv.${c.newLevel}` : '任务完成',
          content: `${title}${c.leveledUp ? '\n解锁新的称号与更高目标。' : ''}`,
          showCancel: false,
          confirmText: '继续冒险',
        })
      } else {
        wx.showToast({ title: '打卡成功', icon: 'success' })
      }
      // 技能联动：一次有效打卡 +10，任务完成额外 +30；本地记账失败不影响任务流程。
      try {
        const sid = skills.skillOfQuest(q.id)
        if (sid) skills.recordQuest(q.id, sid, !!res.isDone)
      } catch (e) { /* 忽略技能记账失败 */ }
      await this.loadQuests()
    } finally {
      this._checkingIn = false
    }
  },

  openTemplates() { if (this.data.guestPreview) { this.requireSignIn(); return } this.setData({ showTemplates: true }) },
  closeTemplates() { this.setData({ showTemplates: false }) },

  async applyTemplate(event) {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    const index = Number(event.currentTarget.dataset.index)
    const t = TEMPLATES[index]
    if (!t) return
    const res = await questAccess.create(t)
    if (res.error) { wx.showToast({ title: res.error.message || '添加失败', icon: 'none' }); return }
    wx.showToast({ title: '已加入任务板', icon: 'success' })
    this.setData({ showTemplates: false })
    await this.loadQuests()
  },

  async applyAllTemplates() {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    if (this._applyingTemplates) return
    this._applyingTemplates = true
    let added = 0
    try {
      for (let i = 0; i < TEMPLATES.length; i++) {
        const res = await questAccess.create(TEMPLATES[i])
        if (res.error) {
          wx.showToast({
            title: added ? `已添加 ${added} 个，其余失败：${res.error.message || '未知错误'}` : (res.error.message || '添加失败'),
            icon: 'none',
            duration: 3000,
          })
          break
        }
        added += 1
      }
      if (added) {
        wx.showToast({ title: `已添加 ${added} 个模板任务`, icon: 'success' })
        this.setData({ showTemplates: false })
        await this.loadQuests()
      }
    } finally {
      this._applyingTemplates = false
    }
  },

  async resetProgress(event) {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    const id = event.currentTarget.dataset.id
    const res = await questAccess.update(id, { progress: 0, status: 'active' })
    if (res.error) { wx.showToast({ title: res.error.message || '操作失败', icon: 'none' }); return }
    await this.loadQuests()
  },

  // 快速调整目标次数：直接改进度分母，解决「标题写1次但进度按3次走」的错位
  editTarget(event) {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    const id = event.currentTarget.dataset.id
    const q = this.data.quests.find((item) => item.id === id)
    if (!q) return
    wx.showModal({
      title: '目标次数',
      content: `「${q.title}」需要完成几次？（当前 ${q.target} 次，进度 ${q.progress}/${q.target}）`,
      editable: true,
      placeholderText: String(q.target),
      success: async (r) => {
        if (!r.confirm) return
        const n = parseInt(r.content, 10)
        if (!n || n < 1 || n > 999) { wx.showToast({ title: '请输入 1-999 的数字', icon: 'none' }); return }
        // 新目标小于当前进度时，把进度收敛到目标内，避免出现 5/2 这类错位
        const patch = { target: n }
        if ((q.progress || 0) > n) {
          patch.progress = n
          if (n > 0) patch.status = 'done'
        }
        const res = await questAccess.update(id, patch)
        if (res.error) { wx.showToast({ title: '修改失败', icon: 'none' }); return }
        wx.showToast({ title: '目标已更新', icon: 'success' })
        await this.loadQuests()
      },
    })
  },

  // ===== 背包 =====
  boardCtx() {
    const levelInfo = levelFromXp(this.data.totalXp)
    const badges = buildBadges({
      quests: this.data.quests,
      checkins: this.data.checkins,
      profile: this.data.profile,
      streak: { current: this.data.streak, best: this.data.streakBest },
      level: this.data.level,
    })
    return {
      quests: this.data.quests,
      checkins: this.data.checkins,
      profile: this.data.profile,
      streak: { best: this.data.streakBest },
      level: levelInfo,
      badges,
      footprints: new Array(this.data.footprintCount),
      skillActive: skills.all().stats.active,
    }
  },

  openInvItem(event) {
    const id = event.currentTarget.dataset.id
    const item = (this.data.invData.items || []).filter((x) => x.id === id)[0]
    if (item) this.setData({ invItem: item })
  },

  closeInvItem() { this.setData({ invItem: null }) },

  toggleEquip(event) {
    const id = event.currentTarget.dataset.id
    const res = inventory.toggleEquip(id, this.boardCtx())
    if (!res.ok) { wx.showToast({ title: res.reason, icon: 'none' }); return }
    this.refreshBoards()
    wx.showToast({ title: res.equippedNow ? '已装备' : '已卸下', icon: 'success' })
  },

  openInvForm() {
    this.setData({
      invFormOpen: true,
      invForm: { name: '', icon: '✦', cat: 'material', rarity: 'common', desc: '', pas: '' },
      invFormError: '',
    })
  },

  closeInvForm() { this.setData({ invFormOpen: false, invFormError: '' }) },

  onInvInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ [`invForm.${field}`]: event.detail.value, invFormError: '' })
  },

  selectInvCat(event) { this.setData({ 'invForm.cat': event.currentTarget.dataset.key }) },
  selectInvRarity(event) { this.setData({ 'invForm.rarity': event.currentTarget.dataset.key }) },

  submitInvForm() {
    const res = inventory.addCustom(this.data.invForm)
    if (!res.ok) { this.setData({ invFormError: res.reason }); return }
    this.refreshBoards()
    this.setData({ invFormOpen: false })
    wx.showToast({ title: '已放进背包', icon: 'success' })
  },

  deleteInvItem(event) {
    const id = event.currentTarget.dataset.id
    wx.showModal({
      title: '移出背包',
      content: '确定移出这件物品吗？图鉴里的原始条目不受影响。',
      success: (r) => {
        if (!r.confirm) return
        inventory.removeCustom(id)
        this.setData({ invItem: null })
        this.refreshBoards()
      },
    })
  },

  // ===== 技能 =====
  openSkill(event) {
    const id = event.currentTarget.dataset.id
    const item = (this.data.skillData.items || []).filter((x) => x.id === id)[0]
    if (!item) return
    this.setData({ skillItem: item, skillLogs: skills.logsOf(id, 6) })
  },

  closeSkill() { this.setData({ skillItem: null }) },

  syncSkillItem(id) {
    const item = (this.data.skillData.items || []).filter((x) => x.id === id)[0]
    this.setData({ skillItem: item || null, skillLogs: skills.logsOf(id, 6) })
  },

  doPractice(event) {
    const id = event.currentTarget.dataset.id
    const res = skills.recordPractice(id)
    if (!res.ok) { wx.showToast({ title: res.reason, icon: 'none' }); return }
    this.refreshBoards()
    this.syncSkillItem(id)
    wx.showToast({ title: '练习已记录 +20', icon: 'success' })
  },

  openSkillForm() {
    this.setData({
      skillFormOpen: true,
      skillForm: { name: '', icon: '✦', domain: 'hard', drills: '', desc: '' },
      skillFormError: '',
    })
  },

  closeSkillForm() { this.setData({ skillFormOpen: false, skillFormError: '' }) },

  onSkillInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ [`skillForm.${field}`]: event.detail.value, skillFormError: '' })
  },

  selectSkillDomain(event) { this.setData({ 'skillForm.domain': event.currentTarget.dataset.key }) },

  submitSkillForm() {
    const res = skills.addCustom(this.data.skillForm)
    if (!res.ok) { this.setData({ skillFormError: res.reason }); return }
    this.refreshBoards()
    this.setData({ skillFormOpen: false })
    wx.showToast({ title: '技能已创建', icon: 'success' })
  },

  deleteSkill(event) {
    const id = event.currentTarget.dataset.id
    wx.showModal({
      title: '删除技能',
      content: '这会同时清除该技能的经验记录和任务关联，确定吗？',
      success: (r) => {
        if (!r.confirm) return
        skills.removeCustom(id)
        this.setData({ skillItem: null })
        this.refreshBoards()
      },
    })
  },

  openBindSheet(event) {
    if (this.data.guestPreview) { this.requireSignIn(); return }
    const id = event.currentTarget.dataset.id
    const q = this.data.quests.filter((x) => x.id === id)[0]
    if (!q) return
    this.setData({ bindQuestId: id, bindQuestTitle: q.title })
  },

  closeBindSheet() { this.setData({ bindQuestId: '' }) },

  chooseBindSkill(event) {
    const id = event.currentTarget.dataset.id || ''
    skills.bindQuest(this.data.bindQuestId, id)
    this.setData({ bindQuestId: '' })
    this.refreshBoards()
    wx.showToast({ title: id ? '已关联技能' : '已取消关联', icon: 'success' })
  },
})
