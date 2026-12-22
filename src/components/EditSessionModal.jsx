import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import EditCalendarRoundedIcon from "@mui/icons-material/EditCalendarRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import {
  detectSessionConflicts,
  editSessionSchema,
} from "../validations/editSessionSchema";
import { getRooms } from "../services/scheduleConfigService";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const DAYS_OF_WEEK = [
  { value: "lunes", label: "Lunes" },
  { value: "martes", label: "Martes" },
  { value: "miercoles", label: "Miércoles" },
  { value: "jueves", label: "Jueves" },
  { value: "viernes", label: "Viernes" },
];

function buildTimeSlots() {
  const ranges = [
    [8 * 60, 12 * 60],  // Mañana: 08:00 – 12:00
    [14 * 60, 18 * 60], // Tarde:  14:00 – 18:00
  ];
  const slots = [];
  const fmt = (mins) =>
    `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

  for (const [start, end] of ranges) {
    for (let t = start; t + 20 <= end; t += 20) {
      const a = fmt(t);
      const b = fmt(t + 20);
      slots.push({ value: `${a}-${b}`, label: `${a} – ${b}` });
    }
  }
  return slots;
}

const DEFAULT_TIME_SLOTS = buildTimeSlots();

export default function EditSessionModal({
  open,
  onClose,
  presentation,
  rooms = null,
  timeSlots = DEFAULT_TIME_SLOTS,
  existingSessions = [],
  onSave,
  saving = false,
}) {
  const [day, setDay] = useState("lunes");
  const [roomId, setRoomId] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [salasDelBack, setSalasDelBack] = useState([]);

  // Si el padre envía las salas se usan esas; si no, las de /api/salas/.
  // No hay salas de ejemplo: solo se muestran salas reales del back-end.
  const salasPorProps = Array.isArray(rooms) && rooms.length > 0;
  const availableRooms = salasPorProps ? rooms : salasDelBack;

  // Al abrir el modal con una ponencia se cargan sus datos en el formulario.
  // Se hace DURANTE el render comparando con los valores anteriores: es el
  // patrón de React 19 para reaccionar a un cambio de props sin setState en
  // un efecto.
  const [anterior, setAnterior] = useState({ open: false, presentation: null });
  if (anterior.open !== open || anterior.presentation !== presentation) {
    setAnterior({ open, presentation });
    if (open && presentation) {
      setDay(presentation.dia?.toLowerCase() || "lunes");
      setRoomId(presentation.sala_id ?? presentation.sala?.id ?? "");
      setTimeSlot(presentation.bloque_horario || "");
      setFieldErrors({});
    }
  }

  // Carga salas reales desde /api/salas/ cuando no se pasan por prop
  useEffect(() => {
    if (!open || salasPorProps) return;

    let isMounted = true;
    getRooms()
      .then((data) => {
        if (isMounted && Array.isArray(data)) setSalasDelBack(data);
      })
      .catch(() => {
        // Sin conexión o sin permisos (403): lista vacía y aviso en el selector.
        if (isMounted) setSalasDelBack([]);
      });

    return () => {
      isMounted = false;
    };
  }, [open, salasPorProps]);

  // Detección inmediata de choques de sala o ponente en cliente
  const conflicts = useMemo(() => {
    if (!day || !roomId || !timeSlot) return [];
    return detectSessionConflicts({
      candidate: {
        dia: day,
        sala_id: Number(roomId),
        bloque_horario: timeSlot,
      },
      existingSessions,
      currentPresentation: presentation,
    });
  }, [day, roomId, timeSlot, existingSessions, presentation]);

  const handleSubmit = (event) => {
    event.preventDefault();

    const payload = {
      presentationId: presentation?.id,
      dia: day,
      sala_id: roomId === "" ? NaN : Number(roomId),
      bloque_horario: timeSlot,
      fecha: presentation?.fecha,
    };

    const validation = editSessionSchema.safeParse(payload);
    if (!validation.success) {
      const nextErrors = {};
      for (const issue of validation.error.issues) {
        const field = issue.path[0];
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});

    if (conflicts.length > 0) return;

    onSave?.({
      presentationId: presentation?.id,
      dia: validation.data.dia,
      sala_id: validation.data.sala_id,
      bloque_horario: validation.data.bloque_horario,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      disableScrollLock
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: 3,
          border: "1px solid #e2e8f0",
          boxShadow: "0 12px 32px rgba(15, 23, 42, 0.12)",
          fontFamily: FONT_FAMILY,
        },
      }}
    >
      <DialogTitle
        sx={{
          px: 3,
          py: 2.25,
          borderBottom: "1px solid #f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2,
              bgcolor: "#eff6ff",
              color: "#245CD6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <EditCalendarRoundedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 700,
                fontSize: "1.05rem",
                color: "#0f172a",
                lineHeight: 1.2,
              }}
            >
              Reasignar ponencia
            </Typography>
            <Typography
              variant="caption"
              sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
            >
              Modifica el día, la sala o el bloque horario en la agenda
            </Typography>
          </Box>
        </Stack>

        <IconButton
          onClick={onClose}
          disabled={saving}
          size="small"
          aria-label="Cerrar editor"
          sx={{ color: "#64748b" }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogContent sx={{ px: 3, py: 2.5 }}>
          <Stack spacing={2.25}>
            {/* Resumen de la ponencia */}
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              {presentation?.linea_tematica && (
                <Chip
                  label={presentation.linea_tematica}
                  size="small"
                  sx={{
                    mb: 1,
                    bgcolor: "#eff6ff",
                    color: "#245CD6",
                    fontFamily: FONT_FAMILY,
                    fontWeight: 600,
                    fontSize: "0.7rem",
                    height: 22,
                  }}
                />
              )}
              <Typography
                sx={{
                  fontFamily: FONT_FAMILY,
                  fontWeight: 700,
                  fontSize: "0.92rem",
                  color: "#0f172a",
                  mb: 0.5,
                }}
              >
                {presentation?.titulo || "Ponencia sin título"}
              </Typography>
              {presentation?.ponente && (
                <Typography
                  variant="caption"
                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                >
                  Ponente principal: <strong>{presentation.ponente}</strong>
                </Typography>
              )}
            </Box>

            {/* Alertas inmediatas de conflicto */}
            {conflicts.length > 0 && (
              <Stack spacing={1}>
                {conflicts.map((conflict, index) => (
                  <Alert
                    key={`${conflict.type}-${index}`}
                    severity="error"
                    icon={<WarningAmberRoundedIcon fontSize="small" />}
                    sx={{
                      fontFamily: FONT_FAMILY,
                      borderRadius: 2,
                      fontSize: "0.82rem",
                    }}
                  >
                    {conflict.message}
                  </Alert>
                ))}
              </Stack>
            )}

            {/* Selector de Día */}
            <FormControl fullWidth size="small" error={Boolean(fieldErrors.dia)}>
              <InputLabel id="edit-session-day-label" sx={{ fontFamily: FONT_FAMILY }}>
                Día de la conferencia
              </InputLabel>
              <Select
                labelId="edit-session-day-label"
                id="edit-session-day"
                value={day}
                label="Día de la conferencia"
                MenuProps={{ disableScrollLock: true }}
                onChange={(e) => {
                  setDay(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, dia: undefined }));
                }}
                startAdornment={
                  <CalendarTodayOutlinedIcon
                    sx={{ fontSize: 18, color: "#64748b", mr: 1, ml: 0.5 }}
                  />
                }
                sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
              >
                {DAYS_OF_WEEK.map((item) => (
                  <MenuItem
                    key={item.value}
                    value={item.value}
                    sx={{ fontFamily: FONT_FAMILY }}
                  >
                    {item.label}
                  </MenuItem>
                ))}
              </Select>
              {fieldErrors.dia && (
                <FormHelperText sx={{ fontFamily: FONT_FAMILY }}>
                  {fieldErrors.dia}
                </FormHelperText>
              )}
            </FormControl>

            {/* Selector de Sala */}
            <FormControl fullWidth size="small" error={Boolean(fieldErrors.sala_id)}>
              <InputLabel id="edit-session-room-label" sx={{ fontFamily: FONT_FAMILY }}>
                Sala
              </InputLabel>
              <Select
                labelId="edit-session-room-label"
                id="edit-session-room"
                value={roomId}
                label="Sala"
                MenuProps={{ disableScrollLock: true }}
                onChange={(e) => {
                  setRoomId(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, sala_id: undefined }));
                }}
                startAdornment={
                  <MeetingRoomOutlinedIcon
                    sx={{ fontSize: 18, color: "#64748b", mr: 1, ml: 0.5 }}
                  />
                }
                sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
              >
                {availableRooms.length === 0 && (
                  <MenuItem disabled value="" sx={{ fontFamily: FONT_FAMILY }}>
                    No hay salas registradas. Créalas en "Salas y franjas".
                  </MenuItem>
                )}
                {availableRooms.map((room) => (
                  <MenuItem
                    key={room.id}
                    value={room.id}
                    sx={{ fontFamily: FONT_FAMILY }}
                  >
                    {room.nombre}
                  </MenuItem>
                ))}
              </Select>
              {fieldErrors.sala_id && (
                <FormHelperText sx={{ fontFamily: FONT_FAMILY }}>
                  {fieldErrors.sala_id}
                </FormHelperText>
              )}
            </FormControl>

            {/* Selector de Bloque horario */}
            <FormControl
              fullWidth
              size="small"
              error={Boolean(fieldErrors.bloque_horario)}
            >
              <InputLabel id="edit-session-slot-label" sx={{ fontFamily: FONT_FAMILY }}>
                Bloque horario
              </InputLabel>
              <Select
                labelId="edit-session-slot-label"
                id="edit-session-slot"
                value={timeSlot}
                label="Bloque horario"
                MenuProps={{ disableScrollLock: true }}
                onChange={(e) => {
                  setTimeSlot(e.target.value);
                  setFieldErrors((prev) => ({
                    ...prev,
                    bloque_horario: undefined,
                  }));
                }}
                startAdornment={
                  <AccessTimeRoundedIcon
                    sx={{ fontSize: 18, color: "#64748b", mr: 1, ml: 0.5 }}
                  />
                }
                sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
              >
                {timeSlots.map((slot) => (
                  <MenuItem
                    key={slot.value}
                    value={slot.value}
                    sx={{ fontFamily: FONT_FAMILY }}
                  >
                    {slot.label}
                  </MenuItem>
                ))}
              </Select>
              {fieldErrors.bloque_horario && (
                <FormHelperText sx={{ fontFamily: FONT_FAMILY }}>
                  {fieldErrors.bloque_horario}
                </FormHelperText>
              )}
            </FormControl>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: "1px solid #f1f5f9",
            gap: 1,
          }}
        >
          <Button
            onClick={onClose}
            disabled={saving}
            variant="text"
            sx={{
              fontFamily: FONT_FAMILY,
              textTransform: "none",
              fontWeight: 600,
              color: "#64748b",
            }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving || conflicts.length > 0}
            sx={{
              fontFamily: FONT_FAMILY,
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 2,
              px: 2.5,
              bgcolor: "#245CD6",
              boxShadow: "none",
              "&:hover": {
                bgcolor: "#1d4ed8",
                boxShadow: "none",
              },
              "&.Mui-disabled": {
                bgcolor: "#e2e8f0",
                color: "#64748b",
              },
            }}
          >
            {saving ? "Guardando..." : "Guardar cambios"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}