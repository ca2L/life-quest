// 贪吃蛇：网格步进，滑动或方向键控制。吃到食物 +10 分，撞墙/撞自己结束。
const { PALETTE, roundRect, panel, label, clear } = require('./draw')

const COLS = 18
const ROWS = 24

function create() {
  let snake = []
  let dir = { x: 0, y: -1 }
  let pending = { x: 0, y: -1 }
  let food = { x: 0, y: 0 }
  let score = 0
  let over = false
  let acc = 0
  let stepMs = 150
  let start = null
  let W = 320, H = 420

  function placeFood() {
    const free = []
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!snake.some((s) => s.x === x && s.y === y)) free.push({ x: x, y: y })
      }
    }
    food = free.length ? free[Math.floor(Math.random() * free.length)] : { x: 0, y: 0 }
  }

  function reset() {
    const cx = Math.floor(COLS / 2)
    const cy = Math.floor(ROWS / 2)
    // 头朝上，身体依次排在头的下方，第一步必须走到空格，不能撞到自己
    snake = [{ x: cx, y: cy }, { x: cx, y: cy + 1 }, { x: cx, y: cy + 2 }]
    dir = { x: 0, y: -1 }
    pending = { x: 0, y: -1 }
    score = 0; over = false; acc = 0; stepMs = 150; start = null
    placeFood()
  }

  function step() {
    dir = pending
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y }
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) { over = true; return }
    if (snake.some((s) => s.x === head.x && s.y === head.y)) { over = true; return }
    snake.unshift(head)
    if (head.x === food.x && head.y === food.y) {
      score += 10
      stepMs = Math.max(80, stepMs - 3)
      placeFood()
    } else {
      snake.pop()
    }
  }

  function turn(x, y) {
    if (x === -dir.x && y === -dir.y) return
    pending = { x: x, y: y }
  }

  reset()

  return {
    name: '贪吃蛇',
    hint: '滑动屏幕或使用下方方向键',
    init(ctx, w, h) { W = w; H = h },
    update(dt) {
      if (over) return
      acc += dt
      if (acc >= stepMs) { acc -= stepMs; step() }
    },
    draw(ctx, w, h) {
      W = w; H = h
      clear(ctx, w, h)
      const pad = 12
      const cell = Math.min((w - pad * 2) / COLS, (h - pad * 2) / ROWS)
      const gw = cell * COLS
      const gh = cell * ROWS
      const ox = (w - gw) / 2
      const oy = (h - gh) / 2
      panel(ctx, ox - 6, oy - 6, gw + 12, gh + 12, 14, '#201d3a')
      // 网格底纹
      ctx.strokeStyle = 'rgba(255,255,255,0.035)'
      ctx.lineWidth = 1
      for (let c = 0; c <= COLS; c++) {
        ctx.beginPath(); ctx.moveTo(ox + c * cell, oy); ctx.lineTo(ox + c * cell, oy + gh); ctx.stroke()
      }
      for (let r = 0; r <= ROWS; r++) {
        ctx.beginPath(); ctx.moveTo(ox, oy + r * cell); ctx.lineTo(ox + gw, oy + r * cell); ctx.stroke()
      }
      // 食物
      ctx.fillStyle = '#f4c0d1'
      roundRect(ctx, ox + food.x * cell + cell * 0.16, oy + food.y * cell + cell * 0.16, cell * 0.68, cell * 0.68, cell * 0.22)
      ctx.fill()
      // 蛇身
      for (let i = snake.length - 1; i >= 0; i--) {
        const s = snake[i]
        const isHead = i === 0
        ctx.fillStyle = isHead ? '#9fe1cb' : (i % 2 ? '#cecbf6' : '#b5d4f4')
        roundRect(ctx, ox + s.x * cell + 1.5, oy + s.y * cell + 1.5, cell - 3, cell - 3, cell * 0.26)
        ctx.fill()
        if (isHead) {
          ctx.fillStyle = '#0b4a38'
          const ex = ox + s.x * cell + cell / 2 + dir.x * cell * 0.16
          const ey = oy + s.y * cell + cell / 2 + dir.y * cell * 0.16
          ctx.beginPath()
          ctx.arc(ex - 2, ey, 1.6, 0, Math.PI * 2)
          ctx.arc(ex + 2, ey, 1.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    },
    onTouch(type, x, y) {
      if (type === 'start') { start = { x: x, y: y }; return }
      if (type === 'end' && start) {
        const dx = x - start.x
        const dy = y - start.y
        start = null
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return
        if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0)
        else turn(0, dy > 0 ? 1 : -1)
      }
    },
    turn(x, y) { turn(x, y) },
    getScore() { return score },
    isOver() { return over },
    restart() { reset() },
  }
}

module.exports = { create }
