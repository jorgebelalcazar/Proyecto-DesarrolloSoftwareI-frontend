import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const LOGIN_ENDPOINT = import.meta.env.VITE_LOGIN_ENDPOINT || "/api/auth/login/";
const LOGOUT_ENDPOINT = import.meta.env.VITE_LOGOUT_ENDPOINT || "/api/auth/logout/";
const REFRESH_ENDPOINT = import.meta.env.VITE_REFRESH_ENDPOINT || "/api/auth/refresh/";

/**
 * Tiempo máximo de espera de cada petición: 70 segundos.
 * En el plan gratis de Render, el back se apaga tras 15 minutos sin uso y
 * tarda unos 50 segundos en volver a encender. Con menos tiempo, la primera
 * petición después de una pausa (por ejemplo, el login) fallaría.
 */
export const REQUEST_TIMEOUT_MS = 70000;

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

let accessToken = null;
let activeRole = null;

export function setAccessToken(token) {
  accessToken = token || null;

  if (accessToken) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

export function setActiveRole(role) {
  activeRole = role || null;

  if (activeRole) {
    localStorage.setItem("active_role", activeRole);
    apiClient.defaults.headers.common["X-Rol-Activo"] = activeRole;
  } else {
    localStorage.removeItem("active_role");
    delete apiClient.defaults.headers.common["X-Rol-Activo"];
  }
}

export function getActiveRole() {
  return activeRole;
}

export function initializeAuth() {
  const storedToken = localStorage.getItem("access_token");
  const storedRole = localStorage.getItem("active_role");

  if (!accessToken && storedToken) {
    accessToken = storedToken;
  }
  if (!activeRole && storedRole) {
    activeRole = storedRole;
  }

  if (accessToken) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
  }
  if (activeRole) {
    apiClient.defaults.headers.common["X-Rol-Activo"] = activeRole;
  }
  return Boolean(accessToken);
}

/**
 * Purga credenciales locales (LocalStorage) y reinicia estados/cabeceras HTTP en el cliente.
 */
export function clearClientAuthState() {
  // 1. Limpieza de credenciales y estados en LocalStorage
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("active_role");
  localStorage.removeItem("user");
  localStorage.removeItem("nexo_auth_session");

  // 2. Reinicio de variables en memoria y cabeceras globales de Axios
  setAccessToken(null);
  setActiveRole(null);
  delete apiClient.defaults.headers.common.Authorization;
  delete apiClient.defaults.headers.common["X-Rol-Activo"];
  delete axios.defaults.headers.common.Authorization;

  // 3. Avisar a AuthContext que la sesión expiró o fue limpiada
  window.dispatchEvent(new Event("auth:unauthorized"));
}

