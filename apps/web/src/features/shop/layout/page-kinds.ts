/** Browsing pages get the search box pinned under the header on phones. */
export const isBrowsePage = (pathname: string) =>
  pathname === "/" || pathname.startsWith("/c/") || pathname.startsWith("/p/");

/** Pages for finding and adding products, where the floating cart bar helps. */
export const isShoppingPage = (pathname: string) =>
  isBrowsePage(pathname) || pathname === "/categories" || pathname === "/search";
