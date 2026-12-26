export function yaml(work, status) {
  work.innerHTML = `<div class="lab-actions">
    <input type="file" accept=".yaml,.yml" hidden>
    <button id="yaml-open">选择文件</button><small class="lab-grow" id="yaml-name">支持 .yaml 和 .yml，最大 1 MB</small>
    <button id="yaml-clear">清空</button></div>
    <div class="lab-pair lab-yaml"><label>原始 YAML<textarea id="yaml-source" spellcheck="false" placeholder="粘贴 YAML，或选择本地文件"></textarea></label>
    <div class="lab-actions"><button id="yaml-check">检查语法</button>
    <select aria-label="缩进宽度"><option value="2">2 空格</option><option value="4">4 空格</option></select>
    <button class="primary">格式化</button></div>
    <label>格式化结果<textarea id="yaml-output" readonly spellcheck="false" placeholder="格式化后，结果将显示在这里"></textarea></label>
    <div class="lab-actions"><button data-copy="yaml-output" disabled>复制结果</button><button id="yaml-save" disabled>下载文件</button></div></div>`
  work.querySelector('.lab-yaml .lab-actions').after(work.parentElement.querySelector('.lab-feedback'))
  const picker = work.querySelector('input')
  const name = work.querySelector('#yaml-name')
  const hint = name.textContent
  const [source, output] = work.querySelectorAll('textarea')
  const indent = work.querySelector('select')
  const copy = work.querySelector('[data-copy]')
  const save = work.querySelector('#yaml-save')
  const limit = 1024 * 1024
  let filename = 'formatted.yaml'
  let worker, timer, revision = 0

  function stop() {
    revision++
    clearTimeout(timer)
    worker?.terminate()
  }
  function reset() {
    stop()
    save.disabled = copy.disabled = true
    output.value = ''
    status()
  }
  function run(format) {
    reset()
    const text = source.value
    if (!text.trim()) return status('请先输入 YAML 或选择文件。', true)
    if (new Blob([text]).size > limit) return status('内容超过 1 MB，请分段处理。', true)
    status(format ? '正在格式化…' : '正在检查…')
    worker = new Worker('/lab/yaml-worker.js', { type: 'module' })
    worker.onerror = () => { stop(); status('无法加载 YAML 工具，请刷新页面重试。', true) }
    timer = setTimeout(() => { stop(); status('处理超时，请减少内容或嵌套层数。', true) }, 6000)
    worker.onmessage = ({ data }) => {
      stop()
      if (data.error) {
        if (data.offset != null) {
          source.focus({ preventScroll: true })
          source.setSelectionRange(data.offset, data.offset + 1)
          const line = text.slice(0, data.offset).split('\n').length
          source.scrollTop = (line - 1) * parseFloat(getComputedStyle(source).lineHeight) - source.clientHeight / 2
        }
        return status(data.error, true)
      }
      if (format) {
        output.value = data.result
        save.disabled = copy.disabled = false
      }
      const warning = data.warnings ? `有 ${data.warnings} 条解析警告，请核对结果。` : ''
      status(`${format ? '已格式化' : '语法检查通过'}，共 ${data.count} 份文档。${warning}`)
    }
    worker.postMessage({ text, format, indent: Number(indent.value) })
  }
  source.oninput = indent.onchange = reset
  work.querySelector('#yaml-open').onclick = () => picker.click()
  picker.onchange = async () => {
    const file = picker.files[0]
    picker.value = ''
    if (!file) return
    reset()
    if (!/\.ya?ml$/i.test(file.name) || file.size > limit) return status('请选择 1 MB 以内的 .yaml 或 .yml 文件。', true)
    const version = revision
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      if (version !== revision) return
      name.textContent = file.name
      filename = file.name.replace(/(\.ya?ml)$/i, '-formatted$1')
      source.value = text
      run(false)
    } catch { if (version === revision) status('读取失败，请确认文件采用 UTF-8 编码。', true) }
  }
  work.querySelector('#yaml-check').onclick = () => run(false)
  work.querySelector('.primary').onclick = () => run(true)
  work.querySelector('#yaml-clear').onclick = () => {
    reset()
    source.value = ''
    name.textContent = hint
    filename = 'formatted.yaml'
    source.focus()
  }
  save.onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([output.value], { type: 'application/yaml;charset=utf-8' }))
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return stop
}
