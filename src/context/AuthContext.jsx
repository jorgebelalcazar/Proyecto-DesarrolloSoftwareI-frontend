/**
 * Contexto de la sesión y el hook useAuth.
 *
 * El proveedor (AuthProvider) está en AuthProvider.jsx: así cada archivo
 * exporta solo componentes o solo funciones, y Vite puede recargar los
 * cambios en caliente (regla only-export-components).
 */
import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe utilizarse dentro de un <AuthProvider>.");
  }
  return context;
}