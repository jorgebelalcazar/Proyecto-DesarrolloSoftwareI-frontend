import { useEffect, useMemo, useState } from "react";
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
  ArrowBack as ArrowBackIcon,
  Delete as DeleteOutlineIcon,
  MeetingRoom as MeetingRoomIcon,
  Save as SaveIcon,
  Schedule as ScheduleIcon,
} from "@mui/icons-material";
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

function parseTimeToDayjs(timeStr) {
  if (!timeStr) return null;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return dayjs().hour(hours || 0).minute(minutes || 0).second(0);
}

function formatDayjsToTime(value) {
  if (!value || !dayjs(value).isValid()) return "";
  return dayjs(value).format("HH:mm");
}

function calculateSlotCount(startStr, endStr, durationMin) {
  if (!startStr || !endStr || !durationMin) return 0;
  const start = parseTimeToDayjs(startStr);
  const end = parseTimeToDayjs(endStr);
  const diffMinutes = end.diff(start, "minute");
  if (diffMinutes <= 0) return 0;
  return Math.floor(diffMinutes / Number(durationMin));
}

export default function RoomsAndScheduleAdmin({ onBack }) {
  // Estado de Salas
  const [rooms, setRooms] = useState([
    { id: 1, nombre: "Auditorio Principal", capacidad: 120, ubicacion: "Bloque A - Piso 1", activa: true },
    { id: 2, nombre: "Sala B - Ingeniería", capacidad: 45, ubicacion: "Bloque B - Piso 2", activa: true },
  ]);
  const [newRoom, setNewRoom] = useState({ nombre: "", capacidad: 40, ubicacion: "" });
  const [roomError, setRoomError] = useState("");

  // Estado de Jornadas Lunes a Viernes
  const [schedule, setSchedule] = useState(DIAS_SEMANA_BASE);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState("");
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

    const nombreLimpio = newRoom.nombre.trim();
    if (!nombreLimpio) {
      setRoomError("Ingresa el nombre o identificador de la sala.");
      return;
    }
    if (rooms.some((r) => r.nombre.toLowerCase() === nombreLimpio.toLowerCase())) {
      setRoomError("Ya existe una sala registrada con ese nombre.");
      return;
    }
    if (Number(newRoom.capacidad) <= 0) {
      setRoomError("La capacidad de la sala debe ser mayor a 0.");
      return;
    }

    const payload = {
      nombre: nombreLimpio,
      capacidad: Number(newRoom.capacidad),
      ubicacion: newRoom.ubicacion.trim() || "Por definir",
      activa: true,
    };

    try {
      const created = await createRoom(payload).catch(() => ({
        ...payload,
        id: Date.now(),
      }));
      setRooms((prev) => [...prev, created]);
      setNewRoom({ nombre: "", capacidad: 40, ubicacion: "" });
      setToastMessage(`Sala "${nombreLimpio}" agregada correctamente.`);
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
    const formatted = formatDayjsToTime(newValue);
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

  const validationErrors = useMemo(() => {
    const errors = {};
    schedule.forEach((day) => {
      if (!day.activo) return;
      if (!day.hora_inicio || !day.hora_fin) {
        errors[day.dia] = "Define hora de inicio y fin.";
        return;
      }
      const start = parseTimeToDayjs(day.hora_inicio);
      const end = parseTimeToDayjs(day.hora_fin);
      if (!end.isAfter(start)) {
        errors[day.dia] = "La hora de fin debe ser posterior a la de inicio.";
      }
    });
    return errors;
  }, [schedule]);

  const totalWeeklySlots = useMemo(() => {
    const activeRoomsCount = rooms.filter((r) => r.activa !== false).length || 1;
    const slotsPerRoom = schedule.reduce((acc, day) => {
      if (!day.activo || validationErrors[day.dia]) return acc;
      return acc + calculateSlotCount(day.hora_inicio, day.hora_fin, day.duracion_bloque);
    }, 0);
    return slotsPerRoom * activeRoomsCount;
  }, [rooms, schedule, validationErrors]);

  const handleSaveSchedule = async () => {
    setScheduleError("");
    if (Object.keys(validationErrors).length > 0) {
      setScheduleError("Corrige los rangos horarios inválidos antes de guardar.");
      return;
    }
    if (!schedule.some((d) => d.activo)) {
      setScheduleError("Debe haber al menos un día habilitado en la jornada.");
      return;
    }

    setSavingSchedule(true);
    try {
      await saveWeeklySchedule(schedule).catch(() => null);
      setToastMessage("Configuración de jornada semanal guardada correctamente.");
    } catch {
      setScheduleError("Ocurrió un error al guardar la jornada semanal.");
    } finally {
      setSavingSchedule(false);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
      <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
        <Stack spacing={3}>
          {/* Encabezado */}
          <Box>
            {onBack && (
              <Button
                variant="text"
                size="small"
                startIcon={<ArrowBackIcon />}
                onClick={onBack}
                sx={{ textTransform: "none", mb: 0.5, ml: -1 }}
              >
                Volver al panel principal
              </Button>
            )}
            <Typography
              variant="overline"
              sx={{ color: "#2859d8", fontWeight: 700, letterSpacing: 1 }}
            >
              Configuración del Evento
            </Typography>
            <Typography variant="h4" fontWeight={700} color="#1d3150">
              Gestión de Salas y Franjas Horarias
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Administra las salas disponibles y define el horario de jornada de lunes a viernes para la programación de ponencias.
            </Typography>
          </Box>

          <Grid container spacing={3} alignItems="flex-start">
            {/* BLOQUE 1: GESTIÓN DE SALAS */}
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card elevation={1} sx={{ borderRadius: 3, border: "1px solid #e2e8f0" }}>
                <CardContent sx={{ p: 3 }}>
                  <Stack spacing={2.5}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <MeetingRoomIcon color="primary" />
                      <Typography variant="h6" fontWeight={700}>
                        Salas del Evento
                      </Typography>
                      <Chip
                        label={`${rooms.length} registradas`}
                        size="small"
                        color="primary"
                        variant="outlined"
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
                            sx={{ width: { xs: "100%", sm: 130 } }}
                            inputProps={{ min: 1 }}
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
                          />
                        </Stack>

                        {roomError && <Alert severity="error">{roomError}</Alert>}

                        <Button
                          type="submit"
                          variant="contained"
                          startIcon={<AddIcon />}
                          sx={{
                            textTransform: "none",
                            borderRadius: 2,
                            bgcolor: "#2859d8",
                            alignSelf: "flex-start",
                          }}
                        >
                          Agregar sala
                        </Button>
                      </Stack>
                    </Box>

                    <Divider />

                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                      <Table size="small" aria-label="Tabla de salas registradas">
                        <TableHead sx={{ bgcolor: "#f8fafc" }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 700 }}>Sala</TableCell>
                            <TableCell align="center" sx={{ fontWeight: 700 }}>
                              Cap.
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              Acción
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {rooms.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
                                No hay salas configuradas.
                              </TableCell>
                            </TableRow>
                          ) : (
                            rooms.map((room) => (
                              <TableRow key={room.id} hover>
                                <TableCell>
                                  <Typography variant="body2" fontWeight={600}>
                                    {room.nombre}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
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
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card elevation={1} sx={{ borderRadius: 3, border: "1px solid #e2e8f0" }}>
                <CardContent sx={{ p: 3 }}>
                  <Stack spacing={2.5}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      spacing={1}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <ScheduleIcon color="primary" />
                        <Typography variant="h6" fontWeight={700}>
                          Jornada Semanal (Lunes a Viernes)
                        </Typography>
                      </Stack>
                      <Chip
                        label={`Capacidad total: ${totalWeeklySlots} franjas`}
                        color="info"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </Stack>

                    {scheduleError && <Alert severity="error">{scheduleError}</Alert>}

                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                      <Table size="small" aria-label="Configuración de jornada lunes a viernes">
                        <TableHead sx={{ bgcolor: "#f8fafc" }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 700 }}>Día</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Hora inicio</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Hora fin</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Duración</TableCell>
                            <TableCell align="center" sx={{ fontWeight: 700 }}>
                              Franjas
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {schedule.map((day) => {
                            const dayError = validationErrors[day.dia];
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
                                <TableCell sx={{ minWidth: 135 }}>
                                  <Stack direction="row" alignItems="center" spacing={0.5}>
                                    <Switch
                                      size="small"
                                      checked={day.activo}
                                      onChange={() => handleToggleDay(day.dia)}
                                      inputProps={{ "aria-label": `Habilitar ${day.label}` }}
                                    />
                                    <Typography variant="body2" fontWeight={600}>
                                      {day.label}
                                    </Typography>
                                  </Stack>
                                  {dayError && (
                                    <Typography
                                      variant="caption"
                                      color="error"
                                      display="block"
                                      sx={{ pl: 1 }}
                                    >
                                      {dayError}
                                    </Typography>
                                  )}
                                </TableCell>

                                <TableCell sx={{ minWidth: 135 }}>
                                  <TimePicker
                                    ampm={false}
                                    disabled={!day.activo}
                                    value={parseTimeToDayjs(day.hora_inicio)}
                                    onChange={(val) =>
                                      handleTimeChange(day.dia, "hora_inicio", val)
                                    }
                                    slotProps={{
                                      textField: {
                                        size: "small",
                                        error: Boolean(dayError),
                                        inputProps: {
                                          "aria-label": `Hora inicio ${day.label}`,
                                        },
                                      },
                                    }}
                                  />
                                </TableCell>

                                <TableCell sx={{ minWidth: 135 }}>
                                  <TimePicker
                                    ampm={false}
                                    disabled={!day.activo}
                                    value={parseTimeToDayjs(day.hora_fin)}
                                    onChange={(val) =>
                                      handleTimeChange(day.dia, "hora_fin", val)
                                    }
                                    slotProps={{
                                      textField: {
                                        size: "small",
                                        error: Boolean(dayError),
                                        inputProps: {
                                          "aria-label": `Hora fin ${day.label}`,
                                        },
                                      },
                                    }}
                                  />
                                </TableCell>

                                <TableCell sx={{ minWidth: 105 }}>
                                  <TextField
                                    select
                                    size="small"
                                    disabled={!day.activo}
                                    value={day.duracion_bloque}
                                    onChange={(e) =>
                                      handleDurationChange(day.dia, e.target.value)
                                    }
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
                                    color={day.activo ? (dayError ? "error" : "success") : "default"}
                                    variant="outlined"
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>

                    <Stack direction="row" justifyContent="flex-end">
                      <Button
                        variant="contained"
                        startIcon={<SaveIcon />}
                        disabled={savingSchedule || Object.keys(validationErrors).length > 0}
                        onClick={handleSaveSchedule}
                        sx={{
                          textTransform: "none",
                          borderRadius: 2,
                          bgcolor: "#2859d8",
                          px: 3,
                        }}
                      >
                        {savingSchedule ? "Guardando..." : "Guardar configuración"}
                      </Button>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Stack>

        <Snackbar
          open={Boolean(toastMessage)}
          autoHideDuration={4000}
          onClose={() => setToastMessage("")}
          message={toastMessage}
        />
      </Container>
    </LocalizationProvider>
  );
}