import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function getAuthHeaders(activeRole) {
  const token = localStorage.getItem("access_token");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "X-Rol-Activo": activeRole || localStorage.getItem("active_role") || "",
  };
}

export async function fetchAdminDashboard({ conferenciaId, activeRole, signal } = {}) {
  const params = {};
  if (conferenciaId) params.conferencia = conferenciaId;

  const { data } = await axios.get(`${API_URL}/api/dashboard/admin/`, {
    params,
    signal,
    headers: getAuthHeaders(activeRole),
  });
  return data;
}

export async function fetchComiteDashboard({ conferenciaId, activeRole, signal } = {}) {
  const params = {};
  if (conferenciaId) params.conferencia = conferenciaId;

  const { data } = await axios.get(`${API_URL}/api/dashboard/comite/`, {
    params,
    signal,
    headers: getAuthHeaders(activeRole),
  });
  return data;
}