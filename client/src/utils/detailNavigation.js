const listingPath = /^\/(sermons|blog|events)(?:\?.*)?$/;

export function getDetailNavigationState(location) {
  const current = `${location.pathname}${location.search}`;
  if (listingPath.test(current)) return { from: current };
  if (listingPath.test(location.state?.from || '')) return { from: location.state.from };
  return { from: current };
}

export function getListingReturnPath(location, listingRoute) {
  const previous = location.state?.from;
  if (typeof previous !== 'string') return listingRoute;

  try {
    const url = new URL(previous, window.location.origin);
    if (url.origin === window.location.origin && url.pathname === listingRoute) {
      return `${url.pathname}${url.search}`;
    }
  } catch {
    return listingRoute;
  }
  return listingRoute;
}
