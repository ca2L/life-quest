// 打砖块：滑动控制挡板，球反弹击碎砖块。漏球 -1 命，命尽结束；砖块清空过关重排。
const { PALETTE, roundRect, panel, label, clear } = require('./draw')

const BRICK_COLS = 7
const BRICK_ROWS = 5

function create() {
  let ball = { x: 160, y: 300, vx: 0, vy: 0 }
  let paddle = { x: 160, w: 78 }
  let bricks = []
  let score = 0
  let lives = 3
  let over = false
  let started = false
  let W = 320, H = 420

  function buildBricks() {
    bricks = []
    const cols = BRICK_COLS
    const bw = (W - 24 - (cols - 1) * 6) / cols
    const bh = 18
    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({
          x: 12 + c * (bw + 6),
          y: 46 + r * (bh + 6),
          w: bw,
          h: bh,
          alive: true,
          tint: (r + c) % PALETTE.pastel.length,
        })
      }
    }
  }

  function serve() {
    started = false
    ball.x = paddle.x
    ball.y = H - 40
    ball.vx = 0
    ball.vy = 0
  }

  function launch() {
    if (started || over) return
    started = true
    const angle = (Math.random() * 0.8 - 0.4)
    const speed = 4.2
    ball.vx = Math.sin(angle) * speed
    ball.vy = -Math.cos(angle) * speed
  }

  function reset(full) {
    score = 0; lives = 3; over = false
    paddle.x = W / 2
    buildBricks()
    serve()
  }

  function paddleY() { return H - 30 }

  function update(dt) {
    if (over) return
    const frames = Math.min(3, Math.max(0.2, dt / 16.67))
    paddle.x = Math.max(paddle.w / 2, Math.min(W - paddle.w / 2, paddle.x))
    if (!started) { ball.x = paddle.x; ball.y = paddleY() - 10; return }

    ball.x += ball.vx * frames
    ball.y += ball.vy * frames

    if (ball.x < 6) { ball.x = 6; ball.vx = Math.abs(ball.vx) }
    if (ball.x > W - 6) { ball.x = W - 6; ball.vx = -Math.abs(ball.vx) }
    if (ball.y < 6) { ball.y = 6; ball.vy = Math.abs(ball.vy) }

    // 挡板反弹：按落点偏移改变出射角
    const py = paddleY()
    if (ball.vy > 0 && ball.y + 6 >= py && ball.y <= py + 12 &&
      ball.x >= paddle.x - paddle.w / 2 - 6 && ball.x <= paddle.x + paddle.w / 2 + 6) {
      ball.y = py - 6
      const hit = (ball.x - paddle.x) / (paddle.w / 2)
      const angle = Math.max(-1.0, Math.min(1.0, hit * 1.1))
      const speed = Math.min(7.5, Math.hypot(ball.vx, ball.vy) + 0.08)
      ball.vx = Math.sin(angle) * speed
      ball.vy = -Math.abs(Math.cos(angle) * speed)
    }

    // 砖块碰撞
    for (let i = 0; i < bricks.length; i++) {
      const b = bricks[i]
      if (!b.alive) continue
      if (ball.x + 6 > b.x && ball.x - 6 < b.x + b.w && ball.y + 6 > b.y && ball.y - 6 < b.y + b.h) {
        b.alive = false
        score += 10
        // 从砖块较短的重叠轴反弹
        const overlapX = Math.min(ball.x + 6 - b.x, b.x + b.w - (ball.x - 6))
        const overlapY = Math.min(ball.y + 6 - b.y, b.y + b.h - (ball.y - 6))
        if (overlapX < overlapY) ball.vx = -ball.vx
        else ball.vy = -ball.vy
        break
      }
    }

    if (bricks.every((b) => !b.alive)) { buildBricks(); ball.vy = Math.abs(ball.vy) }

    if (ball.y > H + 12) {
      lives -= 1
      if (lives <= 0) { over = true; return }
      serve()
    }
  }

  reset()

  return {
    name: '打砖块',
    hint: '左右滑动移动挡板 · 点屏幕发球',
    init(ctx, w, h) { W = w; H = h; paddle.x = W / 2; buildBricks(); serve() },
    update(dt) { update(dt) },
    draw(ctx, w, h) {
      W = w; H = h
      clear(ctx, w, h)
      const py = paddleY()
      // 砖块
      for (let i = 0; i < bricks.length; i++) {
        const b = bricks[i]
        if (!b.alive) continue
        ctx.fillStyle = PALETTE.pastel[b.tint]
        roundRect(ctx, b.x, b.y, b.w, b.h, 5)
        ctx.fill()
      }
      // 挡板
      ctx.fillStyle = '#9fe1cb'
      roundRect(ctx, paddle.x - paddle.w / 2, py, paddle.w, 12, 6)
      ctx.fill()
      // 球
      ctx.fillStyle = '#f4f2ff'
      ctx.beginPath()
      ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2)
      ctx.fill()
      if (!started && !over) {
        label(ctx, '点屏幕发球', W / 2, py - 34, 15, PALETTE.inkDim, 'center', '600')
      }
    },
    onTouch(type, x, y) {
      if (type === 'start' || type === 'move') {
        paddle.x = x
        if (type === 'start') launch()
      }
    },
    getScore() { return score },
    getLives() { return lives },
    isOver() { return over },
    restart() { reset() },
  }
}

module.exports = { create }
