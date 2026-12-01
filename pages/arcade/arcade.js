// 人生游戏厅 · 原生 Canvas 即玩游戏页
// 4 款游戏引擎共用统一接口；本页只负责 canvas 生命周期、游戏循环、触摸分发与 UI 状态。
const games = {
  '2048': require('../../utils/arcade/game-2048'),
  snake: require('../../utils/arcade/game-snake'),
  breakout: require('../../utils/arcade/game-breakout'),
  flappy: require('../../utils/arcade/game-flappy'),
}

const META = {
  '2048': { name: '2048', icon: '🔢', bestKey: 'arcade_best_2048' },
  snake: { name: '贪吃蛇', icon: '🐍', bestKey: 'arcade_best_snake' },
  breakout: { name: '打砖块', icon: '🧱', bestKey: 'arcade_best_breakout' },
  flappy: { name: 'Flappy Bird', icon: '🐦', bestKey: 'arcade_best_flappy' },
}

const BEST_PREFIX = 'arcade_best_'

Page({
  data: {
    gameKey: '2048',
    gameName: '2048',
    gameIcon: '🔢',
    hint: '',
    score: 0,
    best: 0,
    lives: 0,
    hasLives: false,
    showOverlay: false,
    overlayWin: false,
    scoreLabel: '分数',
    ready: false,
  },

  onLoad(options) {
    const key = games[options.game] ? options.game : '2048'
    const meta = META[key]
    let best = 0
    try {
      if (typeof wx !== 'undefined' && wx.getStorageSync) best = Number(wx.getStorageSync(meta.bestKey)) || 0
    } catch (e) { /* 存储不可用时最高分从 0 开始 */ }
    this.setData({
      gameKey: key,
      gameName: meta.name,
      gameIcon: meta.icon,
      best: best,
      hasLives: key === 'breakout',
    })
    this._best = best
    this._overShown = false
  },

  onReady() {
    this.initCanvas()
  },

  initCanvas() {
    if (typeof wx === 'undefined' || typeof wx.createSelectorQuery !== 'function') return
    wx.createSelectorQuery().in(this).select('#arcadeCanvas').fields({ node: true, size: true }).exec((res) => {
      const item = res && res[0]
      if (!item || !item.node) return
      const canvas = item.node
      const ctx = canvas.getContext('2d')
      const info = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : {}
      const dpr = info.pixelRatio || 2
      const w = item.width
      const h = item.height
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.scale(dpr, dpr)
      // 同时取画布在页面中的位置，兼容老基础库的 clientX/clientY
      wx.createSelectorQuery().in(this).select('#arcadeCanvas').boundingClientRect((rect) => {
        if (rect) { this._canvasLeft = rect.left; this._canvasTop = rect.top }
      }).exec()

      this._canvas = canvas
      this._ctx = ctx
      this._w = w
      this._h = h

      const engine = games[this.data.gameKey].create()
      engine.init(ctx, w, h)
      this._engine = engine
      this.setData({
        ready: true,
        hint: engine.hint,
        scoreLabel: this.data.gameKey === 'flappy' ? '穿越' : '分数',
      })

      // 部分环境没有 canvas.requestAnimationFrame，降级到 setTimeout
      const raf = canvas.requestAnimationFrame
        ? canvas.requestAnimationFrame.bind(canvas)
        : (cb) => setTimeout(() => cb(Date.now()), 16)
      const caf = canvas.cancelAnimationFrame
        ? canvas.cancelAnimationFrame.bind(canvas)
        : (id) => clearTimeout(id)
      this._caf = caf

      let last = 0
      const loop = (ts) => {
        if (!this._engine || this._destroyed) return
        const dt = last ? Math.min(60, ts - last) : 16
        last = ts
        this._engine.update(dt)
        this._engine.draw(this._ctx, this._w, this._h)
        const score = this._engine.getScore()
        if (score !== this._lastScore) {
          this._lastScore = score
          this.setData({ score: score })
        }
        if (this.data.hasLives) {
          const lives = this._engine.getLives()
          if (lives !== this._lastLives) { this._lastLives = lives; this.setData({ lives: lives }) }
        }
        if (this._engine.isOver() && !this._overShown) this.onGameOver(false)
        else if (this._engine.isWin && this._engine.isWin() && !this._overShown) this.onGameOver(true)
        this._raf = raf(loop)
      }
      this._raf = raf(loop)
    })
  },

  onGameOver(win) {
    this._overShown = true
    const score = this._engine.getScore()
    let best = this._best || 0
    if (score > best) {
      best = score
      this._best = best
      try {
        if (typeof wx !== 'undefined' && wx.setStorageSync) wx.setStorageSync(META[this.data.gameKey].bestKey, best)
      } catch (e) { /* 忽略 */ }
    }
    this.setData({ showOverlay: true, overlayWin: !!win, best: best, score: score })
  },

  restartGame() {
    // 重建引擎而非只调 restart()：彻底清空内部状态（蛇身/食物/管道/计时器等），
    // 避免贪吃蛇与 Flappy 重开后残留旧局数据导致「再来一局」表现异常。
    if (!this._ctx) return
    const engine = games[this.data.gameKey].create()
    engine.init(this._ctx, this._w, this._h)
    this._engine = engine
    this._overShown = false
    this._lastScore = -1
    this._lastLives = -1
    this.setData({ showOverlay: false, score: 0, hint: engine.hint, lives: this.data.gameKey === 'breakout' ? 3 : 0 })
  },

  continueWin() {
    if (!this._engine || !this._engine.continueAfterWin) return
    this._engine.continueAfterWin()
    this._overShown = false
    this.setData({ showOverlay: false })
  },

  goBack() {
    if (typeof wx !== 'undefined' && typeof wx.navigateBack === 'function') wx.navigateBack()
  },

  // canvas 触摸：转成逻辑坐标后交给引擎
  touchPos(event) {
    const t = (event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0])
    if (!t) return { x: 0, y: 0 }
    // 新版基础库 t.x/t.y 已是 canvas 内坐标；老版本用 clientX/clientY 减去画布位置
    const x = typeof t.x === 'number' ? t.x : (t.clientX || 0) - (this._canvasLeft || 0)
    const y = typeof t.y === 'number' ? t.y : (t.clientY || 0) - (this._canvasTop || 0)
    return { x: x, y: y }
  },

  onTouchStart(event) {
    if (!this._engine || this.data.showOverlay) return
    const p = this.touchPos(event)
    this._engine.onTouch('start', p.x, p.y)
  },

  onTouchMove(event) {
    if (!this._engine || this.data.showOverlay) return
    const p = this.touchPos(event)
    this._engine.onTouch('move', p.x, p.y)
  },

  onTouchEnd(event) {
    if (!this._engine || this.data.showOverlay) return
    const p = this.touchPos(event)
    this._engine.onTouch('end', p.x, p.y)
  },

  // 贪吃蛇虚拟方向键
  onDirection(event) {
    if (!this._engine || !this._engine.turn || this.data.showOverlay) return
    const d = event.currentTarget.dataset.dir
    const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
    const v = map[d]
    if (v) this._engine.turn(v[0], v[1])
  },

  // 排行榜：只展示本机的历史最高分，不采集任何个人信息
  loadRank() {
    const list = []
    Object.keys(META).forEach((key) => {
      let v = 0
      try { if (typeof wx !== 'undefined' && wx.getStorageSync) v = Number(wx.getStorageSync(META[key].bestKey)) || 0 } catch (e) { /* 忽略 */ }
      list.push({ key: key, icon: META[key].icon, name: META[key].name, best: v })
    })
    this.setData({ rankList: list, showRank: true })
  },

  closeRank() { this.setData({ showRank: false }) },

  // 阻止弹层内容区点击冒泡（WXML 中 catchtap="noop"）
  noop() {},

  onUnload() {
    this._destroyed = true
    if (this._raf && this._caf) this._caf(this._raf)
  },
})
