import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import DownloadIcon from "@mui/icons-material/Download";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import { useNavigate } from "react-router-dom";
import { getMyReviewAssignments } from "../services/reviewService";
import ReviewEvaluationDialog from "./ReviewEvaluationDialog";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const STATUS_TABS = [
  { value: "PENDIENTE", label: "Pendientes" },
  { value: "COMPLETADA", label: "Completadas" },
];

const primaryBtnSx = {
  fontFamily: FONT_FAMILY,
  textTransform: "none",
  fontWeight: 600,
  fontSize: "0.84rem",
  borderRadius: 2,
  bgcolor: "#245CD6",
  boxShadow: "none",
  height: 40,
  px: 2.25,
  "&:hover": { bgcolor: "#1d4ed8", boxShadow: "none" },
  "&.Mui-disabled": {
    bgcolor: "#e2e8f0",
    color: "#64748b",
  },
};

const secondaryBtnSx = {
  fontFamily: FONT_FAMILY,
  textTransform: "none",
  fontWeight: 600,
  fontSize: "0.84rem",
  borderRadius: 2,
  borderColor: "#cbd5e1",
  color: "#334155",
  height: 40,
  px: 2.25,
  whiteSpace: "nowrap",
  "&:hover": { borderColor: "#94a3b8", bgcolor: "#f8fafc" },
};

function formatDeadline(value) {
  const deadline = dayjs(value);
  return deadline.isValid() ? deadline.format("DD/MM/YYYY, h:mm A") : "Sin fecha límite";
}

function remainingTime(value, now) {
  const deadline = dayjs(value);
  if (!deadline.isValid()) return "Sin fecha límite";

  const minutes = deadline.diff(now, "minute");
  if (minutes < 0) return "Plazo vencido";

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  return `${days}d ${hours}h ${minutes % 60}min restantes`;
}

