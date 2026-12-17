import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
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

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const DAYS_OF_WEEK = [
  { value: "lunes", label: "Lunes" },
  { value: "martes", label: "Martes" },
  { value: "miercoles", label: "Miércoles" },
  { value: "jueves", label: "Jueves" },
  { value: "viernes", label: "Viernes" },
];

// Bloques por defecto mientras se conecta con scheduleConfigService / backend
const DEFAULT_TIME_SLOTS = [
  { value: "08:00-08:45", label: "08:00 – 08:45" },
  { value: "08:45-09:30", label: "08:45 – 09:30" },
  { value: "09:30-10:15", label: "09:30 – 10:15" },
  { value: "10:30-11:15", label: "10:30 – 11:15" },
  { value: "11:15-12:00", label: "11:15 – 12:00" },
  { value: "14:00-14:45", label: "14:00 – 14:45" },
  { value: "14:45-15:30", label: "14:45 – 15:30" },
  { value: "15:30-16:15", label: "15:30 – 16:15" },
  { value: "16:30-17:15", label: "16:30 – 17:15" },
];

// Salas por defecto mientras se conecta con /api/salas/
const DEFAULT_ROOMS = [
  { id: 1, nombre: "Sala 1 · Auditorio Principal" },
  { id: 2, nombre: "Sala 2 · Laboratorio A" },
  { id: 3, nombre: "Sala 3 · Salón de Conferencias" },
];

export default function EditSessionModal({
  open,
  onClose,
  presentation,
  rooms = DEFAULT_ROOMS,
  timeSlots = DEFAULT_TIME_SLOTS,
  onSave,
  saving = false,
}) {
  const [day, setDay] = useState("lunes");
  const [roomId, setRoomId] = useState("");
  const [timeSlot, setTimeSlot] = useState("");

  useEffect(() => {
    if (open && presentation) {
      setDay(presentation.dia?.toLowerCase() || "lunes");
      setRoomId(presentation.sala_id ?? presentation.sala?.id ?? "");
      setTimeSlot(presentation.bloque_horario || "");
    }
  }, [open, presentation]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!onSave) return;

    onSave({
      presentationId: presentation?.id,
      dia: day,
      sala_id: Number(roomId),
      bloque_horario: timeSlot,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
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

      <Box component="form" onSubmit={handleSubmit}>
        <DialogContent sx={{ px: 3, py: 2.5 }}>
          <Stack spacing={2.5}>
            {/* Resumen de la ponencia seleccionada */}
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

            {/* Selector de Día */}
            <FormControl fullWidth size="small">
              <InputLabel id="edit-session-day-label" sx={{ fontFamily: FONT_FAMILY }}>
                Día de la conferencia
              </InputLabel>
              <Select
                labelId="edit-session-day-label"
                id="edit-session-day"
                value={day}
                label="Día de la conferencia"
                onChange={(e) => setDay(e.target.value)}
                startAdornment={
                  <CalendarTodayOutlinedIcon
                    sx={{ fontSize: 18, color: "#64748b", mr: 1, ml: 0.5 }}
                  />
                }
                sx={{
                  fontFamily: FONT_FAMILY,
                  borderRadius: 2,
                }}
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
            </FormControl>

            {/* Selector de Sala */}
            <FormControl fullWidth size="small">
              <InputLabel id="edit-session-room-label" sx={{ fontFamily: FONT_FAMILY }}>
                Sala
              </InputLabel>
              <Select
                labelId="edit-session-room-label"
                id="edit-session-room"
                value={roomId}
                label="Sala"
                onChange={(e) => setRoomId(e.target.value)}
                startAdornment={
                  <MeetingRoomOutlinedIcon
                    sx={{ fontSize: 18, color: "#64748b", mr: 1, ml: 0.5 }}
                  />
                }
                sx={{
                  fontFamily: FONT_FAMILY,
                  borderRadius: 2,
                }}
              >
                {rooms.map((room) => (
                  <MenuItem
                    key={room.id}
                    value={room.id}
                    sx={{ fontFamily: FONT_FAMILY }}
                  >
                    {room.nombre}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Selector de Bloque horario */}
            <FormControl fullWidth size="small">
              <InputLabel id="edit-session-slot-label" sx={{ fontFamily: FONT_FAMILY }}>
                Bloque horario
              </InputLabel>
              <Select
                labelId="edit-session-slot-label"
                id="edit-session-slot"
                value={timeSlot}
                label="Bloque horario"
                onChange={(e) => setTimeSlot(e.target.value)}
                startAdornment={
                  <AccessTimeRoundedIcon
                    sx={{ fontSize: 18, color: "#64748b", mr: 1, ml: 0.5 }}
                  />
                }
                sx={{
                  fontFamily: FONT_FAMILY,
                  borderRadius: 2,
                }}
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
            disabled={saving || !day || !roomId || !timeSlot}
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
            }}
          >
            {saving ? "Guardando..." : "Guardar cambios"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}