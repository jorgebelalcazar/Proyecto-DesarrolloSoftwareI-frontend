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
  const params = new URLSearchParams();

  if (filters.linea) {
    const lineaId = await resolverIdLineaTematica(filters.linea);
    params.append("linea_tematica", lineaId);
  }
  if (filters.estado) {
    params.append("estado", normalizarEstadoFiltro(filters.estado));
  }
  if (filters.texto) {
    params.append("search", filters.texto);
  }

  const query = params.toString();
  const url = `${API_BASE_URL}/api/articulos/${query ? `?${query}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders("COMITE"),
  });

  if (!response.ok) {
    throw new Error("Error al consultar el catálogo de artículos.");
  }

  const data = await response.json();
  return Array.isArray(data) ? data : data.results || [];
}

export async function disableArticle(articleId, motivo) {
  const response = await apiClient.patch(`${ARTICLES_ENDPOINT}${articleId}/deshabilitar/`, { motivo });
  return response.data;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function getAuthHeaders(activeRole = "COMITE") {
  const token =
    localStorage.getItem("access_token") || localStorage.getItem("access");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(activeRole ? { "X-Rol-Activo": activeRole } : {}),
  };
}

/**
 * HU-26: Asigna o reasigna manualmente la terna de 3 evaluadores a un artículo.
 * PUT /api/articulos/{id}/evaluadores/
 */
export async function assignArticleEvaluators(articuloId, evaluadoresIds) {
  const response = await fetch(
    `${API_BASE_URL}/api/articulos/${articuloId}/evaluadores/`,
    {
      method: "PUT",
      headers: getAuthHeaders("COMITE"),
      body: JSON.stringify({ evaluadores: evaluadoresIds }),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage =
      data?.detail ||
      data?.non_field_errors?.[0] ||
      data?.evaluadores?.[0] ||
      "No se pudo asignar la terna de evaluadores.";
    const error = new Error(errorMessage);
    error.response = { status: response.status, data };
    throw error;
  }

  return data;
}

/**
 * Obtiene la lista de miembros del Comité Científico con su especialidad
 * y conteo de artículos asignados para poblar el Autocomplete del modal.
 */
export async function fetchCommitteeEvaluators() {
  const response = await fetch(`${API_BASE_URL}/api/usuarios/?rol=COMITE`, {
    method: "GET",
    headers: getAuthHeaders("COMITE"),
  });

  const data = await response.json().catch(() => []);
  if (!response.ok) {
    throw new Error("No se pudo cargar la lista de evaluadores del Comité.");
  }

  const lista = Array.isArray(data) ? data : data.results || [];
  return lista.filter((u) => u.activo !== false);
}

let lineasCache = null;

async function resolverIdLineaTematica(nombreLinea) {
  if (!nombreLinea) return "";
  // Si ya viene como número o ID numérico en string, devolverlo tal cual
  if (!Number.isNaN(Number(nombreLinea))) return String(nombreLinea);

  if (!lineasCache) {
    const res = await fetch(`${API_BASE_URL}/api/lineas-tematicas/`, {
      method: "GET",
      headers: getAuthHeaders("COMITE"),
    });
    if (res.ok) {
      const data = await res.json();
      const lista = Array.isArray(data) ? data : data.results || [];
      lineasCache = new Map(
        lista.map((item) => [item.nombre.trim().toLowerCase(), String(item.id)])
      );
    }
  }

  return lineasCache?.get(nombreLinea.trim().toLowerCase()) || nombreLinea;
}