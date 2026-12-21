/** Pages with their own checkout bar at the bottom on phones. */
export const isCheckoutPage = (pathname: string) =>
  pathname === "/cart" || pathname === "/checkout";

/** Browsing pages get the search box pinned under the header on phones. */
export const isBrowsePage = (pathname: string) =>
  pathname === "/" || pathname.startsWith("/c/") || pathname.startsWith("/p/");

/** Pages for finding and adding products, where the floating cart bar helps. */
export const isShoppingPage = (pathname: string) =>
  isBrowsePage(pathname) || pathname === "/categories" || pathname === "/search";

/**
 * What the shop sells depends on the area, so shopping needs a delivery location. Orders, the
 * account, the privacy policy and account deletion open without one.
 */
export const needsLocation = (pathname: string) =>
  isShoppingPage(pathname) || isCheckoutPage(pathname);
