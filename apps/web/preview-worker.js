// Only for the temporary website (wrangler.preview.jsonc). It passes the API's requests on to the
// tunnel, so that the website and the API share one address: browsers keep the login cookie only
// then. Pages and files are answered before this runs.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isPage = request.method === "GET" && request.headers.get("Accept")?.includes("text/html");
    if (isPage && !url.pathname.startsWith("/media/")) return env.ASSETS.fetch(request);
    return fetch(new Request(new URL(url.pathname + url.search, env.API_ORIGIN), request));
  },
};
