/** Lowercase, strip accents, collapse spaces, and drop closing punctuation, so labels compare reliably. */
export function normalize(value: string): string {
  return value.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().replace(/[.!…]+$/u, '').trim();
}
