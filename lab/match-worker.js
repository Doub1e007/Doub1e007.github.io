self.onmessage = ({ data: { pattern, flags, original } }) => {
  try {
    const regex = new RegExp(pattern, flags)
    const first = !regex.global && regex.exec(original)
    const list = regex.global ? original.matchAll(regex) : first ? [first] : []
    const matches = []
    for (const match of list) {
      if (matches.length === 500) return self.postMessage({ matches, truncated: true })
      matches.push([match.index, match[0], match.slice(1, 21).map(group => group?.slice(0, 200))])
    }
    self.postMessage({ matches })
  } catch (error) { self.postMessage({ error: error.message }) }
}
