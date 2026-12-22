import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Alert,
  Box,
  Button,
  Container,
  Grid,
  Snackbar,
  Stack,
  ThemeProvider,
  Typography,
  createTheme,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CreateUserDialogPreview from "./components/CreateUserDialogPreview.jsx";
import RoomsAndScheduleAdmin from "./components/RoomsAndScheduleAdmin.jsx";
import GeneralAgendaPage from "./components/GeneralAgendaPage.jsx";
import PresentationApprovalPage from "./components/PresentationApprovalPage";
import RegisterForm from "./components/RegisterForm";
import LoginPage from "./components/LoginPage.jsx";
import Navbar from "./components/Navbar.jsx";
import ProfileForm from "./components/ProfileForm.jsx";
import UsersDirectoryTable from "./components/UsersDirectoryTable.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import RequestPinPage from "./pages/RequestPinPage.jsx";
import PinStepPage from "./pages/PinStepPage.jsx";
import ConferenceSettingsPage from "./pages/ConferenceSettingsPage.jsx";
import EditUserDialog from "./components/EditUserDialog.jsx";
import SubmitArticleForm from "./components/SubmitArticleForm.jsx";
import { deactivateUserByAdmin } from "./services/userAdminService";
import MyArticlesTable from "./components/MyArticlesTable.jsx";
import ArticleDetailModal from "./components/ArticleDetailModal.jsx";
import MyReviewAssignments from "./components/MyReviewAssignments.jsx";
import PublicationApprovalPage from "./components/PublicationApprovalPage.jsx";
import ArticlesCatalog from "./components/ArticlesCatalog.jsx";
import { fetchArticles } from "./services/articlesService.js";
import AutomaticAssignmentPanel from "./components/AutomaticAssignmentPanel.jsx";
import ArbitrationConsolidation from "./components/ArbitrationConsolidation.jsx";
import CorrectedVersionDeliveryPanel from "./components/CorrectedVersionDeliveryPanel.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import ComiteDashboard from "./components/ComiteDashboard.jsx";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const theme = createTheme({
  components: {
    MuiSelect: {
      defaultProps: {
        MenuProps: {
          disableScrollLock: true,
        },
      },
    },
    MuiMenu: {
      defaultProps: {
        disableScrollLock: true,
      },
    },
    MuiDialog: {
      defaultProps: {
        disableScrollLock: true,
      },
    },
  },
});

const MENUS_POR_ROL = {
  AUTOR: ["Panel de autor", "Mis artículos", "Enviar nueva ponencia", "Agenda general"],
  COMITE: ["Artículos asignados", "Asignar revisores", "Catálogo de artículos", "Salas y franjas", "Agenda general"],
  ADMIN: [
    "Gestión de usuarios",
    "Configuración de eventos",
    "Catálogo de artículos",
    "Salas y franjas",
    "Agenda general",
  ],
};

const BREADCRUMB_BY_ROLE = {
  ADMIN: ["Administración", "Gestión de usuarios"],
  COMITE: ["Comité científico", "Panel principal"],
  AUTOR: ["Mi espacio", "Panel de autor"],
};

const SUBTITLE_BY_ROLE = {
  ADMIN: "Administra cuentas y asigna roles y líneas temáticas.",
  COMITE: "Gestiona revisiones asignadas, evaluadores y catálogo de artículos.",
  AUTOR: "Postula tus ponencias y consulta el estado de tus evaluaciones.",
};

function AuthScreen({ mostrarRegistro, setMostrarRegistro, startSession }) {
  if (mostrarRegistro) {
    return (
      <RegisterForm onSwitchToLogin={() => setMostrarRegistro(false)} />
    );
  }

  return (
    <LoginPage
      onLoginSuccess={startSession}
      onSwitchToRegister={() => setMostrarRegistro(true)}
    />
  );
}

