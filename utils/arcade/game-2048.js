// 2048：滑动合并，目标 2048。引擎接口与 arcade 页面统一。
const { PALETTE, roundRect, panel, label, clear } = require('./draw')

const TILE = {
  0: ['#2a2749', '#6b6493'],
  2: ['#eeedfe', '#534ab7'],
  4: ['#e6f1fb', '#185fa5'],
  8: ['#faeeda', '#854f0b'],
  16: ['#fbeaf0', '#993556'],
  32: ['#e1f5ee', '#0f6e56'],
  64: ['#eaf3de', '#3b6d11'],
  128: ['#cecbf6', '#2f2a6b'],
  256: ['#b5d4f4', '#12406e'],
  512: ['#fac775', '#5a3a06'],
  1024: ['#f4c0d1', '#6b1f3c'],
  2048: ['#9fe1cb', '#0b4a38'],
}

function create() {
  let grid = []
  let score = 0
  let over = false
  let won = false
  let keepGoing = false
  let start = null
  let W = 320, H = 320

  function reset() {
    grid = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
    score = 0; over = false; won = false; keepGoing = false; start = null
    spawn(); spawn()
  }

  function spawn() {
    const empty = []
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!grid[r][c]) empty.push([r, c])
    if (!empty.length) return
    const cell = empty[Math.floor(Math.random() * empty.length)]
    grid[cell[0]][cell[1]] = Math.random() < 0.9 ? 2 : 4
  }

  function line(arr) {
    const vals = arr.filter((v) => v)
    const out = []
    let gained = 0
    for (let i = 0; i < vals.length; i++) {
      if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
        const v = vals[i] * 2
        out.push(v); gained += v; i++
      } else {
        out.push(vals[i])
      }
    }
    while (out.length < 4) out.push(0)
    return { out: out, gained: gained }
  }

  function canMove() {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!grid[r][c]) return true
        if (c < 3 && grid[r][c] === grid[r][c + 1]) return true
        if (r < 3 && grid[r][c] === grid[r + 1][c]) return true
      }
    }
    return false
  }

  function move(dir) {
    if (over || (won && !keepGoing)) return false
    let changed = false
    let gained = 0
    for (let i = 0; i < 4; i++) {
      let arr
      if (dir === 'left') arr = [grid[i][0], grid[i][1], grid[i][2], grid[i][3]]
      else if (dir === 'right') arr = [grid[i][3], grid[i][2], grid[i][1], grid[i][0]]
      else if (dir === 'up') arr = [grid[0][i], grid[1][i], grid[2][i], grid[3][i]]
      else arr = [grid[3][i], grid[2][i], grid[1][i], grid[0][i]]
      const res = line(arr)
      for (let j = 0; j < 4; j++) {
        let target
        if (dir === 'left') target = [i, j]
        else if (dir === 'right') target = [i, 3 - j]
        else if (dir === 'up') target = [j, i]
        else target = [3 - j, i]
        if (grid[target[0]][target[1]] !== res.out[j]) changed = true
        grid[target[0]][target[1]] = res.out[j]
      }
      gained += res.gained
    }
    if (!changed) return false
    score += gained
    spawn()
    if (!won && grid.some((row) => row.indexOf(2048) >= 0)) won = true
    if (!canMove()) over = true
    return true
  }

  reset()

  return {
    name: '2048',
    hint: '上下左右滑动合并方块',
    init(ctx, w, h) { W = w; H = h },
    update() {},
    draw(ctx, w, h) {
      W = w; H = h
      clear(ctx, w, h)
      const pad = Math.min(w, h) * 0.05
      const gap = pad * 0.28
      const size = (Math.min(w, h) - pad * 2 - gap * 3) / 4
      const ox = (w - (size * 4 + gap * 3)) / 2
      const oy = (h - (size * 4 + gap * 3)) / 2
      panel(ctx, ox - gap, oy - gap, size * 4 + gap * 5, size * 4 + gap * 5, 18, '#201d3a')
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const x = ox + c * (size + gap)
          const y = oy + r * (size + gap)
          const v = grid[r][c]
          const colors = TILE[v] || TILE[2048]
          ctx.fillStyle = colors[0]
          roundRect(ctx, x, y, size, size, 12)
          ctx.fill()
          if (v) {
            const fs = v < 100 ? size * 0.42 : v < 1000 ? size * 0.34 : size * 0.28
            label(ctx, String(v), x + size / 2, y + size / 2, fs, colors[1], 'center', '700')
          }
        }
      }
    },
    onTouch(type, x, y) {
      if (type === 'start') { start = { x: x, y: y }; return }
      if (type === 'end' && start) {
        const dx = x - start.x
        const dy = y - start.y
        start = null
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left')
        else move(dy > 0 ? 'down' : 'up')
      }
    },
    getScore() { return score },
    isOver() { return over },
    isWin() { return won && !keepGoing },
    continueAfterWin() { keepGoing = true },
    restart() { reset() },
  }
}

module.exports = { create }
