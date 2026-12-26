function download(url, filename) {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
}

export function image(work, status) {
  work.innerHTML = `<label class="lab-file">选择 JPG、PNG 或 WebP 图片（最大 25 MB）<input type="file" accept="image/jpeg,image/png,image/webp"></label>
    <div class="lab-actions"><label>最长边（像素）<input type="number" min="1" max="8192" value="1920"></label>
    <label>画质 <output>80%</output><input type="range" min="5" max="100" value="80"></label>
    <label>导出格式<select><option value="webp">WebP</option><option value="jpeg">JPEG（白底）</option></select></label>
    <button class="primary" disabled>下载图片</button></div><img class="lab-photo no-lightbox" alt="压缩预览" hidden>`
  const [picker, length, quality] = work.querySelectorAll('input')
  const format = work.querySelector('select')
  const photo = work.querySelector('img')
  const save = work.querySelector('button')
  const size = bytes => `${(bytes / 1024).toFixed(1)} KB`
  let bitmap, url, timer, revision = 0
  function reset() {
    clearTimeout(timer)
    revision++
    if (url) URL.revokeObjectURL(url)
    url = null
    save.disabled = true
    photo.hidden = true
  }
  async function compress() {
    if (!bitmap) return
    if (!length.value || !length.validity.valid) return status('最长边应为 1 到 8192 的整数。', true)
    const version = revision
    const ratio = Math.min(1, Number(length.value) / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
    if (canvas.width * canvas.height > 16000000) return status('输出尺寸太大，请降低最长边。', true)
    const context = canvas.getContext('2d')
    if (format.value === 'jpeg') {
      context.fillStyle = 'white'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const mime = `image/${format.value}`
    const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, quality.value / 100))
    if (version !== revision) return
    if (blob?.type !== mime) return status('浏览器不支持此输出，请更换格式。', true)
    const file = picker.files[0]
    url = URL.createObjectURL(blob)
    photo.src = url
    photo.hidden = false
    save.disabled = false
    save.onclick = () => download(url, `${file.name.replace(/\.[^.]+$/, '')}-compressed.${format.value}`)
    status(`${canvas.width} × ${canvas.height} · ${size(file.size)} → ${size(blob.size)} · ${blob.size >= file.size ? '未变小，请降低画质或尺寸' : `节省 ${Math.round(100 - blob.size * 100 / file.size)}%`}`)
  }
  picker.onchange = async () => {
    reset()
    bitmap?.close()
    bitmap = null
    const file = picker.files[0]
    if (!file) return status()
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 25 * 1024 * 1024) return status('请选择 25 MB 以内的 JPG、PNG 或 WebP 图片。', true)
    status('正在处理…')
    try {
      const next = await createImageBitmap(file)
      if (!work.isConnected || file !== picker.files[0]) return next.close()
      bitmap = next
      reset()
      await compress()
    } catch { status('无法读取图片，请检查文件。', true) }
  }
  for (const control of [quality, length, format]) control.oninput = () => {
    reset()
    work.querySelector('output').textContent = `${quality.value}%`
    timer = setTimeout(compress, 160)
  }
  return () => { reset(); bitmap?.close() }
}

export async function qr(work, status) {
  const { default: qrcode } = await import('./vendor/qr.js')
  qrcode.stringToBytes = text => Array.from(new TextEncoder().encode(text))
  work.innerHTML = `<div class="lab-pair"><div><label>文字或链接<textarea maxlength="2400" placeholder="请输入文字或网址"></textarea></label>
    <div class="lab-actions"><button class="primary">生成二维码</button><button disabled>下载 PNG</button></div></div><div class="lab-qr"><canvas aria-label="二维码预览" hidden></canvas><span>二维码预览</span></div></div>`
  const input = work.querySelector('textarea')
  const canvas = work.querySelector('canvas')
  const placeholder = work.querySelector('span')
  const [generate, save] = work.querySelectorAll('button')
  input.oninput = () => { canvas.hidden = true; placeholder.hidden = false; save.disabled = true; status() }
  generate.onclick = () => {
    if (!input.value.trim()) return status('请输入文字或链接。', true)
    const code = qrcode(0, 'M')
    try {
      code.addData(input.value)
      code.make()
    } catch { return status('内容过长，请缩短后再试。', true) }
    const count = code.getModuleCount()
    const scale = Math.max(4, Math.ceil(512 / (count + 8)))
    canvas.width = canvas.height = (count + 8) * scale
    const context = canvas.getContext('2d')
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = 'black'
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (code.isDark(row, col)) context.fillRect((col + 4) * scale, (row + 4) * scale, scale, scale)
      }
    }
    placeholder.hidden = true
    canvas.hidden = false
    save.disabled = false
    status('已生成二维码，下载前可用手机扫码确认。')
  }
  save.onclick = () => download(canvas.toDataURL(), 'qrcode.png')
}

export function color(work, status) {
  work.innerHTML = `<div class="lab-pair"><label>点击色块选色<input type="color" value="#4679ed"></label><div class="lab-colors">${['HEX','RGB','HSL'].map(name => `<div class="lab-actions"><label class="lab-grow">${name}<input id="${name}" ${name === 'HEX' ? 'maxlength="7"' : 'readonly'}></label><button data-copy="${name}">复制</button></div>`).join('')}</div></div>`
  const [picker, hex, rgb, hsl] = work.querySelectorAll('input')
  function update() {
    const channels = picker.value.slice(1).match(/../g).map(value => parseInt(value, 16))
    const [red, green, blue] = channels.map(value => value / 255)
    const high = Math.max(red, green, blue)
    const low = Math.min(red, green, blue)
    const delta = high - low
    const light = (high + low) / 2
    const saturation = delta ? delta / (1 - Math.abs(2 * light - 1)) : 0
    const hue = !delta ? 0 : high === red ? (green - blue) / delta : high === green ? (blue - red) / delta + 2 : (red - green) / delta + 4
    rgb.value = `rgb(${channels.join(', ')})`
    hsl.value = `hsl(${Math.round(hue * 60 + 360) % 360}, ${Math.round(100 * saturation)}%, ${Math.round(100 * light)}%)`
    status()
  }
  picker.oninput = () => { hex.value = picker.value.toUpperCase(); update() }
  hex.oninput = () => {
    if (!/^#?[\da-f]{6}$/i.test(hex.value)) {
      rgb.value = hsl.value = ''
      return status('请输入六位十六进制颜色，例如 #4679ED。', true)
    }
    picker.value = '#' + hex.value.replace('#', '')
    update()
  }
  picker.oninput()
}
