import { apiClient } from "./authService";

export async function getThematicLines() {
  const { data } = await apiClient.get("/api/lineas-tematicas/");
  return Array.isArray(data) ? data : data?.results || [];
}

// Convierte el progreso de axios en un porcentaje (0-100) para la barra de carga.
function reportarProgreso(onProgress) {
  return (progressEvent) => {
    if (!progressEvent.total) return;
    const percent = Math.min(
      100,
      Math.round((progressEvent.loaded * 100) / progressEvent.total)
    );
    onProgress?.(percent);
  };
}

// Postula el artículo CON su PDF en una sola petición (HU-14 + HU-16).
// El back crea todo o nada: si la carga falla, no queda un artículo sin PDF
// y reintentar no lo duplica. "coautores" viaja como texto JSON porque un
// formulario multipart no admite listas anidadas.
export async function createArticleProposal(payload, pdfFile, onProgress) {
  const formData = new FormData();
  formData.append("titulo", payload.titulo);
  formData.append("resumen", payload.resumen);
  formData.append("palabras_clave", payload.palabras_clave);
  formData.append("linea_tematica", String(payload.linea_tematica));
  formData.append("coautores", JSON.stringify(payload.coautores || []));
  formData.append("archivo", pdfFile);

  const { data } = await apiClient.post("/api/articulos/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: reportarProgreso(onProgress),
  });
  return data;
}

export async function getActiveCallConfig() {
  try {
    const { data } = await apiClient.get("/api/conferencias/vigente/");
    return data;
  } catch {
    return null;
  }
}

export async function getArticleDetail(articleId) {
  const { data } = await apiClient.get(`/api/articulos/${articleId}/`);
  return data;
}

export async function uploadArticlePdfVersion(articleId, pdfFile, onProgress) {
  const formData = new FormData();
  formData.append("archivo", pdfFile);

  const { data } = await apiClient.post(
    `/api/articulos/${articleId}/versiones/`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: reportarProgreso(onProgress),
    }
  );

  return data;
}

export async function getArticleVersions(articleId) {
  const { data } = await apiClient.get(`/api/articulos/${articleId}/versiones/`);
  return Array.isArray(data) ? data : data?.results || [];
}

// Reemplazo del PDF inicial antes del cierre (HU-23). La versión 1 ya llega
// con la postulación (createArticleProposal).
export const uploadArticleInitialPdf = uploadArticlePdfVersion;

export async function getMyArticles(params = {}) {
  const cleanParams = {};
  if (params.estado) cleanParams.estado = params.estado;
  if (params.linea_tematica) cleanParams.linea_tematica = params.linea_tematica;

  const { data } = await apiClient.get("/api/articulos/mis-articulos/", {
    params: cleanParams,
  });
  return Array.isArray(data) ? data : data?.results || [];
}

export async function getArticleById(articleId) {
  const { data } = await apiClient.get(`/api/articulos/${articleId}/`);
  return data;
}

export async function updateArticleMetadata(articleId, payload) {
  const { data } = await apiClient.patch(`/api/articulos/${articleId}/`, payload);
  return data;
}

export async function uploadArticleCorrectedVersion(articleId, pdfFile, onProgress) {
  const formData = new FormData();
  formData.append("archivo", pdfFile);

  const { data } = await apiClient.post(
    `/api/articulos/${articleId}/version-corregida/`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: reportarProgreso(onProgress),
    }
  );

  return data;
}

/** Envía los dos documentos de publicación según el contrato HU-32 del backend. */
export async function uploadArticleFinalDocuments(articleId, documents, onProgress) {
  const formData = new FormData();
  formData.append("pdf_final", documents.pdf_final);
  formData.append("pdf_copyright", documents.pdf_copyright);

  const { data } = await apiClient.post(
    `/api/articulos/${articleId}/version-final/`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        if (!event.total) return;
        const percentage = Math.min(100, Math.round((event.loaded * 100) / event.total));
        onProgress?.(percentage);
      },
    }
  );
  return data;
}