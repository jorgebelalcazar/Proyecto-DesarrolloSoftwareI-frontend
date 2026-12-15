
import { apiClient } from "./authService";

const PUBLICATION_APPROVAL_ENDPOINT = (articleId) =>
  `/api/articulos/${articleId}/aval-publicacion/`;

/**
 * Consulta los documentos finales, el copyright,
 * el aval registrado por el jurado y el conteo.
 */
export async function getPublicationApproval(articleId) {
  const { data } = await apiClient.get(
    PUBLICATION_APPROVAL_ENDPOINT(articleId)
  );

  return data;
}

/**
 * Registra la decisión del jurado sobre la publicación.
 */
export async function submitPublicationApproval(
  articleId,
  { decision, comentarios }
) {
  const payload = {
    decision,
    comentarios: comentarios.trim(),
  };

  const { data } = await apiClient.post(
    PUBLICATION_APPROVAL_ENDPOINT(articleId),
    payload
  );

  return data;
}
