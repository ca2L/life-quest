// flomo 随笔编辑器 · 正文不限字数，图片 / 视频 / 音频可混排
const flomo = require('../../utils/flomo')

Page({
  data: {
    editingId: '',
    text: '',
    tags: [],
    tagInput: '',
    media: [],
    charCount: 0,
    saving: false,
    // 新增标签候选
    tagSuggest: [],
  },

  onLoad(options) {
    const id = options && options.id
    if (!id) return
    const note = flomo.byId(id)
    if (!note) { this.toast('这条随笔已不存在'); return }
    this.setData({
      editingId: note.id,
      text: note.text,
      tags: note.tags,
      media: note.media,
      charCount: note.text.length,
    })
    wx.setNavigationBarTitle({ title: '编辑随笔' })
  },

  onInput(e) {
    const text = (e && e.detail && e.detail.value) || ''
    this.setData({ text, charCount: text.length })
  },

  onTagInput(e) {
    this.setData({ tagInput: (e && e.detail && e.detail.value) || '' })
  },

  // 回车 / 空格 / 逗号提交标签
  commitTag() {
    const raw = String(this.data.tagInput || '').trim()
    if (!raw) return
    const tags = flomo.normalizeTags(this.data.tags.concat(raw.split(/[\s,，]+/)))
    this.setData({ tags, tagInput: '' })
  },

  removeTag(e) {
    const tag = e.currentTarget.dataset.tag
    this.setData({ tags: this.data.tags.filter((t) => t !== tag) })
  },

  // ===== 多模态附件 =====
  addMedia() {
    const self = this
    wx.showActionSheet({
      itemList: ['图片 / 视频（相册或拍摄）', '音频（从聊天会话导入）'],
      success: (r) => {
        if (r.tapIndex === 0) {
          flomo.chooseMedia((items) => self.appendMedia(items), { count: 9, mediaType: ['image', 'video'] })
        } else if (r.tapIndex === 1) {
          flomo.chooseAudio((items) => self.appendMedia(items))
        }
      },
      fail: () => {},
    })
  },

  appendMedia(items) {
    if (!items || !items.length) return
    const media = this.data.media.concat(items)
    this.setData({ media })
    this.toast('已添加 ' + items.length + ' 个附件')
  },

  removeMedia(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ media: this.data.media.filter((m) => m.id !== id) })
  },

  previewImage(e) {
    const path = e.currentTarget.dataset.path
    const imgs = this.data.media.filter((m) => m.type === 'image').map((m) => m.path)
    flomo.previewImage(imgs, path)
  },

  // ===== 保存 =====
  save() {
    if (this.data.saving) return
    const text = String(this.data.text || '').trim()
    if (!text && !this.data.media.length) {
      this.toast('写点什么，或加个附件')
      return
    }
    this.setData({ saving: true })
    // 提交未确认的标签输入
    const tags = flomo.normalizeTags(this.data.tags.concat(
      String(this.data.tagInput || '').split(/[\s,，]+/)
    ))
    let saved
    if (this.data.editingId) {
      saved = flomo.update(this.data.editingId, { text, tags, media: this.data.media })
    } else {
      saved = flomo.add({ text, tags, media: this.data.media })
    }
    this.setData({ saving: false })
    if (!saved) { this.toast('保存失败，请重试'); return }
    wx.showToast({ title: '已保存', icon: 'success', duration: 1200 })
    setTimeout(() => {
      if (typeof wx !== 'undefined' && typeof wx.navigateBack === 'function') wx.navigateBack()
    }, 700)
  },

  cancel() {
    if (typeof wx !== 'undefined' && typeof wx.navigateBack === 'function') wx.navigateBack()
  },

  noop() {},
  toast(title) {
    if (typeof wx !== 'undefined' && typeof wx.showToast === 'function') {
      wx.showToast({ title, icon: 'none', duration: 1600 })
    }
  },
})
