import { tools } from './tools.js'

const catalog = [
  ['json', '开发', 'JSON 格式化', '校验语法、整理缩进或压缩为一行', '#356fe2', 'M9 3H7q-2 0-2 3v3q0 3-3 3 3 0 3 3v3q0 3 2 3h2m6-18h2q2 0 2 3v3q0 3 3 3-3 0-3 3v3q0 3-2 3h-2'],
  ['yaml', '开发', 'YAML 检查与格式化', '检查文件语法，定位错误并整理缩进', '#128f90', 'M6 3v12q0 2 2 2h3M6 7h5M3 3h6M14 5h7v4h-7zM14 15h7v4h-7z'],
  ['markdown', '文本', 'Markdown 预览', '边写边看，实时预览排版效果', '#7861d9', 'M2 19V5h20v14ZM6 15V9l3 4 3-4v6m5-6v6m-2-2 2 2 2-2'],
  ['regex', '开发', '正则表达式测试', '高亮匹配内容，查看捕获分组', '#da722c', 'M15 3v12M10 6l10 6m0-6-10 6M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'],
  ['image', '图像', '图片压缩', '调整尺寸和画质，导出 WebP 或 JPEG', '#159c75', 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l6-6 5 5 3-3 4 4M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z'],
  ['qr', '图像', '二维码生成', '将链接或文字生成可下载的二维码', '#4766c4', 'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zm12 0v2h3v4h3m0-6v1M14 21h.1'],
  ['color', '图像', '颜色选择器', '选取颜色，复制 HEX、RGB 和 HSL', '#dc588b', 'M12 3a9 9 0 1 0 0 18c3 0 0-5 3-5h2c6 0 5-13-5-13ZM7 12h.2M10 8h.2M15 8h.2M18 12h.2'],
  ['http', '开发', 'HTTP 状态码查询', '按状态码、英文名称或中文含义查找', '#9060cd', 'M4 4h16a1 1 0 0 1 1 1v5H3V5a1 1 0 0 1 1-1ZM3 14h18v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM7 7h1m-1 10h1']
]

const icon = ([, , , , color, path]) => `<span class="lab-icon" style="--accent:${color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></span>`
let dispose

function mount() {
  const root = document.getElementById('lab')
  if (!root || root.dataset.ready) return
  root.dataset.ready = 'true'
  document.querySelector('.type-lab #page-site-info')?.append(root.querySelector('.lab-private'))
  const home = root.querySelector('#lab-home')
  const grid = root.querySelector('#lab-grid')
  const panel = root.querySelector('#lab-tool')
  const query = root.querySelector('#lab-query')
  const filters = root.querySelector('#lab-filters')
  let category = '全部'
  let previousTool
  let cleanup

  function filter() {
    const term = query.value.trim().toLowerCase()
    for (const button of filters.children) button.setAttribute('aria-pressed', button.textContent === category)
    catalog.forEach(([id, group, title, detail], index) => {
      const keywords = id === 'yaml' ? '.yaml .yml' : id
      grid.children[index].hidden = (category !== '全部' && category !== group) || !`${keywords} ${title} ${detail}`.toLowerCase().includes(term)
    })
    root.querySelector('#lab-empty').hidden = Boolean(grid.querySelector('button:not([hidden])'))
  }

  for (const name of ['全部', '开发', '文本', '图像']) {
    const tab = document.createElement('button')
    tab.textContent = name
    tab.onclick = () => { category = name; filter() }
    filters.append(tab)
  }
  for (const item of catalog) {
    const [id, , title, detail] = item
    const card = document.createElement('button')
    card.className = 'lab-card'
    card.innerHTML = `${icon(item)}<span><strong>${title}</strong><small>${detail}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 7 7-7 7"/></svg>`
    card.onclick = () => { location.hash = id }
    grid.append(card)
  }
  query.oninput = filter
  filter()

  async function render() {
    cleanup?.()
    cleanup = null
    panel.replaceChildren()
    const item = catalog.find(([id]) => `#${id}` === location.hash)
    panel.hidden = !item
    home.hidden = Boolean(item)
    if (!item) {
      previousTool?.focus({ preventScroll: true })
      if (previousTool) previousTool.scrollIntoView({ block: 'nearest' })
      return
    }
    const [id, , title, detail] = item
    previousTool = grid.children[catalog.indexOf(item)]
    panel.innerHTML = `<button class="lab-back">← 全部工具</button><div class="lab-sheet"><div class="lab-heading">${icon(item)}<div><h2 tabindex="-1">${title}</h2><small>${detail}</small></div></div><div class="lab-work"></div><div class="lab-feedback" role="status"></div></div>`
    panel.querySelector('.lab-back').onclick = () => {
      history.replaceState(history.state, '', location.pathname + location.search)
      render()
    }
    window.scrollTo(0, 0)
    panel.querySelector('h2').focus({ preventScroll: true })
    const work = panel.querySelector('.lab-work')
    const feedback = panel.querySelector('.lab-feedback')
    const status = (text = '', error = false) => {
      feedback.textContent = text
      feedback.classList.toggle('lab-error', error)
    }
    work.onclick = async event => {
      const target = event.target.closest('[data-copy]')?.dataset.copy
      if (!target) return
      const field = work.querySelector(`#${target}`)
      const text = field.value ?? field.textContent
      if (!text) return status('还没有可复制的内容。', true)
      try {
        await navigator.clipboard.writeText(text)
        status('已复制到剪贴板。')
      } catch {
        field.select?.()
        status('请选中内容后手动复制。', true)
      }
    }
    try {
      const release = await tools[id](work, status)
      if (work.isConnected) cleanup = release
      else release?.()
    } catch { status('工具加载失败，请刷新后重试。', true) }
  }
  window.addEventListener('hashchange', render)
  dispose = () => {
    cleanup?.()
    window.removeEventListener('hashchange', render)
  }
  render()
}

document.addEventListener('pjax:complete', () => {
  dispose?.()
  mount()
})
mount()
