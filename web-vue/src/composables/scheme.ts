/** Applies the portal's `theme` setting (`light`, `dark` or `auto`) as Audhumla's colour scheme. */
export function applyScheme() {
  const configured = document.body.dataset.theme
  const query = matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    const dark = configured === 'dark' || (configured !== 'light' && query.matches)
    document.documentElement.dataset.scheme = dark ? 'dark' : 'light'
  }
  apply()
  query.addEventListener('change', apply)
}
