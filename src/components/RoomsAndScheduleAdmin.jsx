import { useEffect, useMemo, useState } from "react";
import IntelligentAgendaPanel from "./IntelligentAgendaPanel";
import dayjs from "dayjs";
import "dayjs/locale/es";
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
  Grid,
  Link,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  Add as AddIcon,
  MeetingRoom as MeetingRoomIcon,
  Public as PublicIcon,
  Save as SaveIcon,
  Schedule as ScheduleIcon,
} from "@mui/icons-material";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import {
  createRoom,
  getCurrentConference,
  getRooms,
  saveConferenceSchedule,
} from "../services/scheduleConfigService";
import {
  COLOMBIA_TIMEZONE,
  DURACIONES_PRESENTACION,
  contarFranjas,
  formatTimeInColombia,
  jornadaSchema,
  parseTimeInColombia,
  roomSchema,
} from "../schemas/scheduleConfigSchema";
import { mensajesDelBack } from "../utils/backendErrors";

/**
 * Salas y franjas horarias (HU-35).
 *
 * - Salas: se listan y se crean en la edición vigente (GET y POST /api/salas/).
 *   No se eliminan: las presentaciones de la agenda dependen de ellas.
 * - Jornada: es la de la edición vigente y aplica a todos sus días hábiles
 *   (GET /api/conferencias/vigente/ y PATCH /api/conferencias/{id}/).
 *
 * Todos los errores del back-end se muestran tal como llegan: la pantalla
 * nunca da por guardado algo que el servidor rechazó.
 */

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const SALA_VACIA = { nombre: "", capacidad: 40, enlace_virtual: "" };

const CAMPOS_HORA = [
  { campo: "hora_inicio_jornada", etiqueta: "Inicio de la jornada" },
  { campo: "inicio_almuerzo", etiqueta: "Inicio del almuerzo" },
  { campo: "fin_almuerzo", etiqueta: "Fin del almuerzo" },
  { campo: "hora_fin_jornada", etiqueta: "Fin de la jornada" },
];

const inputSx = {
  "& .MuiOutlinedInput-root": {
    fontFamily: FONT_FAMILY,
    borderRadius: 2,
    bgcolor: "#ffffff",
    "& fieldset": { borderColor: "#cbd5e1" },
    "&:hover fieldset": { borderColor: "#94a3b8" },
    "&.Mui-focused fieldset": { borderColor: "#245CD6" },
  },
  "& input, & .MuiSelect-select": {
    fontFamily: FONT_FAMILY,
    fontSize: "0.88rem",
  },
};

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
  px: 2.25,
  "&:hover": { bgcolor: "#1d4ed8", boxShadow: "none" },
};

const headerCellSx = {
  fontFamily: FONT_FAMILY,
  fontWeight: 700,
  fontSize: "0.72rem",
  color: "#64748b",
  textTransform: "uppercase",
};

/** "08:00:00" (formato del back) -> "08:00". */
function horaCorta(valor) {
  return typeof valor === "string" ? valor.slice(0, 5) : "";
}

/** Jornada que se edita, tomada de la conferencia que devuelve el back. */
function jornadaDe(conferencia) {
  return {
    hora_inicio_jornada: horaCorta(conferencia.hora_inicio_jornada),
    inicio_almuerzo: horaCorta(conferencia.inicio_almuerzo),
    fin_almuerzo: horaCorta(conferencia.fin_almuerzo),
    hora_fin_jornada: horaCorta(conferencia.hora_fin_jornada),
    duracion_presentacion_min: Number(conferencia.duracion_presentacion_min),
  };
}

