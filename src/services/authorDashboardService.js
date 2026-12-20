import { apiClient } from "./authService";

/** Lee todas las páginas de artículos del autor de la sesión actual. */
export async function fetchAuthorArticles({ signal } = {}) {
  const articles = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    const { data } = await apiClient.get("/api/articulos/mis-articulos/", {
      params: { page },
      signal,
    });
    const results = Array.isArray(data) ? data : data?.results || [];
    articles.push(...results);
    hasNext = !Array.isArray(data) && Boolean(data?.next) && results.length > 0;
    page += 1;
  }

  return articles;
}

export async function fetchAuthorDeadlines({ signal } = {}) {
  const { data } = await apiClient.get("/api/conferencias/vigente/", { signal });
  return data;
}
