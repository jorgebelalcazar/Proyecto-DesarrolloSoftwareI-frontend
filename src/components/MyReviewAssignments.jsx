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
  Divider,
  Paper,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import AssignmentIcon from "@mui/icons-material/Assignment";
import DownloadIcon from "@mui/icons-material/Download";
import RateReviewIcon from "@mui/icons-material/RateReview";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScheduleIcon from "@mui/icons-material/Schedule";
import { getMyReviewAssignments } from "../services/reviewService";
import ReviewEvaluationDialog from "./ReviewEvaluationDialog";
import { useNavigate } from "react-router-dom";


const STATUS_TABS = [
  { value: "PENDIENTE", label: "Pendientes" },
  { value: "COMPLETADA", label: "Completadas" },
];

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
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 4 } }}>
      <Card elevation={1} sx={{ border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={3}>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
              <Box>
                {onBack && <Button size="small" onClick={onBack} sx={{ ml: -1, mb: 0.5, textTransform: "none" }}>Volver al panel principal</Button>}
                <Typography variant="overline" sx={{ color: "#2859d8", fontWeight: 700 }}>Comité científico</Typography>
                <Typography variant="h5" fontWeight={700}>Mis revisiones asignadas</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Consulta los manuscritos asignados y descarga su PDF vigente antes de la fecha límite.</Typography>
              </Box>
              <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadAssignments} disabled={loading} sx={{ alignSelf: "flex-start", textTransform: "none" }}>Actualizar</Button>
            </Stack>

            <Divider />
            <Tabs value={status} onChange={handleTabChange} variant="scrollable" allowScrollButtonsMobile aria-label="Filtro por estado de revisión">
              {STATUS_TABS.map((tab) => <Tab key={tab.value} value={tab.value} label={tab.label} />)}
            </Tabs>
            {error && <Alert severity="error">{error}</Alert>}

            {loading ? (
              <Box sx={{ py: 7, textAlign: "center" }}><CircularProgress size={32} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Cargando asignaciones...</Typography></Box>
            ) : assignments.length === 0 ? (
              <Paper variant="outlined" sx={{ p: 5, borderRadius: 2.5, textAlign: "center", bgcolor: "#f8fafc" }}>
                <AssignmentIcon sx={{ fontSize: 44, color: "#94a3b8", mb: 1 }} />
                <Typography variant="subtitle1" fontWeight={700}>No tienes revisiones {status === "PENDIENTE" ? "pendientes" : "completadas"}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Las asignaciones del jurado aparecerán aquí cuando estén disponibles.</Typography>
              </Paper>
            ) : (
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 2 }}>
                {assignments.map((assignment) => {
                  const timeLeft = remainingTime(assignment.fecha_limite, now);
                  const expired = timeLeft === "Plazo vencido";
                  const canDownload = Boolean(assignment.url_pdf);
                  const isCompleted = status === "COMPLETADA";
                  return (
                    <Card key={assignment.id} variant="outlined" sx={{ height: "100%", borderRadius: 2.5, display: "flex", flexDirection: "column" }}>
                      <CardContent sx={{ display: "flex", flexDirection: "column", gap: 1.5, height: "100%" }}>
                        <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="flex-start">
                          <Chip label={assignment.estado_revision_display || status} color={status === "PENDIENTE" ? "warning" : "success"} size="small" sx={{ fontWeight: 700 }} />
                          {assignment.version_pdf && <Chip label={`PDF v${assignment.version_pdf}`} size="small" variant="outlined" />}
                        </Stack>
                        <Box><Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.3 }}>{assignment.titulo || "Artículo sin título"}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>{assignment.linea_tematica?.nombre || "Sin línea temática"}</Typography></Box>
                        <Paper variant="outlined" sx={{ p: 1.25, bgcolor: expired ? "#fef2f2" : "#f8fafc", borderColor: expired ? "#fecaca" : "#e2e8f0" }}>
                          <Stack direction="row" spacing={1} alignItems="center"><ScheduleIcon color={expired ? "error" : "primary"} fontSize="small" /><Box><Typography variant="caption" color="text.secondary">Fecha límite: {formatDeadline(assignment.fecha_limite)}</Typography><Typography variant="body2" fontWeight={700} color={expired ? "error.main" : "text.primary"}>{timeLeft}</Typography></Box></Stack>
                        </Paper>
                        <Box sx={{ flexGrow: 1 }} />
                        <Stack spacing={1}>
                          <Button
                            variant="contained"
                            color={isCompleted ? "success" : "primary"}
                            startIcon={<RateReviewIcon />}
                            disabled={!isCompleted && expired}
                            onClick={() => setSelectedAssignment(assignment)}
                            fullWidth
                            sx={{ textTransform: "none" }}
                          >
                            {isCompleted ? "Ver evaluación" : "Evaluar artículo"}
                          </Button>
                          <Button component={canDownload ? "a" : "button"} href={canDownload ? assignment.url_pdf : undefined} download={canDownload ? "" : undefined} target={canDownload ? "_blank" : undefined} rel={canDownload ? "noreferrer" : undefined} disabled={!canDownload} variant="outlined" startIcon={<DownloadIcon />} fullWidth sx={{ textTransform: "none" }}>Descargar PDF</Button>
                          {isCompleted && (
                          <Button
                            variant="contained"
                            color="success"
                            fullWidth
                            sx={{ textTransform: "none" }}
                            onClick={() =>
                              navigate(
                                `/revisiones/${assignment.articulo_id}/aval-presentacion`
                              )
                            }
                          >
                            Revisar PDF corregido y registrar aval
                          </Button>
                        )}

                        {isCompleted && (
                            <Button
                              variant="contained"
                              color="primary"
                              fullWidth
                              sx={{ textTransform: "none" }}
                              onClick={() =>
                                navigate(
                                  `/revisiones/${assignment.articulo_id}/aval-publicacion`
                                )
                              }
                            >
                              Revisar documentos finales y registrar aval de publicación
                            </Button>
                          )}
                        </Stack>
                        {!canDownload && <Typography variant="caption" color="text.secondary" align="center">El PDF no está disponible temporalmente.</Typography>}
                      </CardContent>
                    </Card>
                  );
                })}
              </Box>
            )}

            {!loading && (pagination.previous || pagination.next) && <Stack direction="row" spacing={1} justifyContent="flex-end"><Button disabled={!pagination.previous} onClick={() => setPage((current) => Math.max(1, current - 1))}>Anterior</Button><Button disabled={!pagination.next} onClick={() => setPage((current) => current + 1)}>Siguiente</Button></Stack>}
          </Stack>
        </CardContent>
      </Card>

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
          sx={{ width: "100%", fontWeight: 600 }}
        >
          {successToast}
        </Alert>
      </Snackbar>
    </Container>
  );
}