/** Browsing pages get the search box pinned under the header on phones. */
export const isBrowsePage = (pathname: string) =>
  pathname === "/" || pathname.startsWith("/c/") || pathname.startsWith("/p/");
