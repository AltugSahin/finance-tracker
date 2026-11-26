/** Turkish alphabetical order (C before Ç, I before İ, S before Ş), wherever the app runs. */
export function compareNames(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, 'tr')
}
