import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import LockClockIcon from "@mui/icons-material/LockClock";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import RateReviewIcon from "@mui/icons-material/RateReview";
import { getArticleDetail, getArticleVersions } from "../services/articleService";
import VerdictFeedback from "./VerdictFeedback";
import CorrectedVersionDropzone from "./CorrectedVersionDropzone";

function formatDateTime(dateString) {
  if (!dateString) return "No registrada";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleString("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CorrectedVersionDeliveryPanel({
  articleId: propArticleId,
  onBack,
  uploadSlot = null,
}) {
  const params = useParams();
  const navigate = useNavigate();
  const articleId = propArticleId || params.id;

  const [article, setArticle] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Contador de recargas: subir una corrección lo incrementa y el efecto
  // vuelve a consultar el artículo y sus versiones.
  const [recarga, setRecarga] = useState(0);

  // Recarga pedida desde un evento (al terminar de subir el PDF). Los estados
  // de "cargando" se cambian aquí y no dentro del efecto (regla
  // set-state-in-effect de React 19).
  const loadDeliveryData = useCallback(() => {
    setLoading(true);
    setError("");
    setRecarga((valor) => valor + 1);
  }, []);

  useEffect(() => {
    if (!articleId) return undefined;

    let activo = true;
    Promise.all([
      getArticleDetail(articleId),
      getArticleVersions(articleId).catch(() => []),
    ])
      .then(([detailData, versionsData]) => {
        if (!activo) return;
        setArticle(detailData);
        setVersions(Array.isArray(versionsData) ? versionsData : []);
      })
      .catch((err) => {
        if (!activo) return;
        setError(
          err.response?.data?.detail ||
            "No se pudo cargar la información del artículo para la entrega corregida."
        );
      })
      .finally(() => {
        if (activo) setLoading(false);
      });

    return () => {
      activo = false;
    };
  }, [articleId, recarga]);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    navigate("/mis-articulos");
  };

  const latestCorrection = useMemo(() => {
    return versions.find((v) => v.tipo === "CORRECCION") || null;
  }, [versions]);

  const evaluations = useMemo(() => {
    return Array.isArray(article?.retroalimentacion?.evaluaciones)
      ? article.retroalimentacion.evaluaciones
      : [];
  }, [article]);

  const canUploadCorrection = Boolean(article?.acciones?.puede_subir_correccion);
  const blockReason = article?.acciones?.motivo_sin_correccion || "";

  const thematicLine =
    typeof article?.linea_tematica === "object"
      ? article?.linea_tematica?.nombre
      : article?.linea_tematica || "Sin línea temática";

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      <Stack spacing={3}>
        {/* Navegación superior */}
        <Box>
          <Button
            variant="text"
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={handleBack}
            sx={{ textTransform: "none", mb: 1, ml: -1 }}
          >
            Volver a Mis Artículos
          </Button>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={1.5}
          >
            <Box>
              <Typography
                variant="overline"
                sx={{ color: "#2859d8", fontWeight: 700, letterSpacing: 1 }}
              >
                Fase de Corrección · HU-30
              </Typography>
              <Typography variant="h5" fontWeight={700} color="#0f172a">
                Entrega de Versión Corregida
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Revisa las observaciones de los 3 jurados e incorpora los ajustes antes de cargar tu manuscrito corregido.
              </Typography>
            </Box>

            {article && (
              <Chip
                icon={<AssignmentTurnedInIcon />}
                label={article.estado_nombre || article.estado}
                color={
                  article.estado === "APROBADO" ||
                  article.estado === "CON_AVAL_PRESENTACION"
                    ? "success"
                    : article.estado === "RECHAZADO"
                    ? "error"
                    : "default"
                }
                sx={{ fontWeight: 700 }}
              />
            )}
          </Stack>
        </Box>

        {loading ? (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent sx={{ py: 6, textAlign: "center" }}>
              <CircularProgress size={34} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                Cargando ficha del artículo y observaciones del jurado...
              </Typography>
            </CardContent>
          </Card>
        ) : error ? (
          <Alert severity="error" sx={{ borderRadius: 2 }}>
            {error}
          </Alert>
        ) : article ? (
          <>
            {/* Resumen del manuscrito */}
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: "1px solid #e2e8f0",
                bgcolor: "#ffffff",
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", md: "center" }}
                  spacing={2}
                >
                  <Box sx={{ flex: 1 }}>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color="text.secondary"
                    >
                      ARTÍCULO #{article.id} · {thematicLine.toUpperCase()}
                    </Typography>
                    <Typography
                      variant="h6"
                      fontWeight={700}
                      color="#0f172a"
                      sx={{ mt: 0.5 }}
                    >
                      {article.titulo}
                    </Typography>
                  </Box>

                  {article.pdf?.url && (
                    <Button
                      variant="outlined"
                      size="small"
                      color="primary"
                      startIcon={<PictureAsPdfIcon />}
                      endIcon={<OpenInNewIcon fontSize="small" />}
                      onClick={() =>
                        window.open(article.pdf.url, "_blank", "noopener,noreferrer")
                      }
                      sx={{ textTransform: "none", borderRadius: 2, flexShrink: 0 }}
                    >
                      Ver PDF actual (v{article.pdf.numero})
                    </Button>
                  )}
                </Stack>
              </CardContent>
            </Card>

            {/* Alerta de restricción de estado / plazo / avales */}
            {!canUploadCorrection && blockReason && (
              <Alert
                severity="warning"
                icon={<LockClockIcon />}
                sx={{ borderRadius: 2.5 }}
              >
                <Typography variant="subtitle2" fontWeight={700}>
                  Carga de versión corregida no disponible
                </Typography>
                <Typography variant="body2">{blockReason}</Typography>
              </Alert>
            )}

            {/* Layout principal: Observaciones de los 3 jurados + Panel de entrega */}
            <Grid container spacing={3} alignItems="flex-start">
              {/* Columna izquierda: Visualizador de observaciones de los 3 jurados */}
              <Grid size={{ xs: 12, lg: 7 }}>
                <Card
                  elevation={0}
                  sx={{
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                  }}
                >
                  <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                    <Stack spacing={2.5}>
                      <Stack direction="row" spacing={1.2} alignItems="center">
                        <RateReviewIcon color="primary" />
                        <Box>
                          <Typography variant="h6" fontWeight={700} color="#1d3150">
                            Observaciones de los Jurados ({evaluations.length}/3)
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Atiende cada recomendación antes de subir el PDF corregido.
                          </Typography>
                        </Box>
                      </Stack>

                      <Divider />

                      {article.retroalimentacion ? (
                        <VerdictFeedback
                          feedback={article.retroalimentacion}
                          title="Dictamen consolidado y comentarios por jurado"
                        />
                      ) : (
                        <Alert severity="info" sx={{ borderRadius: 2 }}>
                          Aún no hay observaciones disponibles de los 3 jurados para este manuscrito.
                        </Alert>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* Columna derecha: Estado de entrega + Zona de carga (HU-30.2b) */}
              <Grid size={{ xs: 12, lg: 5 }}>
                <Stack spacing={2.5}>
                  {/* Tarjeta con última versión corregida registrada (si existe) */}
                  {latestCorrection && (
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2.5,
                        borderRadius: 3,
                        borderColor: "#86efac",
                        bgcolor: "#f0fdf4",
                      }}
                    >
                      <Stack spacing={1.25}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <FactCheckIcon color="success" fontSize="small" />
                          <Typography
                            variant="subtitle2"
                            fontWeight={700}
                            color="#166534"
                          >
                            Última versión corregida registrada (v{latestCorrection.numero})
                          </Typography>
                        </Stack>

                        <Typography variant="body2" fontWeight={600} noWrap>
                          {latestCorrection.nombre_archivo}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Subida el {formatDateTime(latestCorrection.fecha_subida)} ·{" "}
                          {formatFileSize(latestCorrection.tamano_bytes)}
                        </Typography>

                        {latestCorrection.url && (
                          <Box sx={{ pt: 0.5 }}>
                            <Button
                              size="small"
                              variant="outlined"
                              color="success"
                              endIcon={<OpenInNewIcon fontSize="small" />}
                              onClick={() =>
                                window.open(
                                  latestCorrection.url,
                                  "_blank",
                                  "noopener,noreferrer"
                                )
                              }
                              sx={{ textTransform: "none", borderRadius: 2 }}
                            >
                              Descargar versión corregida
                            </Button>
                          </Box>
                        )}
                      </Stack>
                    </Paper>
                  )}

                  {/* Zona de carga Drag & Drop (HU-30.2b) */}
                  <Card
                    elevation={0}
                    sx={{
                      borderRadius: 3,
                      border: "1px solid #e2e8f0",
                      bgcolor: "#ffffff",
                    }}
                  >
                    <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                      {uploadSlot ? (
                        uploadSlot({
                          article,
                          canUpload: canUploadCorrection,
                          blockReason,
                          onUploaded: loadDeliveryData,
                        })
                      ) : (
                        <CorrectedVersionDropzone
                          article={article}
                          canUpload={canUploadCorrection}
                          blockReason={blockReason}
                          onUploaded={loadDeliveryData}
                        />
                      )}
                    </CardContent>
                  </Card>
                </Stack>
              </Grid>
            </Grid>
          </>
        ) : null}
      </Stack>
    </Container>
  );
}