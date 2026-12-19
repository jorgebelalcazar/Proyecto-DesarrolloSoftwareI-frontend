import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { runAutomaticAssignment } from "../services/assignmentService";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const primaryBtnSx = {
  fontFamily: FONT_FAMILY,
  textTransform: "none",
  fontWeight: 600,
  fontSize: "0.85rem",
  borderRadius: 2,
  bgcolor: "#245CD6",
  boxShadow: "none",
  whiteSpace: "nowrap",
  height: 40,
  px: 2.5,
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
  fontSize: "0.85rem",
  borderRadius: 2,
  borderColor: "#cbd5e1",
  color: "#334155",
  whiteSpace: "nowrap",
  height: 40,
  px: 2.5,
  "&:hover": { borderColor: "#94a3b8", bgcolor: "#f8fafc" },
};

function messageFrom(error) {
  const data = error.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.message === "string") return data.message;
  return "No fue posible ejecutar la asignación sugerida. Intenta nuevamente.";
}

function SummaryCard({ label, value, tone = "primary" }) {
  const colors = {
    primary: "#245CD6",
    success: "#15803d",
    warning: "#b45309",
  };

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        bgcolor: "#ffffff",
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Typography
          variant="h4"
          sx={{ fontFamily: FONT_FAMILY, fontWeight: 800, color: colors[tone] }}
        >
          {value}
        </Typography>
        <Typography
          variant="body2"
          sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.25 }}
        >
          {label}
        </Typography>
      </CardContent>
    </Card>
  );
}

