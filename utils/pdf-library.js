/**
 * PDF 期刊 · 本地文件层
 *
 * 微信个人主体小程序不支持 web-view，但原生 wx.openDocument 可以直接打开
 * 本地 PDF（微信自带阅读器，支持翻页 / 缩放 / 转发），无需业务域名、无需云端。
 *
 * 流程：wx.chooseMessageFile 从聊天会话选 PDF（可先发给自己 / 文件传输助手）
 *      → 复制到 USER_DATA_PATH/life-pdfs/ 持久目录（不受 10MB saveFile 总额限制）
 *      → 把持久路径写回书架条目 → 点条目用 wx.openDocument 打开。
 *
 * 边界（如实说明）：
 *  - 只能读取用户自己从聊天会话选入的文件，不抓取任何平台、不破解版权保护。
 *  - 本地持久化占小程序存储空间（微信给用户账号一定配额，通常远大于 10MB）；
 *    删除书架条目时会一并删除文件（见 books.removeBook）。
 *  - openDocument 的文件类型必须由微信识别，这里只接受 .pdf，避免打开失败。
 */

const PDF_EXT = ['pdf']
const DIR = 'life-pdfs'
const MAX_FILE_BYTES = 100 * 1024 * 1024 // 单份 100MB，超过微信自身也难打开

function safeWx() { return typeof wx !== 'undefined' ? wx : null }
function baseDir() {
  const w = safeWx()
  return (w && w.env && w.env.USER_DATA_PATH ? w.env.USER_DATA_PATH : '') + '/' + DIR
}
function isPdfName(name) {
  return PDF_EXT.indexOf(String(name || '').split('.').pop().toLowerCase()) >= 0
}

/** 从微信聊天会话选一份 PDF，成功后 done({path, name, size, persisted}) */
function choosePdf(done) {
  const w = safeWx()
  if (!w || typeof w.chooseMessageFile !== 'function') {
    if (w && typeof w.showModal === 'function') {
      w.showModal({
        title: '当前环境不支持选文件',
        content: '请在微信里打开小程序，从聊天会话选择 PDF（可以先发给自己或文件传输助手）。',
        showCancel: false, confirmText: '知道了',
      })
    }
    if (typeof done === 'function') done(null)
    return
  }
  w.chooseMessageFile({
    count: 1, type: 'file', extension: PDF_EXT,
    success: (res) => {
      const f = res && res.tempFiles && res.tempFiles[0]
      if (!f) { if (typeof done === 'function') done(null); return }
      if (!isPdfName(f.name) && !isPdfName(f.path)) {
        if (w.showToast) w.showToast({ title: '请选择 PDF 文件', icon: 'none' })
        if (typeof done === 'function') done(null)
        return
      }
      if (Number(f.size) > MAX_FILE_BYTES) {
        if (w.showToast) w.showToast({ title: '文件过大（>100MB）', icon: 'none' })
        if (typeof done === 'function') done(null)
        return
      }
      persist(f.path, f.name, f.size, (info) => {
        if (typeof done === 'function') done(info)
      })
    },
    fail: (err) => {
      if (err && String(err.errMsg || '').indexOf('cancel') >= 0) {
        if (typeof done === 'function') done(null)
        return
      }
      if (w.showToast) w.showToast({ title: '读取失败，请重新选择', icon: 'none' })
      if (typeof done === 'function') done(null)
    },
  })
}

/** 临时文件 → 持久路径；优先 copyFile 到 USER_DATA_PATH，失败退回临时路径并标注 */
function persist(tempPath, name, size, done) {
  const finish = (path, persisted) => {
    if (typeof done === 'function') done({
      path: path, name: String(name || '期刊.pdf'), size: Number(size) || 0,
      persisted: !!persisted, fileType: 'pdf',
    })
  }
  const w = safeWx()
  const fsm = w && typeof w.getFileSystemManager === 'function' ? w.getFileSystemManager() : null
  const base = baseDir()
  if (!fsm || typeof fsm.copyFile !== 'function' || !base) { finish(tempPath, false); return }
  try {
    try { if (fsm.mkdirSync) fsm.mkdirSync(base, true) } catch (e) { /* 目录已存在 */ }
    const target = base + '/j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.pdf'
    fsm.copyFile({
      srcPath: tempPath, destPath: target,
      success: () => finish(target, true),
      fail: () => finish(tempPath, false),
    })
  } catch (e) { finish(tempPath, false) }
}

/**
 * 用微信自带阅读器打开本地 PDF。
 * 老文件没有 fileType 时按 .pdf 兜底。
 */
function open(pdfPath) {
  const w = safeWx()
  if (!pdfPath) return false
  if (!w || typeof w.openDocument !== 'function') {
    if (w && w.showModal) {
      w.showModal({
        title: '无法预览',
        content: '当前环境不支持打开 PDF，请在微信里打开小程序后重试。',
        showCancel: false,
      })
    }
    return false
  }
  w.openDocument({
    filePath: pdfPath,
    fileType: 'pdf',
    showMenu: true,
    fail: (err) => {
      if (w.showToast) {
        const msg = String((err && err.errMsg) || '')
        w.showToast({ title: msg.indexOf('cancel') >= 0 ? '已取消' : '打开失败，可能文件已失效', icon: 'none' })
      }
    },
  })
  return true
}

/** 删除已持久化的本地 PDF（临时文件不删，交由微信清理） */
function remove(pdfPath) {
  const w = safeWx()
  if (!pdfPath) return
  const base = baseDir()
  if (pdfPath.indexOf(base) !== 0) return
  const fsm = w && typeof w.getFileSystemManager === 'function' ? w.getFileSystemManager() : null
  if (!fsm || typeof fsm.unlink !== 'function') return
  try { fsm.unlink({ filePath: pdfPath, fail: () => {} }) } catch (e) { /* 忽略 */ }
}

function fmtSize(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB'
  return (n / 1024 / 1024).toFixed(1) + ' MB'
}

module.exports = { PDF_EXT, MAX_FILE_BYTES, choosePdf, open, remove, fmtSize, isPdfName }
