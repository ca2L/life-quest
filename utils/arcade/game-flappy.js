// Flappy Bird：点/触屏上升，松开受重力下落；穿过管道 +1 分，碰撞结束。
const { PALETTE, roundRect, panel, label, clear } = require('./draw')

const GRAVITY = 0.34
const FLAP = -6.2
const PIPE_W = 58
const GAP = 132
const SPEED = 2.6

function create() {
  let bird = { x: 0, y: 0, vy: 0, angle: 0 }
  let pipes = []
  let score = 0
  let over = false
  let started = false
  let acc = 0
  let spawnAcc = 0
  let W = 320, H = 460

  function reset() {
    bird.x = W * 0.32
    bird.y = H * 0.42
    bird.vy = 0
    bird.angle = 0
    pipes = []
    score = 0; over = false; started = false; acc = 0; spawnAcc = 0
  }

  function addPipe() {
    const minTop = 48
    const maxTop = H - GAP - 120
    const top = minTop + Math.random() * Math.max(1, maxTop - minTop)
    pipes.push({ x: W + 30, top: top, passed: false })
  }

  function flap() {
    if (over) return
    if (!started) { started = true; addPipe() }
    bird.vy = FLAP
  }

  function update(dt) {
    if (over) return
    const frames = Math.min(3, Math.max(0.2, dt / 16.67))
    if (started) {
      bird.vy += GRAVITY * frames
      bird.y += bird.vy * frames
      bird.angle = Math.max(-0.5, Math.min(1.2, bird.vy / 9))

      spawnAcc += dt
      if (spawnAcc >= 1500) { spawnAcc -= 1500; addPipe() }

      for (let i = 0; i < pipes.length; i++) {
        const p = pipes[i]
        p.x -= SPEED * frames
        if (!p.passed && p.x + PIPE_W < bird.x) { p.passed = true; score += 1 }
        // 碰撞：X 重叠 + Y 不在空隙内
        if (bird.x + 13 > p.x && bird.x - 13 < p.x + PIPE_W) {
          if (bird.y - 12 < p.top || bird.y + 12 > p.top + GAP) over = true
        }
      }
      while (pipes.length && pipes[0].x + PIPE_W < -20) pipes.shift()

      if (bird.y + 12 >= H - 40 || bird.y - 12 <= 0) over = true
    } else {
      bird.y = H * 0.42 + Math.sin(Date.now() / 260) * 8
    }
  }

  reset()

  return {
    name: 'Flappy Bird',
    hint: '点屏幕振翅穿过管道',
    init(ctx, w, h) { W = w; H = h; reset() },
    update(dt) { update(dt) },
    draw(ctx, w, h) {
      W = w; H = h
      clear(ctx, w, h)
      // 地面
      ctx.fillStyle = '#2a2749'
      ctx.fillRect(0, H - 40, W, 40)
      ctx.fillStyle = '#3b6d11'
      ctx.fillRect(0, H - 44, W, 6)
      // 管道
      for (let i = 0; i < pipes.length; i++) {
        const p = pipes[i]
        ctx.fillStyle = '#3b6d11'
        roundRect(ctx, p.x, 0, PIPE_W, p.top, 6); ctx.fill()
        roundRect(ctx, p.x - 4, p.top - 14, PIPE_W + 8, 14, 4); ctx.fill()
        const bottomY = p.top + GAP
        roundRect(ctx, p.x, bottomY, PIPE_W, H - 40 - bottomY, 6); ctx.fill()
        roundRect(ctx, p.x - 4, bottomY, PIPE_W + 8, 14, 4); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        ctx.fillRect(p.x + 12, 8, 8, Math.max(0, p.top - 24))
        ctx.fillRect(p.x + 12, bottomY + 22, 8, Math.max(0, H - 70 - bottomY))
      }
      // 小鸟
      ctx.save()
      ctx.translate(bird.x, bird.y)
      ctx.rotate(bird.angle)
      ctx.fillStyle = '#fac775'
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fbeaf0'
      ctx.beginPath(); ctx.arc(3, -3, 6, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#17152b'
      ctx.beginPath(); ctx.arc(6, -4, 2.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#854f0b'
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-18, 4); ctx.lineTo(-10, 7); ctx.closePath(); ctx.fill()
      ctx.restore()
      if (!started) {
        label(ctx, '点屏幕起飞', W / 2, H * 0.22, 18, PALETTE.ink, 'center', '700')
        label(ctx, '轻点控制高度', W / 2, H * 0.22 + 26, 12, PALETTE.inkDim, 'center', '500')
      }
    },
    onTouch(type, x, y) { if (type === 'start') flap() },
    getScore() { return score },
    isOver() { return over },
    restart() { reset() },
  }
}

module.exports = { create }
