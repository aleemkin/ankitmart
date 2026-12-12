/** Pages with their own checkout bar at the bottom on phones. */
export const isCheckoutPage = (pathname: string) =>
  pathname === "/cart" || pathname === "/checkout";

/**
 * Pages that work without a delivery location: the privacy policy, and account deletion, which
 * the Play Store listing links to.
 */
export const needsNoLocation = (pathname: string) =>
  pathname === "/privacy" || pathname === "/account/delete";

/** Browsing pages get the search box pinned under the header on phones. */
export const isBrowsePage = (pathname: string) =>
  pathname === "/" || pathname.startsWith("/c/") || pathname.startsWith("/p/");

/** Pages for finding and adding products, where the floating cart bar helps. */
export const isShoppingPage = (pathname: string) =>
  isBrowsePage(pathname) || pathname === "/categories" || pathname === "/search";
