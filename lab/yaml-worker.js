import { parseAllDocuments, LineCounter, visit } from './vendor/yaml.js'

const messages = {
  DUPLICATE_KEY: '同一层级的键名不能重复。',
  TAB_AS_INDENT: '请使用空格缩进，不要使用制表符。',
  BAD_INDENT: '缩进不一致，请检查相邻行。',
  MISSING_CHAR: '缺少必要的标点，请检查冒号、引号或括号。',
  UNEXPECTED_TOKEN: '此处有多余的字符或缩进。',
  BLOCK_AS_IMPLICIT_KEY: '请检查键名后的冒号和缩进。',
  MULTILINE_IMPLICIT_KEY: '请检查键名后的冒号和换行。'
}

self.onmessage = ({ data: { text, indent, format } }) => {
  const lines = new LineCounter()
  function report(offset, message) {
    const { line, col } = lines.linePos(offset)
    self.postMessage({ error: `第 ${line} 行，第 ${col} 列：${message}`, offset })
  }
  try {
    const docs = parseAllDocuments(text, { lineCounter: lines, prettyErrors: false, intAsBigInt: true })
    if (!docs.length) return self.postMessage({ error: '没有找到 YAML 文档，请输入配置内容。' })
    const output = []
    let warnings = 0
    for (const doc of docs) {
      const issue = doc.errors[0]
      if (issue) return report(issue.pos[0], messages[issue.code] || issue.message)
      warnings += doc.warnings.length
      const anchors = new Set()
      let missing
      visit(doc, {
        Value(key, node) {
          if (node.anchor) anchors.add(node.anchor)
        },
        Alias(key, node) {
          if (anchors.has(node.source)) return
          missing = node
          return visit.BREAK
        }
      })
      if (missing) return report(missing.range[0], `找不到别名 *${missing.source} 对应的锚点。`)
      if (format) output.push(doc.toString({ indent, lineWidth: 0 }))
    }
    self.postMessage({ count: docs.length, warnings, result: output.join('') })
  } catch (error) { self.postMessage({ error: `无法处理这份 YAML：${error.message}` }) }
}
