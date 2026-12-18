import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import EventNoteIcon from "@mui/icons-material/EventNote";
import { generateIntelligentAgenda } from "../services/intelligentAgendaService";
import AgendaPublicationActions from "./AgendaPublicationActions";

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function dayForDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return DAY_NAMES[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function errorMessage(error) {
  return error?.response?.data?.detail ||
    "No se pudo generar la propuesta. Verifica que haya salas y una jornada configuradas.";
}

export default function IntelligentAgendaPanel() {
  const [loading, setLoading] = useState(false);
  const [agenda, setAgenda] = useState(null);
  const [published, setPublished] = useState(null);
  const [publicationBusy, setPublicationBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    setLoading(true);
    setError("");
    try {
      setAgenda(await generateIntelligentAgenda());
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const sessions = agenda?.sesiones || [];
  const sessionsByDay = DAYS.map((day) => ({
    day,
    sessions: sessions.filter((session) => dayForDate(session.fecha) === day.toLowerCase()),
  }));

  return (
    <Card elevation={1} sx={{ borderRadius: 3, border: "1px solid #e2e8f0" }}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <Stack spacing={2.5}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", sm: "center" }} spacing={2}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <AutoAwesomeIcon color="primary" />
                <Typography variant="h6" fontWeight={700} color="#1d3150">
                  Propuesta inteligente de agenda
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Genera un borrador con artículos avalados, agrupado por línea temática y distribuido de lunes a viernes.
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <AutoAwesomeIcon />}
              disabled={loading || publicationBusy || published === true}
              onClick={generate}
              sx={{ textTransform: "none", borderRadius: 2, bgcolor: "#2859d8", px: 2.5, flexShrink: 0 }}
            >
              {loading ? "Generando propuesta..." : agenda ? "Generar nueva propuesta" : "Generar agenda con IA"}
            </Button>
          </Stack>

          <AgendaPublicationActions sessions={agenda ? sessions : null} published={published} setPublished={setPublished}
            busy={loading} setPublicationBusy={setPublicationBusy} />

          {loading && (
            <Alert severity="info" icon={<CircularProgress size={18} />}>
              Organizando las ponencias y revisando la disponibilidad de salas y autores…
            </Alert>
          )}
          {error && <Alert severity="error">{error}</Alert>}

          {agenda && (
            <>
              <Alert severity="success" icon={<EventNoteIcon />}>
                {published ? "Agenda publicada." : "Borrador guardado."} {agenda.total_programados ?? agenda.presentaciones_creadas ?? 0} de {agenda.total_articulos_avalados ?? 0} artículos programados en {agenda.sesiones_creadas ?? sessions.length} sesiones.
                {agenda.motor_utilizado && ` Método: ${agenda.motor_utilizado === "IA_GEMINI" ? "IA" : agenda.motor_utilizado === "FALLBACK_DETERMINISTICO" ? "respaldo automático" : agenda.motor_utilizado}.`}
              </Alert>
              {sessions.length === 0 ? (
                <Alert severity="info">No hay artículos con aval para presentación en la edición vigente.</Alert>
              ) : (
                <Stack spacing={2}>
                  {sessionsByDay.map(({ day, sessions: daySessions }) => (
                    <Box key={day}>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.25 }}>
                        <Typography variant="subtitle1" fontWeight={700} color="#1d3150">{day}</Typography>
                        <Chip size="small" label={`${daySessions.length} ${daySessions.length === 1 ? "sesión" : "sesiones"}`} variant="outlined" />
                      </Stack>
                      {daySessions.length === 0 ? (
                        <Typography variant="body2" color="text.secondary" sx={{ pl: 1, pb: 1 }}>Sin sesiones programadas.</Typography>
                      ) : (
                        <Stack spacing={1.25}>
                          {daySessions.map((session) => (
                            <Card key={session.sesion_id} variant="outlined" sx={{ borderRadius: 2, bgcolor: "#fbfdff" }}>
                              <CardContent sx={{ p: "16px !important" }}>
                                <Stack spacing={1.25}>
                                  <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1}>
                                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                      <Chip label={session.linea_tematica} color="primary" size="small" />
                                      <Typography variant="body2" fontWeight={600}>{session.sala_nombre}</Typography>
                                    </Stack>
                                    <Typography variant="caption" color="text.secondary">
                                      {formatDate(session.fecha)} · {session.hora_inicio?.slice(0, 5)}–{session.hora_fin?.slice(0, 5)}
                                    </Typography>
                                  </Stack>
                                  <Divider />
                                  {(session.presentaciones || []).map((presentation) => (
                                    <Box key={presentation.articulo_id}>
                                      <Typography variant="body2" fontWeight={600}>{presentation.titulo}</Typography>
                                      <Typography variant="caption" color="text.secondary">
                                        {presentation.hora_inicio?.slice(0, 5)}–{presentation.hora_fin?.slice(0, 5)} · {presentation.autor_nombre}
                                      </Typography>
                                    </Box>
                                  ))}
                                </Stack>
                              </CardContent>
                            </Card>
                          ))}
                        </Stack>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
