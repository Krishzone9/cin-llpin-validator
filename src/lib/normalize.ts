import type { InputRecord } from '../types/validation'

export function normalize(originalValue: string, lineNumber: number): InputRecord {
  const normalizedValue = originalValue.trim().replace(/[a-z]+/g, (part) => part.toUpperCase())
  return { originalValue, normalizedValue, lineNumber }
}
export const splitLines = (text: string) => text.split(/\r\n?|\n/)
