// Canvas 绘图公共工具：主题色、圆角矩形、文本、网格背景
// 所有游戏引擎共用，保证「人生游戏厅」视觉一致（深色底 + pastel 元素）

const PALETTE = {
  bg: '#17152b',
  panel: '#201d3a',
  grid: 'rgba(255,255,255,0.05)',
  ink: '#f4f2ff',
  inkDim: '#9a94b8',
  brand: '#8f7cf0',
  pastel: ['#eeedfe', '#e6f1fb', '#faeeda', '#fbeaf0', '#e1f5ee', '#eaf3de'],
  pastelInk: ['#534ab7', '#185fa5', '#854f0b', '#993556', '#0f6e56', '#3b6d11'],
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function panel(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill || PALETTE.panel
  roundRect(ctx, x, y, w, h, r == null ? 16 : r)
  ctx.fill()
}

function label(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color || PALETTE.ink
  ctx.font = (weight || '600') + ' ' + (size || 14) + 'px sans-serif'
  ctx.textAlign = align || 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(str, x, y)
}

function clear(ctx, w, h) {
  ctx.fillStyle = PALETTE.bg
  ctx.fillRect(0, 0, w, h)
}

module.exports = { PALETTE, roundRect, panel, label, clear }
