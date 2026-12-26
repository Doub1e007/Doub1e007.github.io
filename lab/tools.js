import { image, color, qr } from './visual.js'
import { http } from './http.js'
import { yaml } from './yaml.js'

const field = (id, label, extra = '') => `<label>${label}<textarea id="${id}" spellcheck="false" ${extra}></textarea></label>`
const copy = id => `<button data-copy="${id}">复制结果</button>`

function json(work, status) {
  work.innerHTML = `<div class="lab-pair">${field('raw','输入 JSON','placeholder="粘贴 JSON 内容"')}${field('formatted','输出','readonly')}</div>
    <div class="lab-actions"><button class="primary">格式化</button><select aria-label="缩进"><option value="2">2 空格</option><option value="4">4 空格</option></select><button id="minify">压缩</button>${copy('formatted')}<button id="clear">清空</button></div>`
  const [raw, formatted] = work.querySelectorAll('textarea')
  function format(spaces) {
    formatted.value = ''
    try {
      JSON.parse(raw.value)
      const tokens = raw.value.match(/"(?:[^"\\]|\\.)*"|[^\s"{}[\],:]+|[{}[\],:]/g)
      let depth = 0
      let size = 0
      const newline = () => spaces ? '\n' + ' '.repeat(depth * spaces) : ''
      formatted.value = tokens.map((token, index) => {
        let part = token
        if (token === '{' || token === '[') {
          if (!['}', ']'].includes(tokens[index + 1])) { depth++; part += newline() }
        } else if (token === '}' || token === ']') {
          if (!['{', '['].includes(tokens[index - 1])) { depth--; part = newline() + token }
        } else if (token === ',') part += newline()
        else if (token === ':' && spaces) part += ' '
        size += part.length
        if (size > 5000000) throw new Error('输出过长，请减少内容或缩进。')
        return part
      }).join('')
      status('JSON 语法正确。')
    } catch (error) { status(`无法处理：${error.message}`, true) }
  }
  work.querySelector('.primary').onclick = () => format(Number(work.querySelector('select').value))
  work.querySelector('#minify').onclick = () => format(0)
  raw.oninput = () => { formatted.value = ''; status() }
  work.querySelector('#clear').onclick = () => { raw.value = ''; raw.oninput(); raw.focus() }
}

async function markdown(work, status) {
  const [{ marked }, { default: purify }] = await Promise.all([import('./vendor/marked.js'), import('./vendor/purify.js')])
  work.innerHTML = `<div class="lab-pair">${field('source','Markdown','maxlength="100000"')}<div>实时预览<iframe sandbox title="Markdown 预览"></iframe></div></div>
    <div class="lab-actions"><button data-copy="source">复制原文</button><button id="clear">清空</button><small>预览不加载外部图片或链接。</small></div>`
  const source = work.querySelector('textarea')
  source.value = '# 你好，世界！\n\n这里支持 **加粗**、列表和 `行内代码`。\n\n- 写下想法\n- 实时预览'
  const frame = work.querySelector('iframe')
  let timer
  function update() {
    try {
      const html = purify.sanitize(marked.parse(source.value), {
        ALLOWED_TAGS: 'p h1 h2 h3 h4 h5 h6 hr br em strong del blockquote ul ol li pre code table thead tbody tr th td'.split(' '),
        ALLOWED_ATTR: []
      })
      frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>body{font:15px/1.7 system-ui;color:#24324a;margin:18px;overflow-wrap:anywhere}h1,h2,h3{margin-top:0}pre,code,blockquote{padding:4px;background:#eef3fa}pre{white-space:pre-wrap}td,th{border:1px solid #cbd5e1;padding:5px}table{border-collapse:collapse}</style>${html}`
      status()
    } catch { status('无法预览，请检查内容。', true) }
  }
  source.oninput = () => { clearTimeout(timer); timer = setTimeout(update, 120) }
  work.querySelector('#clear').onclick = () => { source.value = ''; update(); source.focus() }
  update()
  return () => clearTimeout(timer)
}

function regex(work, status) {
  work.innerHTML = `<div class="lab-actions"><label class="lab-grow">表达式（不带 /）<input id="pattern" maxlength="1500" value="([a-z]+)-(\\d+)"></label><label>标志<input id="flags" value="gi" size="6" maxlength="8"></label><button class="primary">测试</button></div>
    <div class="lab-pair">${field('text','测试文本','maxlength="100000"')}<div>匹配结果<pre class="lab-result"></pre></div></div><div class="lab-groups"></div>`
  const text = work.querySelector('textarea')
  const result = work.querySelector('pre')
  const groups = work.querySelector('.lab-groups')
  text.value = 'item-123 / demo-456 / end'
  let worker, timer
  function stop() { clearTimeout(timer); worker?.terminate() }
  function run() {
    stop()
    result.replaceChildren()
    groups.replaceChildren()
    const pattern = work.querySelector('#pattern').value
    const flags = work.querySelector('#flags').value
    const original = text.value
    if (!pattern) return status('请输入表达式。')
    status('正在匹配…')
    worker = new Worker('/lab/match-worker.js')
    timer = setTimeout(() => { stop(); status('匹配超时，已停止。请简化表达式。', true) }, 1200)
    worker.onerror = () => { stop(); status('无法启动匹配，请刷新后重试。', true) }
    worker.onmessage = ({ data }) => {
      stop()
      if (data.error) return status(data.error, true)
      let cursor = 0
      for (const [index, match, captures] of data.matches) {
        const mark = document.createElement('mark')
        mark.textContent = match || '∅'
        result.append(original.slice(cursor, index), mark)
        cursor = index + match.length
        if (captures.length) {
          const row = document.createElement('div')
          row.textContent = `位置 ${index} · ${captures.map((group, offset) => `$${offset + 1}: ${group ?? '未匹配'}`).join('  ')}`
          groups.append(row)
        }
      }
      result.append(original.slice(cursor))
      status(data.truncated ? '仅显示前 500 处匹配。' : `匹配 ${data.matches.length} 处。`)
    }
    worker.postMessage({ pattern, flags, original })
  }
  work.oninput = () => { stop(); timer = setTimeout(run, 300) }
  work.querySelector('button').onclick = run
  run()
  return stop
}

export const tools = { json, yaml, markdown, regex, image, qr, color, http }
