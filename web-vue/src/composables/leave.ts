/** Leaves the portal for another page. On its own so the tests can watch where it goes. */
export function leave(url: string) {
  window.location.href = url
}
