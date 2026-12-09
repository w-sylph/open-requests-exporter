import type { OpenRequest } from './types'

export function escapeField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function toCsv(rows: OpenRequest[]): string {
  const lines = ['id,title']
  for (const row of rows) {
    lines.push(`${escapeField(row.id)},${escapeField(row.title)}`)
  }
  return lines.join('\n') + '\n'
}
