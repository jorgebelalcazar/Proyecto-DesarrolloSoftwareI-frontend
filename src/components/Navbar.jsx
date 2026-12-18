import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Box,
  Button,
  Container,
  FormControl,
  MenuItem,
  Select,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import LayersIcon from "@mui/icons-material/Layers";
import { useAuth } from "../context/AuthContext.jsx";

const ROLE_LABELS = {
  ADMIN: "Administrador",
  COMITE: "Comité científico",
  AUTOR: "Autor",
};

const NAV_ITEMS_BY_ROLE = {
  AUTOR: [
    { label: "Panel de autor", path: "/" },
    { label: "Mis artículos", path: "/mis-articulos" },
    { label: "Enviar nueva ponencia", path: "/articulos/nuevo" },
    { label: "Agenda general", path: "/agenda-general" },
  ],
  COMITE: [
    { label: "Artículos asignados", path: "/revisiones/asignadas" },
    { label: "Asignar revisores", path: "/revisiones/asignacion-sugerida" },
    { label: "Catálogo de artículos", path: "/ArticlesCatalog" },
    { label: "Salas y franjas", path: "/configuracion-salas"},
    { label: "Agenda general", path: "/agenda-general" },
  ],
  ADMIN: [
    { label: "Gestión de usuarios", path: "/" },
    { label: "Configuración de eventos", path: "/configuracion-conferencia" },
    { label: "Catálogo de artículos", path: "/ArticlesCatalog" },
    { label: "Salas y franjas", path: "/configuracion-salas"},
    { label: "Agenda general", path: "/agenda-general" },
  ],
};

function formatRoleLabel(role) {
  return ROLE_LABELS[role] || role;
}

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, roles, activeRole, switchRole, endSession } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  const navItems = NAV_ITEMS_BY_ROLE[activeRole] || [];

  const handleLogoutClick = async () => {
    setLoggingOut(true);
    try {
      await endSession();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const isItemActive = (item) => {
    if (item.path === "/") return location.pathname === "/";
    return location.pathname.startsWith(item.path);
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "#ffffff",
        color: "#0f172a",
        borderBottom: "1px solid #e2e8f0",
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          disableGutters
          sx={{
            minHeight: { xs: 64, md: 72 },
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          {/* Marca izquierda */}
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            onClick={() => navigate("/")}
            sx={{ cursor: "pointer", userSelect: "none" }}
          >
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                bgcolor: "#2563eb",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 6px rgba(37, 99, 235, 0.25)",
              }}
            >
              <LayersIcon fontSize="small" />
            </Box>
            <Box>
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 700, lineHeight: 1.15, color: "#0f172a" }}
              >
                Sistema de Gestión
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "#64748b",
                  display: "block",
                  textTransform: "uppercase",
                }}
              >
                Congresos Académicos
              </Typography>
            </Box>
          </Stack>

          {/* Navegación central */}
          <Stack
            direction="row"
            spacing={3}
            alignItems="center"
            sx={{
              display: { xs: "none", lg: "flex" },
              height: 72,
            }}
          >
            {navItems.map((item) => {
              const active = isItemActive(item);
              return (
                <Box
                  key={item.label}
                  onClick={() => navigate(item.path)}
                  sx={{
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    cursor: "pointer",
                    position: "relative",
                    px: 0.5,
                    color: active ? "#2563eb" : "#64748b",
                    fontWeight: active ? 600 : 500,
                    fontSize: "0.875rem",
                    transition: "color 0.15s ease",
                    "&:hover": {
                      color: active ? "#2563eb" : "#0f172a",
                    },
                    "&::after": active
                      ? {
                          content: '""',
                          position: "absolute",
                          bottom: 0,
                          left: 0,
                          right: 0,
                          height: "2.5px",
                          bgcolor: "#2563eb",
                          borderRadius: "2px 2px 0 0",
                        }
                      : undefined,
                  }}
                >
                  {item.label}
                </Box>
              );
            })}
          </Stack>

          {/* Perfil, selector de rol y salir */}
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "flex-end",
                lineHeight: 1.2,
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: "#0f172a",
                  lineHeight: 1.2,
                  m: 0,
                }}
              >
                {user.nombre}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: "#64748b",
                  lineHeight: 1.2,
                  mt: 0.25,
                }}
              >
                {user.email}
              </Typography>
            </Box>

            <Button
              variant="text"
              size="small"
              onClick={() => navigate("/mi-perfil")}
              sx={{
                color: "#2563eb",
                textTransform: "none",
                fontWeight: 600,
                fontSize: "0.85rem",
                minWidth: "auto",
                px: 1,
                "&:hover": { bgcolor: "#eff6ff" },
              }}
            >
              Mi perfil
            </Button>

            {/* Selector de Rol activo con mayor espaciado */}
            <Box
              sx={{
                border: "1px solid #e2e8f0",
                borderRadius: 2,
                px: 1.75,
                py: 0.75,
                bgcolor: "#ffffff",
                display: "flex",
                flexDirection: "column",
                gap: 0.35,
                minWidth: 165,
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  fontSize: "0.68rem",
                  fontWeight: 500,
                  color: "#64748b",
                  lineHeight: 1.2,
                }}
              >
                Rol activo
              </Typography>
              <FormControl variant="standard" size="small" fullWidth>
                <Select
                  id="navbar-active-role-select"
                  disableUnderline
                  value={activeRole || ""}
                  disabled={roles.length <= 1 || loggingOut}
                  onChange={(event) => switchRole(event.target.value)}
                  sx={{
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    color: "#0f172a",
                    lineHeight: 1.3,
                    ".MuiSelect-select": {
                      py: 0.15,
                      pr: 3.5,
                    },
                    ".MuiSelect-select.Mui-disabled": {
                      color: "#0f172a",
                      WebkitTextFillColor: "#0f172a",
                    },
                  }}
                >
                  {roles.map((role) => (
                    <MenuItem key={role} value={role} sx={{ fontSize: "0.85rem" }}>
                      {formatRoleLabel(role)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Button
              variant="outlined"
              size="small"
              disabled={loggingOut}
              onClick={handleLogoutClick}
              sx={{
                color: "#334155",
                borderColor: "#e2e8f0",
                bgcolor: "#ffffff",
                borderRadius: 2,
                px: 2,
                py: 0.85,
                fontWeight: 600,
                textTransform: "none",
                "&:hover": {
                  borderColor: "#cbd5e1",
                  bgcolor: "#f8fafc",
                },
              }}
            >
              {loggingOut ? "Saliendo..." : "Salir"}
            </Button>
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
