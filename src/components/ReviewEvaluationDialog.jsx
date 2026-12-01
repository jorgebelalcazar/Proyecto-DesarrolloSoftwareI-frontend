import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormHelperText,
  LinearProgress,
  Paper,
  Stack,
  SvgIcon,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import {
  getActiveConferenceRubric,
  getReviewDetail,
  submitReviewEvaluation,
} from "../services/reviewService";
import { buildReviewEvaluationSchema } from "../validations/reviewEvaluationSchema";

function AssignmentIconSvg(props) {
  return (
    <SvgIcon {...props}>
      <path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm-2 14-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
    </SvgIcon>
  );
}

function CalculateIconSvg(props) {
  return (
    <SvgIcon {...props}>
      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5.97 4.06L14.09 6l1.41 1.41L16.91 6l1.06 1.06-1.41 1.41 1.41 1.41-1.06 1.06-1.41-1.4-1.41 1.41-1.06-1.06 1.41-1.41-1.41-1.42zm-6.78.66h5v1.5h-5v-1.5zM11.5 16h-2v2H8v-2H6v-1.5h2v-2h1.5v2h2V16zm6.5 1.25h-5v-1.5h5v1.5zm0-2.5h-5v-1.5h5v1.5z" />
    </SvgIcon>
  );
}

function PdfIconSvg(props) {
  return (
    <SvgIcon {...props}>
      <path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z" />
    </SvgIcon>
  );
}

function CheckCircleIconSvg(props) {
  return (
    <SvgIcon {...props}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
    </SvgIcon>
  );
}

function CancelIconSvg(props) {
  return (
    <SvgIcon {...props}>
      <path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z" />
    </SvgIcon>
  );
}

function SendIconSvg(props) {
  return (
    <SvgIcon {...props}>
      <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
    </SvgIcon>
  );
}

function extractSubmitError(err) {
  const data = err?.response?.data;
  if (!data) return "No fue posible registrar la evaluación. Inténtalo de nuevo.";
  if (typeof data.detail === "string") return data.detail;
  const firstFieldError = Object.values(data).flat()[0];
  if (typeof firstFieldError === "string") return firstFieldError;
  return "Verifica los datos de la evaluación e inténtalo nuevamente.";
}

