
import { apiClient } from "./authService";

const ARTICLE_ENDPOINT = (articleId) =>
  `/api/articulos/${articleId}/`;

const PRESENTATION_APPROVAL_ENDPOINT = (articleId) =>
  `/api/articulos/${articleId}/aval-presentacion/`;

/**
 * Obtiene los datos del artículo y las evaluaciones anteriores.
 */
export async function getPresentationArticleDetail(articleId) {
  const { data } = await apiClient.get(
    ARTICLE_ENDPOINT(articleId)
  );

  return data;
}

/**
 * Obtiene el PDF corregido, su URL temporal y el estado de los avales.
 */
export async function getPresentationApproval(articleId) {
  const { data } = await apiClient.get(
    PRESENTATION_APPROVAL_ENDPOINT(articleId)
  );

  return data;
}

/**
 * Registra la decisión del jurado.
 */
export async function submitPresentationApproval(
  articleId,
  { decision, comentarios }
) {
  const payload = {
    decision,
    comentarios: comentarios.trim(),
  };

  const { data } = await apiClient.post(
    PRESENTATION_APPROVAL_ENDPOINT(articleId),
    payload
  );

  return data;
}
