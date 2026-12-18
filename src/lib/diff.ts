export type DiffLineType = 'equal' | 'add' | 'remove'

export interface DiffLine {
  type: DiffLineType
  content: string
  oldLine?: number
  newLine?: number
}

export interface SideBySideRow {
  left?: { lineNum: number; content: string; type: 'equal' | 'remove' | 'empty' }
  right?: { lineNum: number; content: string; type: 'equal' | 'add' | 'empty' }
}

/**
 * Clean LCS-based line diff so diffs are genuinely computed in real time
 * for both built-in scenarios and custom GPT-6.3 Astra generated patches.
 */
export function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const a = oldText.replace(/\r\n/g, '\n').split('\n')
  const b = newText.replace(/\r\n/g, '\n').split('\n')
  const n = a.length
  const m = b.length

  // DP matrix
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
  }

  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  let oldLine = 1
  let newLine = 1

  while (i < n && j < m) {
    if (a[i] === b[j]) {
      lines.push({ type: 'equal', content: a[i], oldLine: oldLine++, newLine: newLine++ })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: 'remove', content: a[i], oldLine: oldLine++ })
      i++
    } else {
      lines.push({ type: 'add', content: b[j], newLine: newLine++ })
      j++
    }
  }

  while (i < n) {
    lines.push({ type: 'remove', content: a[i], oldLine: oldLine++ })
    i++
  }
  while (j < m) {
    lines.push({ type: 'add', content: b[j], newLine: newLine++ })
    j++
  }

  return lines
}

export function toSideBySide(diff: DiffLine[]): SideBySideRow[] {
  const rows: SideBySideRow[] = []
  let i = 0

  while (i < diff.length) {
    const cur = diff[i]
    if (cur.type === 'equal') {
      rows.push({
        left: { lineNum: cur.oldLine!, content: cur.content, type: 'equal' },
        right: { lineNum: cur.newLine!, content: cur.content, type: 'equal' },
      })
      i++
      continue
    }

    const removes: DiffLine[] = []
    const adds: DiffLine[] = []
    while (i < diff.length && diff[i].type === 'remove') {
      removes.push(diff[i++])
    }
    while (i < diff.length && diff[i].type === 'add') {
      adds.push(diff[i++])
    }

    const maxLen = Math.max(removes.length, adds.length)
    for (let k = 0; k < maxLen; k++) {
      const rem = removes[k]
      const add = adds[k]
      rows.push({
        left: rem
          ? { lineNum: rem.oldLine!, content: rem.content, type: 'remove' }
          : { lineNum: 0, content: '', type: 'empty' },
        right: add
          ? { lineNum: add.newLine!, content: add.content, type: 'add' }
          : { lineNum: 0, content: '', type: 'empty' },
      })
    }
  }

  return rows
}

export function countDiffStats(diff: DiffLine[]): { insertions: number; deletions: number } {
  let insertions = 0
  let deletions = 0
  for (const d of diff) {
    if (d.type === 'add') insertions++
    else if (d.type === 'remove') deletions++
  }
  return { insertions, deletions }
}

export function buildUnifiedPatch(filePath: string, diff: DiffLine[]): string {
  const header = [
    `diff --git a/${filePath} b/${filePath}`,
    `index 4a9e12b..f82c91d 100644`,
    `--- a/${filePath}`,
    `+++ b/${filePath}`,
    `@@ -1,${diff.filter((d) => d.type !== 'add').length} +1,${diff.filter((d) => d.type !== 'remove').length} @@`,
  ]
  const body = diff.map((d) => {
    if (d.type === 'add') return `+${d.content}`
    if (d.type === 'remove') return `-${d.content}`
    return ` ${d.content}`
  })
  return [...header, ...body].join('\n')
}
