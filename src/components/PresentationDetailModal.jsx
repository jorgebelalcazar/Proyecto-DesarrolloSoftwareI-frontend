import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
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
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import VideocamOutlinedIcon from "@mui/icons-material/VideocamOutlined";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeAuthors(presentation) {
  const rawAuthors = presentation?.autores || presentation?.coautores || [];
  if (!Array.isArray(rawAuthors)) return [];

  return rawAuthors
    .map((author, index) => {
      if (typeof author === "string") {
        return {
          id: `author-${index}`,
          nombre: author,
          afiliacion: "",
          orden: index + 1,
          esPrincipal: index === 0,
        };
      }

      return {
        id: author.id ?? `author-${index}`,
        nombre:
          author.nombre ||
          author.nombre_completo ||
          [author.nombres, author.apellidos].filter(Boolean).join(" ") ||
          "Autor sin nombre",
        afiliacion:
          author.afiliacion || author.institucion || author.afilacion_institucional || "",
        orden: Number.isFinite(Number(author.orden)) ? Number(author.orden) : index + 1,
        esPrincipal: Boolean(author.es_principal ?? author.principal ?? index === 0),
      };
    })
    .sort((a, b) => a.orden - b.orden);
}

function formatDate(value) {
  if (!value) return "";
  const parts = String(value).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
}

export default function PresentationDetailModal({
  open,
  onClose,
  presentation,
  loading = false,
  error = "",
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const lineaNombre =
    typeof presentation?.linea_tematica === "string"
      ? presentation.linea_tematica
      : presentation?.linea_tematica?.nombre || "";

  const salaNombre =
    typeof presentation?.sala === "string"
      ? presentation.sala
      : presentation?.sala?.nombre || presentation?.sala_nombre || "Por asignar";

  const virtualLink =
    presentation?.enlace_virtual ||
    presentation?.sala?.enlace_virtual ||
    presentation?.url_sala_virtual ||
    "";

  const fechaTexto = presentation?.dia_semana
    ? `${presentation.dia_semana}${presentation.fecha ? ` · ${formatDate(presentation.fecha)}` : ""}`
    : presentation?.dia || formatDate(presentation?.fecha) || "Por definir";

  const horarioTexto =
    presentation?.bloque_horario ||
    presentation?.horario ||
    (presentation?.hora_inicio && presentation?.hora_fin
      ? `${presentation.hora_inicio.slice(0, 5)} – ${presentation.hora_fin.slice(0, 5)}`
      : "Por definir");

  const palabrasClave = Array.isArray(presentation?.palabras_clave)
    ? presentation.palabras_clave
    : typeof presentation?.palabras_clave === "string"
    ? presentation.palabras_clave
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const authors = normalizeAuthors(presentation);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      disableScrollLock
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
          {lineaNombre && (
            <Chip
              label={lineaNombre}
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
            {loading
              ? "Cargando ponencia..."
              : presentation?.titulo || "Detalle de ponencia"}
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
        {loading ? (
          <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ py: 6 }}>
            <CircularProgress size={32} sx={{ color: "#245CD6" }} />
            <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
              Consultando la ficha de la ponencia...
            </Typography>
          </Stack>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : !presentation ? null : (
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
                  }}
                >
                  {fechaTexto}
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
                  {horarioTexto}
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

            {/* Palabras clave */}
            {palabrasClave.length > 0 && (
              <Box>
                <Stack direction="row" spacing={0.75} alignItems="center" mb={1}>
                  <LocalOfferOutlinedIcon sx={{ fontSize: 16, color: "#475569" }} />
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 700,
                      color: "#0f172a",
                      fontSize: "0.88rem",
                    }}
                  >
                    Palabras clave
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  {palabrasClave.map((palabra) => (
                    <Chip
                      key={palabra}
                      label={palabra}
                      size="small"
                      variant="outlined"
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontSize: "0.75rem",
                        borderColor: "#cbd5e1",
                        color: "#334155",
                      }}
                    />
                  ))}
                </Stack>
              </Box>
            )}

            <Divider sx={{ borderColor: "#f1f5f9" }} />

            {/* Lista ordenada de autores y afiliaciones (HU-40.2b) */}
            <Box>
              <Stack direction="row" spacing={0.75} alignItems="center" mb={1.25}>
                <GroupOutlinedIcon sx={{ fontSize: 17, color: "#475569" }} />
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    fontWeight: 700,
                    color: "#0f172a",
                    fontSize: "0.88rem",
                  }}
                >
                  Autores y afiliaciones
                </Typography>
              </Stack>

              {authors.length > 0 ? (
                <Stack spacing={1.25}>
                  {authors.map((author) => (
                    <Stack
                      key={author.id}
                      direction="row"
                      spacing={1.5}
                      alignItems="center"
                      sx={{
                        p: 1.25,
                        borderRadius: 2,
                        bgcolor: "#f8fafc",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <Avatar
                        sx={{
                          width: 34,
                          height: 34,
                          bgcolor: author.esPrincipal ? "#245CD6" : "#e2e8f0",
                          color: author.esPrincipal ? "#ffffff" : "#334155",
                          fontFamily: FONT_FAMILY,
                          fontWeight: 700,
                          fontSize: "0.78rem",
                        }}
                      >
                        {getInitials(author.nombre)}
                      </Avatar>

                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          flexWrap="wrap"
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontWeight: 700,
                              color: "#0f172a",
                            }}
                          >
                            {author.orden}. {author.nombre}
                          </Typography>
                          {author.esPrincipal && (
                            <Chip
                              label="Principal"
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: "0.65rem",
                                fontWeight: 600,
                                fontFamily: FONT_FAMILY,
                                bgcolor: "#eff6ff",
                                color: "#245CD6",
                              }}
                            />
                          )}
                        </Stack>
                        <Typography
                          variant="caption"
                          sx={{
                            fontFamily: FONT_FAMILY,
                            color: "#64748b",
                            display: "block",
                          }}
                        >
                          {author.afiliacion || "Afiliación institucional no especificada"}
                        </Typography>
                      </Box>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Typography
                  variant="body2"
                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                >
                  No hay autores registrados para esta ponencia.
                </Typography>
              )}
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2.5, sm: 3 },
          py: 2,
          borderTop: "1px solid #f1f5f9",
          justifyContent: virtualLink ? "space-between" : "flex-end",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        {virtualLink && (
          <Button
            component="a"
            href={virtualLink}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            startIcon={<VideocamOutlinedIcon fontSize="small" />}
            endIcon={<OpenInNewRoundedIcon sx={{ fontSize: 15 }} />}
            sx={{
              fontFamily: FONT_FAMILY,
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 2,
              borderColor: "#245CD6",
              color: "#245CD6",
              "&:hover": {
                bgcolor: "#eff6ff",
                borderColor: "#1d4ed8",
              },
            }}
          >
            Acceder a sala virtual
          </Button>
        )}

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