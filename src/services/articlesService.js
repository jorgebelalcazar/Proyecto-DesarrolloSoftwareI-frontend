import { apiClient } from "./authService";

const ARTICLES_ENDPOINT = import.meta.env.VITE_ARTICLES_ENDPOINT || "/api/articulos/";
const ESTADO_MAP = {
  Enviado: "POSTULADO",
  Postulado: "POSTULADO",
  "En revisión": "EN_REVISION",
  "En revision": "EN_REVISION",
  Aprobado: "APROBADO",
  Aceptado: "APROBADO",
  "Con aval para presentación": "CON_AVAL_PRESENTACION",
  "Con aval para presentacion": "CON_AVAL_PRESENTACION",
  "Con aval para publicación": "CON_AVAL_PUBLICACION",
  "Con aval para publicacion": "CON_AVAL_PUBLICACION",
  Rechazado: "RECHAZADO",
  "No seleccionado": "NO_SELECCIONADO",
  Deshabilitado: "DESHABILITADO",
};

function normalizarEstadoFiltro(estado) {
  if (!estado) return "";
  if (ESTADO_MAP[estado]) return ESTADO_MAP[estado];
  return estado
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
}

/** Queries the catalog using the same names reflected in the browser URL. */
export async function fetchArticles(filters = {}) {
  const params = {};

  if (filters.linea) {
    params.linea_tematica = await resolverIdLineaTematica(filters.linea);
  }
  if (filters.estado) {
    params.estado = normalizarEstadoFiltro(filters.estado);
  }
  if (filters.texto) {
    params.search = filters.texto;
  }

  const { data } = await apiClient.get(ARTICLES_ENDPOINT, {
    params,
    headers: { "X-Rol-Activo": "COMITE" },
  });

  return Array.isArray(data) ? data : data.results || [];
}

export async function disableArticle(articleId, motivo) {
  const response = await apiClient.patch(
    `${ARTICLES_ENDPOINT}${articleId}/deshabilitar/`,
    { motivo }
  );
  return response.data;
}

/**
 * HU-26: Asigna o reasigna manualmente la terna de 3 evaluadores a un artículo.
 * PUT /api/articulos/{id}/evaluadores/
 */
export async function assignArticleEvaluators(articuloId, evaluadoresIds) {
  try {
    const { data } = await apiClient.put(
      `${ARTICLES_ENDPOINT}${articuloId}/evaluadores/`,
      { evaluadores: evaluadoresIds },
      { headers: { "X-Rol-Activo": "COMITE" } }
    );
    return data;
  } catch (err) {
    const data = err.response?.data || {};
    const errorMessage =
      data?.detail ||
      data?.non_field_errors?.[0] ||
      data?.evaluadores?.[0] ||
      "No se pudo asignar la terna de evaluadores.";
    const error = new Error(errorMessage);
    error.response = err.response;
    throw error;
  }
}

/**
 * Obtiene la lista de miembros del Comité Científico con su especialidad
 * y conteo de artículos asignados para poblar el Autocomplete del modal.
 */
export async function fetchCommitteeEvaluators() {
  const { data } = await apiClient.get("/api/usuarios/", {
    params: { rol: "COMITE" },
    headers: { "X-Rol-Activo": "COMITE" },
  });

  const lista = Array.isArray(data) ? data : data.results || [];
  return lista.filter((u) => u.activo !== false);
}

let lineasCache = null;

async function resolverIdLineaTematica(nombreLinea) {
  if (!nombreLinea) return "";
  if (!Number.isNaN(Number(nombreLinea))) return String(nombreLinea);

  if (!lineasCache) {
    try {
      const { data } = await apiClient.get("/api/lineas-tematicas/", {
        headers: { "X-Rol-Activo": "COMITE" },
      });
      const lista = Array.isArray(data) ? data : data.results || [];
      lineasCache = new Map(
        lista.map((item) => [item.nombre.trim().toLowerCase(), String(item.id)])
      );
    } catch {
      return nombreLinea;
    }
  }

  return lineasCache?.get(nombreLinea.trim().toLowerCase()) || nombreLinea;
}