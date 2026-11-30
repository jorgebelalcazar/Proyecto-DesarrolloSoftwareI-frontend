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
  Divider,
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
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import GroupsIcon from "@mui/icons-material/Groups";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { runAutomaticAssignment } from "../services/assignmentService";

function messageFrom(error) {
  const data = error.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.message === "string") return data.message;
  return "No fue posible ejecutar la asignación sugerida. Intenta nuevamente.";
}

function SummaryCard({ label, value, tone = "primary" }) {
  const colors = {
    primary: "#2859d8",
    success: "#15803d",
    warning: "#b45309",
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, minWidth: 150 }}>
      <Typography variant="h4" fontWeight={800} color={colors[tone]}>{value}</Typography>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
    </Paper>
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
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 4 } }}>
      <Card elevation={1} sx={{ border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={3}>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
              <Box>
                {onBack && <Button size="small" onClick={onBack} sx={{ ml: -1, mb: 0.5, textTransform: "none" }}>Volver al panel principal</Button>}
                <Typography variant="overline" sx={{ color: "#2859d8", fontWeight: 700 }}>Administración del comité</Typography>
                <Typography variant="h5" fontWeight={700}>Asignación sugerida de jurados</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Distribuye hasta tres evaluadores por artículo, priorizando especialidad y equilibrio de carga.
                </Typography>
              </Box>
              <Button variant="contained" startIcon={<AutoAwesomeIcon />} onClick={() => setConfirmationOpen(true)} disabled={loading} sx={{ alignSelf: "flex-start", textTransform: "none", whiteSpace: "nowrap" }}>
                Ejecutar asignación sugerida
              </Button>
            </Stack>

            {loading && <LinearProgress />}
            {error && <Alert severity="error">{error}</Alert>}
            {!result && !loading && <Alert severity="info">La operación solo estará disponible cuando haya cerrado el periodo de postulaciones.</Alert>}

            {result && (
              <>
                <Divider />
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>Resumen de la ejecución</Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} flexWrap="wrap" useFlexGap spacing={2} sx={{ mt: 1.5 }}>
                    <SummaryCard label="Artículos asignados" value={summary.articulos_asignados ?? assignments.length} tone="success" />
                    <SummaryCard label="Sin asignar" value={summary.articulos_sin_asignar ?? unassigned.length} tone="warning" />
                    <SummaryCard label="Sin PDF vigente" value={summary.articulos_sin_pdf ?? withoutPdf.length} tone="warning" />
                  </Stack>
                </Box>

                {assignments.length > 0 && <Box>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>Asignaciones propuestas</Typography>
                  <Stack spacing={1.25}>
                    {assignments.map((assignment) => (
                      <Paper key={assignment.articulo?.id || assignment.articulo_id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                        <Typography fontWeight={700}>{assignment.articulo?.titulo || assignment.titulo || "Artículo"}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{assignment.linea_tematica || "Línea temática no disponible"}</Typography>
                        <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
                          {(assignment.jurados || []).map((jurado) => <Chip key={jurado.id} label={jurado.nombre} size="small" color={jurado.especialista ? "success" : "default"} variant={jurado.especialista ? "filled" : "outlined"} />)}
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                </Box>}

                <Box>
                  <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}><GroupsIcon color="primary" /><Typography variant="subtitle1" fontWeight={700}>Matriz de carga por jurado</Typography></Stack>
                  {workload.length === 0 ? <Typography variant="body2" color="text.secondary">El servidor no reportó carga por jurado.</Typography> : <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}><Table size="small"><TableHead><TableRow sx={{ bgcolor: "#f8fafc" }}><TableCell sx={{ fontWeight: 700 }}>Jurado</TableCell><TableCell align="center" sx={{ fontWeight: 700 }}>Revisiones pendientes</TableCell></TableRow></TableHead><TableBody>{workload.map((jurado) => <TableRow key={jurado.id}><TableCell>{jurado.nombre}</TableCell><TableCell align="center"><Chip label={jurado.revisiones_pendientes ?? 0} size="small" color="primary" /></TableCell></TableRow>)}</TableBody></Table></TableContainer>}
                </Box>

                {(alerts.length > 0 || unassigned.length > 0 || withoutPdf.length > 0) && <Box>
                  <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}><WarningAmberIcon color="warning" /><Typography variant="subtitle1" fontWeight={700}>Alertas de asignación</Typography></Stack>
                  <Stack spacing={1}>{alerts.map((alert, index) => <Alert key={`alert-${index}`} severity="warning">{alert}</Alert>)}{unassigned.map((item) => <Alert key={`unassigned-${item.articulo?.id || item.id}`} severity="warning">{item.articulo?.titulo || item.titulo || "Artículo"}: {item.motivo || "no fue posible completar los tres jurados."}</Alert>)}{withoutPdf.map((item) => <Alert key={`pdf-${item.id}`} severity="info">{item.titulo || "Artículo"}: no tiene PDF vigente para asignar.</Alert>)}</Stack>
                </Box>}
              </>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={confirmationOpen} onClose={() => setConfirmationOpen(false)} aria-labelledby="assignment-confirmation-title">
        <DialogTitle id="assignment-confirmation-title">¿Ejecutar asignación sugerida?</DialogTitle>
        <DialogContent><DialogContentText>El sistema asignará jurados disponibles a los artículos aptos, respetando conflictos de interés, especialidad y balance de carga.</DialogContentText></DialogContent>
        <DialogActions><Button onClick={() => setConfirmationOpen(false)}>Cancelar</Button><Button variant="contained" onClick={executeAssignment} autoFocus>Ejecutar</Button></DialogActions>
      </Dialog>
    </Container>
  );
}
