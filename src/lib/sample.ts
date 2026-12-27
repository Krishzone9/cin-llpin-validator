export function canLoadSample(input: string, confirm: (question: string) => boolean) {
  return (
    !input.trim() ||
    confirm('Replace your current list and results with sample identifiers? Cancel to keep your work.')
  )
}
