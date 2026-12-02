import {
  Alert,
  Box,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import HowToVoteIcon from "@mui/icons-material/HowToVote";

function verdictConfig(verdict) {
  return verdict === "APROBADO"
    ? { label: "Aceptado", color: "success", heading: "¡Tu artículo fue aceptado!" }
    : { label: "Rechazado", color: "error", heading: "Tu artículo no fue aceptado" };
}

export default function VerdictFeedback({ feedback, title = "Dictamen y retroalimentación" }) {
  if (!feedback) return null;

  const config = verdictConfig(feedback.veredicto);
  const evaluations = Array.isArray(feedback.evaluaciones) ? feedback.evaluaciones : [];

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <HowToVoteIcon color={config.color} fontSize="small" />
        <Typography variant="subtitle2" fontWeight={700} color="#1d3150">{title}</Typography>
      </Stack>

      <Alert severity={config.color} sx={{ mb: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1} alignItems={{ sm: "center" }}>
          <Box><Typography fontWeight={700}>{config.heading}</Typography><Typography variant="body2">Resultado por mayoría: {feedback.aceptaciones ?? 0} de 3 jurados aceptaron el artículo.</Typography></Box>
          <Chip label={config.label} color={config.color} size="small" sx={{ fontWeight: 700 }} />
        </Stack>
      </Alert>

      <Stack spacing={1.5}>
        {evaluations.map((evaluation, index) => (
          <Paper key={`${evaluation.jurado || "Jurado"}-${index}`} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1} sx={{ mb: 1.5 }}>
              <Box><Typography variant="subtitle2" fontWeight={700}>{evaluation.jurado || `Jurado ${index + 1}`}</Typography><Typography variant="caption" color="text.secondary">Puntaje: {evaluation.puntaje_total ?? 0} / {evaluation.puntaje_maximo_total ?? 0}</Typography></Box>
              <Chip label={evaluation.decision_nombre || evaluation.decision || "Sin decisión"} color={evaluation.decision === "ACEPTADO" ? "success" : "error"} size="small" />
            </Stack>
            <Typography variant="body2" sx={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>{evaluation.comentarios || "El jurado no dejó comentarios."}</Typography>
            {Array.isArray(evaluation.calificaciones) && evaluation.calificaciones.length > 0 && <><Divider sx={{ my: 1.5 }} /><Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>{evaluation.calificaciones.map((grade, gradeIndex) => <Chip key={`${grade.criterio}-${gradeIndex}`} variant="outlined" size="small" label={`${grade.criterio}: ${grade.puntaje}/${grade.puntaje_maximo}`} />)}</Stack></>}
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}
