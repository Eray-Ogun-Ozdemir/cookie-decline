/** Lowercase, strip accents, collapse spaces, and drop closing punctuation and arrows, so labels compare reliably. */
export function normalize(value: string): string {
  return value.replace(/[İIı]/g, 'i').replace(/[’‘]/g, "'").toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().replace(/[.!…→➔›»\s]+$/u, '').trim();
}
