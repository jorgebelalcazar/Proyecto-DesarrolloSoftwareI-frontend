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
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import CalculateIcon from "@mui/icons-material/Calculate";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import { getActiveConferenceRubric } from "../services/reviewService";

export default function ReviewEvaluationDialog({ open, onClose, assignment }) {
  const [criterios, setCriterios] = useState([]);
  const [conferenciaNombre, setConferenciaNombre] = useState("");
  const [loadingRubric, setLoadingRubric] = useState(false);
  const [rubricError, setRubricError] = useState("");
  const [scores, setScores] = useState({});

  useEffect(() => {
    if (!open || !assignment) return;

    let isMounted = true;

    const loadRubric = async () => {
      setLoadingRubric(true);
      setRubricError("");
      try {
        const data = await getActiveConferenceRubric();
        if (!isMounted) return;

        const sortedCriteria = [...(data?.criterios || [])].sort(
          (a, b) => (a.orden ?? 0) - (b.orden ?? 0)
        );
        setCriterios(sortedCriteria);
        setConferenciaNombre(data?.nombre || "");

        const initialScores = {};
        if (Array.isArray(assignment.evaluacion?.calificaciones)) {
          assignment.evaluacion.calificaciones.forEach((item) => {
            initialScores[item.criterio] = item.puntaje;
          });
        } else {
          sortedCriteria.forEach((c) => {
            initialScores[c.id] = "";
          });
        }
        setScores(initialScores);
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

    loadRubric();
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

  const handleScoreChange = (criterioId, value) => {
    setScores((prev) => ({
      ...prev,
      [criterioId]: value,
    }));
  };

  if (!assignment) return null;

  const isCompleted =
    assignment.estado_revision === "COMPLETADA" || Boolean(assignment.evaluacion);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
          <Stack direction="row" alignItems="center" spacing={1.25}>
            <AssignmentTurnedInIcon color="primary" />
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
            label={assignment.estado_revision_display || (isCompleted ? "Completada" : "Pendiente")}
            color={isCompleted ? "success" : "warning"}
            size="small"
            sx={{ fontWeight: 700 }}
          />
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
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
                {assignment.titulo || "Artículo sin título"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {assignment.linea_tematica?.nombre || "Sin línea temática"}
                {assignment.version_pdf ? ` • PDF v${assignment.version_pdf}` : ""}
              </Typography>
            </Box>

            {assignment.url_pdf && (
              <Button
                component="a"
                href={assignment.url_pdf}
                target="_blank"
                rel="noreferrer"
                variant="outlined"
                size="small"
                startIcon={<PictureAsPdfIcon />}
                sx={{ textTransform: "none", flexShrink: 0 }}
              >
                Abrir PDF
              </Button>
            )}
          </Stack>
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
                Rúbrica de Evaluación ({criterios.length} criterios)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Asigna una puntuación dentro del rango permitido para cada criterio configurado.
              </Typography>
            </Box>

            {criterios.map((criterio, index) => {
              const rawVal = scores[criterio.id] ?? "";
              const numVal = Number(rawVal);
              const maxVal = Number(criterio.puntaje_maximo);
              const outOfRange =
                rawVal !== "" &&
                (Number.isNaN(numVal) || numVal < 0 || numVal > maxVal);

              return (
                <Paper
                  key={criterio.id}
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    borderColor: outOfRange ? "error.main" : "#e2e8f0",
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

                    <Box sx={{ width: { xs: "100%", sm: 190 } }}>
                      <TextField
                        label={`Puntaje (0 - ${maxVal})`}
                        type="number"
                        size="small"
                        fullWidth
                        disabled={isCompleted}
                        value={rawVal}
                        onChange={(e) => handleScoreChange(criterio.id, e.target.value)}
                        error={outOfRange}
                        helperText={
                          outOfRange
                            ? `Rango válido: 0 a ${maxVal}`
                            : `Máximo: ${maxVal} pts`
                        }
                        inputProps={{
                          min: 0,
                          max: maxVal,
                          step: 0.5,
                        }}
                      />
                    </Box>
                  </Stack>
                </Paper>
              );
            })}

            <Divider />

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
                  <CalculateIcon color="primary" />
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
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit" sx={{ textTransform: "none" }}>
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}