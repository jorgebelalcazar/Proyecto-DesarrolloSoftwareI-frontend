/**
 * Proveedor de la sesión (login, roles y rol activo).
 *
 * Vive en su propio archivo para que exporte solo un componente: así Vite
 * puede recargar los cambios en caliente (regla only-export-components).
 * El contexto y el hook useAuth están en AuthContext.jsx.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  initializeAuth,
  logout as logoutService,
  setActiveRole as setActiveRoleService,
} from "../services/authService.js";
import { AuthContext } from "./AuthContext.jsx";

const SESSION_STORAGE_KEY = "nexo_auth_session";

const EMPTY_SESSION = {
  user: null,
  roles: [],
  activeRole: null,
};

function normalizeRoles(rawRoles) {
  if (!Array.isArray(rawRoles)) return [];
  return rawRoles
    .map((rol) => {
      if (typeof rol === "string") return rol.trim();
      if (rol && typeof rol === "object") {
        return String(rol.nombre || rol.codigo || rol.rol || "").trim();
      }
      return "";
    })
    .filter(Boolean);
}

function normalizeUser(rawUser) {
  if (!rawUser || typeof rawUser !== "object") return null;
  const nombreCompleto = [rawUser.nombre, rawUser.apellidos].filter(Boolean).join(" ");
  return {
    ...rawUser,
    nombre: String(rawUser.nombre || nombreCompleto || rawUser.correo || rawUser.email || "Usuario"),
    email: String(rawUser.email || rawUser.correo || ""),
  };
}

function loadStoredSession() {
  try {
    const token = localStorage.getItem("access_token");
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!token || !raw) return EMPTY_SESSION;

    const parsed = JSON.parse(raw);
    const user = normalizeUser(parsed?.user);
    if (!user) return EMPTY_SESSION;

    const roles = normalizeRoles(parsed?.roles);
    const candidateRole =
      typeof parsed?.activeRole === "string"
        ? parsed.activeRole
        : parsed?.activeRole?.nombre || localStorage.getItem("active_role") || null;

    const activeRole =
      candidateRole && (roles.length === 0 || roles.includes(candidateRole))
        ? candidateRole
        : roles[0] || null;

    return { user, roles, activeRole };
  } catch {
    return EMPTY_SESSION;
  }
}

function saveStoredSession(session) {
  try {
    if (session?.user) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignora errores si localStorage está bloqueado o lleno
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadStoredSession);

  useEffect(() => {
    initializeAuth();
    // Rol guardado al montar: se lee del almacenamiento (es el mismo valor con
    // el que se creó el estado), así el efecto no depende de "session".
    const { activeRole: rolGuardado } = loadStoredSession();
    if (rolGuardado) {
      setActiveRoleService(rolGuardado);
    }

    const handleUnauthorized = () => {
      saveStoredSession(EMPTY_SESSION);
      setSession(EMPTY_SESSION);
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, []); // Solo al montar

  const startSession = useCallback((payload = {}) => {
    const user = normalizeUser(payload.user);
    const roles = normalizeRoles(payload.roles);
    const candidateRole =
      typeof payload.activeRole === "string"
        ? payload.activeRole
        : payload.activeRole?.nombre || null;

    const resolvedRole =
      candidateRole && (roles.length === 0 || roles.includes(candidateRole))
        ? candidateRole
        : roles[0] || null;

    const nextSession = {
      user,
      roles,
      activeRole: resolvedRole,
    };

    setActiveRoleService(resolvedRole);
    saveStoredSession(nextSession);
    setSession(nextSession);
  }, []);

  const switchRole = useCallback((newRole) => {
    setSession((prev) => {
      if (!newRole || newRole === prev.activeRole) return prev;
      if (prev.roles.length > 0 && !prev.roles.includes(newRole)) return prev;

      const nextSession = {
        ...prev,
        activeRole: newRole,
      };

      setActiveRoleService(newRole);
      saveStoredSession(nextSession);
      return nextSession;
    });
  }, []);

  const endSession = useCallback(async () => {
    await logoutService();
    saveStoredSession(EMPTY_SESSION);
    setSession(EMPTY_SESSION);
  }, []);

  const hasActiveRole = useCallback(
    (allowedRoles) => {
      if (!session.activeRole) return false;
      if (Array.isArray(allowedRoles)) {
        return allowedRoles.includes(session.activeRole);
      }
      return session.activeRole === allowedRoles;
    },
    [session.activeRole]
  );

  const hasAssignedRole = useCallback(
    (role) => session.roles.includes(role),
    [session.roles]
  );

  const value = useMemo(
    () => ({
      user: session.user,
      roles: session.roles,
      activeRole: session.activeRole,
      isAuthenticated: Boolean(session.user),
      startSession,
      switchRole,
      endSession,
      hasActiveRole,
      hasAssignedRole,
    }),
    [session, startSession, switchRole, endSession, hasActiveRole, hasAssignedRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
