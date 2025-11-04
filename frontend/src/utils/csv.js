export function toCSV(rows, headerOrder){
  if(!rows?.length) return ""
  const headers = headerOrder ?? Object.keys(rows[0])
  const esc = v => {
    if(v === null || v === undefined) return ""
    const s = String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s
  }
  const lines = []
  lines.push(headers.map(esc).join(","))
  for(const row of rows){
    lines.push(headers.map(h => esc(row[h])).join(","))
  }
  return lines.join("\n")
}

export function downloadText(filename, text){
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const csvUtils = { toCSV, downloadText }
export default csvUtils
