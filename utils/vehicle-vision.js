// 载具拍照识别：调用应用自带的无密钥云服务视觉模型（supportsImages），
// 前端不持有任何模型 Key，图片只在本机读成 base64 后直传云端网关。
//
// 设计取舍：
// 1) 不给模型自由发挥的空间——把 68 个品牌白名单写进 prompt，要求它只从白名单里选，
//    并返回 slug；模型编出来的名字无法匹配时，页面会退回「手动选」而不是瞎猜。
// 2) 大图先压再传：手机原图 3-5MB，base64 后会让请求变得又慢又贵，先压到 1280 宽、质量 80。
// 3) 失败分型给可操作提示：未登录 / 配额 / 网络 / 内容被拦，各自文案不同。

const { cloud } = require('./cloud')
const vehicles = require('./vehicles')

// 视觉能力强且便宜；列表接口明确 supportsImages 的模型才可用，这里固定一个已知可用的
const MODEL = 'glm-5.3-flash'
// 备用：自适应模型同样支持图片输入，主模型被拒时兜底
const FALLBACK_MODEL = 'auto'

const SYSTEM = '你是精准的载具识别助手。你只输出一个 JSON 对象，不输出解释、Markdown 或多余文字。拿不准时降低 confidence，绝不编造不存在的品牌。'

function buildCatalog() {
  return vehicles.recognitionCatalog()
    .map((c) => c.name + '(' + c.key + '): ' + c.brands.join(', '))
    .join('\n')
}

function buildPrompt() {
  return [
    '识别这张照片里最主要的那一台载具（汽车、摩托车、自行车、飞机、火车/轨道交通、卡车客车或工程机械），',
    '并从下面的白名单中选出最匹配的品牌。',
    '',
    '白名单（类目名(类目key): slug(中文名/英文名), ...）：',
    buildCatalog(),
    '',
    '只输出 JSON，格式严格为：',
    '{"category":"白名单里的类目 key","brand":"白名单里的 slug","confidence":0.0到1.0的数字,"reason":"一句中文理由，说明看的是车标/格栅/涂装/舷窗等哪处特征"}',
    '照片里没有可识别载具时输出：{"category":"","brand":"","confidence":0,"reason":"没有识别到载具"}',
  ].join('\n')
}

function wxApi() {
  return typeof wx !== 'undefined' ? wx : null
}

function isImage(path) {
  return /\.(jpe?g|png|webp|gif|bmp)$/i.test(String(path || ''))
}

function fileSizeOf(filePath) {
  return new Promise((resolve) => {
    const w = wxApi()
    if (!w || !w.getFileSystemManager) { resolve(0); return }
    try {
      w.getFileSystemManager().getFileInfo({
        filePath,
        success: (r) => resolve((r && r.size) || 0),
        fail: () => resolve(0),
      })
    } catch (e) { resolve(0) }
  })
}

// 大图先压：目标 1280 宽、质量 80；压缩失败就用原图，不阻塞识别
async function compress(filePath) {
  const w = wxApi()
  if (!w || typeof w.compressImage !== 'function') return filePath
  const size = await fileSizeOf(filePath)
  if (size && size < 900 * 1024) return filePath
  return new Promise((resolve) => {
    w.compressImage({
      src: filePath,
      quality: 80,
      compressedWidth: 1280,
      success: (r) => resolve((r && r.tempFilePath) || filePath),
      fail: () => resolve(filePath),
    })
  })
}

function readDataUrl(filePath) {
  return new Promise((resolve, reject) => {
    const w = wxApi()
    if (!w || !w.getFileSystemManager) { reject(new Error('当前环境不支持读取本地图片')); return }
    w.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success: (r) => {
        const mime = /\.png$/i.test(filePath) ? 'image/png' : 'image/jpeg'
        resolve('data:' + mime + ';base64,' + r.data)
      },
      fail: (err) => reject(new Error('读取图片失败：' + ((err && err.errMsg) || '未知错误'))),
    })
  })
}

function parseJson(text) {
  let s = String(text || '').trim()
  if (!s) return null
  s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  const start = s.indexOf('{')
  const end = s.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try { return JSON.parse(s.slice(start, end + 1)) } catch (e) { return null }
}

function friendlyError(err) {
  const code = (err && (err.code || (err.error && err.error.code))) || ''
  const c = String(code)
  if (c.indexOf('request_stream_required') >= 0) return '识别服务调用方式异常，请稍后重试'
  if (c.indexOf('auth_') === 0) return '识别服务未授权：请确认小程序已登录，或稍后重试'
  if (c.indexOf('quota_') === 0) return '今天的识别额度用完了，明天再试，或先手动浏览品牌'
  if (c.indexOf('gateway_') === 0 || c.indexOf('model_') === 0) return '识别服务暂时不可用，稍后重试'
  if (c.indexOf('internal_') === 0) return '识别服务内部错误，稍后重试'
  if (/timeout|time out/i.test(String((err && err.message) || ''))) return '网络超时，识别没完成，再拍一次试试'
  return (err && err.message) ? String(err.message) : '识别失败，请重试'
}

// 单次调用：把 SSE 里的 content / reasoning_content 分开累计
async function callModel(model, dataUrl) {
  let text = ''
  let reasoning = ''
  for await (const chunk of cloud.llm.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: [
          { type: 'text', text: buildPrompt() },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ],
    stream: true,
    temperature: 1,
  })) {
    const delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta
    if (!delta) continue
    if (delta.content) text += delta.content
    if (delta.reasoning_content) reasoning += delta.reasoning_content
  }
  return { text, reasoning }
}

function retryable(err) {
  const code = String((err && (err.code || (err.error && err.error.code))) || '')
  return /^(request_|model_|gateway_)/.test(code)
}

/**
 * 识别一张载具照片
 * @param {string} filePath 本地临时/持久路径
 * @returns {Promise<{ok:boolean, brand:object|null, category:string, confidence:number, reason:string, error?:string}>}
 */
async function recognize(filePath) {
  if (!filePath || !isImage(filePath)) {
    return { ok: false, error: '请选择一张图片' }
  }
  let dataUrl = ''
  try {
    const compressed = await compress(filePath)
    dataUrl = await readDataUrl(compressed)
  } catch (e) {
    return { ok: false, error: e.message || '读取图片失败' }
  }

  let text = ''
  let reasoning = ''
  try {
    const first = await callModel(MODEL, dataUrl)
    text = first.text
    reasoning = first.reasoning
  } catch (err) {
    if (!retryable(err)) return { ok: false, error: friendlyError(err) }
    // 指定模型不可用 / 参数被拒：退到自适应模型（同样支持图片输入）再来一次
    try {
      const second = await callModel(FALLBACK_MODEL, dataUrl)
      text = second.text
      reasoning = second.reasoning
    } catch (err2) {
      return { ok: false, error: friendlyError(err2) }
    }
  }

  // 思考型模型可能把结果写进 reasoning，两条路都试一次
  const parsed = parseJson(text) || parseJson(reasoning)
  if (!parsed) {
    return { ok: false, error: '没看懂模型返回的结果，再拍一次或换个角度' }
  }
  const brand = vehicles.matchGuess({
    slug: parsed.brand || parsed.slug,
    brand: parsed.brand,
    name: parsed.name,
    brandEn: parsed.brandEn,
  })
  const confidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0))
  return {
    ok: true,
    brand,
    category: String(parsed.category || (brand && brand.cat) || ''),
    confidence,
    reason: String(parsed.reason || ''),
    rawBrand: String(parsed.brand || ''),
  }
}

module.exports = { recognize, MODEL, parseJson, friendlyError, buildPrompt }
