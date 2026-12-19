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

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";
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
  return (
    error?.response?.data?.detail ||
    "No se pudo generar la propuesta. Verifica que haya salas y una jornada configuradas."
  );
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
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        bgcolor: "#ffffff",
      }}
    >
      <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={2}
            sx={{ width: "100%" }}
          >
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flex: 1 }}>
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
                  flexShrink: 0,
                }}
              >
                <AutoAwesomeIcon fontSize="small" />
              </Box>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    fontWeight: 700,
                    color: "#0f172a",
                    fontSize: "1.05rem",
                    lineHeight: 1.25,
                  }}
                >
                  Propuesta inteligente de agenda
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.25, fontSize: "0.85rem" }}
                >
                  Genera un borrador con artículos avalados, agrupado por línea temática y distribuido de lunes a viernes.
                </Typography>
              </Box>
            </Stack>

            <Button
              variant="contained"
              size="small"
              startIcon={
                loading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <AutoAwesomeIcon sx={{ fontSize: "18px !important" }} />
                )
              }
              disabled={loading || publicationBusy || published === true}
              onClick={generate}
              sx={{
                fontFamily: FONT_FAMILY,
                textTransform: "none",
                fontWeight: 600,
                fontSize: "0.85rem",
                borderRadius: 2,
                bgcolor: "#245CD6",
                boxShadow: "none",
                whiteSpace: "nowrap",
                height: 40,
                px: 2.25,
                flexShrink: 0,
                ml: { sm: "auto" },
                "&:hover": {
                  bgcolor: "#1d4ed8",
                  boxShadow: "none",
                },
              }}
            >
              {loading
                ? "Generando propuesta..."
                : agenda
                  ? "Generar nueva propuesta"
                  : "Generar agenda con IA"}
            </Button>
          </Stack>

          <AgendaPublicationActions
            sessions={agenda ? sessions : null}
            published={published}
            setPublished={setPublished}
            busy={loading}
            setPublicationBusy={setPublicationBusy}
          />

          {loading && (
            <Alert
              severity="info"
              icon={<CircularProgress size={18} sx={{ color: "#245CD6" }} />}
              sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
            >
              Organizando las ponencias y revisando la disponibilidad de salas y autores…
            </Alert>
          )}
          {error && (
            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          {agenda && (
            <>
              <Alert
                severity="success"
                icon={<EventNoteIcon />}
                sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
              >
                {published ? "Agenda publicada." : "Borrador guardado."}{" "}
                {agenda.total_programados ?? agenda.presentaciones_creadas ?? 0} de{" "}
                {agenda.total_articulos_avalados ?? 0} artículos programados en{" "}
                {agenda.sesiones_creadas ?? sessions.length} sesiones.
                {agenda.motor_utilizado &&
                  ` Método: ${
                    agenda.motor_utilizado === "IA_GEMINI"
                      ? "IA"
                      : agenda.motor_utilizado === "FALLBACK_DETERMINISTICO"
                        ? "respaldo automático"
                        : agenda.motor_utilizado
                  }.`}
              </Alert>
              {sessions.length === 0 ? (
                <Alert severity="info" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                  No hay artículos con aval para presentación en la edición vigente.
                </Alert>
              ) : (
                <Stack spacing={2}>
                  {sessionsByDay.map(({ day, sessions: daySessions }) => (
                    <Box key={day}>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.25 }}>
                        <Typography
                          variant="subtitle1"
                          sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a" }}
                        >
                          {day}
                        </Typography>
                        <Chip
                          size="small"
                          label={`${daySessions.length} ${daySessions.length === 1 ? "sesión" : "sesiones"}`}
                          variant="outlined"
                          sx={{ fontFamily: FONT_FAMILY, borderColor: "#cbd5e1", color: "#475569" }}
                        />
                      </Stack>
                      {daySessions.length === 0 ? (
                        <Typography
                          variant="body2"
                          sx={{ fontFamily: FONT_FAMILY, color: "#64748b", pl: 1, pb: 1 }}
                        >
                          Sin sesiones programadas.
                        </Typography>
                      ) : (
                        <Stack spacing={1.25}>
                          {daySessions.map((session) => (
                            <Card
                              key={session.sesion_id}
                              elevation={0}
                              sx={{
                                borderRadius: 2,
                                border: "1px solid #e2e8f0",
                                bgcolor: "#f8fafc",
                              }}
                            >
                              <CardContent sx={{ p: "16px !important" }}>
                                <Stack spacing={1.25}>
                                  <Stack
                                    direction={{ xs: "column", sm: "row" }}
                                    justifyContent="space-between"
                                    alignItems={{ xs: "flex-start", sm: "center" }}
                                    spacing={1}
                                  >
                                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                      <Chip
                                        label={session.linea_tematica}
                                        size="small"
                                        sx={{
                                          fontFamily: FONT_FAMILY,
                                          fontWeight: 600,
                                          bgcolor: "#eff6ff",
                                          color: "#245CD6",
                                          border: "1px solid #dbeafe",
                                        }}
                                      />
                                      <Typography
                                        variant="body2"
                                        sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
                                      >
                                        {session.sala_nombre}
                                      </Typography>
                                    </Stack>
                                    <Typography
                                      variant="caption"
                                      sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                                    >
                                      {formatDate(session.fecha)} · {session.hora_inicio?.slice(0, 5)}–{session.hora_fin?.slice(0, 5)}
                                    </Typography>
                                  </Stack>
                                  <Divider sx={{ borderColor: "#e2e8f0" }} />
                                  {(session.presentaciones || []).map((presentation) => (
                                    <Box key={presentation.articulo_id}>
                                      <Typography
                                        variant="body2"
                                        sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
                                      >
                                        {presentation.titulo}
                                      </Typography>
                                      <Typography
                                        variant="caption"
                                        sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                                      >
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