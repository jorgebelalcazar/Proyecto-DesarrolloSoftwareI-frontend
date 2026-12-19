import { useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PdfDropzoneField({
  file,
  error = "",
  uploadProgress = null,
  onFileSelect,
  onFileRemove,
  disabled = false,
  helperText = "Solo PDF · Máximo 10 MB",
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleOpenPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInputChange = (event) => {
    const selected = event.target.files?.[0];
    if (selected) {
      onFileSelect?.(selected);
    }
    event.target.value = "";
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const droppedFile = event.dataTransfer.files?.[0];
    if (droppedFile) {
      onFileSelect?.(droppedFile);
    }
  };

  const isUploading = typeof uploadProgress === "number";

  return (
    <Box>
      <Typography
        variant="caption"
        sx={{
          display: "block",
          fontFamily: FONT_FAMILY,
          fontWeight: 600,
          color: "#1e293b",
          mb: 1,
          fontSize: "0.82rem",
        }}
      >
        Archivo del artículo *
      </Typography>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={handleInputChange}
        disabled={disabled}
      />

      {!file ? (
        <Paper
          variant="outlined"
          onClick={handleOpenPicker}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          sx={{
            p: { xs: 3, sm: 3.5 },
            textAlign: "center",
            borderRadius: 2.5,
            borderStyle: "dashed",
            borderWidth: 1.5,
            borderColor: error
              ? "#dc2626"
              : isDragging
              ? "#245CD6"
              : disabled
              ? "#cbd5e1"
              : "#93c5fd",
            bgcolor: disabled
              ? "#f8fafc"
              : isDragging
              ? "#dbeafe"
              : "#eff6ff",
            cursor: disabled ? "not-allowed" : "pointer",
            transition: "all 0.2s ease",
            "&:hover": {
              borderColor: disabled
                ? "#cbd5e1"
                : error
                ? "#dc2626"
                : "#245CD6",
              bgcolor: disabled ? "#f8fafc" : "#e0edff",
            },
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.25,
              width: "100%",
              textAlign: "center",
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                mx: "auto",
                borderRadius: 2,
                bgcolor: "#ffffff",
                border: "1px solid #e2e8f0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: error ? "#dc2626" : disabled ? "#64748b" : "#245CD6",
              }}
            >
              <CloudUploadOutlinedIcon fontSize="small" />
            </Box>

            <Box sx={{ textAlign: "center", width: "100%" }}>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: FONT_FAMILY,
                  fontWeight: 700,
                  color: disabled ? "#475569" : "#245CD6",
                  fontSize: "0.92rem",
                  textAlign: "center",
                }}
              >
                Arrastra y suelta tu PDF aquí
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontFamily: FONT_FAMILY,
                  color: "#64748b",
                  display: "block",
                  mt: 0.25,
                  textAlign: "center",
                }}
              >
                o selecciona un archivo desde tu dispositivo
              </Typography>
            </Box>

            <Button
              type="button"
              variant="outlined"
              disabled={disabled}
              sx={{
                mt: 0.5,
                mx: "auto",
                width: "fit-content",
                minWidth: 160,
                fontFamily: FONT_FAMILY,
                textTransform: "none",
                fontWeight: 600,
                fontSize: "0.84rem",
                borderRadius: 2,
                height: 40,
                px: 2.5,
                bgcolor: "#ffffff",
                borderColor: "#cbd5e1",
                color: "#0f172a",
                "&:hover": {
                  bgcolor: "#f8fafc",
                  borderColor: "#94a3b8",
                },
                "&.Mui-disabled": {
                  bgcolor: "#f1f5f9",
                  borderColor: "#e2e8f0",
                  color: "#94a3b8",
                },
              }}
            >
              Seleccionar PDF
            </Button>

            <Typography
              variant="caption"
              sx={{
                fontFamily: FONT_FAMILY,
                color: "#64748b",
                fontSize: "0.75rem",
                textAlign: "center",
              }}
            >
              {helperText}
            </Typography>
          </Box>
        </Paper>
      ) : (
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            borderRadius: 2.5,
            borderColor: error ? "#fca5a5" : "#e2e8f0",
            bgcolor: error ? "#fef2f2" : "#ffffff",
          }}
        >
          <Stack spacing={1.5}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1.5}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                sx={{ minWidth: 0 }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    bgcolor: error ? "#fee2e2" : "#eff6ff",
                    color: error ? "#dc2626" : "#245CD6",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <PictureAsPdfOutlinedIcon fontSize="small" />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="body2"
                    noWrap
                    title={file.name}
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    {file.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                  >
                    {formatFileSize(file.size)} · PDF válido y listo para envío
                  </Typography>
                </Box>
              </Stack>

              <IconButton
                aria-label="Eliminar archivo PDF"
                size="small"
                disabled={disabled}
                onClick={() => onFileRemove?.()}
                sx={{ color: "#64748b", "&:hover": { color: "#dc2626" } }}
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Stack>

            {isUploading && (
              <Box>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  sx={{ mb: 0.5 }}
                >
                  <Typography
                    variant="caption"
                    sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#245CD6" }}
                  >
                    Subiendo manuscrito...
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#245CD6" }}
                  >
                    {uploadProgress}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={uploadProgress}
                  sx={{
                    height: 6,
                    borderRadius: 4,
                    bgcolor: "#e2e8f0",
                    "& .MuiLinearProgress-bar": { bgcolor: "#245CD6" },
                  }}
                />
              </Box>
            )}
          </Stack>
        </Paper>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 1, fontFamily: FONT_FAMILY, borderRadius: 2 }}>
          {error}
        </Alert>
      )}
    </Box>
  );
}