export default function RoomsAndScheduleAdmin() {
  // ---------------------------------------------------------------- Salas
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [roomsLoadError, setRoomsLoadError] = useState("");
  const [newRoom, setNewRoom] = useState(SALA_VACIA);
  const [roomError, setRoomError] = useState("");
  const [savingRoom, setSavingRoom] = useState(false);

  // ---------------------------------------------------------------- Jornada
  const [conference, setConference] = useState(null);
  const [loadingConference, setLoadingConference] = useState(true);
  const [conferenceLoadError, setConferenceLoadError] = useState("");
  const [jornada, setJornada] = useState(null);
  const [scheduleError, setScheduleError] = useState("");
  const [scheduleFieldErrors, setScheduleFieldErrors] = useState({});
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [lastSavedColombiaStamp, setLastSavedColombiaStamp] = useState("");

  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      const [roomsResult, conferenceResult] = await Promise.allSettled([
        getRooms(),
        getCurrentConference(),
      ]);
      if (!active) return;

      if (roomsResult.status === "fulfilled") {
        setRooms(roomsResult.value);
      } else {
        setRoomsLoadError(
          mensajesDelBack(roomsResult.reason, "No se pudieron cargar las salas.").general ||
            "No se pudieron cargar las salas."
        );
      }
      setLoadingRooms(false);

      if (conferenceResult.status === "fulfilled") {
        setConference(conferenceResult.value);
        if (conferenceResult.value) setJornada(jornadaDe(conferenceResult.value));
      } else {
        setConferenceLoadError(
          mensajesDelBack(conferenceResult.reason, "No se pudo cargar la jornada.").general ||
            "No se pudo cargar la jornada."
        );
      }
      setLoadingConference(false);
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  // ---------------------------------------------------------------- Salas
  const handleNewRoomChange = (field) => (event) => {
    const value = event.target.value;
    setNewRoom((prev) => ({ ...prev, [field]: value }));
    if (roomError) setRoomError("");
  };

  const handleAddRoom = async (event) => {
    event.preventDefault();
    setRoomError("");

    const parsedRoom = roomSchema.safeParse(newRoom);
    if (!parsedRoom.success) {
      setRoomError(parsedRoom.error.issues[0]?.message || "Datos de sala inválidos.");
      return;
    }

    const { nombre, capacidad, enlace_virtual: enlace } = parsedRoom.data;
    if (rooms.some((r) => r.nombre.toLowerCase() === nombre.toLowerCase())) {
      setRoomError("Ya existe una sala registrada con ese nombre.");
      return;
    }

    const payload = { nombre, capacidad, ...(enlace ? { enlace_virtual: enlace } : {}) };

    setSavingRoom(true);
    try {
      // Solo se agrega a la tabla lo que el back-end confirmó que guardó.
      const created = await createRoom(payload);
      if (!created?.id) {
        // Respuesta inesperada: no se agrega nada que el back no confirmó.
        setRoomError("El servidor no confirmó la sala. Recarga la página para ver la lista.");
        return;
      }
      setRooms((prev) => [...prev, created]);
      setNewRoom(SALA_VACIA);
      setToastMessage(`Sala "${created.nombre}" agregada correctamente.`);
    } catch (error) {
      const { general, campos } = mensajesDelBack(error, "No se pudo registrar la sala.");
      setRoomError(general || Object.values(campos)[0]);
    } finally {
      setSavingRoom(false);
    }
  };

  // ---------------------------------------------------------------- Jornada
  const jornadaBloqueada = Boolean(conference?.agenda_publicada);
  const diasDelEvento = conference?.dias_agenda?.length || 0;

  const validacionJornada = useMemo(() => {
    if (!jornada) return { isValid: false, errores: {} };
    const result = jornadaSchema.safeParse(jornada);
    const errores = {};
    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const campo = issue.path[0];
        if (campo && !errores[campo]) errores[campo] = issue.message;
      });
    }
    return { isValid: result.success, errores };
  }, [jornada]);

  const franjasPorDia = jornada && validacionJornada.isValid ? contarFranjas(jornada) : 0;
  const capacidadTotal = franjasPorDia * diasDelEvento * rooms.length;

  const cambiarJornada = (campo, valor) => {
    setJornada((prev) => ({ ...prev, [campo]: valor }));
    setScheduleError("");
    setScheduleFieldErrors((prev) => ({ ...prev, [campo]: undefined }));
  };

  const handleSaveSchedule = async () => {
    setScheduleError("");
    setScheduleFieldErrors({});

    const validation = jornadaSchema.safeParse(jornada);
    if (!validation.success) {
      setScheduleError(
        validation.error.issues[0]?.message || "Corrige la jornada antes de guardar."
      );
      return;
    }

    setSavingSchedule(true);
    try {
      const updated = await saveConferenceSchedule(conference.id, validation.data);
      setConference(updated);
      setJornada(jornadaDe(updated));
      const formattedDisplay = dayjs().tz(COLOMBIA_TIMEZONE).format("DD/MM/YYYY HH:mm:ss [COT]");
      setLastSavedColombiaStamp(formattedDisplay);
      setToastMessage(`Jornada guardada: ${updated.franjas?.length ?? franjasPorDia} franjas por día.`);
    } catch (error) {
      const { general, campos } = mensajesDelBack(error, "No se pudo guardar la jornada.");
      setScheduleFieldErrors(campos);
      setScheduleError(general || Object.values(campos)[0]);
    } finally {
      setSavingSchedule(false);
    }
  };

  // Memoizado para que escribir en el formulario de salas no re-renderice los TimePicker.
  const jornadaFormElement = useMemo(() => {
    if (!jornada) return null;
    const duraciones = [...new Set([...DURACIONES_PRESENTACION, jornada.duracion_presentacion_min])]
      .filter((valor) => Number.isFinite(valor))
      .sort((a, b) => a - b);

    return (
      <Grid container spacing={2}>
        {CAMPOS_HORA.map(({ campo, etiqueta }) => {
          const error = scheduleFieldErrors[campo] || validacionJornada.errores[campo];
          return (
            <Grid key={campo} size={{ xs: 12, sm: 6 }}>
              <TimePicker
                label={`${etiqueta} (COT)`}
                ampm={false}
                timezone={COLOMBIA_TIMEZONE}
                disabled={jornadaBloqueada}
                value={parseTimeInColombia(jornada[campo])}
                onChange={(valor) => cambiarJornada(campo, formatTimeInColombia(valor))}
                slotProps={{
                  textField: {
                    size: "small",
                    fullWidth: true,
                    error: Boolean(error),
                    helperText: error || " ",
                    sx: inputSx,
                    inputProps: { "aria-label": etiqueta },
                  },
                }}
              />
            </Grid>
          );
        })}
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Duración de cada presentación"
            disabled={jornadaBloqueada}
            value={jornada.duracion_presentacion_min}
            onChange={(e) => cambiarJornada("duracion_presentacion_min", Number(e.target.value))}
            error={Boolean(
              scheduleFieldErrors.duracion_presentacion_min ||
                validacionJornada.errores.duracion_presentacion_min
            )}
            helperText={
              scheduleFieldErrors.duracion_presentacion_min ||
              validacionJornada.errores.duracion_presentacion_min ||
              " "
            }
            sx={inputSx}
          >
            {duraciones.map((minutos) => (
              <MenuItem key={minutos} value={minutos}>
                {minutos} min
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      </Grid>
    );
  }, [jornada, jornadaBloqueada, scheduleFieldErrors, validacionJornada]);

  // Memoizado para que tampoco se re-renderice al escribir en los campos de sala.
  const agendaPanelElement = useMemo(() => <IntelligentAgendaPanel />, []);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
      <Box sx={{ bgcolor: "#f8fafc", minHeight: "calc(100dvh - 68px)", py: 4 }}>
        <Container maxWidth="xl">
          <Stack spacing={3}>
            {/* Breadcrumb y encabezado */}
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", md: "flex-end" }}
              spacing={2}
              sx={{ width: "100%" }}
            >
              <Box sx={{ flex: 1 }}>
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mb: 0.75, color: "#64748b" }}>
                  <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 500 }}>
                    Administración
                  </Typography>
                  <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
                  <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}>
                    Salas y franjas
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
                  Salas y franjas horarias
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}>
                  Administra las salas de la edición vigente y define la jornada diaria con la que se
                  calculan las franjas de las ponencias.
                </Typography>
              </Box>

              <Chip
                icon={<PublicIcon sx={{ fontSize: "16px !important" }} />}
                label="Zona horaria: Colombia (UTC-5)"
                sx={{
                  fontFamily: FONT_FAMILY,
                  fontWeight: 600,
                  fontSize: "0.78rem",
                  bgcolor: "#eff6ff",
                  color: "#245CD6",
                  border: "1px solid #dbeafe",
                  flexShrink: 0,
                  ml: { md: "auto" },
                }}
              />
            </Stack>

            {!loadingConference && !conference && !conferenceLoadError && (
              <Alert severity="warning" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                No hay una edición vigente. Créala en <strong>Configuración de eventos</strong> para
                registrar salas y definir la jornada.
              </Alert>
            )}

            <Grid container spacing={3} alignItems="flex-start">
              {/* BLOQUE 1: SALAS */}
              <Grid size={{ xs: 12, lg: 5 }}>
                <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}>
                  <CardContent sx={{ p: 3 }}>
                    <Stack spacing={2.5}>
                      <Stack direction="row" spacing={1.25} alignItems="center">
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
                          <MeetingRoomIcon fontSize="small" />
                        </Box>
                        <Typography
                          variant="h6"
                          sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a", fontSize: "1.05rem" }}
                        >
                          Salas del evento
                        </Typography>
                        <Chip
                          label={`${rooms.length}`}
                          size="small"
                          sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, bgcolor: "#eff6ff", color: "#245CD6" }}
                        />
                      </Stack>

                      <Box component="form" onSubmit={handleAddRoom} noValidate>
                        <Stack spacing={1.5}>
                          <TextField
                            size="small"
                            label="Nombre de la sala"
                            placeholder="Ej. Auditorio Central / Sala Virtual 1"
                            value={newRoom.nombre}
                            onChange={handleNewRoomChange("nombre")}
                            fullWidth
                            sx={inputSx}
                          />
                          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                            <TextField
                              size="small"
                              type="number"
                              label="Capacidad"
                              value={newRoom.capacidad}
                              onChange={handleNewRoomChange("capacidad")}
                              sx={{ width: { xs: "100%", sm: 120 }, flexShrink: 0, ...inputSx }}
                              slotProps={{ htmlInput: { min: 1, max: 10000 } }}
                            />
                            <TextField
                              size="small"
                              label="Enlace virtual (opcional)"
                              placeholder="https://meet.google.com/..."
                              value={newRoom.enlace_virtual}
                              onChange={handleNewRoomChange("enlace_virtual")}
                              fullWidth
                              sx={inputSx}
                            />
                          </Stack>

                          {roomError && (
                            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                              {roomError}
                            </Alert>
                          )}

                          <Box sx={{ display: "flex", justifyContent: "flex-end", width: "100%" }}>
                            <Button
                              type="submit"
                              variant="contained"
                              size="small"
                              disabled={savingRoom || !conference}
                              startIcon={<AddIcon sx={{ fontSize: "18px !important" }} />}
                              sx={primaryBtnSx}
                            >
                              {savingRoom ? "Guardando..." : "Agregar sala"}
                            </Button>
                          </Box>
                        </Stack>
                      </Box>

                      <Divider sx={{ borderColor: "#f1f5f9" }} />

                      {roomsLoadError && (
                        <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                          {roomsLoadError}
                        </Alert>
                      )}

                      <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2, border: "1px solid #e2e8f0" }}>
                        <Table size="small" aria-label="Tabla de salas registradas">
                          <TableHead sx={{ bgcolor: "#f8fafc" }}>
                            <TableRow>
                              <TableCell sx={headerCellSx}>Sala</TableCell>
                              <TableCell align="center" sx={headerCellSx}>
                                Capacidad
                              </TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {loadingRooms ? (
                              <TableRow>
                                <TableCell colSpan={2} align="center" sx={{ py: 3 }}>
                                  <CircularProgress size={22} />
                                </TableCell>
                              </TableRow>
                            ) : rooms.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={2} align="center" sx={{ py: 3, fontFamily: FONT_FAMILY, color: "#64748b" }}>
                                  No hay salas registradas en la edición vigente.
                                </TableCell>
                              </TableRow>
                            ) : (
                              rooms.map((room) => (
                                <TableRow key={room.id} hover>
                                  <TableCell>
                                    <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}>
                                      {room.nombre}
                                    </Typography>
                                    {room.enlace_virtual ? (
                                      <Link
                                        href={room.enlace_virtual}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        variant="caption"
                                        sx={{ fontFamily: FONT_FAMILY, wordBreak: "break-all" }}
                                      >
                                        {room.enlace_virtual}
                                      </Link>
                                    ) : (
                                      <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                                        Presencial
                                      </Typography>
                                    )}
                                  </TableCell>
                                  <TableCell align="center">
                                    <Chip label={room.capacidad} size="small" variant="outlined" />
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>

                      <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                        Las salas no se eliminan: las presentaciones de la agenda dependen de ellas.
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* BLOQUE 2: JORNADA DIARIA DE LA EDICIÓN VIGENTE */}
              <Grid size={{ xs: 12, lg: 7 }}>
                <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}>
                  <CardContent sx={{ p: 3 }}>
                    <Stack spacing={2.5}>
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        justifyContent="space-between"
                        alignItems={{ xs: "flex-start", sm: "center" }}
                        spacing={1}
                      >
                        <Stack direction="row" spacing={1.25} alignItems="center">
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
                            <ScheduleIcon fontSize="small" />
                          </Box>
                          <Box>
                            <Typography
                              variant="h6"
                              sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a", fontSize: "1.05rem" }}
                            >
                              Jornada diaria del evento
                            </Typography>
                            {conference && (
                              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                                {conference.nombre} · aplica a {diasDelEvento} día(s) hábil(es) del evento
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                        {jornada && (
                          <Chip
                            label={`${franjasPorDia} franjas por día · capacidad: ${capacidadTotal} presentaciones`}
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontWeight: 700,
                              fontSize: "0.78rem",
                              bgcolor: "#eff6ff",
                              color: "#245CD6",
                              border: "1px solid #dbeafe",
                            }}
                          />
                        )}
                      </Stack>

                      {loadingConference && (
                        <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                          <CircularProgress size={24} />
                        </Box>
                      )}

                      {conferenceLoadError && (
                        <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                          {conferenceLoadError}
                        </Alert>
                      )}

                      {jornadaBloqueada && (
                        <Alert severity="info" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                          La agenda ya está publicada: la jornada no se puede modificar.
                        </Alert>
                      )}

                      {scheduleError && (
                        <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                          {scheduleError}
                        </Alert>
                      )}

                      {jornadaFormElement}

                      {jornada && (
                        <Box
                          sx={{
                            display: "flex",
                            flexDirection: { xs: "column", sm: "row" },
                            justifyContent: lastSavedColombiaStamp ? "space-between" : "flex-end",
                            alignItems: { xs: "stretch", sm: "center" },
                            gap: 1.5,
                            width: "100%",
                          }}
                        >
                          {lastSavedColombiaStamp && (
                            <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                              Última sincronización: {lastSavedColombiaStamp}
                            </Typography>
                          )}
                          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<SaveIcon sx={{ fontSize: "18px !important" }} />}
                              disabled={savingSchedule || jornadaBloqueada || !validacionJornada.isValid}
                              onClick={handleSaveSchedule}
                              sx={primaryBtnSx}
                            >
                              {savingSchedule ? "Guardando..." : "Guardar jornada"}
                            </Button>
                          </Box>
                        </Box>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {agendaPanelElement}

            {/* Pie de página */}
            <Box sx={{ mt: 2, pt: 2.5, borderTop: "1px solid #e2e8f0" }}>
              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                © 2026 nexo · Gestión académica conectada · Centro de ayuda · Privacidad · Contactar soporte
              </Typography>
            </Box>
          </Stack>

          <Snackbar
            open={Boolean(toastMessage)}
            autoHideDuration={4500}
            onClose={() => setToastMessage("")}
            message={toastMessage}
          />
        </Container>
      </Box>
    </LocalizationProvider>
  );
}