function AdminUsersDirectorySection() {
  const { activeRole, hasActiveRole } = useAuth();
  const [users, setUsers] = useState([]);
  // Empieza en true: el directorio se carga apenas se muestra la sección.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Contador de recargas: cada clic en Actualizar (o crear/editar/dar de
  // baja) lo incrementa y el efecto vuelve a consultar.
  const [recarga, setRecarga] = useState(0);
  const [editingUser, setEditingUser] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    rol: "TODOS",
    activo: "TODOS",
  });

  const canManageUsers = hasActiveRole(["ADMIN", "COMITE"]);

  // Recarga pedida por el usuario. Los estados de "cargando" se cambian aquí,
  // en el evento, y no dentro del efecto (regla set-state-in-effect de React 19).
  const fetchUsers = useCallback(() => {
    setLoading(true);
    setError("");
    setRecarga((valor) => valor + 1);
  }, []);

  // Al cambiar un filtro se muestra "cargando" de inmediato; el efecto hace
  // la consulta con los filtros nuevos.
  const cambiarFiltros = useCallback((nuevosFiltros) => {
    setLoading(true);
    setError("");
    setFilters(nuevosFiltros);
  }, []);

  // Consulta el directorio cada vez que cambian los filtros, el rol activo o
  // se pide una recarga. Si llega otra consulta, la anterior se cancela.
  useEffect(() => {
    if (!canManageUsers) return undefined;

    const controller = new AbortController();
    const token = localStorage.getItem("access_token");
    const params = {};

    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.rol !== "TODOS") params.rol = filters.rol;
    if (filters.activo !== "TODOS") params.estado = filters.activo;

    axios
      .get(`${API_URL}/api/usuarios/`, {
        params,
        signal: controller.signal,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          "X-Rol-Activo": activeRole || localStorage.getItem("active_role"),
        },
      })
      .then(({ data }) => {
        setUsers(Array.isArray(data) ? data : data?.results || []);
      })
      .catch((err) => {
        if (axios.isCancel(err) || err.name === "CanceledError") return;
        setError(
          err.response?.data?.detail ||
            "No se pudo cargar el directorio de usuarios."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [activeRole, canManageUsers, filters, recarga]);

  if (!canManageUsers) return null;

  return (
    <Box>
      <UsersDirectoryTable
        users={users}
        loading={loading}
        error={error}
        filters={filters}
        onFiltersChange={cambiarFiltros}
        onRefresh={() => fetchUsers()}
        onEditUser={(selectedUser) => setEditingUser(selectedUser)}
        onDeactivateUser={async (userId) => {
          await deactivateUserByAdmin(userId);
          setSuccessMessage("Usuario dado de baja correctamente.");
          fetchUsers();
        }}
        headerActions={<CreateUserDialogPreview onUserCreated={() => fetchUsers()} />}
      />

      <EditUserDialog
        open={Boolean(editingUser)}
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onSaved={() => {
          setSuccessMessage("Usuario actualizado correctamente.");
          fetchUsers();
        }}
      />

      <Snackbar
        open={Boolean(successMessage)}
        autoHideDuration={4000}
        onClose={() => setSuccessMessage("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSuccessMessage("")}
          severity="success"
          variant="filled"
          sx={{ width: "100%" }}
        >
          {successMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function AppFooter() {
  return (
    <Box
      component="footer"
      sx={{
        mt: "auto",
        py: 2.5,
        borderTop: "1px solid #e2e8f0",
        bgcolor: "#f8fafc",
      }}
    >
      <Container maxWidth="xl">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems="center"
          spacing={1}
        >
          <Typography variant="caption" sx={{ color: "#64748b" }}>
            © 2026 nexo · Gestión académica conectada
          </Typography>
          <Typography variant="caption" sx={{ color: "#64748b" }}>
            Centro de ayuda · Privacidad · Contactar soporte
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}

export default function App() {
  const navigate = useNavigate();
  const { isAuthenticated, user, activeRole, startSession, hasActiveRole } = useAuth();
  const [mostrarRegistro, setMostrarRegistro] = useState(false);
  const [selectedArticleId, setSelectedArticleId] = useState(null);
  const menusActivos = MENUS_POR_ROL[activeRole] || [];
  const breadcrumbs = BREADCRUMB_BY_ROLE[activeRole] || ["Inicio", "Panel principal"];
  const subtitle =
    SUBTITLE_BY_ROLE[activeRole] || "Gestiona tus actividades dentro de la conferencia.";

  return (
    <ThemeProvider theme={theme}>
      <Routes>
        <Route
          path="/configuracion-conferencia"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : hasActiveRole(["ADMIN", "COMITE"]) ? (
              <>
                <Navbar />
                <ConferenceSettingsPage />
              </>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/configuracion-salas"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : !hasActiveRole(["ADMIN", "COMITE"]) ? (
              <Navigate to="/" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <RoomsAndScheduleAdmin onBack={() => navigate("/")} />
              </Box>
            )
          }
        />
        <Route
          path="/agenda-general"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : (
              <>
                <Navbar />
                <GeneralAgendaPage />
              </>
            )
          }
        />
        <Route
          path="/recuperacion"
          element={<RequestPinPage navigate={navigate} />}
        />
        <Route
          path="/recuperacion/pin"
          element={
            window.sessionStorage.getItem("hu06-recovery-email") ? (
              <PinStepPage
                email={window.sessionStorage.getItem("hu06-recovery-email")}
                navigate={navigate}
              />
            ) : (
              <Navigate to="/recuperacion" replace />
            )
          }
        />
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <AuthScreen
                mostrarRegistro={mostrarRegistro}
                setMostrarRegistro={setMostrarRegistro}
                startSession={startSession}
              />
            )
          }
        />

        <Route
          path="/"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : (
              <Box
                sx={{
                  minHeight: "100vh",
                  bgcolor: "#f8fafc",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <Navbar />

                {activeRole === "AUTOR" ? (
                  <Box sx={{ flexGrow: 1 }}>
                    <MyArticlesTable
                      isDashboard
                      onNewArticle={() => navigate("/articulos/nuevo")}
                      onSelectArticle={(article) => setSelectedArticleId(article.id)}
                      onEditArticle={(article) =>
                        navigate(`/articulos/${article.id}/editar`)
                      }
                      onDeliverCorrection={(article) =>
                        navigate(`/articulos/${article.id}/version-corregida`)
                      }
                    />
                    <ArticleDetailModal
                      open={Boolean(selectedArticleId)}
                      articleId={selectedArticleId}
                      onClose={() => setSelectedArticleId(null)}
                    />
                  </Box>
                ) : (
                  <Container maxWidth="xl" sx={{ py: 3.5, flexGrow: 1 }}>
                    <Stack spacing={3}>
                      {/* Breadcrumb y título principal */}
                      <Box>
                        <Stack
                          direction="row"
                          spacing={0.5}
                          alignItems="center"
                          sx={{ mb: 1, color: "#64748b" }}
                        >
                          <Typography variant="caption" sx={{ color: "#64748b" }}>
                            {breadcrumbs[0]}
                          </Typography>
                          <ChevronRightIcon sx={{ fontSize: 14, color: "#94a3b8" }} />
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 600, color: "#334155" }}
                          >
                            {breadcrumbs[1]}
                          </Typography>
                        </Stack>

                        <Typography
                          variant="h4"
                          sx={{ fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em" }}
                        >
                          Panel principal
                        </Typography>
                        <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
                          {subtitle}
                        </Typography>
                      </Box>

                      {/* Accesos rápidos en móvil/tablet (en escritorio están en el Navbar) */}
                      <Box sx={{ display: { xs: "block", lg: "none" } }}>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                          {menusActivos.map((opcion) => (
                            <Button
                              key={opcion}
                              variant="outlined"
                              size="small"
                              onClick={() => {
                                if (opcion === "Artículos asignados") {
                                  navigate("/revisiones/asignadas");
                                } else if (opcion === "Asignar revisores") {
                                  navigate("/revisiones/asignacion-sugerida");
                                } else if (opcion === "Catálogo de artículos") {
                                  navigate("/ArticlesCatalog");
                                } else if (opcion === "Configuración de eventos") {
                                  navigate("/configuracion-conferencia");
                                } else if (opcion === "Salas y franjas") {
                                  navigate("/configuracion-salas");
                                } else if (opcion === "Agenda general") {
                                  navigate("/agenda-general");
                                }
                              }}
                              sx={{ textTransform: "none", borderRadius: 2 }}
                            >
                              {opcion}
                            </Button>
                          ))}
                        </Stack>
                      </Box>

                      {/* Tarjetas informativas lado a lado */}
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Box
                            sx={{
                              p: 2,
                              borderRadius: 2.5,
                              bgcolor: "#eff6ff",
                              display: "flex",
                              alignItems: "center",
                              gap: 1.5,
                              height: "100%",
                            }}
                          >
                            <InfoOutlinedIcon sx={{ color: "#2563eb", fontSize: 20 }} />
                            <Box>
                              <Typography
                                variant="body2"
                                sx={{ fontWeight: 700, color: "#1d4ed8", lineHeight: 1.25 }}
                              >
                                Sesión iniciada
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ color: "#2563eb", display: "block", mt: 0.25 }}
                              >
                                {user.nombre} · Rol activo: {activeRole || "Sin rol asignado"}
                              </Typography>
                            </Box>
                          </Box>
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                          {hasActiveRole("ADMIN") && (
                            <Box
                              sx={{
                                p: 2,
                                borderRadius: 2.5,
                                bgcolor: "#fef3c7",
                                display: "flex",
                                alignItems: "center",
                                gap: 1.5,
                                height: "100%",
                              }}
                            >
                              <WarningAmberRoundedIcon sx={{ color: "#92400e", fontSize: 20 }} />
                              <Box>
                                <Typography
                                  variant="body2"
                                  sx={{ fontWeight: 700, color: "#78350f", lineHeight: 1.25 }}
                                >
                                  Permisos de administrador activos
                                </Typography>
                                <Typography
                                  variant="caption"
                                  sx={{ color: "#92400e", display: "block", mt: 0.25 }}
                                >
                                  Acceso habilitado a gestión de cuentas y parámetros del sistema.
                                </Typography>
                              </Box>
                            </Box>
                          )}

                          {hasActiveRole("COMITE") && (
                            <Box
                              sx={{
                                p: 2,
                                borderRadius: 2.5,
                                bgcolor: "#dcfce7",
                                display: "flex",
                                alignItems: "center",
                                gap: 1.5,
                                height: "100%",
                              }}
                            >
                              <VerifiedUserOutlinedIcon sx={{ color: "#15803d", fontSize: 20 }} />
                              <Box>
                                <Typography
                                  variant="body2"
                                  sx={{ fontWeight: 700, color: "#14532d", lineHeight: 1.25 }}
                                >
                                  Permisos de Comité Científico activos
                                </Typography>
                                <Typography
                                  variant="caption"
                                  sx={{ color: "#166534", display: "block", mt: 0.25 }}
                                >
                                  Acceso habilitado a revisión y aval de artículos.
                                </Typography>
                              </Box>
                            </Box>
                          )}
                        </Grid>
                      </Grid>

                      {hasActiveRole("ADMIN") && <AdminDashboard />}
                      {hasActiveRole("COMITE") && <ComiteDashboard />}
                      
                      {/* Directorio unificado de usuarios */}
                      {(hasActiveRole("ADMIN") || hasActiveRole("COMITE")) && (
                        <AdminUsersDirectorySection />
                      )}
                    </Stack>
                  </Container>
                )}

                <AppFooter />
              </Box>
            )
          }
        />

        <Route
          path="/mi-perfil"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <ProfileForm />
              </Box>
            )
          }
        />

        <Route
          path="/articulos/nuevo"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <SubmitArticleForm onCancel={() => navigate("/")} />
              </Box>
            )
          }
        />

        <Route
          path="/articulos/:id/editar"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <SubmitArticleForm onCancel={() => navigate("/mis-articulos")} />
              </Box>
            )
          }
        />

        <Route
          path="/mis-articulos"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <MyArticlesTable
                  onBack={() => navigate("/")}
                  onNewArticle={() => navigate("/articulos/nuevo")}
                  onSelectArticle={(article) => setSelectedArticleId(article.id)}
                  onEditArticle={(article) => navigate(`/articulos/${article.id}/editar`)}
                  onDeliverCorrection={(article) =>
                    navigate(`/articulos/${article.id}/version-corregida`)
                  }
                />
                <ArticleDetailModal
                  open={Boolean(selectedArticleId)}
                  articleId={selectedArticleId}
                  onClose={() => setSelectedArticleId(null)}
                />
              </Box>
            )
          }
        />

        <Route
          path="/revisiones/asignadas"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : !hasActiveRole("COMITE") ? (
              <Navigate to="/" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <MyReviewAssignments onBack={() => navigate("/")} />
              </Box>
            )
          }
        />

        <Route
          path="/revisiones/:articleId/aval-presentacion"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : !hasActiveRole("COMITE") ? (
              <Navigate to="/" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <PresentationApprovalPage />
              </Box>
            )
          }
        />

        <Route
          path="/revisiones/:articleId/aval-publicacion"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : !hasActiveRole("COMITE") ? (
              <Navigate to="/" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <PublicationApprovalPage />
              </Box>
            )
          }
        />

        <Route
          path="/ArticlesCatalog"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : !hasActiveRole(["ADMIN", "COMITE"]) ? (
              <Navigate to="/" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <ArticlesCatalog
                  fetchArticles={fetchArticles}
                  onViewVerdict={(article) =>
                    navigate(`/articulos/${article.id}/consolidado`)
                  }
                />
              </Box>
            )
          }
        />

        <Route
          path="/revisiones/asignacion-sugerida"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : !hasActiveRole("COMITE") ? (
              <Navigate to="/" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <AutomaticAssignmentPanel onBack={() => navigate("/")} />
              </Box>
            )
          }
        />

        <Route
          path="/articulos/:id/consolidado"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : !hasActiveRole(["ADMIN", "COMITE"]) ? (
              <Navigate to="/" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <ArbitrationConsolidation />
              </Box>
            )
          }
        />

        <Route
          path="/articulos/:id/version-corregida"
          element={
            !isAuthenticated || !user ? (
              <Navigate to="/login" replace />
            ) : (
              <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc" }}>
                <Navbar />
                <CorrectedVersionDeliveryPanel
                  onBack={() => navigate("/mis-articulos")}
                />
              </Box>
            )
          }
        />

        <Route
          path="*"
          element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />}
        />
      </Routes>
    </ThemeProvider>  
  );
}
