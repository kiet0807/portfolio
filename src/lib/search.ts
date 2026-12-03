/**
 * Lower-case and strip diacritics so that "du an" finds "Dự án" and "bai viet" finds "Bài viết".
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

/** True when every word in `query` appears somewhere in `haystack`. Empty query matches everything. */
export function matchesQuery(query: string, haystack: string): boolean {
  const target = normalizeText(haystack);
  return normalizeText(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => target.includes(word));
}
