import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

export default function PresentationDetailModal({
  open,
  onClose,
  presentation,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  if (!presentation) return null;

  const salaNombre =
    typeof presentation.sala === "string"
      ? presentation.sala
      : presentation.sala?.nombre || presentation.sala_nombre || "Por asignar";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : 3,
          border: isMobile ? "none" : "1px solid #e2e8f0",
          boxShadow: "0 12px 32px rgba(15, 23, 42, 0.12)",
          fontFamily: FONT_FAMILY,
        },
      }}
    >
      <DialogTitle
        sx={{
          px: { xs: 2.5, sm: 3 },
          py: 2.25,
          borderBottom: "1px solid #f1f5f9",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          {presentation.linea_tematica && (
            <Chip
              label={presentation.linea_tematica}
              size="small"
              sx={{
                mb: 1,
                bgcolor: "#eff6ff",
                color: "#245CD6",
                fontFamily: FONT_FAMILY,
                fontWeight: 600,
                fontSize: "0.72rem",
                height: 24,
              }}
            />
          )}
          <Typography
            component="h2"
            sx={{
              fontFamily: FONT_FAMILY,
              fontWeight: 800,
              fontSize: { xs: "1.1rem", sm: "1.2rem" },
              color: "#0f172a",
              lineHeight: 1.3,
              letterSpacing: "-0.01em",
            }}
          >
            {presentation.titulo || "Ponencia sin título"}
          </Typography>
        </Box>

        <IconButton
          onClick={onClose}
          size="small"
          aria-label="Cerrar detalle de ponencia"
          sx={{ color: "#64748b", mt: 0.25 }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: { xs: 2.5, sm: 3 }, py: 2.5 }}>
        <Stack spacing={2.5}>
          {/* Metadatos de fecha, horario y sala */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
              gap: 1.5,
            }}
          >
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <Stack direction="row" spacing={0.75} alignItems="center" mb={0.4}>
                <CalendarTodayOutlinedIcon sx={{ fontSize: 15, color: "#245CD6" }} />
                <Typography
                  variant="caption"
                  sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#64748b" }}
                >
                  Día / Fecha
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: FONT_FAMILY,
                  fontWeight: 600,
                  color: "#0f172a",
                  textTransform: "capitalize",
                }}
              >
                {presentation.dia || presentation.fecha || "Por definir"}
              </Typography>
            </Box>

            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <Stack direction="row" spacing={0.75} alignItems="center" mb={0.4}>
                <AccessTimeRoundedIcon sx={{ fontSize: 15, color: "#245CD6" }} />
                <Typography
                  variant="caption"
                  sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#64748b" }}
                >
                  Horario
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
              >
                {presentation.bloque_horario || presentation.horario || "Por definir"}
              </Typography>
            </Box>

            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <Stack direction="row" spacing={0.75} alignItems="center" mb={0.4}>
                <MeetingRoomOutlinedIcon sx={{ fontSize: 15, color: "#245CD6" }} />
                <Typography
                  variant="caption"
                  sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#64748b" }}
                >
                  Sala
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
              >
                {salaNombre}
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ borderColor: "#f1f5f9" }} />

          {/* Resumen de la ponencia */}
          <Box>
            <Stack direction="row" spacing={0.75} alignItems="center" mb={1}>
              <DescriptionOutlinedIcon sx={{ fontSize: 17, color: "#475569" }} />
              <Typography
                variant="subtitle2"
                sx={{
                  fontFamily: FONT_FAMILY,
                  fontWeight: 700,
                  color: "#0f172a",
                  fontSize: "0.88rem",
                }}
              >
                Resumen
              </Typography>
            </Stack>
            <Typography
              variant="body2"
              sx={{
                fontFamily: FONT_FAMILY,
                color: "#334155",
                lineHeight: 1.65,
                whiteSpace: "pre-line",
              }}
            >
              {presentation.resumen || "No hay resumen disponible para esta ponencia."}
            </Typography>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2.5, sm: 3 },
          py: 2,
          borderTop: "1px solid #f1f5f9",
        }}
      >
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            fontFamily: FONT_FAMILY,
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            px: 3,
            bgcolor: "#245CD6",
            boxShadow: "none",
            "&:hover": {
              bgcolor: "#1d4ed8",
              boxShadow: "none",
            },
          }}
        >
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}