export default function ReviewEvaluationDialog({
  open,
  onClose,
  assignment,
  onSubmitted,
}) {
  const [detail, setDetail] = useState(null);
  const [criterios, setCriterios] = useState([]);
  const [conferenciaNombre, setConferenciaNombre] = useState("");
  const [loadingRubric, setLoadingRubric] = useState(false);
  const [rubricError, setRubricError] = useState("");

  // Campos del formulario
  const [scores, setScores] = useState({});
  const [comentarios, setComentarios] = useState("");
  const [decision, setDecision] = useState("");

  // Errores Zod y estado de confirmación/envío
  const [fieldErrors, setFieldErrors] = useState({
    scores: {},
    comentarios: "",
    decision: "",
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!open || !assignment) return;

    let isMounted = true;

    const loadReviewAndRubric = async () => {
      setLoadingRubric(true);
      setRubricError("");
      setSubmitError("");
      setFieldErrors({ scores: {}, comentarios: "", decision: "" });
      setConfirmOpen(false);

      try {
        const [reviewData, conferenceData] = await Promise.all([
          getReviewDetail(assignment.id).catch(() => null),
          getActiveConferenceRubric(),
        ]);

        if (!isMounted) return;

        setDetail(reviewData);
        setConferenciaNombre(conferenceData?.nombre || "");

        const rawRubric =
          Array.isArray(reviewData?.rubrica) && reviewData.rubrica.length > 0
            ? reviewData.rubrica
            : conferenceData?.criterios || [];

        const sortedCriteria = [...rawRubric].sort(
          (a, b) => (a.orden ?? 0) - (b.orden ?? 0)
        );
        setCriterios(sortedCriteria);

        const initialScores = {};
        const savedGrades = Array.isArray(reviewData?.calificaciones)
          ? reviewData.calificaciones
          : [];

        if (savedGrades.length > 0) {
          savedGrades.forEach((item) => {
            initialScores[item.criterio] = String(item.puntaje);
          });
        } else {
          sortedCriteria.forEach((c) => {
            initialScores[c.id] = "";
          });
        }

        setScores(initialScores);
        setComentarios(reviewData?.comentarios || "");
        setDecision(reviewData?.decision || assignment.decision || "");
      } catch (err) {
        if (!isMounted) return;
        setRubricError(
          err?.response?.data?.detail ||
            "No fue posible cargar los criterios de la rúbrica activa."
        );
      } finally {
        if (isMounted) setLoadingRubric(false);
      }
    };

    loadReviewAndRubric();
    return () => {
      isMounted = false;
    };
  }, [open, assignment]);

  // Suma automática del total en tiempo real (HU-28.2a)
  const { totalObtenido, totalMaximo, porcentaje, criteriosCalificados } = useMemo(() => {
    let obtenido = 0;
    let maximo = 0;
    let calificados = 0;

    criterios.forEach((criterio) => {
      const maxVal = Number(criterio.puntaje_maximo) || 0;
      maximo += maxVal;

      const raw = scores[criterio.id];
      if (raw !== "" && raw !== null && raw !== undefined && !Number.isNaN(Number(raw))) {
        obtenido += Number(raw);
        calificados += 1;
      }
    });

    const pct = maximo > 0 ? Math.min(100, Math.max(0, (obtenido / maximo) * 100)) : 0;

    return {
      totalObtenido: Number(obtenido.toFixed(2)),
      totalMaximo: Number(maximo.toFixed(2)),
      porcentaje: Number(pct.toFixed(1)),
      criteriosCalificados: calificados,
    };
  }, [criterios, scores]);

  const handleScoreChange = (criterioId, rawValue) => {
    const cleanDigits = String(rawValue).replace(/\D/g, "");
    setScores((prev) => ({
      ...prev,
      [criterioId]: cleanDigits,
    }));
    setFieldErrors((prev) => ({
      ...prev,
      scores: { ...prev.scores, [criterioId]: "" },
    }));
  };

  const handleCommentsChange = (value) => {
    setComentarios(value);
    if (fieldErrors.comentarios) {
      setFieldErrors((prev) => ({ ...prev, comentarios: "" }));
    }
  };

  const handleDecisionChange = (_, nextDecision) => {
    if (!nextDecision) return;
    setDecision(nextDecision);
    if (fieldErrors.decision) {
      setFieldErrors((prev) => ({ ...prev, decision: "" }));
    }
  };

  // Validación estricta con Zod antes de abrir el modal de confirmación final (HU-28.2b)
  const handleOpenConfirmModal = () => {
    setSubmitError("");
    const schema = buildReviewEvaluationSchema(criterios);

    const normalizedScores = {};
    criterios.forEach((c) => {
      normalizedScores[String(c.id)] = String(scores[c.id] ?? "");
    });

    const parsed = schema.safeParse({
      scores: normalizedScores,
      comentarios,
      decision,
    });

    if (!parsed.success) {
      const nextErrors = { scores: {}, comentarios: "", decision: "" };
      parsed.error.issues.forEach((issue) => {
        if (issue.path[0] === "scores" && issue.path[1]) {
          nextErrors.scores[issue.path[1]] = issue.message;
        } else if (issue.path[0] === "comentarios") {
          nextErrors.comentarios = issue.message;
        } else if (issue.path[0] === "decision") {
          nextErrors.decision = issue.message;
        }
      });
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({ scores: {}, comentarios: "", decision: "" });
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (!assignment) return;
    setSubmitting(true);
    setSubmitError("");

    try {
      const calificaciones = criterios.map((c) => ({
        criterio: c.id,
        puntaje: Number(scores[c.id]),
      }));

      const result = await submitReviewEvaluation(assignment.id, {
        calificaciones,
        comentarios,
        decision,
      });

      setConfirmOpen(false);
      if (onSubmitted) {
        onSubmitted(result);
      }
      onClose();
    } catch (err) {
      setConfirmOpen(false);
      setSubmitError(extractSubmitError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!assignment) return null;

  const activeData = detail || assignment;
  const isCompleted = activeData.estado_revision === "COMPLETADA";
  const pdfUrl = activeData.url_pdf || assignment.url_pdf;

  return (
    <>
      <Dialog
        open={open}
        onClose={submitting ? undefined : onClose}
        maxWidth="md"
        fullWidth
        scroll="paper"
      >
        <DialogTitle sx={{ pb: 1.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <AssignmentIconSvg color="primary" />
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  {isCompleted ? "Detalle de Evaluación" : "Formulario de Arbitraje"}
                </Typography>
                {conferenciaNombre && (
                  <Typography variant="caption" color="text.secondary">
                    {conferenciaNombre}
                  </Typography>
                )}
              </Box>
            </Stack>

            <Chip
              label={
                activeData.estado_revision_display ||
                (isCompleted ? "Completada" : "Pendiente")
              }
              color={isCompleted ? "success" : "warning"}
              size="small"
              sx={{ fontWeight: 700 }}
            />
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {submitError && (
            <Alert severity="error" sx={{ mb: 2.5 }}>
              {submitError}
            </Alert>
          )}

          {/* Encabezado con los datos del manuscrito asignado */}
          <Paper
            variant="outlined"
            sx={{ p: 2, mb: 3, bgcolor: "#f8fafc", borderColor: "#e2e8f0", borderRadius: 2 }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1.5}
            >
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>
                  {activeData.titulo || "Artículo sin título"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {activeData.linea_tematica?.nombre || "Sin línea temática"}
                  {activeData.version_pdf ? ` • PDF v${activeData.version_pdf}` : ""}
                </Typography>
              </Box>

              {pdfUrl && (
                <Button
                  component="a"
                  href={pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="outlined"
                  size="small"
                  startIcon={<PdfIconSvg />}
                  sx={{ textTransform: "none", flexShrink: 0 }}
                >
                  Abrir PDF
                </Button>
              )}
            </Stack>

            {activeData.resumen && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                {activeData.resumen}
              </Typography>
            )}
          </Paper>

          {/* Rúbrica dinámica de criterios */}
          {loadingRubric ? (
            <Box sx={{ py: 5, textAlign: "center" }}>
              <CircularProgress size={32} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                Cargando criterios de la rúbrica...
              </Typography>
            </Box>
          ) : rubricError ? (
            <Alert severity="error">{rubricError}</Alert>
          ) : criterios.length === 0 ? (
            <Alert severity="warning">
              La conferencia activa aún no tiene criterios de evaluación configurados.
            </Alert>
          ) : (
            <Stack spacing={2.5}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>
                  1. Rúbrica de Evaluación ({criterios.length} criterios)
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Asigna una puntuación entera dentro del rango permitido para cada criterio.
                </Typography>
              </Box>

              {criterios.map((criterio, index) => {
                const rawVal = scores[criterio.id] ?? "";
                const numVal = Number(rawVal);
                const maxVal = Number(criterio.puntaje_maximo);
                const zodErr = fieldErrors.scores?.[criterio.id];
                const outOfRange =
                  rawVal !== "" &&
                  (Number.isNaN(numVal) || numVal < 0 || numVal > maxVal);
                const hasError = Boolean(zodErr) || outOfRange;

                return (
                  <Paper
                    key={criterio.id}
                    variant="outlined"
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      borderColor: hasError ? "error.main" : "#e2e8f0",
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ xs: "stretch", sm: "center" }}
                      spacing={2}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" fontWeight={700}>
                          {index + 1}. {criterio.nombre}
                        </Typography>
                        {criterio.descripcion && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                          >
                            {criterio.descripcion}
                          </Typography>
                        )}
                      </Box>

                      <Box sx={{ width: { xs: "100%", sm: 195 } }}>
                        <TextField
                          label={`Puntaje (0 - ${maxVal})`}
                          type="number"
                          size="small"
                          fullWidth
                          disabled={isCompleted || submitting}
                          value={rawVal}
                          onChange={(e) => handleScoreChange(criterio.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (["e", "E", "+", "-", ".", ","].includes(e.key)) {
                              e.preventDefault();
                            }
                          }}
                          error={hasError}
                          helperText={
                            zodErr ||
                            (outOfRange
                              ? `Rango válido: 0 a ${maxVal}`
                              : `Máximo: ${maxVal} pts`)
                          }
                          slotProps={{
                            htmlInput: { min: 0, max: maxVal, step: 1, inputMode: "numeric" },
                          }}
                        />
                      </Box>
                    </Stack>
                  </Paper>
                );
              })}

              {/* Suma automática del total */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 2,
                  bgcolor: "#eff6ff",
                  border: "1px solid #bfdbfe",
                }}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  spacing={1.5}
                >
                  <Stack direction="row" alignItems="center" spacing={1.25}>
                    <CalculateIconSvg color="primary" />
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700}>
                        Puntaje Total Calculado
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {criteriosCalificados} de {criterios.length} criterios calificados
                      </Typography>
                    </Box>
                  </Stack>

                  <Box sx={{ textAlign: { xs: "left", sm: "right" } }}>
                    <Typography variant="h5" fontWeight={800} color="primary.main">
                      {totalObtenido}{" "}
                      <Typography
                        component="span"
                        variant="body1"
                        color="text.secondary"
                        fontWeight={600}
                      >
                        / {totalMaximo} pts
                      </Typography>
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Equivalente al {porcentaje}%
                    </Typography>
                  </Box>
                </Stack>

                <LinearProgress
                  variant="determinate"
                  value={porcentaje}
                  sx={{ mt: 1.5, height: 8, borderRadius: 4 }}
                />
              </Paper>

              <Divider />

              {/* Sección HU-28.2b: Retroalimentación y veredicto */}
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>
                  2. Retroalimentación y Veredicto Final
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Redacta tus observaciones para el autor y emite tu decisión de arbitraje.
                </Typography>
              </Box>

              <TextField
                label="Observaciones y retroalimentación para el autor *"
                placeholder="Detalla fortalezas, debilidades metodológicas, sugerencias de mejora y justificación de tu decisión..."
                multiline
                minRows={4}
                fullWidth
                disabled={isCompleted || submitting}
                value={comentarios}
                onChange={(e) => handleCommentsChange(e.target.value)}
                error={Boolean(fieldErrors.comentarios)}
                helperText={
                  fieldErrors.comentarios ||
                  `${comentarios.trim().length} caracteres (mínimo 10)`
                }
              />

              <FormControl error={Boolean(fieldErrors.decision)} fullWidth>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                  Decisión de arbitraje *
                </Typography>

                <ToggleButtonGroup
                  value={decision}
                  exclusive
                  onChange={handleDecisionChange}
                  disabled={isCompleted || submitting}
                  fullWidth
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 1.5,
                    "& .MuiToggleButtonGroup-grouped": {
                      border: "1px solid #cbd5e1 !important",
                      borderRadius: "8px !important",
                    },
                  }}
                >
                  <ToggleButton
                    value="ACEPTADO"
                    color="success"
                    sx={{
                      py: 1.5,
                      textTransform: "none",
                      fontWeight: 700,
                      gap: 1,
                    }}
                  >
                    <CheckCircleIconSvg />
                    Aceptado
                  </ToggleButton>

                  <ToggleButton
                    value="RECHAZADO"
                    color="error"
                    sx={{
                      py: 1.5,
                      textTransform: "none",
                      fontWeight: 700,
                      gap: 1,
                    }}
                  >
                    <CancelIconSvg />
                    Rechazado
                  </ToggleButton>
                </ToggleButtonGroup>

                {fieldErrors.decision && (
                  <FormHelperText sx={{ mt: 0.75 }}>{fieldErrors.decision}</FormHelperText>
                )}
              </FormControl>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, justifyContent: "space-between" }}>
          <Button
            onClick={onClose}
            color="inherit"
            disabled={submitting}
            sx={{ textTransform: "none" }}
          >
            {isCompleted ? "Cerrar" : "Cancelar"}
          </Button>

          {!isCompleted && !loadingRubric && criterios.length > 0 && (
            <Button
              variant="contained"
              startIcon={<SendIconSvg />}
              onClick={handleOpenConfirmModal}
              disabled={submitting}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              Registrar evaluación
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Modal de confirmación final (HU-28.2b) */}
      <Dialog
        open={confirmOpen}
        onClose={submitting ? undefined : () => setConfirmOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Confirmar envío de evaluación
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Estás a punto de registrar tu evaluación definitiva para el artículo:
            </Typography>

            <Paper variant="outlined" sx={{ p: 1.75, bgcolor: "#f8fafc", borderRadius: 2 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                {activeData.titulo}
              </Typography>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mt: 1.5 }}
              >
                <Typography variant="body2" color="text.secondary">
                  Puntaje total:
                </Typography>
                <Typography variant="subtitle2" fontWeight={800}>
                  {totalObtenido} / {totalMaximo} pts ({porcentaje}%)
                </Typography>
              </Stack>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mt: 1 }}
              >
                <Typography variant="body2" color="text.secondary">
                  Veredicto:
                </Typography>
                <Chip
                  label={decision === "ACEPTADO" ? "ACEPTADO" : "RECHAZADO"}
                  color={decision === "ACEPTADO" ? "success" : "error"}
                  size="small"
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
            </Paper>

            <Alert severity="warning">
              Una vez enviada, la evaluación quedará marcada como{" "}
              <strong>Completada</strong> y no podrá modificarse.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setConfirmOpen(false)}
            color="inherit"
            disabled={submitting}
            sx={{ textTransform: "none" }}
          >
            Revisar datos
          </Button>
          <Button
            onClick={handleConfirmSubmit}
            variant="contained"
            color={decision === "ACEPTADO" ? "success" : "error"}
            disabled={submitting}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {submitting ? "Enviando..." : "Confirmar y enviar"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}