// Interceptor de petición: sincroniza token desde localStorage y rol en cada request saliente
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
      delete apiClient.defaults.headers.common.Authorization;
    }

    const role = activeRole || localStorage.getItem("active_role");
    const isAuthRoute =
      config.url?.includes("/auth/login") || config.url?.includes("/auth/register");

    if (role && !isAuthRoute) {
      config.headers["X-Rol-Activo"] = role;
    } else {
      delete config.headers["X-Rol-Activo"];
      delete apiClient.defaults.headers.common["X-Rol-Activo"];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Renovación en curso. Si varias peticiones reciben 401 a la vez, todas
 * esperan la MISMA renovación: el back rota el token de renovación y pone
 * el anterior en la lista negra, así que renovar dos veces haría fallar la
 * segunda y cerraría la sesión.
 */
let renewalInProgress = null;

/**
 * Pide un token de acceso nuevo con el token de renovación (POST /api/auth/refresh/).
 *
 * Guarda los dos tokens que devuelve el back: el de acceso y el de renovación
 * nuevo (rotación). Usa axios directamente, sin apiClient, para que esta
 * petición no pase por los interceptores y no se renueve a sí misma.
 */
async function renewAccessToken() {
  const refreshToken = localStorage.getItem("refresh_token");
  if (!refreshToken) {
    throw new Error("No hay token de renovación.");
  }

  const { data } = await axios.post(
    `${API_URL}${REFRESH_ENDPOINT}`,
    { refresh: refreshToken },
    { timeout: REQUEST_TIMEOUT_MS, headers: { "Content-Type": "application/json" } }
  );

  localStorage.setItem("access_token", data.access);
  if (data.refresh) {
    localStorage.setItem("refresh_token", data.refresh);
  }
  setAccessToken(data.access);
  return data.access;
}

/** Peticiones de autenticación: un 401 aquí no se arregla renovando el token. */
function isAuthRequest(url = "") {
  return ["/auth/login", "/auth/refresh", "/auth/logout"].some((ruta) => url.includes(ruta));
}

/**
 * Interceptor de respuesta: ante un 401, renueva la sesión y reintenta UNA vez.
 *
 * El token de acceso dura 30 minutos. Sin esto, al vencer se cerraría la
 * sesión en medio del trabajo del usuario. Solo si la renovación falla
 * (token de renovación vencido, revocado por un cambio de clave o cierre de
 * sesión), se limpian las credenciales y el usuario vuelve al login.
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url = original?.url || "";

    if (error.response?.status !== 401 || isAuthRequest(url)) {
      return Promise.reject(error);
    }

    if (original && !original._reintentada && localStorage.getItem("refresh_token")) {
      original._reintentada = true;
      try {
        renewalInProgress =
          renewalInProgress || renewAccessToken().finally(() => (renewalInProgress = null));
        const newToken = await renewalInProgress;
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      } catch {
        // La renovación falló: la sesión terminó de verdad.
      }
    }

    clearClientAuthState();
    return Promise.reject(error);
  }
);

export async function login({ email, password, captchaToken }) {
  const response = await apiClient.post(LOGIN_ENDPOINT, {
    correo: email,
    clave: password,
    captcha: captchaToken,
  });

  const data = response.data;
  const token = data.access_token || data.access || data.token;

  if (!token) {
    throw new Error("El servidor no devolvió un token de acceso válido.");
  }

  setAccessToken(token);
  localStorage.setItem("access_token", token);

  const refreshToken = data.refresh_token || data.refresh;
  if (refreshToken) {
    localStorage.setItem("refresh_token", refreshToken);
  }

  const rawUser = data.user || data.usuario || null;
  const user = rawUser
    ? {
        ...rawUser,
        nombre:
          rawUser.nombre ||
          [rawUser.nombres, rawUser.apellidos].filter(Boolean).join(" ") ||
          rawUser.correo ||
          email,
        email: rawUser.email || rawUser.correo || email,
      }
    : { nombre: email, email };

  localStorage.setItem("user", JSON.stringify(user));

  const rawRoles = data.roles || rawUser?.roles || [];
  const roles = rawRoles.map((rol) =>
    typeof rol === "string" ? rol : rol.nombre || rol.codigo || String(rol)
  );
  const initialRole = data.active_role || data.rol_activo || roles[0] || null;

  setActiveRole(initialRole);

  return { user, roles, activeRole: initialRole };
}

export async function logoutUser() {
  const refreshToken = localStorage.getItem("refresh_token");

  try {
    await apiClient.post(LOGOUT_ENDPOINT, refreshToken ? { refresh: refreshToken } : {});
  } catch (error) {
    console.warn("Aviso al cerrar sesión en backend:", error?.message);
  } finally {
    clearClientAuthState();
  }
}

export const logout = logoutUser;

export function getErrorMessage(error) {
  if (!error?.response) {
    return "No fue posible conectar con el servidor. Verifica que esté disponible.";
  }

  const { status, data } = error.response;

  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.message === "string") return data.message;
  if (typeof data?.error === "string") return data.error;
  if (Array.isArray(data?.non_field_errors) && data.non_field_errors[0]) {
    return data.non_field_errors[0];
  }
  if (Array.isArray(data?.captcha) && data.captcha[0]) {
    return data.captcha[0];
  }
  if (Array.isArray(data?.correo) && data.correo[0]) {
    return data.correo[0];
  }
  if (Array.isArray(data?.clave) && data.clave[0]) {
    return data.clave[0];
  }

  if (status === 400 || status === 401) {
    return "Credenciales inválidas o datos incompletos. Verifica e intenta de nuevo.";
  }

  return "El servidor no pudo procesar el inicio de sesión. Intenta más tarde.";
}