export default function MyReviewAssignments({ onBack }) {
  const [status, setStatus] = useState("PENDIENTE");
  const [page, setPage] = useState(1);
  const [assignments, setAssignments] = useState([]);
  const [pagination, setPagination] = useState({ count: 0, next: null, previous: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => dayjs());
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [successToast, setSuccessToast] = useState("");
  const navigate = useNavigate();

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyReviewAssignments({ page, status });
      setAssignments(data.results);
      setPagination({ count: data.count, next: data.next, previous: data.previous });
    } catch (requestError) {
      if (requestError.response?.status === 403) {
        setError("Esta bandeja está disponible únicamente con el rol activo Comité científico.");
      } else {
        setError(requestError.response?.data?.detail || "No fue posible cargar tus revisiones asignadas.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    const requestTimer = window.setTimeout(loadAssignments, 0);
    return () => window.clearTimeout(requestTimer);
  }, [loadAssignments]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(dayjs()), 60000);
    return () => window.clearInterval(clock);
  }, []);

  const handleTabChange = (_, nextStatus) => {
    setStatus(nextStatus);
    setPage(1);
  };

  return (
    <Box sx={{ bgcolor: "#f8fafc", minHeight: "calc(100dvh - 68px)", py: 4 }}>
      <Container maxWidth="xl">
        <Stack spacing={3}>
          {/* Breadcrumb y encabezado */}
          <Box>
            <Stack
              direction="row"
              spacing={0.5}
              alignItems="center"
              sx={{ mb: 0.75, color: "#64748b" }}
            >
              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 500 }}>
                Comité científico
              </Typography>
              <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
              <Typography
                variant="caption"
                sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
              >
                Artículos asignados
              </Typography>
            </Stack>

            {onBack && (
              <Button
                variant="text"
                size="small"
                startIcon={<ArrowBackIcon sx={{ fontSize: "16px !important" }} />}
                onClick={onBack}
                sx={{
                  fontFamily: FONT_FAMILY,
                  textTransform: "none",
                  fontWeight: 600,
                  color: "#245CD6",
                  px: 0.75,
                  ml: -0.75,
                  mb: 0.5,
                  "&:hover": { bgcolor: "#eff6ff" },
                }}
              >
                Volver al panel principal
              </Button>
            )}

            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                alignItems: { xs: "flex-start", sm: "center" },
                gap: 2,
                width: "100%",
              }}
            >
              <Box sx={{ flex: 1 }}>
                <Typography
                  variant="h4"
                  component="h1"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    fontWeight: 800,
                    color: "#0f172a",
                    fontSize: { xs: "1.6rem", md: "1.9rem" },
                    letterSpacing: "-0.02em",
                  }}
                >
                  Mis revisiones asignadas
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
                >
                  Consulta los manuscritos asignados y descarga su PDF vigente antes de la fecha límite.
                </Typography>
              </Box>

              <Box sx={{ display: "flex", justifyContent: "flex-end", flexShrink: 0, ml: { sm: "auto" } }}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon sx={{ fontSize: "18px !important" }} />}
                  onClick={loadAssignments}
                  disabled={loading}
                  sx={secondaryBtnSx}
                >
                  Actualizar
                </Button>
              </Box>
            </Box>
          </Box>

          {/* Pestañas de estado */}
          <Box sx={{ borderBottom: "1px solid #e2e8f0" }}>
            <Tabs
              value={status}
              onChange={handleTabChange}
              variant="scrollable"
              allowScrollButtonsMobile
              aria-label="Filtro por estado de revisión"
              sx={{
                "& .MuiTabs-indicator": {
                  bgcolor: "#245CD6",
                  height: 2.5,
                  borderRadius: "2px 2px 0 0",
                },
                "& .MuiTab-root": {
                  fontFamily: FONT_FAMILY,
                  minWidth: { xs: 110, sm: 140 },
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  color: "#64748b",
                  "&.Mui-selected": {
                    color: "#245CD6",
                  },
                },
              }}
            >
              {STATUS_TABS.map((tab) => (
                <Tab key={tab.value} value={tab.value} label={tab.label} />
              ))}
            </Tabs>
          </Box>

          {error && (
            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          {/* Contenido principal */}
          {loading ? (
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: "1px solid #e2e8f0",
                bgcolor: "#ffffff",
                py: 8,
                textAlign: "center",
              }}
            >
              <CircularProgress size={30} sx={{ color: "#245CD6" }} />
              <Typography
                variant="body2"
                sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 1.5 }}
              >
                Cargando asignaciones...
              </Typography>
            </Card>
          ) : assignments.length === 0 ? (
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: "1px solid #e2e8f0",
                bgcolor: "#ffffff",
              }}
            >
              <CardContent sx={{ py: 8, px: 3, textAlign: "center" }}>
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    mx: "auto",
                    mb: 2,
                    borderRadius: 2.5,
                    bgcolor: "#f1f5f9",
                    color: "#64748b",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AssignmentOutlinedIcon sx={{ fontSize: 28 }} />
                </Box>
                <Typography
                  variant="subtitle1"
                  sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a" }}
                >
                  No tienes revisiones {status === "PENDIENTE" ? "pendientes" : "completadas"}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
                >
                  Las asignaciones del jurado aparecerán aquí cuando estén disponibles.
                </Typography>
              </CardContent>
            </Card>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: 2.5,
              }}
            >
              {assignments.map((assignment) => {
                const timeLeft = remainingTime(assignment.fecha_limite, now);
                const expired = timeLeft === "Plazo vencido";
                const canDownload = Boolean(assignment.url_pdf);
                const isCompleted = status === "COMPLETADA";
                return (
                  <Card
                    key={assignment.id}
                    elevation={0}
                    sx={{
                      height: "100%",
                      borderRadius: 3,
                      border: "1px solid #e2e8f0",
                      bgcolor: "#ffffff",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <CardContent sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 1.75, height: "100%" }}>
                      <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center">
                        <Chip
                          label={assignment.estado_revision_display || status}
                          size="small"
                          sx={{
                            fontFamily: FONT_FAMILY,
                            fontWeight: 600,
                            fontSize: "0.72rem",
                            bgcolor: isCompleted ? "#dcfce7" : "#fef3c7",
                            color: isCompleted ? "#166534" : "#92400e",
                            border: `1px solid ${isCompleted ? "#bbf7d0" : "#fde68a"}`,
                          }}
                        />
                        {assignment.version_pdf && (
                          <Chip
                            label={`PDF v${assignment.version_pdf}`}
                            size="small"
                            variant="outlined"
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontSize: "0.72rem",
                              borderColor: "#cbd5e1",
                              color: "#475569",
                            }}
                          />
                        )}
                      </Stack>

                      <Box>
                        <Typography
                          variant="h6"
                          sx={{
                            fontFamily: FONT_FAMILY,
                            fontWeight: 700,
                            fontSize: "1.02rem",
                            color: "#0f172a",
                            lineHeight: 1.35,
                          }}
                        >
                          {assignment.titulo || "Artículo sin título"}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5, fontSize: "0.84rem" }}
                        >
                          {assignment.linea_tematica?.nombre || "Sin línea temática"}
                        </Typography>
                      </Box>

                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor: expired ? "#fef2f2" : "#f8fafc",
                          borderColor: expired ? "#fecaca" : "#e2e8f0",
                        }}
                      >
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <ScheduleOutlinedIcon
                            sx={{ fontSize: 18, color: expired ? "#dc2626" : "#245CD6" }}
                          />
                          <Box>
                            <Typography
                              variant="caption"
                              sx={{ fontFamily: FONT_FAMILY, color: "#64748b", display: "block" }}
                            >
                              Fecha límite: {formatDeadline(assignment.fecha_limite)}
                            </Typography>
                            <Typography
                              variant="body2"
                              sx={{
                                fontFamily: FONT_FAMILY,
                                fontWeight: 700,
                                fontSize: "0.84rem",
                                color: expired ? "#dc2626" : "#0f172a",
                              }}
                            >
                              {timeLeft}
                            </Typography>
                          </Box>
                        </Stack>
                      </Paper>

                      <Box sx={{ flexGrow: 1 }} />

                      <Stack spacing={1}>
                        <Button
                          variant="contained"
                          startIcon={<RateReviewOutlinedIcon sx={{ fontSize: "18px !important" }} />}
                          disabled={!isCompleted && expired}
                          onClick={() => setSelectedAssignment(assignment)}
                          fullWidth
                          sx={{
                            ...primaryBtnSx,
                            bgcolor: isCompleted ? "#15803d" : "#245CD6",
                            "&:hover": { bgcolor: isCompleted ? "#166534" : "#1d4ed8", boxShadow: "none" },
                          }}
                        >
                          {isCompleted ? "Ver evaluación" : "Evaluar artículo"}
                        </Button>
                        <Button
                          component={canDownload ? "a" : "button"}
                          href={canDownload ? assignment.url_pdf : undefined}
                          download={canDownload ? "" : undefined}
                          target={canDownload ? "_blank" : undefined}
                          rel={canDownload ? "noreferrer" : undefined}
                          disabled={!canDownload}
                          variant="outlined"
                          startIcon={<DownloadIcon sx={{ fontSize: "18px !important" }} />}
                          fullWidth
                          sx={secondaryBtnSx}
                        >
                          Descargar PDF
                        </Button>
                        {isCompleted && (
                          <>
                            <Button
                              variant="outlined"
                              fullWidth
                              sx={{
                                ...secondaryBtnSx,
                                borderColor: "#bbf7d0",
                                color: "#166534",
                                bgcolor: "#f0fdf4",
                                "&:hover": { bgcolor: "#dcfce7", borderColor: "#86efac" },
                              }}
                              onClick={() =>
                                navigate(`/revisiones/${assignment.articulo_id}/aval-presentacion`)
                              }
                            >
                              Revisar PDF corregido y aval
                            </Button>
                            <Button
                              variant="outlined"
                              fullWidth
                              sx={{
                                ...secondaryBtnSx,
                                borderColor: "#dbeafe",
                                color: "#1e40af",
                                bgcolor: "#eff6ff",
                                "&:hover": { bgcolor: "#dbeafe", borderColor: "#93c5fd" },
                              }}
                              onClick={() =>
                                navigate(`/revisiones/${assignment.articulo_id}/aval-publicacion`)
                              }
                            >
                              Aval de publicación final
                            </Button>
                          </>
                        )}
                      </Stack>
                      {!canDownload && (
                        <Typography
                          variant="caption"
                          align="center"
                          sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                        >
                          El PDF no está disponible temporalmente.
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </Box>
          )}

          {!loading && (pagination.previous || pagination.next) && (
            <Stack direction="row" spacing={1.25} justifyContent="flex-end">
              <Button
                variant="outlined"
                disabled={!pagination.previous}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                sx={secondaryBtnSx}
              >
                Anterior
              </Button>
              <Button
                variant="outlined"
                disabled={!pagination.next}
                onClick={() => setPage((current) => current + 1)}
                sx={secondaryBtnSx}
              >
                Siguiente
              </Button>
            </Stack>
          )}

          {/* Pie de página */}
          <Box sx={{ mt: 2, pt: 2.5, borderTop: "1px solid #e2e8f0" }}>
            <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
              © 2026 nexo · Gestión académica conectada · Centro de ayuda · Privacidad · Contactar soporte
            </Typography>
          </Box>
        </Stack>
      </Container>

      <ReviewEvaluationDialog
        open={Boolean(selectedAssignment)}
        assignment={selectedAssignment}
        onClose={() => setSelectedAssignment(null)}
        onSubmitted={(result) => {
          const articleTitle = selectedAssignment?.titulo ? ` "${selectedAssignment.titulo}"` : "";
          const scoreText =
            result?.puntaje_total !== undefined ? ` · Puntaje: ${result.puntaje_total} pts` : "";
          setSelectedAssignment(null);
          setSuccessToast(`Evaluación confirmada ${articleTitle}${scoreText}.`);
          loadAssignments();
        }}
      />

      <Snackbar
        open={Boolean(successToast)}
        autoHideDuration={6000}
        onClose={() => setSuccessToast("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSuccessToast("")}
          severity="success"
          variant="filled"
          sx={{ width: "100%", fontFamily: FONT_FAMILY, fontWeight: 600, borderRadius: 2 }}
        >
          {successToast}
        </Alert>
      </Snackbar>
    </Box>
  );
}