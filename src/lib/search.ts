/** Lower case, without accents, and with l·l written as ll. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f·]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Items whose name contains every word of the query. Names that start with the query go first. */
export function searchByName<T extends { name: string }>(items: T[], query: string): T[] {
  const q = normalize(query)
  if (!q) return items
  const words = q.split(' ')
  const hits = items
    .map((item) => ({ item, name: normalize(item.name) }))
    .filter(({ name }) => words.every((word) => name.includes(word)))
  const starts = hits.filter(({ name }) => name.startsWith(q))
  const rest = hits.filter(({ name }) => !name.startsWith(q))
  return [...starts, ...rest].map(({ item }) => item)
}
