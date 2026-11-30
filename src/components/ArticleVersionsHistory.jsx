import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import DownloadIcon from "@mui/icons-material/Download";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import "dayjs/locale/es";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale("es");

const COLOMBIA_TZ = "America/Bogota";

const STAGE_CHIP_MAP = {
  INICIAL: { label: "Inicial", color: "info" },
  POSTULACION: { label: "Postulación inicial", color: "info" },
  REVISION: { label: "En revisión", color: "warning" },
  CORRECCION: { label: "Corrección", color: "secondary" },
  VERSION_FINAL: { label: "Versión final", color: "success" },
  FINAL: { label: "Versión final", color: "success" },
};

function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) {
    return "Peso no disponible";
  }
  const size = Number(bytes);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function formatColombiaDateTime(dateString) {
  if (!dateString) return "Fecha no registrada";
  const parsed = dayjs(dateString);
  if (!parsed.isValid()) return dateString;
  return `${parsed.tz(COLOMBIA_TZ).format("DD/MM/YYYY · hh:mm A")} (COT)`;
}

export default function ArticleVersionsHistory({
  versions = [],
  loading = false,
  error = "",
  downloadingId = null,
  onDownload,
}) {
  const orderedVersions = [...versions].sort(
    (a, b) =>
      (b.numero ?? b.numero_version ?? 0) - (a.numero ?? a.numero_version ?? 0)
  );

  const highestVersionNumber =
    orderedVersions.length > 0
      ? orderedVersions[0].numero ?? orderedVersions[0].numero_version
      : null;

  return (
    <Box sx={{ width: "100%" }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <HistoryIcon color="primary" fontSize="small" />
        <Typography variant="subtitle2" fontWeight={700} color="#1d3150">
          Historial de Versiones ({orderedVersions.length})
        </Typography>
      </Stack>

      {loading ? (
        <Paper
          variant="outlined"
          sx={{ p: 3, borderRadius: 2, textAlign: "center" }}
        >
          <CircularProgress size={26} sx={{ mb: 1 }} />
          <Typography variant="body2" color="text.secondary">
            Cargando historial de versiones...
          </Typography>
        </Paper>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : orderedVersions.length === 0 ? (
        <Paper
          variant="outlined"
          sx={{ p: 2.5, borderRadius: 2, bgcolor: "#f8fafc" }}
        >
          <Typography variant="body2" color="text.secondary">
            Aún no hay versiones registradas para este artículo.
          </Typography>
        </Paper>
      ) : (
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ borderRadius: 2, overflowX: "auto" }}
        >
          <Table
            size="small"
            aria-label="Tabla historial de versiones"
            sx={{
              "& .MuiTableCell-root": {
                px: 1.25,
                py: 1.25,
              },
            }}
          >
            <TableHead sx={{ bgcolor: "#f8fafc" }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: "#1d3150", whiteSpace: "nowrap" }}>
                  Versión
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#1d3150", whiteSpace: "nowrap" }}>
                  Etapa
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#1d3150" }}>
                  Archivo y peso
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#1d3150" }}>
                  Fecha y hora
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700, color: "#1d3150", whiteSpace: "nowrap" }}
                >
                  Acción
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {orderedVersions.map((version, index) => {
                const versionNumber =
                  version.numero ??
                  version.numero_version ??
                  orderedVersions.length - index;
                const isCurrent =
                  typeof version.vigente === "boolean"
                    ? version.vigente
                    : typeof version.es_vigente === "boolean"
                    ? version.es_vigente
                    : versionNumber === highestVersionNumber;

                const stageKey = (
                  version.tipo ||
                  version.etapa ||
                  version.tipo_etapa ||
                  ""
                )
                  .toUpperCase()
                  .trim();
                const stageConfig = STAGE_CHIP_MAP[stageKey] || {
                  label:
                    version.tipo_nombre ||
                    version.etapa ||
                    version.tipo_etapa ||
                    "Inicial",
                  color: "default",
                };
                if (version.tipo_nombre && STAGE_CHIP_MAP[stageKey]) {
                  stageConfig.label = version.tipo_nombre;
                }

                const isDownloading = downloadingId === version.id;

                return (
                  <TableRow
                    key={version.id ?? `version-${versionNumber}`}
                    sx={{
                      bgcolor: isCurrent ? "rgba(25, 118, 210, 0.05)" : "inherit",
                      "&:last-child td, &:last-child th": { border: 0 },
                    }}
                  >
                    {/* Columna 1: Número de versión + badge Vigente */}
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color={isCurrent ? "primary.main" : "text.primary"}
                        >
                          Versión {versionNumber}
                        </Typography>
                        {isCurrent && (
                          <Chip
                            icon={<CheckCircleIcon />}
                            label="Vigente"
                            size="small"
                            color="success"
                            sx={{ fontWeight: 700, height: 22 }}
                          />
                        )}
                      </Stack>
                    </TableCell>

                    {/* Columna 2: Tipo de etapa */}
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Chip
                        label={stageConfig.label}
                        color={stageConfig.color}
                        size="small"
                        variant={isCurrent ? "filled" : "outlined"}
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>

                    {/* Columna 3: Nombre del archivo y peso */}
                    <TableCell>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <PictureAsPdfIcon
                          color="error"
                          fontSize="small"
                          sx={{ flexShrink: 0 }}
                        />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            noWrap
                            title={version.nombre_archivo}
                            sx={{ maxWidth: 145 }}
                          >
                            {version.nombre_archivo || `version_${versionNumber}.pdf`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatFileSize(
                              version.tamano_bytes ?? version.peso_bytes ?? version.size
                            )}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>

                    {/* Columna 4: Fecha y hora en Colombia (Day.js) */}
                    <TableCell>
                      <Typography variant="caption" color="text.secondary" fontWeight={500}>
                        {formatColombiaDateTime(
                          version.fecha_subida ||
                            version.fecha_carga ||
                            version.created_at
                        )}
                      </Typography>
                    </TableCell>

                    {/* Columna 5: Enlace / Botón de descarga */}
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <Button
                        size="small"
                        variant={isCurrent ? "contained" : "outlined"}
                        color="primary"
                        startIcon={
                          isDownloading ? (
                            <CircularProgress size={14} color="inherit" />
                          ) : (
                            <DownloadIcon fontSize="small" />
                          )
                        }
                        disabled={isDownloading}
                        onClick={() => onDownload?.(version)}
                        sx={{
                          textTransform: "none",
                          borderRadius: 1.5,
                          fontWeight: 600,
                          px: 1.25,
                        }}
                      >
                        {isDownloading ? "..." : "Descargar"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}