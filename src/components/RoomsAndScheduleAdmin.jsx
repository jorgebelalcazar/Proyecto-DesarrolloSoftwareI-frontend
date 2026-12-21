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
  Container,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  Add as AddIcon,
  Delete as DeleteOutlineIcon,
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
  DIAS_SEMANA_BASE,
  createRoom,
  deleteRoom,
  getRooms,
  getWeeklySchedule,
  saveWeeklySchedule,
} from "../services/scheduleConfigService";
import {
  COLOMBIA_TIMEZONE,
  buildColombiaSchedulePayload,
  formatTimeInColombia,
  parseTimeInColombia,
  roomSchema,
  timeStringToMinutes,
  weeklyScheduleSchema,
} from "../schemas/scheduleConfigSchema";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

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

function calculateSlotCount(startStr, endStr, durationMin) {
  const startMin = timeStringToMinutes(startStr);
  const endMin = timeStringToMinutes(endStr);
  if (startMin === null || endMin === null || !durationMin) return 0;
  const diffMinutes = endMin - startMin;
  if (diffMinutes <= 0) return 0;
  return Math.floor(diffMinutes / Number(durationMin));
}

export default function RoomsAndScheduleAdmin() {
  const [rooms, setRooms] = useState([
    { id: 1, nombre: "Auditorio Principal", capacidad: 120, ubicacion: "Bloque A - Piso 1", activa: true },
    { id: 2, nombre: "Sala B - Ingeniería", capacidad: 45, ubicacion: "Bloque B - Piso 2", activa: true },
  ]);
  const [newRoom, setNewRoom] = useState({ nombre: "", capacidad: 40, ubicacion: "" });
  const [roomError, setRoomError] = useState("");

  const [schedule, setSchedule] = useState(DIAS_SEMANA_BASE);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState("");
  const [lastSavedColombiaStamp, setLastSavedColombiaStamp] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [apiRooms, apiSchedule] = await Promise.all([
          getRooms().catch(() => null),
          getWeeklySchedule().catch(() => null),
        ]);
        if (!active) return;
        if (Array.isArray(apiRooms) && apiRooms.length > 0) {
          setRooms(apiRooms);
        }
        if (Array.isArray(apiSchedule) && apiSchedule.length > 0) {
          setSchedule(apiSchedule);
        }
      } catch {
        // Mantiene estado inicial por defecto si el endpoint aún no responde
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  const handleAddRoom = async (event) => {
    event.preventDefault();
    setRoomError("");

    const parsedRoom = roomSchema.safeParse(newRoom);
    if (!parsedRoom.success) {
      setRoomError(parsedRoom.error.issues[0]?.message || "Datos de sala inválidos.");
      return;
    }

    const { nombre, capacidad, ubicacion } = parsedRoom.data;
    if (rooms.some((r) => r.nombre.toLowerCase() === nombre.toLowerCase())) {
      setRoomError("Ya existe una sala registrada con ese nombre.");
      return;
    }

    const payload = {
      nombre,
      capacidad,
      ubicacion: ubicacion || "Por definir",
      activa: true,
    };

    try {
      const created = await createRoom(payload).catch(() => ({
        ...payload,
        id: Date.now(),
      }));
      setRooms((prev) => [...prev, created]);
      setNewRoom({ nombre: "", capacidad: 40, ubicacion: "" });
      setToastMessage(`Sala "${nombre}" agregada correctamente.`);
    } catch {
      setRoomError("No se pudo registrar la sala. Intenta nuevamente.");
    }
  };

  const handleDeleteRoom = async (room) => {
    try {
      await deleteRoom(room.id).catch(() => null);
      setRooms((prev) => prev.filter((item) => item.id !== room.id));
      setToastMessage(`Sala "${room.nombre}" eliminada.`);
    } catch {
      setRoomError("No fue posible eliminar la sala.");
    }
  };

  const handleToggleDay = (diaKey) => {
    setSchedule((prev) =>
      prev.map((item) =>
        item.dia === diaKey ? { ...item, activo: !item.activo } : item
      )
    );
  };

  const handleTimeChange = (diaKey, field, newValue) => {
    const formatted = formatTimeInColombia(newValue);
    setSchedule((prev) =>
      prev.map((item) =>
        item.dia === diaKey ? { ...item, [field]: formatted } : item
      )
    );
  };

  const handleDurationChange = (diaKey, newDuration) => {
    setSchedule((prev) =>
      prev.map((item) =>
        item.dia === diaKey ? { ...item, duracion_bloque: Number(newDuration) } : item
      )
    );
  };

  const zodScheduleValidation = useMemo(() => {
    const result = weeklyScheduleSchema.safeParse(schedule);
    const errorsByDay = {};
    let globalError = "";

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const dayIndex = issue.path[0];
        if (typeof dayIndex === "number" && schedule[dayIndex]) {
          const dayKey = schedule[dayIndex].dia;
          if (!errorsByDay[dayKey]) {
            errorsByDay[dayKey] = issue.message;
          }
        } else if (!globalError) {
          globalError = issue.message;
        }
      });
    }

    return {
      isValid: result.success,
      errorsByDay,
      globalError,
    };
  }, [schedule]);

  const totalWeeklySlots = useMemo(() => {
    const activeRoomsCount = rooms.filter((r) => r.activa !== false).length || 1;
    const slotsPerRoom = schedule.reduce((acc, day) => {
      if (!day.activo || zodScheduleValidation.errorsByDay[day.dia]) return acc;
      return acc + calculateSlotCount(day.hora_inicio, day.hora_fin, day.duracion_bloque);
    }, 0);
    return slotsPerRoom * activeRoomsCount;
  }, [rooms, schedule, zodScheduleValidation.errorsByDay]);

  const handleSaveSchedule = async () => {
    setScheduleError("");

    const validation = weeklyScheduleSchema.safeParse(schedule);
    if (!validation.success) {
      setScheduleError(
        validation.error.issues[0]?.message ||
          "Corrige los rangos horarios inválidos antes de guardar."
      );
      return;
    }

    const payloadColombia = buildColombiaSchedulePayload(validation.data);

    setSavingSchedule(true);
    try {
      await saveWeeklySchedule(payloadColombia);
      const formattedDisplay = dayjs()
        .tz(COLOMBIA_TIMEZONE)
        .format("DD/MM/YYYY HH:mm:ss [COT]");
      setLastSavedColombiaStamp(formattedDisplay);
      setToastMessage(
        `Jornada semanal guardada en hora Colombia (${formattedDisplay}).`
      );
    } catch (error) {
      setScheduleError(
        error?.response?.data?.detail ||
          "Ocurrió un error al guardar la jornada semanal."
      );
    } finally {
      setSavingSchedule(false);
    }
  };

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
                <Typography
                  variant="body2"
                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
                >
                  Administra las salas disponibles y define el horario de jornada de lunes a viernes para la programación de ponencias.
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

            <Grid container spacing={3} alignItems="flex-start">
              {/* BLOQUE 1: GESTIÓN DE SALAS */}
              <Grid size={{ xs: 12, lg: 4 }}>
                <Card
                  elevation={0}
                  sx={{
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                  }}
                >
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
                          sx={{
                            fontFamily: FONT_FAMILY,
                            fontWeight: 700,
                            bgcolor: "#eff6ff",
                            color: "#245CD6",
                          }}
                        />
                      </Stack>

                      <Box component="form" onSubmit={handleAddRoom} noValidate>
                        <Stack spacing={1.5}>
                          <TextField
                            size="small"
                            label="Nombre de la sala"
                            placeholder="Ej. Auditorio Central / Sala Virtual 1"
                            value={newRoom.nombre}
                            onChange={(e) =>
                              setNewRoom((prev) => ({ ...prev, nombre: e.target.value }))
                            }
                            fullWidth
                            sx={inputSx}
                          />
                          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                            <TextField
                              size="small"
                              type="number"
                              label="Capacidad"
                              value={newRoom.capacidad}
                              onChange={(e) =>
                                setNewRoom((prev) => ({ ...prev, capacidad: e.target.value }))
                              }
                              sx={{ width: { xs: "100%", sm: 120 }, flexShrink: 0, ...inputSx }}
                              slotProps={{ htmlInput: { min: 1 } }}
                            />
                            <TextField
                              size="small"
                              label="Ubicación o enlace"
                              placeholder="Bloque / Enlace Meet"
                              value={newRoom.ubicacion}
                              onChange={(e) =>
                                setNewRoom((prev) => ({ ...prev, ubicacion: e.target.value }))
                              }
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
                              startIcon={<AddIcon sx={{ fontSize: "18px !important" }} />}
                              sx={primaryBtnSx}
                            >
                              Agregar sala
                            </Button>
                          </Box>
                        </Stack>
                      </Box>

                      <Divider sx={{ borderColor: "#f1f5f9" }} />

                      <TableContainer
                        component={Paper}
                        elevation={0}
                        sx={{ borderRadius: 2, border: "1px solid #e2e8f0" }}
                      >
                        <Table size="small" aria-label="Tabla de salas registradas">
                          <TableHead sx={{ bgcolor: "#f8fafc" }}>
                            <TableRow>
                              <TableCell sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Sala
                              </TableCell>
                              <TableCell align="center" sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Cap.
                              </TableCell>
                              <TableCell align="right" sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Acción
                              </TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {rooms.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={3} align="center" sx={{ py: 3, fontFamily: FONT_FAMILY, color: "#64748b" }}>
                                  No hay salas configuradas.
                                </TableCell>
                              </TableRow>
                            ) : (
                              rooms.map((room) => (
                                <TableRow key={room.id} hover>
                                  <TableCell>
                                    <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}>
                                      {room.nombre}
                                    </Typography>
                                    <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
                                      {room.ubicacion}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="center">
                                    <Chip label={room.capacidad} size="small" variant="outlined" />
                                  </TableCell>
                                  <TableCell align="right">
                                    <Tooltip title="Eliminar sala">
                                      <IconButton
                                        size="small"
                                        color="error"
                                        aria-label={`Eliminar ${room.nombre}`}
                                        onClick={() => handleDeleteRoom(room)}
                                      >
                                        <DeleteOutlineIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* BLOQUE 2: HORARIO DE JORNADA LUNES A VIERNES */}
              <Grid size={{ xs: 12, lg: 8 }}>
                <Card
                  elevation={0}
                  sx={{
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                  }}
                >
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
                          <Typography
                            variant="h6"
                            sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a", fontSize: "1.05rem" }}
                          >
                            Jornada semanal (Lunes a Viernes)
                          </Typography>
                        </Stack>
                        <Chip
                          label={`Capacidad total: ${totalWeeklySlots} franjas`}
                          sx={{
                            fontFamily: FONT_FAMILY,
                            fontWeight: 700,
                            fontSize: "0.78rem",
                            bgcolor: "#eff6ff",
                            color: "#245CD6",
                            border: "1px solid #dbeafe",
                          }}
                        />
                      </Stack>

                      {(scheduleError || zodScheduleValidation.globalError) && (
                        <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                          {scheduleError || zodScheduleValidation.globalError}
                        </Alert>
                      )}

                      <TableContainer
                        component={Paper}
                        elevation={0}
                        sx={{ borderRadius: 2, border: "1px solid #e2e8f0" }}
                      >
                        <Table size="small" aria-label="Configuración de jornada lunes a viernes">
                          <TableHead sx={{ bgcolor: "#f8fafc" }}>
                            <TableRow>
                              <TableCell sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Día
                              </TableCell>
                              <TableCell sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Hora inicio (COT)
                              </TableCell>
                              <TableCell sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Hora fin (COT)
                              </TableCell>
                              <TableCell sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Duración
                              </TableCell>
                              <TableCell align="center" sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.72rem", color: "#64748b", textTransform: "uppercase" }}>
                                Franjas
                              </TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {schedule.map((day) => {
                              const dayError = zodScheduleValidation.errorsByDay[day.dia];
                              const slots =
                                day.activo && !dayError
                                  ? calculateSlotCount(
                                      day.hora_inicio,
                                      day.hora_fin,
                                      day.duracion_bloque
                                    )
                                  : 0;

                              return (
                                <TableRow
                                  key={day.dia}
                                  sx={{
                                    bgcolor: day.activo ? "inherit" : "#f8fafc",
                                    opacity: day.activo ? 1 : 0.65,
                                  }}
                                >
                                  <TableCell sx={{ minWidth: 130 }}>
                                    <Stack direction="row" alignItems="center" spacing={0.5}>
                                      <Switch
                                        size="small"
                                        checked={day.activo}
                                        onChange={() => handleToggleDay(day.dia)}
                                        inputProps={{ "aria-label": `Habilitar ${day.label}` }}
                                        sx={{
                                          "& .MuiSwitch-switchBase.Mui-checked": { color: "#245CD6" },
                                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { bgcolor: "#245CD6" },
                                        }}
                                      />
                                      <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}>
                                        {day.label}
                                      </Typography>
                                    </Stack>
                                    {dayError && (
                                      <Typography
                                        variant="caption"
                                        color="error"
                                        display="block"
                                        sx={{ pl: 1, lineHeight: 1.2 }}
                                      >
                                        {dayError}
                                      </Typography>
                                    )}
                                  </TableCell>

                                  <TableCell sx={{ minWidth: 120 }}>
                                    <TimePicker
                                      ampm={false}
                                      timezone={COLOMBIA_TIMEZONE}
                                      disabled={!day.activo}
                                      value={parseTimeInColombia(day.hora_inicio)}
                                      onChange={(val) =>
                                        handleTimeChange(day.dia, "hora_inicio", val)
                                      }
                                      slotProps={{
                                        textField: {
                                          size: "small",
                                          error: Boolean(dayError),
                                          sx: inputSx,
                                          inputProps: {
                                            "aria-label": `Hora inicio ${day.label}`,
                                          },
                                        },
                                      }}
                                    />
                                  </TableCell>

                                  <TableCell sx={{ minWidth: 120 }}>
                                    <TimePicker
                                      ampm={false}
                                      timezone={COLOMBIA_TIMEZONE}
                                      disabled={!day.activo}
                                      value={parseTimeInColombia(day.hora_fin)}
                                      onChange={(val) =>
                                        handleTimeChange(day.dia, "hora_fin", val)
                                      }
                                      slotProps={{
                                        textField: {
                                          size: "small",
                                          error: Boolean(dayError),
                                          sx: inputSx,
                                          inputProps: {
                                            "aria-label": `Hora fin ${day.label}`,
                                          },
                                        },
                                      }}
                                    />
                                  </TableCell>

                                  <TableCell sx={{ minWidth: 100 }}>
                                    <TextField
                                      select
                                      size="small"
                                      disabled={!day.activo}
                                      value={day.duracion_bloque}
                                      onChange={(e) =>
                                        handleDurationChange(day.dia, e.target.value)
                                      }
                                      sx={inputSx}
                                      inputProps={{
                                        "aria-label": `Duración de bloque ${day.label}`,
                                      }}
                                    >
                                      <MenuItem value={15}>15 min</MenuItem>
                                      <MenuItem value={20}>20 min</MenuItem>
                                      <MenuItem value={30}>30 min</MenuItem>
                                      <MenuItem value={45}>45 min</MenuItem>
                                    </TextField>
                                  </TableCell>

                                  <TableCell align="center">
                                    <Chip
                                      label={day.activo ? slots : "Cerrado"}
                                      size="small"
                                      sx={{
                                        fontFamily: FONT_FAMILY,
                                        fontWeight: 600,
                                        bgcolor: day.activo
                                          ? dayError
                                            ? "#fee2e2"
                                            : "#dcfce7"
                                          : "#f1f5f9",
                                        color: day.activo
                                          ? dayError
                                            ? "#991b1b"
                                            : "#166534"
                                          : "#64748b",
                                      }}
                                    />
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </TableContainer>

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
                            disabled={savingSchedule || !zodScheduleValidation.isValid}
                            onClick={handleSaveSchedule}
                            sx={primaryBtnSx}
                          >
                            {savingSchedule ? "Guardando..." : "Guardar configuración"}
                          </Button>
                        </Box>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <IntelligentAgendaPanel />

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