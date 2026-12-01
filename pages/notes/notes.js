// flomo 随笔 · 连续记录流
// 数据全部来自 utils/flomo 本地层：正文不限字数，图片 / 视频 / 音频随笔记保存。
const flomo = require('../../utils/flomo')

Page({
  data: {
    notes: [],
    stats: { total: 0, monthCount: 0, chars: 0, mediaCount: 0, tagCount: 0, activeDays: 0 },
    tags: [],
    activeTag: '',
    keyword: '',
    searchOpen: false,
    statsOpen: false,
    // 卡片长文折叠：默认收起超过阈值的长文
    expanded: {},
    // 每日回顾：当天随机固定一条
    dailyNote: null,
    sheetOpen: false,
    sheetNote: null,
    // 视频全屏播放弹层
    videoUrl: '',
    videoName: '',
  },

  onLoad(options) {
    // 首页随机漫步点「打开这条随笔」跳进来时，直接展开那一条
    this._pendingOpenId = (options && options.id) ? decodeURIComponent(options.id) : ''
  },

  onShow() { this.refresh() },

  refresh() {
    const list = flomo.all()
    const expanded = Object.assign({}, this.data.expanded)
    // 内容变化后清掉已不存在的 id，避免脏状态
    Object.keys(expanded).forEach((id) => {
      if (!list.some((n) => n.id === id)) delete expanded[id]
    })
    this.setData({
      notes: this.decorate(list),
      stats: flomo.stats(),
      tags: flomo.tagStats().slice(0, 12),
      expanded,
      dailyNote: this.pickDaily(list),
    })
    // 深链：只消费一次，避免每次回页都弹
    const pending = this._pendingOpenId
    if (pending) {
      this._pendingOpenId = ''
      const n = flomo.byId(pending)
      if (n) this.setData({ sheetNote: this.decorate([n])[0], sheetOpen: true })
    }
  },

  // 给列表打标：长文 / 有媒体 / 折叠后预览
  decorate(list) {
    return (list || []).map((n) => {
      const imgs = (n.media || []).filter((m) => m.type === 'image')
      const vids = (n.media || []).filter((m) => m.type === 'video')
      const auds = (n.media || []).filter((m) => m.type === 'audio')
      return Object.assign({}, n, {
        isLong: n.text.length > 180,
        images: imgs,
        videos: vids,
        audios: auds,
        mediaCount: (n.media || []).length,
      })
    })
  },

  // 每日回顾：同一天固定一条（按日期做种子），跨天自动换
  pickDailyNote(list) {
    if (!list || !list.length) return null
    const d = new Date()
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
    return list[seed % list.length]
  },

  pickDaily(list) {
    const n = this.pickDailyNote(list)
    if (!n) return null
    return { id: n.id, preview: n.preview, timeText: n.timeText, tags: n.tags }
  },

  // ===== 顶部胶囊 =====
  openInsights() {
    this.setData({ statsOpen: true })
  },
  closeInsights() { this.setData({ statsOpen: false }) },

  // 每日回顾：取当天固定的那一条（和顶部回顾卡一致，不是随机）
  dailyReview() {
    const list = flomo.all()
    const n = this.pickDailyNote(list)
    if (!n) { this.toast('还没有笔记，先写一条吧'); return }
    this.setData({ sheetNote: this.decorate([n])[0], sheetOpen: true })
  },

  // 随机漫步：真的随机，且连续两次不抽到同一条
  randomWalk() {
    const list = flomo.all()
    if (!list.length) { this.toast('还没有笔记，先写一条吧'); return }
    let n = flomo.randomOne()
    if (list.length > 1 && n && n.id === this._lastWalkId) n = flomo.randomOne()
    this._lastWalkId = n ? n.id : ''
    if (!n) return
    this.setData({ sheetNote: this.decorate([n])[0], sheetOpen: true })
  },

  // ===== 搜索 / 标签 =====
  toggleSearch() {
    this.setData({ searchOpen: !this.data.searchOpen, keyword: '' }, () => {
      if (!this.data.searchOpen) this.refresh()
    })
  },
  onSearchInput(e) {
    const keyword = (e && e.detail && e.detail.value) || ''
    const list = flomo.search(keyword)
    this.setData({ keyword, notes: this.decorate(list) })
  },
  clearSearch() { this.setData({ keyword: '' }, () => this.refresh()) },

  onTagTap(e) {
    const tag = e.currentTarget.dataset.tag || ''
    const activeTag = this.data.activeTag === tag ? '' : tag
    const list = activeTag ? flomo.byTag(tag) : flomo.all()
    this.setData({ activeTag, notes: this.decorate(list) })
  },
  clearTag() { this.setData({ activeTag: '' }, () => this.refresh()) },

  // ===== 卡片交互 =====
  toggleExpand(e) {
    const id = e.currentTarget.dataset.id
    const expanded = Object.assign({}, this.data.expanded)
    expanded[id] = !expanded[id]
    this.setData({ expanded })
  },

  openNote(e) {
    const id = e.currentTarget.dataset.id
    const n = flomo.byId(id)
    if (!n) return
    this.setData({ sheetNote: this.decorate([n])[0], sheetOpen: true })
  },
  closeSheet() { this.setData({ sheetOpen: false, sheetNote: null }) },
  noop() {},

  previewImage(e) {
    const path = e.currentTarget.dataset.path
    const note = this.data.sheetNote || this.currentNoteOf(e)
    const imgs = ((note && note.images) || []).map((m) => m.path)
    flomo.previewImage(imgs, path)
  },
  currentNoteOf(e) {
    const id = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.noteid) || ''
    return this.data.notes.find((n) => n.id === id) || null
  },
  // 视频：打开原生 <video> 全屏弹层（本地持久路径可直接播）
  openVideo(e) {
    const ds = e && e.currentTarget && e.currentTarget.dataset || {}
    const path = ds.path
    if (!path) return
    this.setData({ videoUrl: path, videoName: ds.name || '视频', sheetOpen: false })
  },
  closeVideo() { this.setData({ videoUrl: '', videoName: '' }) },
  onVideoError() { this.toast('视频无法播放，可能文件已失效'); this.closeVideo() },

  openAudio(e) {
    const ds = e && e.currentTarget && e.currentTarget.dataset || {}
    const path = ds.path
    if (!path) return
    try {
      if (!this._audioCtx) this._audioCtx = wx.createInnerAudioContext()
      this._audioCtx.stop()
      this._audioCtx.src = path
      this._audioCtx.play()
      this.toast('正在播放：' + (ds.name || '音频'))
    } catch (err) { this.toast('音频播放失败') }
  },
  onUnload() {
    if (this._audioCtx) {
      try { this._audioCtx.destroy() } catch (e) { /* 忽略 */ }
      this._audioCtx = null
    }
  },

  // ===== 编辑 / 删除 =====
  newNote() {
    wx.navigateTo({ url: '/pages/note-editor/note-editor' })
  },
  editNote(e) {
    const id = e.currentTarget.dataset.id || (this.data.sheetNote && this.data.sheetNote.id)
    if (!id) return
    this.setData({ sheetOpen: false })
    wx.navigateTo({ url: '/pages/note-editor/note-editor?id=' + id })
  },
  deleteNote(e) {
    const id = e.currentTarget.dataset.id || (this.data.sheetNote && this.data.sheetNote.id)
    if (!id) return
    const self = this
    wx.showModal({
      title: '删除这条随笔？',
      content: '删除后无法恢复，附件也会一并清理。',
      confirmText: '删除', confirmColor: '#e05454',
      success: (r) => {
        if (!r.confirm) return
        flomo.remove(id)
        self.setData({ sheetOpen: false, sheetNote: null })
        self.refresh()
        self.toast('已删除')
      },
    })
  },

  copyNote(e) {
    const n = this.data.sheetNote || this.currentNoteOf(e)
    if (!n) return
    if (typeof wx !== 'undefined' && typeof wx.setClipboardData === 'function') {
      wx.setClipboardData({ data: n.text, success: () => this.toast('已复制到剪贴板') })
    }
  },

  exportAll() {
    const text = flomo.exportText()
    if (!text) { this.toast('还没有可导出的随笔'); return }
    if (typeof wx !== 'undefined' && typeof wx.setClipboardData === 'function') {
      wx.setClipboardData({ data: text, success: () => this.toast('已复制全部随笔，可粘贴保存') })
    }
  },

  toast(title) {
    if (typeof wx !== 'undefined' && typeof wx.showToast === 'function') {
      wx.showToast({ title, icon: 'none', duration: 1800 })
    }
  },
})
