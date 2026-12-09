import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import duration from "dayjs/plugin/duration";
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
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import SendIcon from "@mui/icons-material/Send";
import {
  getActiveCallConfig,
  uploadArticleCorrectedVersion,
} from "../services/articleService";
import { validateCorrectedPdfFile } from "../validations/articleSchema";

dayjs.extend(duration);

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function buildCountdownText(deadlineIso, nowMs) {
  if (!deadlineIso) return null;
  const deadline = dayjs(deadlineIso);
  if (!deadline.isValid()) return null;

  const diffMs = deadline.diff(dayjs(nowMs));
  if (diffMs <= 0) {
    return { expired: true, label: "Plazo de corrección vencido" };
  }

  const d = dayjs.duration(diffMs);
  const days = Math.floor(d.asDays());
  const hours = String(d.hours()).padStart(2, "0");
  const minutes = String(d.minutes()).padStart(2, "0");
  const seconds = String(d.seconds()).padStart(2, "0");

  const prefix = days > 0 ? `${days}d ` : "";
  return {
    expired: false,
    label: `${prefix}${hours}h ${minutes}m ${seconds}s restantes`,
    formattedDate: deadline.format("DD/MM/YYYY · HH:mm"),
  };
}

export default function CorrectedVersionDropzone({
  article,
  canUpload,
  blockReason,
  onUploaded,
}) {
  const fileInputRef = useRef(null);
  const [deadline, setDeadline] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    let active = true;
    getActiveCallConfig().then((config) => {
      if (!active || !config) return;
      setDeadline(config.limite_correccion || null);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!deadline) return undefined;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  const countdown = useMemo(
    () => buildCountdownText(deadline, nowMs),
    [deadline, nowMs]
  );

  const isDeadlineExpired = Boolean(countdown?.expired);
  const isDisabled = !canUpload || isDeadlineExpired || uploading;

  const handleFileSelection = (file) => {
    setSuccessMessage("");
    setSubmitError("");
    if (!file) return;

    const errorMsg = validateCorrectedPdfFile(file);
    if (errorMsg) {
      setSelectedFile(null);
      setValidationError(errorMsg);
      return;
    }

    setValidationError("");
    setSelectedFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (isDisabled) return;

    const droppedFile = event.dataTransfer?.files?.[0];
    handleFileSelection(droppedFile);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDisabled && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleUploadSubmit = async () => {
    if (!article?.id || isDisabled) return;

    const errorMsg = validateCorrectedPdfFile(selectedFile);
    if (errorMsg) {
      setValidationError(errorMsg);
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setSubmitError("");
    setSuccessMessage("");

    try {
      const response = await uploadArticleCorrectedVersion(
        article.id,
        selectedFile,
        setUploadProgress
      );
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSuccessMessage(
        `Versión corregida v${response.numero} (${response.nombre_archivo}) subida correctamente.`
      );
      await onUploaded?.(response);
    } catch (err) {
      const apiData = err.response?.data;
      const detail =
        apiData?.detail ||
        apiData?.archivo?.[0] ||
        "No se pudo cargar la versión corregida del artículo.";
      setSubmitError(detail);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="subtitle1" fontWeight={700} color="#1d3150">
          Cargar PDF Corregido
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Formato PDF obligatorio · Tamaño máximo 10 MB
        </Typography>
      </Box>

      {/* Contador regresivo de plazo (Day.js) */}
      {countdown && (
        <Paper
          variant="outlined"
          sx={{
            p: 1.5,
            borderRadius: 2,
            bgcolor: countdown.expired ? "#fef2f2" : "#eff6ff",
            borderColor: countdown.expired ? "#fecaca" : "#bfdbfe",
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="flex-start">
            <AccessTimeIcon
              fontSize="small"
              color={countdown.expired ? "error" : "primary"}
              sx={{ mt: 0.25 }}
            />
            <Stack spacing={0.25} sx={{ flex: 1 }}>
              <Typography
                variant="body2"
                fontWeight={700}
                color={countdown.expired ? "error.main" : "#1e3a8a"}
              >
                {countdown.label}
              </Typography>
              {countdown.formattedDate && (
                <Typography variant="caption" color="text.secondary">
                  Fecha límite: {countdown.formattedDate}
                </Typography>
              )}
            </Stack>
          </Stack>
        </Paper>
      )}

      {!canUpload && blockReason && (
        <Alert severity="warning" sx={{ borderRadius: 2 }}>
          {blockReason}
        </Alert>
      )}

      {validationError && (
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {validationError}
        </Alert>
      )}

      {submitError && (
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {submitError}
        </Alert>
      )}

      {successMessage && (
        <Alert severity="success" sx={{ borderRadius: 2 }}>
          {successMessage}
        </Alert>
      )}

      {/* Zona Drag & Drop */}
      <Box
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label="Zona de carga para arrastrar o seleccionar el PDF corregido"
        onClick={() => !isDisabled && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (!isDisabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        sx={{
          p: 3,
          borderRadius: 2.5,
          border: "2px dashed",
          borderColor: isDisabled
            ? "#cbd5e1"
            : isDragging
            ? "#2859d8"
            : validationError
            ? "#ef4444"
            : "#94a3b8",
          bgcolor: isDisabled
            ? "#f8fafc"
            : isDragging
            ? "#eff6ff"
            : "#f8fafc",
          textAlign: "center",
          cursor: isDisabled ? "not-allowed" : "pointer",
          opacity: isDisabled ? 0.65 : 1,
          transition: "all 0.18s ease",
          "&:hover": isDisabled
            ? {}
            : {
                borderColor: "#2859d8",
                bgcolor: "#f1f5f9",
              },
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          disabled={isDisabled}
          style={{ display: "none" }}
          onChange={(e) => handleFileSelection(e.target.files?.[0])}
        />

        <CloudUploadIcon
          sx={{
            fontSize: 40,
            color: isDragging ? "#2859d8" : "#64748b",
            mb: 1,
          }}
        />
        <Typography variant="body2" fontWeight={700} color="#0f172a">
          Arrastra y suelta aquí tu PDF corregido
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
          o haz clic para examinar en tu equipo (solo .pdf, máx. 10 MB)
        </Typography>
      </Box>

      {/* Vista previa del archivo seleccionado */}
      {selectedFile && (
        <Paper
          variant="outlined"
          sx={{
            p: 1.5,
            borderRadius: 2,
            bgcolor: "#f8fafc",
            borderColor: "#cbd5e1",
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <PictureAsPdfIcon color="error" />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap>
                {selectedFile.name}
              </Typography>
              <Chip
                label={formatFileSize(selectedFile.size)}
                size="small"
                variant="outlined"
                sx={{ mt: 0.5, height: 20, fontSize: 11 }}
              />
            </Box>
            <Button
              size="small"
              color="inherit"
              disabled={uploading}
              onClick={() => {
                setSelectedFile(null);
                setValidationError("");
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              sx={{ minWidth: 32, p: 0.5 }}
              aria-label="Quitar archivo seleccionado"
            >
              <CloseIcon fontSize="small" />
            </Button>
          </Stack>
        </Paper>
      )}

      {uploading && (
        <Box>
          <LinearProgress
            variant="determinate"
            value={uploadProgress}
            sx={{ borderRadius: 1, height: 6 }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
            Subiendo versión corregida... {uploadProgress}%
          </Typography>
        </Box>
      )}

      <Button
        variant="contained"
        color="success"
        size="large"
        fullWidth
        startIcon={<SendIcon />}
        disabled={isDisabled || !selectedFile}
        onClick={handleUploadSubmit}
        sx={{ textTransform: "none", borderRadius: 2, fontWeight: 700 }}
      >
        {uploading ? "Enviando versión corregida..." : "Entregar versión corregida"}
      </Button>
    </Stack>
  );
}