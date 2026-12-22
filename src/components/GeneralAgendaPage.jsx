import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Snackbar,
  Stack,
  Tabs,
  Tab,
  Tooltip,
  Typography,
} from "@mui/material";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import { useAuth } from "../context/AuthContext";
import { getCurrentConference, getRooms } from "../services/scheduleConfigService";
import { fechaDelDia, opcionesDeFranjas } from "../utils/agendaFechas";
import { getThematicLines } from "../services/articleService";
import {
  getGeneralAgenda,
  getPresentationDetail,
  updatePresentationSchedule,
} from "../services/generalAgendaService";
import EditSessionModal from "./EditSessionModal";
import PresentationDetailModal from "./PresentationDetailModal";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const NORMALIZED_DAYS = [
  { label: "Lunes", value: "LUNES" },
  { label: "Martes", value: "MARTES" },
  { label: "Miércoles", value: "MIERCOLES" },
  { label: "Jueves", value: "JUEVES" },
  { label: "Viernes", value: "VIERNES" },
];

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function sessionRoom(session) {
  const room = session.sala;
  return typeof room === "object" && room !== null
    ? { id: room.id ?? session.sala_id, nombre: room.nombre || session.sala_nombre || "Sala" }
    : { id: session.sala_id ?? room, nombre: session.sala_nombre || (room ? "Sala " + room : "Sala por confirmar") };
}

function sessionLine(session) {
  const line = session.linea_tematica;
  return typeof line === "object" && line !== null
    ? { id: line.id ?? session.linea_tematica_id, nombre: line.nombre || "Línea temática" }
    : { id: session.linea_tematica_id ?? line, nombre: session.linea_tematica_nombre || line || "Línea temática" };
}

function getDayCode(session) {
  if (session.dia_semana) {
    const code = String(session.dia_semana)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();
    const englishDays = {
      MONDAY: "LUNES",
      TUESDAY: "MARTES",
      WEDNESDAY: "MIERCOLES",
      THURSDAY: "JUEVES",
      FRIDAY: "VIERNES",
    };
    return englishDays[code] || code;
  }
  if (!session.fecha && !session.fecha_sesion) return "";
  const date = (session.fecha || session.fecha_sesion).split("-").map(Number);
  return ["DOMINGO", "LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES", "SABADO"][
    new Date(Date.UTC(date[0], date[1] - 1, date[2])).getUTCDay()
  ];
}

function normalizeSession(session, index) {
  const room = sessionRoom(session);
  const line = sessionLine(session);
  const dayCode = getDayCode(session);
  const sessionDate = session.fecha || session.fecha_sesion || "";

  const presentations = asArray(session.presentaciones || session.ponencias).map((item) => {
    const start = (item.hora_inicio || session.hora_inicio || "").slice(0, 5);
    const end = (item.hora_fin || session.hora_fin || "").slice(0, 5);
    const authorsList = Array.isArray(item.autores) ? item.autores : [];
    const authorLabel =
      authorsList.length > 0
        ? authorsList.join(", ")
        : item.autor_nombre || item.autor?.nombre || item.articulo?.autor_nombre || "Autor por confirmar";

    return {
      id: item.id ?? item.articulo_id ?? item.articulo?.id ?? index,
      articulo_id: item.articulo_id ?? item.articulo?.id ?? null,
      title: item.titulo || item.articulo_titulo || item.articulo?.titulo || "Ponencia",
      author: authorLabel,
      ponente: authorsList[0] || item.autor_nombre || item.autor?.nombre || "",
      start,
      end,
      bloque_horario: start && end ? `${start}-${end}` : "",
      dia: dayCode.toLowerCase(),
      fecha: sessionDate,
      sala_id: room.id,
      sala_nombre: room.nombre,
      linea_tematica: line.nombre,
      orden: item.orden ?? 1,
    };
  });

  return {
    id:
      session.sesion_id ??
      session.id ??
      `${sessionDate}-${String(room.id)}-${String(line.id)}-${index}`,
    date: sessionDate,
    dayCode,
    start: session.hora_inicio || "",
    end: session.hora_fin || "",
    room,
    line,
    presentations,
  };
}

function mergeOptions(previous, additions) {
  const options = new Map(previous.map((item) => [String(item.id), item]));
  additions
    .filter((item) => item.id !== undefined && item.id !== null)
    .forEach((item) => options.set(String(item.id), item));
  return Array.from(options.values());
}

function errorText(error) {
  if (!error?.response) {
    return "No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.";
  }
  if (error.response.status === 401) {
    return "Tu sesión venció. Inicia sesión nuevamente para consultar la agenda.";
  }
  const detail = error.response.data?.detail;
  return typeof detail === "string"
    ? detail
    : "No se pudo cargar la agenda. Inténtalo de nuevo más tarde.";
}

