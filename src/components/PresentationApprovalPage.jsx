
import { useCallback, useEffect, useState } from "react";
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
  FormControl,
  FormControlLabel,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import RefreshIcon from "@mui/icons-material/Refresh";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

import {
  getPresentationArticleDetail,
  getPresentationApproval,
  submitPresentationApproval,
} from "../services/presentationApprovalService";

import {
  presentationApprovalSchema,
} from "../validations/presentationApprovalSchema";

function formatDate(value) {
  if (!value) return "Fecha no disponible";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) return "Tamaño no disponible";

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getErrorMessage(error) {
  const data = error?.response?.data;

  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (typeof data === "string") {
    return data;
  }

  if (data && typeof data === "object") {
    const firstError = Object.values(data).flat()[0];

    if (typeof firstError === "string") {
      return firstError;
    }
  }

  if (error?.response?.status === 403) {
    return "No tienes autorización para consultar o registrar el aval de este artículo. Solo pueden hacerlo los jurados asignados originalmente.";
  }

  if (error?.response?.status === 404) {
    return "No se encontró el artículo solicitado.";
  }

  return "No fue posible completar la operación. Verifica la conexión con el servidor.";
}

export default function PresentationApprovalPage() {
  const { articleId } = useParams();
  const navigate = useNavigate();

  const [article, setArticle] = useState(null);
  const [approval, setApproval] = useState(null);

  const [decision, setDecision] = useState("");
  const [comments, setComments] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [validationErrors, setValidationErrors] = useState({});

  const loadData = useCallback(async () => {
    if (!articleId) {
      setError("No se recibió el identificador del artículo.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [articleData, approvalData] = await Promise.all([
        getPresentationArticleDetail(articleId),
        getPresentationApproval(articleId),
      ]);

      setArticle(articleData);
      setApproval(approvalData);

      // Si el jurado ya registró su aval, mostramos su decisión.
      if (approvalData?.mi_aval) {
        setDecision(approvalData.mi_aval.decision);
        setComments(approvalData.mi_aval.comentarios || "");
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setValidationErrors({});
    setError("");
    setSuccess("");

    const validation = presentationApprovalSchema.safeParse({
      decision,
      comentarios: comments,
    });

    if (!validation.success) {
      const errors = {};

      validation.error.issues.forEach((issue) => {
        const field = issue.path[0];

        if (field) {
          errors[field] = issue.message;
        }
      });

      setValidationErrors(errors);
      return;
    }

    if (approval?.mi_aval) {
      setError("Ya registraste tu aval para este artículo.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await submitPresentationApproval(
        articleId,
        validation.data
      );

      // El backend devuelve el aval registrado y el nuevo conteo.
      setApproval((previous) => ({
        ...previous,
        mi_aval: result.aval,
        conteo: result.conteo,
        articulo: result.articulo,
      }));

      setSuccess(
        "Tu decisión y comentarios fueron registrados correctamente."
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Stack alignItems="center" spacing={2}>
          <CircularProgress />
          <Typography color="text.secondary">
            Cargando artículo, PDF corregido y avales...
          </Typography>
        </Stack>
      </Container>
    );
  }

  const document = approval?.documentos;
  const pdf = document?.pdf;
  const feedback = article?.retroalimentacion;
  const evaluations = feedback?.evaluaciones || [];
  const count = approval?.conteo;

  const alreadySubmitted = Boolean(approval?.mi_aval);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 }, mb: 5 }}>
      <Stack spacing={3}>
        <Box>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate("/revisiones/asignadas")}
            sx={{ textTransform: "none", mb: 1 }}
          >
            Volver a mis revisiones
          </Button>

          <Typography
            variant="overline"
            sx={{ color: "#2859d8", fontWeight: 700 }}
          >
            HU-31 · Aval de presentación
          </Typography>

          <Typography variant="h4" fontWeight={700} color="#0f172a">
            Revisar versión corregida
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Verifica que el artículo haya atendido las observaciones de la
            evaluación anterior y registra tu decisión.
          </Typography>
        </Box>

        {error && (
          <Alert
            severity="error"
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success">
          </Alert>
        )}

        {article && (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={1}>
                <Typography variant="overline" color="text.secondary">
                  ARTÍCULO #{article.id}
                </Typography>

                <Typography variant="h5" fontWeight={700}>
                  {article.titulo}
                </Typography>

                <Stack direction="row" spacing={1} flexWrap="wrap">
                  <Chip
                    label={approval?.articulo?.estado_nombre || article.estado_nombre || article.estado}
                    color="success"
                    size="small"
                  />

                  {document && (
                    <Chip
                      label={`Versión corregida v${document.version}`}
                      color="primary"
                      variant="outlined"
                      size="small"
                    />
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* PDF corregido */}
        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  Documento corregido
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Revisa el documento más reciente entregado por el autor.
                </Typography>
              </Box>

              {!document || !pdf ? (
                <Alert severity="warning">
                  Todavía no hay una versión corregida disponible para revisar.
                </Alert>
              ) : (
                <>
                  <Paper
                    variant="outlined"
                    sx={{ p: 2, borderRadius: 2 }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      spacing={2}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <PictureAsPdfIcon color="error" fontSize="large" />

                        <Box>
                          <Typography fontWeight={700}>
                            {pdf.nombre}
                          </Typography>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            {formatFileSize(pdf.tamano_bytes)} · Subido el{" "}
                            {formatDate(document.fecha_subida)}
                          </Typography>
                        </Box>
                      </Stack>

                      <Stack direction="row" spacing={1}>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<RefreshIcon />}
                          onClick={loadData}
                          disabled={loading}
                          sx={{ textTransform: "none" }}
                        >
                          Renovar enlace
                        </Button>

                        <Button
                          variant="contained"
                          size="small"
                          component="a"
                          href={pdf.url || undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          disabled={!pdf.url}
                          endIcon={<OpenInNewIcon />}
                          sx={{ textTransform: "none" }}
                        >
                          Abrir PDF
                        </Button>
                      </Stack>
                    </Stack>
                  </Paper>

                  {pdf.url ? (
                    <Box
                      sx={{
                        width: "100%",
                        height: { xs: 450, md: 700 },
                        border: "1px solid #e2e8f0",
                        borderRadius: 2,
                        overflow: "hidden",
                      }}
                    >
                      <iframe
                        title="PDF corregido del artículo"
                        src={pdf.url}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                      />
                    </Box>
                  ) : (
                    <Alert severity="warning">
                      El servidor no pudo generar el enlace temporal del PDF.
                      Pulsa «Renovar enlace» para intentarlo nuevamente.
                    </Alert>
                  )}

                  {pdf.vence_en_segundos && (
                    <Typography variant="caption" color="text.secondary">
                      El enlace del documento tiene una vigencia de{" "}
                      {Math.floor(pdf.vence_en_segundos / 60)} minutos.
                    </Typography>
                  )}
                </>
              )}
            </Stack>
          </CardContent>
        </Card>

        {/* Observaciones anteriores */}
        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  Observaciones de la evaluación anterior
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Consulta los comentarios que se registraron durante la
                  evaluación inicial.
                </Typography>
              </Box>

              {!feedback || evaluations.length === 0 ? (
                <Alert severity="info">
                  No hay observaciones anteriores disponibles para mostrar.
                </Alert>
              ) : (
                evaluations.map((evaluation, index) => (
                  <Paper
                    key={`${evaluation.jurado || "jurado"}-${index}`}
                    variant="outlined"
                    sx={{ p: 2, borderRadius: 2 }}
                  >
                    <Stack spacing={1}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Typography fontWeight={700}>
                          {evaluation.jurado || `Jurado ${index + 1}`}
                        </Typography>

                        <Chip
                          size="small"
                          label={evaluation.decision_nombre || evaluation.decision}
                          color={
                            evaluation.decision === "ACEPTADO"
                              ? "success"
                              : "error"
                          }
                        />
                      </Stack>

                      <Typography variant="body2" color="text.secondary">
                        {formatDate(evaluation.fecha_entrega)}
                      </Typography>

                      <Divider />

                      <Typography sx={{ whiteSpace: "pre-wrap" }}>
                        {evaluation.comentarios || "Sin comentarios registrados."}
                      </Typography>

                      {Array.isArray(evaluation.calificaciones) &&
                        evaluation.calificaciones.length > 0 && (
                          <Box>
                            <Typography
                              variant="subtitle2"
                              sx={{ mt: 1, mb: 0.5 }}
                            >
                              Calificaciones
                            </Typography>

                            {evaluation.calificaciones.map((score, scoreIndex) => (
                              <Stack
                                key={`${score.criterio}-${scoreIndex}`}
                                direction="row"
                                justifyContent="space-between"
                              >
                                <Typography variant="body2">
                                  {score.criterio}
                                </Typography>

                                <Typography
                                  variant="body2"
                                  fontWeight={700}
                                >
                                  {score.puntaje} / {score.puntaje_maximo}
                                </Typography>
                              </Stack>
                            ))}
                          </Box>
                        )}
                    </Stack>
                  </Paper>
                ))
              )}
            </Stack>
          </CardContent>
        </Card>

        {/* Conteo de avales */}
        {count && (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Estado de los avales
              </Typography>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <Paper sx={{ p: 2, flex: 1, bgcolor: "#f0fdf4" }}>
                  <Typography variant="body2" color="text.secondary">
                    Otorgados
                  </Typography>
                  <Typography variant="h4" color="success.main" fontWeight={700}>
                    {count.otorgados}
                  </Typography>
                </Paper>

                <Paper sx={{ p: 2, flex: 1, bgcolor: "#fef2f2" }}>
                  <Typography variant="body2" color="text.secondary">
                    Denegados
                  </Typography>
                  <Typography variant="h4" color="error.main" fontWeight={700}>
                    {count.denegados}
                  </Typography>
                </Paper>

                <Paper sx={{ p: 2, flex: 1, bgcolor: "#f8fafc" }}>
                  <Typography variant="body2" color="text.secondary">
                    Mayoría requerida
                  </Typography>
                  <Typography variant="h4" fontWeight={700}>
                    {count.mayoria_requerida} de {count.jurados}
                  </Typography>
                </Paper>
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* Formulario del aval */}
        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack
              component="form"
              spacing={3}
              onSubmit={handleSubmit}
            >
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  Registrar decisión de aval
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Selecciona una decisión y justifica tu respuesta.
                </Typography>
              </Box>

              {alreadySubmitted ? (
                <Alert severity="success">
                  Ya registraste tu aval:{" "}
                  <strong>
                    {approval.mi_aval.decision === "OTORGADO"
                      ? "Otorgado"
                      : "Denegado"}
                  </strong>
                  . No puedes registrar otro aval para este artículo.
                  <br />
                  Fecha: {formatDate(approval.mi_aval.fecha)}
                  <br />
                  Comentarios: {approval.mi_aval.comentarios}
                </Alert>
              ) : (
                <>
                  <FormControl error={Boolean(validationErrors.decision)}>
                    <FormLabel sx={{ fontWeight: 700, color: "text.primary" }}>
                      ¿Cuál es tu decisión?
                    </FormLabel>

                    <RadioGroup
                      value={decision}
                      onChange={(event) => {
                        setDecision(event.target.value);
                        setValidationErrors((previous) => ({
                          ...previous,
                          decision: "",
                        }));
                      }}
                    >
                      <FormControlLabel
                        value="OTORGADO"
                        control={<Radio color="success" />}
                        label="Otorgar aval"
                      />

                      <FormControlLabel
                        value="DENEGADO"
                        control={<Radio color="error" />}
                        label="Denegar aval"
                      />
                    </RadioGroup>

                    {validationErrors.decision && (
                      <Typography color="error" variant="caption">
                        {validationErrors.decision}
                      </Typography>
                    )}
                  </FormControl>

                  <TextField
                    label="Comentarios y justificación"
                    placeholder="Explica por qué otorgas o deniegas el aval..."
                    value={comments}
                    onChange={(event) => {
                      setComments(event.target.value);
                      setValidationErrors((previous) => ({
                        ...previous,
                        comentarios: "",
                      }));
                    }}
                    multiline
                    minRows={4}
                    maxRows={10}
                    fullWidth
                    required
                    error={Boolean(validationErrors.comentarios)}
                    helperText={
                      validationErrors.comentarios ||
                      "Debes justificar tu decisión. Los comentarios son obligatorios."
                    }
                  />

                  <Alert severity="info">
                    Para habilitar el artículo para presentación se necesitan
                    2 de 3 avales otorgados. El resultado definitivo lo
                    determina el backend.
                  </Alert>

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={submitting || !pdf?.url}
                    sx={{
                      textTransform: "none",
                      fontWeight: 700,
                      py: 1.3,
                    }}
                  >
                    {submitting
                      ? "Registrando decisión..."
                      : "Confirmar y registrar aval"}
                  </Button>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
}