export default function AutomaticAssignmentPanel({ onBack }) {
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const executeAssignment = async () => {
    setConfirmationOpen(false);
    setLoading(true);
    setError("");

    try {
      setResult(await runAutomaticAssignment());
    } catch (requestError) {
      if (requestError.response?.status === 403) {
        setError("Solo un miembro del Comité Científico puede ejecutar esta asignación.");
      } else {
        setError(messageFrom(requestError));
      }
    } finally {
      setLoading(false);
    }
  };

  const summary = result?.resumen || {};
  const assignments = Array.isArray(result?.asignaciones) ? result.asignaciones : [];
  const alerts = Array.isArray(result?.alertas) ? result.alertas : [];
  const unassigned = Array.isArray(result?.sin_asignar) ? result.sin_asignar : [];
  const withoutPdf = Array.isArray(result?.sin_pdf) ? result.sin_pdf : [];
  const workload = Array.isArray(result?.carga_por_jurado) ? result.carga_por_jurado : [];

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
                Asignar revisores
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
                  Asignación sugerida de jurados
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
                >
                  Distribuye hasta tres evaluadores por artículo, priorizando especialidad y equilibrio de carga.
                </Typography>
              </Box>

              <Box sx={{ display: "flex", justifyContent: "flex-end", flexShrink: 0, ml: { sm: "auto" } }}>
                <Button
                  variant="contained"
                  startIcon={<AutoAwesomeIcon sx={{ fontSize: "18px !important" }} />}
                  onClick={() => setConfirmationOpen(true)}
                  disabled={loading}
                  sx={primaryBtnSx}
                >
                  Ejecutar asignación sugerida
                </Button>
              </Box>
            </Box>
          </Box>

          {loading && (
            <LinearProgress
              sx={{
                borderRadius: 4,
                bgcolor: "#e2e8f0",
                "& .MuiLinearProgress-bar": { bgcolor: "#245CD6" },
              }}
            />
          )}

          {error && (
            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          {!result && !loading && (
            <Alert
              severity="info"
              icon={<InfoOutlinedIcon fontSize="small" sx={{ color: "#245CD6" }} />}
              sx={{
                fontFamily: FONT_FAMILY,
                borderRadius: 2.5,
                bgcolor: "#eff6ff",
                border: "1px solid #dbeafe",
                color: "#1e40af",
              }}
            >
              La operación solo estará disponible cuando haya cerrado el periodo de postulaciones.
            </Alert>
          )}

          {result && (
            <Stack spacing={3}>
              {/* Tarjetas de resumen */}
              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <SummaryCard
                    label="Artículos asignados"
                    value={summary.articulos_asignados ?? assignments.length}
                    tone="success"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <SummaryCard
                    label="Sin asignar"
                    value={summary.articulos_sin_asignar ?? unassigned.length}
                    tone="warning"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <SummaryCard
                    label="Sin PDF vigente"
                    value={summary.articulos_sin_pdf ?? withoutPdf.length}
                    tone="warning"
                  />
                </Grid>
              </Grid>

              {/* Asignaciones propuestas */}
              {assignments.length > 0 && (
                <Card
                  elevation={0}
                  sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Typography
                      variant="h6"
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        fontSize: "1.05rem",
                        color: "#0f172a",
                        mb: 2,
                      }}
                    >
                      Asignaciones propuestas
                    </Typography>
                    <Stack spacing={1.5}>
                      {assignments.map((assignment) => (
                        <Paper
                          key={assignment.articulo?.id || assignment.articulo_id}
                          variant="outlined"
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            borderColor: "#e2e8f0",
                            bgcolor: "#f8fafc",
                          }}
                        >
                          <Typography
                            sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a" }}
                          >
                            {assignment.articulo?.titulo || assignment.titulo || "Artículo"}
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mb: 1.25, fontSize: "0.84rem" }}
                          >
                            {assignment.linea_tematica || "Línea temática no disponible"}
                          </Typography>
                          <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.75}>
                            {(assignment.jurados || []).map((jurado) => (
                              <Chip
                                key={jurado.id}
                                label={jurado.nombre}
                                size="small"
                                sx={{
                                  fontFamily: FONT_FAMILY,
                                  fontWeight: 600,
                                  fontSize: "0.75rem",
                                  bgcolor: jurado.especialista ? "#dcfce7" : "#ffffff",
                                  color: jurado.especialista ? "#166534" : "#334155",
                                  border: `1px solid ${jurado.especialista ? "#bbf7d0" : "#cbd5e1"}`,
                                }}
                              />
                            ))}
                          </Stack>
                        </Paper>
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              )}

              {/* Matriz de carga por jurado */}
              <Card
                elevation={0}
                sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 2 }}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: 2,
                        bgcolor: "#eff6ff",
                        color: "#245CD6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <GroupsOutlinedIcon fontSize="small" />
                    </Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        fontSize: "1.05rem",
                        color: "#0f172a",
                      }}
                    >
                      Matriz de carga por jurado
                    </Typography>
                  </Stack>

                  {workload.length === 0 ? (
                    <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                      El servidor no reportó carga por jurado.
                    </Typography>
                  ) : (
                    <TableContainer
                      component={Paper}
                      variant="outlined"
                      sx={{ borderRadius: 2, borderColor: "#e2e8f0" }}
                    >
                      <Table size="small">
                        <TableHead>
                          <TableRow sx={{ bgcolor: "#f8fafc" }}>
                            <TableCell sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#334155" }}>
                              Jurado
                            </TableCell>
                            <TableCell
                              align="center"
                              sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#334155" }}
                            >
                              Revisiones pendientes
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {workload.map((jurado) => (
                            <TableRow key={jurado.id}>
                              <TableCell sx={{ fontFamily: FONT_FAMILY, color: "#0f172a" }}>
                                {jurado.nombre}
                              </TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={jurado.revisiones_pendientes ?? 0}
                                  size="small"
                                  sx={{
                                    fontFamily: FONT_FAMILY,
                                    fontWeight: 700,
                                    bgcolor: "#eff6ff",
                                    color: "#245CD6",
                                    border: "1px solid #dbeafe",
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </CardContent>
              </Card>

              {/* Alertas de asignación */}
              {(alerts.length > 0 || unassigned.length > 0 || withoutPdf.length > 0) && (
                <Card
                  elevation={0}
                  sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 2 }}>
                      <WarningAmberRoundedIcon sx={{ color: "#d97706" }} />
                      <Typography
                        variant="h6"
                        sx={{
                          fontFamily: FONT_FAMILY,
                          fontWeight: 700,
                          fontSize: "1.05rem",
                          color: "#0f172a",
                        }}
                      >
                        Alertas de asignación
                      </Typography>
                    </Stack>
                    <Stack spacing={1.25}>
                      {alerts.map((alert, index) => (
                        <Alert
                          key={`alert-${index}`}
                          severity="warning"
                          sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
                        >
                          {alert}
                        </Alert>
                      ))}
                      {unassigned.map((item) => (
                        <Alert
                          key={`unassigned-${item.articulo?.id || item.id}`}
                          severity="warning"
                          sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
                        >
                          {item.articulo?.titulo || item.titulo || "Artículo"}:{" "}
                          {item.motivo || "no fue posible completar los tres jurados."}
                        </Alert>
                      ))}
                      {withoutPdf.map((item) => (
                        <Alert
                          key={`pdf-${item.id}`}
                          severity="info"
                          sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
                        >
                          {item.titulo || "Artículo"}: no tiene PDF vigente para asignar.
                        </Alert>
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              )}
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

      <Dialog
        open={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        disableScrollLock
        aria-labelledby="assignment-confirmation-title"
        PaperProps={{
          sx: {
            borderRadius: 3,
            border: "1px solid #e2e8f0",
            fontFamily: FONT_FAMILY,
          },
        }}
      >
        <DialogTitle
          id="assignment-confirmation-title"
          sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a" }}
        >
          ¿Ejecutar asignación sugerida?
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontFamily: FONT_FAMILY, color: "#475569", fontSize: "0.9rem" }}>
            El sistema asignará jurados disponibles a los artículos aptos, respetando conflictos de interés, especialidad y balance de carga.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setConfirmationOpen(false)}
            variant="outlined"
            sx={secondaryBtnSx}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={executeAssignment}
            autoFocus
            sx={primaryBtnSx}
          >
            Ejecutar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}