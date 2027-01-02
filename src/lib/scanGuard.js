// A resemblance key is for warnings only. Never store it as a voucher code.
function visualKey113(code) {
  return code.replace(/[O]/g,'0').replace(/[IL]/g,'1').replace(/S/g,'5').replace(/B/g,'8').replace(/Z/g,'2')
}
export function reviewedRows113(rows, existing, normalize) {
  const index = new Map()
  const add = code => {
    const shape = visualKey113(code)
    const prior = index.get(shape)
    index.set(shape, prior === undefined || prior === code ? code : null)
  }
  for (const code of existing) add(normalize(code))
  for (const row of rows) if (row.status === 'ready') add(normalize(row.code))
  // OCR can split a glyph into two. Only compare one-character gaps
  // involving a visible scan row, never change a voucher's stored value.
  const gaps = new Set()
  const scans = new Set(rows.filter(r => r.status === 'ready' && r.fromImage113)
    .map(r => visualKey113(normalize(r.code))).filter(key => key.length >= 8))
  if (scans.size) {
    const lengths = new Set([...scans].map(key => key.length + 1))
    for (const long of index.keys()) {
      if (!scans.has(long) && !lengths.has(long.length)) continue
      for (let i=0; i<long.length; i++) {
        const short = long.slice(0,i) + long.slice(i+1)
        if (index.has(short) && (scans.has(short) || scans.has(long))) {
          gaps.add(short)
          gaps.add(long)
        }
      }
    }
  }
  const seen = new Set()
  return rows.map(row => {
    if (row.status !== 'ready') return row
    const code = normalize(row.code)
    const duplicate = !!code && existing.has(code)
    const repeat = !!code && !duplicate && seen.has(code)
    seen.add(code)
    const shape = visualKey113(code)
    const similar = code.length >= 8 && (index.get(shape) === null || gaps.has(shape))
    let note = ''
    if (similar) note = 'Similar to another voucher. Check both codes before saving.'
    else if (row.fromImage113 && code.length >= 8) {
      const groups = ['0O','1IL','5S','8B','2Z'].filter(group => [...group].some(c => code.includes(c)))
      if (/[A-Z]/.test(code) && groups.length)
        note = 'Compare '+groups.map(g => [...g].join('/')).join(', ')+' with the screenshot.'
      else if ((row.fieldConf?.code ?? 0) < .55) note = 'Check the code against the screenshot.'
    }
    const token = note ? JSON.stringify([row.code,note]) : ''
    const check = !duplicate && !repeat && token && token !== row.confirmed113
    return {...row,duplicate,repeat,token113:token,notice113:check ? note : '',
      include:Boolean(row.include && !duplicate && !repeat && !check)}
  })
}
