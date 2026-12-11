import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller, useWatch } from "react-hook-form";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import SendIcon from "@mui/icons-material/Send";
import { finalPublicationSchema } from "../validations/finalPublicationSchema";
import { uploadArticleFinalDocuments } from "../services/articleService";

const EMPTY_VALUES = { pdf_final: null, pdf_copyright: null };

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function uploadErrorMessage(error) {
  const status = error.response?.status;
  const data = error.response?.data;
  if (status === 400) {
    const fieldError = data?.pdf_final?.[0] || data?.pdf_copyright?.[0];
    return fieldError || data?.detail || "El servidor rechazó los documentos. Verifica los archivos y vuelve a intentar.";
  }
  if (status === 401) return "Tu sesión venció. Inicia sesión nuevamente para cargar los documentos.";
  if (status === 403) return data?.detail || "No tienes permiso para cargar documentos en este artículo.";
  if (status === 404) return "No se encontró el artículo asociado a esta carga.";
  if (status === 503) return "El almacenamiento de documentos no está disponible. Intenta nuevamente más tarde.";
  if (status >= 500) return "El servidor no pudo completar la carga. Intenta nuevamente más tarde.";
  if (!error.response) return "No fue posible conectar con el servidor. Verifica tu conexión e intenta de nuevo.";
  return "Ocurrió un error inesperado al cargar los documentos.";
}

export default function FinalPublicationDocumentsForm({ article, onUploaded }) {
  const finalInput = useRef(null);
  const copyrightInput = useRef(null);
  const [progress, setProgress] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState("");
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isValid },
  } = useForm({
    resolver: zodResolver(finalPublicationSchema),
    defaultValues: EMPTY_VALUES,
    mode: "onChange",
  });

  const values = useWatch({ control });
  const canSubmit = article?.acciones?.puede_subir_version_final === true;
  const disabled = !canSubmit || isSubmitting || !isValid || !values.pdf_final || !values.pdf_copyright;

  const submit = async (documents) => {
    if (disabled || !article?.id) return;
    setSubmitError("");
    setSuccess("");
    setProgress(null);
    try {
      const response = await uploadArticleFinalDocuments(article.id, documents, setProgress);
      setSuccess(`Documentos enviados correctamente. Se registró la versión final v${response.numero}.`);
      reset(EMPTY_VALUES);
      if (finalInput.current) finalInput.current.value = "";
      if (copyrightInput.current) copyrightInput.current.value = "";
      await onUploaded?.(response);
    } catch (error) {
      setSubmitError(uploadErrorMessage(error));
    } finally {
      setProgress(null);
    }
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    void handleSubmit(submit)(event);
  };

  const documentField = (name, label, description, inputRef) => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const file = field.value;
        return (
          <Stack spacing={1}>
            <Typography variant="subtitle2" fontWeight={700}>{label}</Typography>
            <Paper
              variant="outlined"
              component="button"
              type="button"
              disabled={!canSubmit || isSubmitting}
              onClick={() => inputRef.current?.click()}
              sx={{
                p: 2,
                width: "100%",
                textAlign: "left",
                borderStyle: "dashed",
                borderColor: fieldState.error ? "error.main" : "divider",
                bgcolor: "#f8fafc",
                cursor: canSubmit && !isSubmitting ? "pointer" : "not-allowed",
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <CloudUploadIcon color="primary" />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600}>
                    {file ? "Cambiar documento" : "Seleccionar PDF"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">{description}</Typography>
                </Box>
              </Stack>
            </Paper>
            <input
              ref={inputRef}
              hidden
              type="file"
              accept=".pdf,application/pdf"
              disabled={!canSubmit || isSubmitting}
              aria-label={label}
              onChange={(event) => {
                field.onChange(event.target.files?.[0] || null);
                setSubmitError("");
                setSuccess("");
              }}
            />
            {file && (
              <Paper variant="outlined" sx={{ p: 1.25 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <PictureAsPdfIcon color="error" />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" noWrap>{file.name}</Typography>
                    <Chip size="small" label={formatFileSize(file.size)} />
                  </Box>
                  <Button size="small" disabled={isSubmitting} onClick={() => {
                    field.onChange(null);
                    if (inputRef.current) inputRef.current.value = "";
                  }}>Quitar</Button>
                </Stack>
              </Paper>
            )}
            {fieldState.error && <Typography role="alert" variant="caption" color="error">{fieldState.error.message}</Typography>}
          </Stack>
        );
      }}
    />
  );

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2.5 }}>
      <Stack component="form" onSubmit={handleFormSubmit} spacing={2.25}>
        <Box>
          <Typography variant="h6" fontWeight={700} color="#1d3150">Carga de documentos de publicación</Typography>
          <Typography variant="body2" color="text.secondary">Adjunta el PDF final y el formato de cesión de copyright. Cada documento debe ser PDF y pesar hasta 10 MB.</Typography>
        </Box>
        {!canSubmit && article?.acciones?.motivo_sin_version_final && (
          <Alert severity="info">{article.acciones.motivo_sin_version_final}</Alert>
        )}
        {submitError && <Alert severity="error">{submitError}</Alert>}
        {success && <Alert severity="success">{success}</Alert>}
        <Stack spacing={2}>
          {documentField("pdf_final", "PDF Final de Publicación", "PDF, máximo 10 MB", finalInput)}
          {documentField("pdf_copyright", "PDF Cesión de Copyright", "PDF, máximo 10 MB", copyrightInput)}
        </Stack>
        {isSubmitting && (
          <Box>
            <LinearProgress variant={progress === null ? "indeterminate" : "determinate"} value={progress ?? undefined} />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
              Cargando documentos{progress !== null ? `… ${progress}%` : "…"}
            </Typography>
          </Box>
        )}
        <Button
          type="submit"
          variant="contained"
          startIcon={<SendIcon />}
          disabled={disabled}
          sx={{ alignSelf: { xs: "stretch", sm: "flex-end" }, textTransform: "none" }}
        >
          {isSubmitting ? "Enviando documentos…" : "Enviar documentos"}
        </Button>
      </Stack>
    </Paper>
  );
}