function formatDate(value) {
  if (!value) return "";
  const parts = value.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
}

export default function GeneralAgendaPage() {
  const { activeRole } = useAuth();
  const isComite = activeRole === "COMITE";

  const [dayIndex, setDayIndex] = useState(0);
  const [roomId, setRoomId] = useState("");
  const [lineId, setLineId] = useState("");
  const [sessions, setSessions] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Estado para modal de detalle público (HU-40)
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedPresentationId, setSelectedPresentationId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Estado para modal de edición manual (HU-37, solo COMITE)
  const [editingPresentation, setEditingPresentation] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  // Franjas de la jornada de la edición vigente (HU-35), para el selector de
  // horario al reprogramar una ponencia.
  const [franjas, setFranjas] = useState([]);
  const timeSlots = useMemo(() => opcionesDeFranjas(franjas), [franjas]);

  // Solo el Comité edita la agenda: solo él necesita las franjas.
  useEffect(() => {
    if (!isComite) return undefined;
    let active = true;
    getCurrentConference()
      .then((conferencia) => {
        if (active) setFranjas(conferencia?.franjas || []);
      })
      .catch(() => {
        // Sin la edición vigente, el modal usa las franjas por defecto.
      });
    return () => {
      active = false;
    };
  }, [isComite]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getRooms(), getThematicLines()]).then((results) => {
      if (!active) return;
      if (results[0].status === "fulfilled") setRooms(asArray(results[0].value));
      if (results[1].status === "fulfilled") setLines(asArray(results[1].value));
    });
    return () => {
      active = false;
    };
  }, []);

  // Al cambiar un filtro o pedir una recarga se muestra "cargando" de
  // inmediato. Se hace DURANTE el render comparando con la consulta anterior
  // (patrón de React 19, sin setState dentro del efecto).
  const consultaAgenda = `${roomId}|${lineId}|${reloadKey}`;
  const [consultaAnterior, setConsultaAnterior] = useState(consultaAgenda);
  if (consultaAgenda !== consultaAnterior) {
    setConsultaAnterior(consultaAgenda);
    setLoading(true);
    setError("");
  }

  useEffect(() => {
    const controller = new AbortController();
    getGeneralAgenda({
      sala: roomId,
      linea_tematica: lineId,
      signal: controller.signal,
    })
      .then((data) => {
        const normalized = asArray(data).map(normalizeSession);
        setSessions(normalized);
        setRooms((previous) => mergeOptions(previous, normalized.map((item) => item.room)));
        setLines((previous) => mergeOptions(previous, normalized.map((item) => item.line)));
      })
      .catch((requestError) => {
        if (requestError.code !== "ERR_CANCELED") setError(errorText(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [roomId, lineId, reloadKey]);

  // Igual para el detalle de una ponencia: al abrirlo se marca "cargando".
  const detalleACargar = detailOpen && selectedPresentationId ? selectedPresentationId : null;
  const [detalleAnterior, setDetalleAnterior] = useState(null);
  if (detalleACargar !== detalleAnterior) {
    setDetalleAnterior(detalleACargar);
    if (detalleACargar) {
      setDetailLoading(true);
      setDetailError("");
    }
  }

  useEffect(() => {
    if (!detalleACargar) return;

    const controller = new AbortController();
    getPresentationDetail(selectedPresentationId, { signal: controller.signal })
      .then((data) => setDetailData(data))
      .catch((requestError) => {
        if (requestError.code !== "ERR_CANCELED") {
          setDetailError(
            requestError?.response?.data?.detail ||
              "No se pudo cargar el detalle de la ponencia."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });

    return () => controller.abort();
  }, [detalleACargar, selectedPresentationId]);

  const visibleSessions = useMemo(() => {
    return sessions.filter((session) => {
      const dayMatches = session.dayCode === NORMALIZED_DAYS[dayIndex].value;
      const roomMatches = !roomId || String(session.room.id) === String(roomId);
      const lineMatches = !lineId || String(session.line.id) === String(lineId);
      return dayMatches && roomMatches && lineMatches;
    });
  }, [sessions, dayIndex, roomId, lineId]);

  const allPresentations = useMemo(() => {
    return sessions.flatMap((session) => session.presentations);
  }, [sessions]);

  const handleOpenDetail = (presentation) => {
    setSelectedPresentationId(presentation.id);
    setDetailOpen(true);
  };

  const handleCloseDetail = () => {
    setDetailOpen(false);
  };

  const handleOpenEdit = (event, presentation) => {
    event.stopPropagation();
    setEditError("");
    setEditingPresentation({
      id: presentation.id,
      titulo: presentation.title,
      ponente: presentation.ponente,
      linea_tematica: presentation.linea_tematica,
      dia: presentation.dia,
      fecha: presentation.fecha,
      sala_id: presentation.sala_id,
      bloque_horario: presentation.bloque_horario,
    });
  };

  const handleCloseEdit = () => {
    if (savingEdit) return;
    setEditingPresentation(null);
    setEditError("");
  };

  const handleSaveEdit = async ({ presentationId, dia, sala_id, bloque_horario }) => {
    const [hora_inicio, hora_fin] = (bloque_horario || "").split("-");
    setSavingEdit(true);
    setEditError("");
    try {
      await updatePresentationSchedule(presentationId, {
        sala: sala_id,
        // El día elegido en el modal se convierte en la fecha de esa semana.
        fecha: fechaDelDia(editingPresentation?.fecha, dia),
        hora_inicio,
        hora_fin,
      });
      setEditingPresentation(null);
      setToastMessage("Ponencia reprogramada correctamente.");
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      const data = err?.response?.data;
      const msg =
        typeof data?.detail === "string"
          ? data.detail
          : Object.values(data || {}).flat().join(" ") ||
            "No se pudo actualizar la ponencia. Verifica que no haya choques.";
      setEditError(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <Box sx={{ minHeight: "calc(100dvh - 68px)", bgcolor: "#f8fafc", py: 4 }}>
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
                Administración
              </Typography>
              <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
              <Typography
                variant="caption"
                sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
              >
                Agenda general
              </Typography>
            </Stack>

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
              Agenda general
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5, maxWidth: 760 }}
            >
              Explora las presentaciones de cada día y filtra por sala o línea temática para organizar tu asistencia.
            </Typography>
          </Box>

          {/* Tarjeta de filtros */}
          <Card
            elevation={0}
            sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Stack spacing={2}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <FilterAltOutlinedIcon fontSize="small" sx={{ color: "#245CD6" }} />
                  <Typography
                    variant="subtitle2"
                    sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a" }}
                  >
                    Filtrar agenda
                  </Typography>
                </Stack>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="agenda-room-label">Sala</InputLabel>
                    <Select
                      labelId="agenda-room-label"
                      label="Sala"
                      value={roomId}
                      onChange={(event) => setRoomId(event.target.value)}
                      sx={{ borderRadius: 2, fontFamily: FONT_FAMILY }}
                    >
                      <MenuItem value="">Todas las salas</MenuItem>
                      {rooms.map((room) => (
                        <MenuItem key={room.id} value={room.id}>
                          {room.nombre}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <InputLabel id="agenda-line-label">Línea temática</InputLabel>
                    <Select
                      labelId="agenda-line-label"
                      label="Línea temática"
                      value={lineId}
                      onChange={(event) => setLineId(event.target.value)}
                      sx={{ borderRadius: 2, fontFamily: FONT_FAMILY }}
                    >
                      <MenuItem value="">Todas las líneas temáticas</MenuItem>
                      {lines.map((line) => (
                        <MenuItem key={line.id} value={line.id}>
                          {line.nombre}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Stack>
              </Stack>
            </CardContent>
          </Card>

          {/* Pestañas de días */}
          <Box sx={{ borderBottom: "1px solid #e2e8f0" }}>
            <Tabs
              value={dayIndex}
              onChange={(_, value) => setDayIndex(value)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              aria-label="Días de la agenda"
              sx={{
                "& .MuiTabs-indicator": {
                  bgcolor: "#245CD6",
                  height: 2.5,
                  borderRadius: "2px 2px 0 0",
                },
                "& .MuiTab-root": {
                  fontFamily: FONT_FAMILY,
                  minWidth: { xs: 86, sm: 120 },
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
              {NORMALIZED_DAYS.map((day) => (
                <Tab key={day.value} label={day.label} />
              ))}
            </Tabs>
          </Box>

          {error && (
            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {error}
            </Alert>
          )}
          {editError && (
            <Alert
              severity="error"
              onClose={() => setEditError("")}
              sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
            >
              {editError}
            </Alert>
          )}

          {loading ? (
            <Stack spacing={2} aria-label="Cargando agenda">
              <CircularProgress size={26} sx={{ alignSelf: "center", color: "#245CD6" }} />
              <Skeleton variant="rounded" height={150} sx={{ borderRadius: 3 }} />
              <Skeleton variant="rounded" height={150} sx={{ borderRadius: 3 }} />
            </Stack>
          ) : !error && visibleSessions.length === 0 ? (
            <Alert
              severity="info"
              sx={{
                fontFamily: FONT_FAMILY,
                borderRadius: 2.5,
                bgcolor: "#eff6ff",
                border: "1px solid #dbeafe",
                color: "#1e40af",
              }}
            >
              No hay presentaciones para este día y los filtros seleccionados.
            </Alert>
          ) : (
            <Stack spacing={2}>
              {visibleSessions.map((session) => (
                <Card
                  key={session.id}
                  elevation={0}
                  sx={{
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                    overflow: "visible",
                  }}
                >
                  <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                    <Stack spacing={2}>
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        justifyContent="space-between"
                        alignItems={{ xs: "flex-start", sm: "center" }}
                        spacing={1.25}
                      >
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                          <Chip
                            label={session.line.nombre}
                            size="small"
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontWeight: 600,
                              bgcolor: "#eff6ff",
                              color: "#245CD6",
                              border: "1px solid #dbeafe",
                            }}
                          />
                          <Chip
                            icon={<MeetingRoomOutlinedIcon sx={{ fontSize: "15px !important" }} />}
                            label={session.room.nombre}
                            variant="outlined"
                            size="small"
                            sx={{ fontFamily: FONT_FAMILY, borderColor: "#cbd5e1", color: "#475569" }}
                          />
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                          {session.date && (
                            <Chip
                              icon={<CalendarTodayOutlinedIcon sx={{ fontSize: "14px !important" }} />}
                              label={formatDate(session.date)}
                              size="small"
                              variant="outlined"
                              sx={{
                                fontFamily: FONT_FAMILY,
                                fontWeight: 500,
                                borderColor: "#cbd5e1",
                                color: "#475569",
                              }}
                            />
                          )}
                          <Chip
                            icon={<ScheduleOutlinedIcon sx={{ fontSize: "15px !important" }} />}
                            label={`${(session.start || "--:--").slice(0, 5)}–${(session.end || "--:--").slice(0, 5)}`}
                            size="small"
                            variant="outlined"
                            sx={{ fontFamily: FONT_FAMILY, borderColor: "#cbd5e1", color: "#475569" }}
                          />
                        </Stack>
                      </Stack>
                      <Stack spacing={1.25}>
                        {session.presentations.length === 0 ? (
                          <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                            Los detalles de las ponencias no están disponibles.
                          </Typography>
                        ) : (
                          session.presentations.map((presentation) => (
                            <Box
                              key={presentation.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => handleOpenDetail(presentation)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  handleOpenDetail(presentation);
                                }
                              }}
                              sx={{
                                p: 1.75,
                                borderRadius: 2,
                                bgcolor: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                minWidth: 0,
                                cursor: "pointer",
                                transition: "border-color 0.15s ease, background-color 0.15s ease",
                                "&:hover": {
                                  bgcolor: "#eff6ff",
                                  borderColor: "#bfdbfe",
                                },
                              }}
                            >
                              <Stack
                                direction={{ xs: "column", sm: "row" }}
                                justifyContent="space-between"
                                alignItems={{ xs: "flex-start", sm: "center" }}
                                spacing={0.5}
                              >
                                <Typography
                                  variant="body2"
                                  sx={{
                                    fontFamily: FONT_FAMILY,
                                    fontWeight: 700,
                                    color: "#0f172a",
                                    overflowWrap: "anywhere",
                                  }}
                                >
                                  {presentation.title}
                                </Typography>
                                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                                  <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                                    {(presentation.start || "--:--").slice(0, 5)}–
                                    {(presentation.end || "--:--").slice(0, 5)}
                                  </Typography>
                                  {isComite && (
                                    <Tooltip title="Reasignar sala u horario">
                                      <IconButton
                                        size="small"
                                        aria-label={`Editar ${presentation.title}`}
                                        onClick={(event) => handleOpenEdit(event, presentation)}
                                        sx={{ color: "#245CD6" }}
                                      >
                                        <EditOutlinedIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  )}
                                </Stack>
                              </Stack>
                              <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, color: "#475569", mt: 0.5 }}>
                                {presentation.author}
                              </Typography>
                            </Box>
                          ))
                        )}
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}

          {!loading && !error && visibleSessions.length > 0 && (
            <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ py: 1 }}>
              <EventAvailableOutlinedIcon fontSize="small" sx={{ color: "#64748b" }} />
              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                {visibleSessions.length}{" "}
                {visibleSessions.length === 1 ? "sesión" : "sesiones"} en{" "}
                {NORMALIZED_DAYS[dayIndex].label.toLowerCase()}
              </Typography>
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

      <PresentationDetailModal
        open={detailOpen}
        onClose={handleCloseDetail}
        presentation={detailData}
        loading={detailLoading}
        error={detailError}
      />

      <EditSessionModal
        open={Boolean(editingPresentation)}
        onClose={handleCloseEdit}
        presentation={editingPresentation}
        rooms={rooms}
        timeSlots={timeSlots.length > 0 ? timeSlots : undefined}
        existingSessions={allPresentations}
        onSave={handleSaveEdit}
        saving={savingEdit}
      />

      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={4000}
        onClose={() => setToastMessage("")}
        message={toastMessage}
      />
    </Box>
  );
}