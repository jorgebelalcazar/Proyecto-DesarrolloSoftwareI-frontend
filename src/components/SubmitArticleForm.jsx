import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import LockClockIcon from "@mui/icons-material/LockClock";
import SaveIcon from "@mui/icons-material/Save";
import SendIcon from "@mui/icons-material/Send";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import PdfDropzoneField from "./PdfDropzoneField";
import {
  articleSchema,
  coautorSchema,
  countWords,
  MAX_ABSTRACT_WORDS,
  validatePdfFile,
} from "../validations/articleSchema";
import {
  coautoresDelArticulo,
  coautoresParaEnviar,
  errorDeCoautores,
} from "../utils/coautores";
import {
  createArticleProposal,
  getActiveCallConfig,
  getArticleById,
  getThematicLines,
  updateArticleMetadata,
} from "../services/articleService";
import { useModificationWindow } from "../hooks/useModificationWindow";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const COAUTOR_VACIO = { nombre_completo: "", correo: "", afiliacion: "" };

const LINEAS_TEMATICAS_OFICIALES = [
  { id: 1, nombre: "Sistemas Inteligentes" },
  { id: 2, nombre: "Tecnologías en Informática" },
  { id: 3, nombre: "Educación en Informática" },
  { id: 4, nombre: "Sistemas de Software" },
  { id: 5, nombre: "Software en la práctica" },
];

const labelSx = {
  display: "block",
  fontFamily: FONT_FAMILY,
  fontWeight: 600,
  color: "#1e293b",
  mb: 0.65,
  fontSize: "0.82rem",
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    fontFamily: FONT_FAMILY,
    borderRadius: 2,
    bgcolor: "#ffffff",
    "& fieldset": { borderColor: "#cbd5e1" },
    "&:hover fieldset": { borderColor: "#94a3b8" },
    "&.Mui-focused fieldset": { borderColor: "#245CD6" },
    "&.Mui-disabled": {
      bgcolor: "#f8fafc",
      "& fieldset": { borderColor: "#e2e8f0" },
    },
  },
  "& input, & textarea, & .MuiSelect-select": {
    fontFamily: FONT_FAMILY,
    fontSize: "0.88rem",
  },
  "& .MuiFormHelperText-root": {
    fontFamily: FONT_FAMILY,
    mx: 0.5,
  },
};

const primaryBtnSx = {
  fontFamily: FONT_FAMILY,
  textTransform: "none",
  fontWeight: 600,
  fontSize: "0.85rem",
  borderRadius: 2,
  bgcolor: "#245CD6",
  boxShadow: "none",
  whiteSpace: "nowrap",
  height: 40,
  px: 2.5,
  "&:hover": { bgcolor: "#1d4ed8", boxShadow: "none" },
  "&.Mui-disabled": {
    bgcolor: "#e2e8f0",
    color: "#64748b",
  },
};

const secondaryBtnSx = {
  fontFamily: FONT_FAMILY,
  textTransform: "none",
  fontWeight: 600,
  fontSize: "0.85rem",
  borderRadius: 2,
  borderColor: "#cbd5e1",
  color: "#334155",
  whiteSpace: "nowrap",
  height: 40,
  px: 2.5,
  "&:hover": { borderColor: "#94a3b8", bgcolor: "#f8fafc" },
};

function StepBadge({ number }) {
  return (
    <Box
      sx={{
        width: 28,
        height: 28,
        borderRadius: 1.5,
        bgcolor: "#eff6ff",
        color: "#245CD6",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: FONT_FAMILY,
        fontWeight: 700,
        fontSize: "0.82rem",
        flexShrink: 0,
      }}
    >
      {number}
    </Box>
  );
}

function normalizeKeywords(rawKeywords) {
  if (Array.isArray(rawKeywords)) {
    return rawKeywords
      .map((item) => (typeof item === "string" ? item : item?.nombre || ""))
      .filter(Boolean);
  }
  if (typeof rawKeywords === "string" && rawKeywords.trim()) {
    return rawKeywords
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeThematicLineId(rawLine) {
  if (rawLine && typeof rawLine === "object") {
    return rawLine.id ?? "";
  }
  return rawLine ?? "";
}

const MENSAJE_ARTICULO_BLOQUEADO =
  "Este artículo está deshabilitado o fuera de la fecha límite de modificación.";

/** Valores del formulario a partir de los datos del artículo (HU-20.3). */
function valoresDelArticulo(articleData) {
  return {
    titulo: articleData.titulo || "",
    linea_tematica: normalizeThematicLineId(articleData.linea_tematica),
    resumen: articleData.resumen || "",
    palabras_clave: normalizeKeywords(articleData.palabras_clave),
    coautores: coautoresDelArticulo(articleData.coautores),
  };
}

/** Motivo por el que el artículo no se puede editar, o "" si se puede. */
function motivoDeBloqueo(articleData) {
  if (!articleData) return "";
  const statusUpper = String(articleData.estado || "").toUpperCase();
  return statusUpper === "DESHABILITADO" || articleData.puede_editar === false
    ? MENSAJE_ARTICULO_BLOQUEADO
    : "";
}

export default function SubmitArticleForm({
  onCancel,
  onSuccess,
  initialArticle = null,
  callConfig: externalCallConfig = null,
}) {
  const { id: routeArticleId } = useParams();
  const [loadedArticle, setLoadedArticle] = useState(initialArticle);
  const activeArticle = initialArticle || loadedArticle;
  const targetArticleId = activeArticle?.id ?? routeArticleId ?? null;
  const isEditMode = Boolean(targetArticleId);

  const [thematicLines, setThematicLines] = useState(
    LINEAS_TEMATICAS_OFICIALES
  );
  // Configuración de la convocatoria: la que envía el padre o la del back-end.
  const [callConfigDelBack, setCallConfigDelBack] = useState(null);
  const callConfig = externalCallConfig || callConfigDelBack;
  const [keywordInput, setKeywordInput] = useState("");
  // Coautor que se está escribiendo (HU-15): los tres datos son obligatorios.
  const [nuevoCoautor, setNuevoCoautor] = useState(COAUTOR_VACIO);
  const [erroresCoautor, setErroresCoautor] = useState({});
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [pdfError, setPdfError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(null);
  const [loadingArticle, setLoadingArticle] = useState(
    Boolean(targetArticleId && !initialArticle)
  );
  // Bloqueo que informa el back-end (al cargar o al guardar). El del
  // artículo recibido por props se calcula directamente.
  const [bloqueoDelBack, setBloqueoDelBack] = useState("");
  const editionBlockedReason = bloqueoDelBack || motivoDeBloqueo(initialArticle);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const { isLocked, reason } = useModificationWindow(
    activeArticle,
    callConfig
  );

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm({
    resolver: zodResolver(articleSchema),
    mode: "onChange",
    defaultValues: {
      titulo: "",
      linea_tematica: "",
      resumen: "",
      palabras_clave: [],
      coautores: [],
    },
  });

  // useWatch en vez de watch(): React 19 (React Compiler) puede optimizar
  // el componente, y solo se vuelve a renderizar cuando cambia ese campo.
  const resumenValue = useWatch({ control, name: "resumen" }) || "";
  const palabrasClave = useWatch({ control, name: "palabras_clave" }) || [];
  const coautores = useWatch({ control, name: "coautores" }) || [];
  const wordCount = countWords(resumenValue);
  const isOverWordLimit = wordCount > MAX_ABSTRACT_WORDS;

  const inputsDisabled =
    isLocked || isSubmitting || Boolean(editionBlockedReason);

  const isReadyToSubmit =
    !inputsDisabled && isValid && (isEditMode || Boolean(selectedPdf));

  // Cargar catálogo de líneas temáticas y configuración vigente
  useEffect(() => {
    let active = true;

    getThematicLines()
      .then((lines) => {
        if (active && Array.isArray(lines) && lines.length > 0) {
          setThematicLines(lines);
        }
      })
      .catch(() => {
        // Mantiene el catálogo oficial local como respaldo
      });

    if (!externalCallConfig) {
      getActiveCallConfig().then((cfg) => {
        if (active && cfg) setCallConfigDelBack(cfg);
      });
    }

    return () => {
      active = false;
    };
  }, [externalCallConfig]);

  // Al cambiar el artículo a editar se reinician "cargando" y el error
  // DURANTE el render, comparando con el anterior (patrón de React 19, sin
  // setState dentro del efecto).
  const articuloAPedir = isEditMode && !initialArticle ? targetArticleId : null;
  const [articuloAnterior, setArticuloAnterior] = useState(articuloAPedir);
  if (articuloAPedir !== articuloAnterior) {
    setArticuloAnterior(articuloAPedir);
    setLoadingArticle(Boolean(articuloAPedir));
    if (articuloAPedir) setServerError("");
  }

  // Precargar metadatos cuando está en modo edición (HU-20.3)
  useEffect(() => {
    if (!isEditMode) return;

    // El padre ya envió el artículo: solo se llena el formulario.
    if (initialArticle) {
      reset(valoresDelArticulo(initialArticle), { keepDefaultValues: false });
      return;
    }

    let active = true;

    getArticleById(targetArticleId)
      .then((data) => {
        if (!active) return;
        setLoadedArticle(data);
        reset(valoresDelArticulo(data), { keepDefaultValues: false });
        const motivo = motivoDeBloqueo(data);
        if (motivo) setBloqueoDelBack(motivo);
      })
      .catch((err) => {
        if (!active) return;
        const status = err.response?.status;
        const detail =
          err.response?.data?.detail ||
          "No se pudieron cargar los datos del artículo para edición.";

        if (status === 400 || status === 403) {
          setBloqueoDelBack(detail);
        } else {
          setServerError(detail);
        }
      })
      .finally(() => {
        if (active) setLoadingArticle(false);
      });

    return () => {
      active = false;
    };
  }, [initialArticle, isEditMode, reset, targetArticleId]);

  const handleAddKeyword = (rawValue) => {
    if (inputsDisabled) return;
    const clean = rawValue.replace(/,/g, "").trim();
    if (!clean) return;

    const exists = palabrasClave.some(
      (item) => item.toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      setValue("palabras_clave", [...palabrasClave, clean], {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    setKeywordInput("");
  };

  const handleKeywordKeyDown = (event) => {
    if (inputsDisabled) return;
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      handleAddKeyword(keywordInput);
    }
  };

  const handleDeleteKeyword = (keywordToDelete) => {
    if (inputsDisabled) return;
    setValue(
      "palabras_clave",
      palabrasClave.filter((item) => item !== keywordToDelete),
      { shouldValidate: true, shouldDirty: true }
    );
  };

  const cambiarNuevoCoautor = (campo) => (event) => {
    setNuevoCoautor((actual) => ({ ...actual, [campo]: event.target.value }));
    setErroresCoautor((actuales) => ({ ...actuales, [campo]: undefined }));
  };

  // Agrega el coautor a la lista si sus tres datos son válidos y su correo no
  // está repetido. El orden de la lista es el orden de firma (HU-15).
  const handleAddCoauthor = () => {
    if (inputsDisabled) return;
    const resultado = coautorSchema.safeParse(nuevoCoautor);
    if (!resultado.success) {
      const errores = {};
      resultado.error.issues.forEach((issue) => {
        const campo = issue.path[0];
        if (!errores[campo]) errores[campo] = issue.message;
      });
      setErroresCoautor(errores);
      return;
    }

    const coautor = resultado.data;
    if (coautores.some((item) => item.correo === coautor.correo)) {
      setErroresCoautor({ correo: "Ese correo ya está en la lista de coautores." });
      return;
    }

    setValue("coautores", [...coautores, coautor], {
      shouldValidate: true,
      shouldDirty: true,
    });
    setNuevoCoautor(COAUTOR_VACIO);
    setErroresCoautor({});
  };

  const handleDeleteCoauthor = (correo) => {
    if (inputsDisabled) return;
    setValue(
      "coautores",
      coautores.filter((item) => item.correo !== correo),
      { shouldValidate: true, shouldDirty: true }
    );
  };

  const handlePdfSelect = (file) => {
    if (inputsDisabled) return;
    const validationError = validatePdfFile(file);
    if (validationError) {
      setPdfError(validationError);
      setSelectedPdf(null);
      return;
    }
    setPdfError("");
    setSelectedPdf(file);
  };

  const handlePdfRemove = () => {
    if (inputsDisabled) return;
    setSelectedPdf(null);
    setPdfError("");
    setUploadProgress(null);
  };

  const onSubmit = async (formData) => {
    if (isLocked || Boolean(editionBlockedReason)) return;

    setServerError("");
    setSuccessMessage("");

    const payload = {
      titulo: formData.titulo.trim(),
      resumen: formData.resumen.trim(),
      linea_tematica: Number(formData.linea_tematica),
      palabras_clave: Array.isArray(formData.palabras_clave)
        ? formData.palabras_clave.join(", ")
        : formData.palabras_clave,
      coautores: coautoresParaEnviar(formData.coautores),
    };

    // Flujo 1: Modo Edición de metadatos (HU-20.3)
    if (isEditMode) {
      try {
        const updated = await updateArticleMetadata(targetArticleId, payload);
        setSuccessMessage(
          "Los datos del artículo se actualizaron correctamente."
        );
        onSuccess?.(updated);
      } catch (err) {
        const status = err.response?.status;
        const apiDetail =
          err.response?.data?.detail ||
          err.response?.data?.titulo?.[0] ||
          err.response?.data?.resumen?.[0] ||
          err.response?.data?.linea_tematica?.[0] ||
          err.response?.data?.palabras_clave?.[0] ||
          errorDeCoautores(err.response?.data?.coautores) ||
          "No se pudieron guardar los cambios del artículo.";

        if (status === 400 || status === 403) {
          setBloqueoDelBack(apiDetail);
        } else {
          setServerError(apiDetail);
        }
      }
      return;
    }

    // Flujo 2: Modo Postulación Inicial + PDF (HU-14 / HU-16)
    const validationError = validatePdfFile(selectedPdf);
    if (validationError) {
      setPdfError(validationError);
      return;
    }

    try {
      setUploadProgress(0);
      const created = await createArticleProposal(payload, selectedPdf, (percent) => {
        setUploadProgress(percent);
      });

      setSuccessMessage(
        "¡Artículo postulado y manuscrito PDF cargado exitosamente!"
      );
      reset();
      setKeywordInput("");
      setNuevoCoautor(COAUTOR_VACIO);
      setErroresCoautor({});
      setSelectedPdf(null);
      setPdfError("");
      setUploadProgress(null);
      onSuccess?.(created);
    } catch (err) {
      setUploadProgress(null);
      const apiDetail =
        err.response?.data?.detail ||
        err.response?.data?.archivo?.[0] ||
        errorDeCoautores(err.response?.data?.coautores) ||
        err.response?.data?.titulo?.[0] ||
        err.response?.data?.resumen?.[0] ||
        err.response?.data?.linea_tematica?.[0] ||
        "No se pudo completar el registro de la propuesta o la carga del PDF.";
      setServerError(apiDetail);
    }
  };

  return (
    <Box sx={{ bgcolor: "#f8fafc", minHeight: "calc(100dvh - 68px)", py: 4 }}>
      <Container maxWidth="xl">
        <Stack spacing={3}>
          {/* Breadcrumb superior + badge de conferencia */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={1}
          >
            <Stack
              direction="row"
              spacing={0.5}
              alignItems="center"
              sx={{ color: "#64748b" }}
            >
              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 500 }}>
                Mi espacio
              </Typography>
              <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 500 }}>
                Panel de autor
              </Typography>
              <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
              <Typography
                variant="caption"
                sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
              >
                {isEditMode ? "Editar artículo" : "Nueva postulación"}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={0.75} alignItems="center">
              <SchoolOutlinedIcon sx={{ fontSize: 16, color: "#245CD6" }} />
              <Typography
                variant="caption"
                sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#245CD6" }}
              >
                Conferencia NEXO 2026
              </Typography>
            </Stack>
          </Stack>

          {/* Encabezado principal */}
          <Box>
            {onCancel && (
              <Button
                variant="text"
                size="small"
                startIcon={<ArrowBackIcon sx={{ fontSize: "16px !important" }} />}
                onClick={onCancel}
                sx={{
                  fontFamily: FONT_FAMILY,
                  textTransform: "none",
                  fontWeight: 600,
                  color: "#245CD6",
                  px: 0.75,
                  ml: -0.75,
                  mb: 0.75,
                  "&:hover": { bgcolor: "#eff6ff" },
                }}
              >
                {isEditMode
                  ? "Volver a Mis artículos"
                  : "Volver al panel de autor"}
              </Button>
            )}

            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 800,
                color: "#0f172a",
                fontSize: { xs: "1.6rem", md: "1.9rem" },
                letterSpacing: "-0.02em",
              }}
            >
              {isEditMode
                ? "Editar datos del artículo"
                : "Postular nuevo artículo para la conferencia"}
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
            >
              {isEditMode
                ? "Actualiza el título, línea temática, resumen, palabras clave o coautores antes de la fecha límite."
                : "Completa los datos y revisa tu documento PDF antes de enviar la propuesta."}
            </Typography>

            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 1.5 }}>
              <Chip
                label={
                  isLocked
                    ? "Convocatoria cerrada · Solo lectura"
                    : isEditMode
                    ? "Edición de metadatos"
                    : "Borrador · No enviado"
                }
                size="small"
                sx={{
                  fontFamily: FONT_FAMILY,
                  fontWeight: 600,
                  fontSize: "0.75rem",
                  bgcolor: isLocked ? "#fef3c7" : "#f1f5f9",
                  color: isLocked ? "#92400e" : "#475569",
                  border: `1px solid ${isLocked ? "#fde68a" : "#e2e8f0"}`,
                }}
              />
            </Stack>
          </Box>

          {/* Banner de convocatoria */}
          {isLocked ? (
            <Alert
              severity="warning"
              icon={<LockClockIcon fontSize="small" />}
              sx={{
                fontFamily: FONT_FAMILY,
                borderRadius: 2.5,
                bgcolor: "#fefce8",
                border: "1px solid #fde68a",
                color: "#854d0e",
              }}
            >
              <AlertTitle sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.92rem" }}>
                Convocatoria cerrada / Plazo de modificación finalizado
              </AlertTitle>
              <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, fontSize: "0.84rem" }}>
                {reason}
              </Typography>
            </Alert>
          ) : (
            <Alert
              severity="info"
              icon={<CalendarTodayOutlinedIcon fontSize="small" sx={{ color: "#245CD6" }} />}
              sx={{
                fontFamily: FONT_FAMILY,
                borderRadius: 2.5,
                bgcolor: "#eff6ff",
                border: "1px solid #dbeafe",
                color: "#1e40af",
              }}
            >
              <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: "0.88rem" }}>
                Convocatoria abierta para postulación y edición
              </Typography>
              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#1d4ed8", display: "block", mt: 0.25 }}>
                Los campos marcados con * son obligatorios. Puedes actualizar los datos o reemplazar el PDF antes del cierre.
              </Typography>
            </Alert>
          )}

          {!isLocked && editionBlockedReason && (
            <Alert severity="warning" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {editionBlockedReason}
            </Alert>
          )}
          {serverError && (
            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {serverError}
            </Alert>
          )}
          {successMessage && (
            <Alert severity="success" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {successMessage}
            </Alert>
          )}

          {loadingArticle ? (
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: "1px solid #e2e8f0",
                bgcolor: "#ffffff",
                py: 8,
                textAlign: "center",
              }}
            >
              <CircularProgress size={30} sx={{ color: "#245CD6" }} />
              <Typography
                variant="body2"
                sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 1.5 }}
              >
                Cargando metadatos actuales del artículo...
              </Typography>
            </Card>
          ) : (
            <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Stack spacing={3}>
                <Grid container spacing={3} alignItems="flex-start">
                  {/* COLUMNA IZQUIERDA: 1. Datos del artículo y 2. Línea temática */}
                  <Grid size={{ xs: 12, lg: isEditMode ? 12 : 7 }}>
                    <Stack spacing={3}>
                      {/* Card 1: Datos del artículo */}
                      <Card
                        elevation={0}
                        sx={{
                          borderRadius: 3,
                          border: "1px solid #e2e8f0",
                          bgcolor: "#ffffff",
                        }}
                      >
                        <CardContent sx={{ p: 3 }}>
                          <Stack spacing={2.5}>
                            <Box>
                              <Stack direction="row" spacing={1.25} alignItems="center">
                                <StepBadge number={1} />
                                <Typography
                                  variant="h6"
                                  sx={{
                                    fontFamily: FONT_FAMILY,
                                    fontWeight: 700,
                                    color: "#0f172a",
                                    fontSize: "1.05rem",
                                  }}
                                >
                                  Datos del artículo
                                </Typography>
                              </Stack>
                              <Typography
                                variant="caption"
                                sx={{ fontFamily: FONT_FAMILY, color: "#64748b", display: "block", mt: 0.5 }}
                              >
                                Presenta tu investigación a la comunidad académica.
                              </Typography>
                            </Box>

                            {/* Título */}
                            <Box>
                              <Typography variant="caption" sx={labelSx}>
                                Título del artículo *
                              </Typography>
                              <Controller
                                name="titulo"
                                control={control}
                                render={({ field }) => (
                                  <TextField
                                    {...field}
                                    fullWidth
                                    size="small"
                                    disabled={inputsDisabled}
                                    id="articulo-titulo"
                                    placeholder="Ej. Arquitectura basada en microservicios para sistemas académicos"
                                    error={Boolean(errors.titulo)}
                                    helperText={
                                      errors.titulo?.message ||
                                      `${(field.value || "").length}/200 caracteres`
                                    }
                                    sx={inputSx}
                                  />
                                )}
                              />
                            </Box>

                            {/* Resumen */}
                            <Box>
                              <Typography variant="caption" sx={labelSx}>
                                Resumen / Abstract *
                              </Typography>
                              <Controller
                                name="resumen"
                                control={control}
                                render={({ field }) => (
                                  <TextField
                                    {...field}
                                    fullWidth
                                    multiline
                                    minRows={5}
                                    maxRows={10}
                                    disabled={inputsDisabled}
                                    id="articulo-resumen"
                                    placeholder="Describe el objetivo, metodología y principales aportes del artículo..."
                                    error={Boolean(errors.resumen) || isOverWordLimit}
                                    helperText={errors.resumen?.message}
                                    sx={inputSx}
                                  />
                                )}
                              />
                              <Box
                                sx={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  mt: 0.5,
                                }}
                              >
                                <Typography
                                  variant="caption"
                                  sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                                >
                                  Máximo {MAX_ABSTRACT_WORDS} palabras.
                                </Typography>
                                <Typography
                                  variant="caption"
                                  sx={{
                                    fontFamily: FONT_FAMILY,
                                    fontWeight: 600,
                                    color: isOverWordLimit
                                      ? "#dc2626"
                                      : wordCount >= 270
                                      ? "#d97706"
                                      : "#64748b",
                                  }}
                                >
                                  {wordCount} / {MAX_ABSTRACT_WORDS} palabras
                                </Typography>
                              </Box>
                            </Box>

                            {/* Palabras clave */}
                            <Box>
                              <Typography variant="caption" sx={labelSx}>
                                Palabras clave
                              </Typography>
                              <TextField
                                fullWidth
                                size="small"
                                disabled={inputsDisabled}
                                id="articulo-palabras-clave"
                                placeholder="Escribe una palabra clave y presiona Enter o coma (,)"
                                value={keywordInput}
                                onChange={(e) => setKeywordInput(e.target.value)}
                                onKeyDown={handleKeywordKeyDown}
                                onBlur={() => handleAddKeyword(keywordInput)}
                                error={Boolean(errors.palabras_clave)}
                                helperText={
                                  isLocked
                                    ? "No se pueden agregar ni eliminar palabras clave fuera de plazo."
                                    : errors.palabras_clave?.message ||
                                      "Agrega términos relevantes separados por Enter o coma."
                                }
                                sx={inputSx}
                              />

                              {palabrasClave.length > 0 && (
                                <Stack
                                  direction="row"
                                  spacing={0.75}
                                  flexWrap="wrap"
                                  useFlexGap
                                  sx={{ mt: 1.25 }}
                                >
                                  {palabrasClave.map((kw) => (
                                    <Chip
                                      key={kw}
                                      label={kw}
                                      size="small"
                                      disabled={inputsDisabled}
                                      onDelete={
                                        inputsDisabled
                                          ? undefined
                                          : () => handleDeleteKeyword(kw)
                                      }
                                      sx={{
                                        fontFamily: FONT_FAMILY,
                                        fontWeight: 600,
                                        fontSize: "0.75rem",
                                        bgcolor: "#eff6ff",
                                        color: "#245CD6",
                                        border: "1px solid #dbeafe",
                                      }}
                                    />
                                  ))}
                                </Stack>
                              )}
                            </Box>

                            {/* Coautores (HU-15): nombre, correo y afiliación de cada firmante */}
                            <Box>
                              <Typography variant="caption" sx={labelSx}>
                                Coautores (opcional)
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ display: "block", color: "#64748b", fontFamily: FONT_FAMILY, mb: 1 }}
                              >
                                Agrégalos en el orden de firma. El correo sirve para evitar
                                conflictos de interés al asignar jurados.
                              </Typography>
                              <Grid container spacing={1.25}>
                                <Grid size={{ xs: 12, md: 4 }}>
                                  <TextField
                                    fullWidth
                                    size="small"
                                    label="Nombre completo"
                                    id="coautor-nombre"
                                    disabled={inputsDisabled}
                                    value={nuevoCoautor.nombre_completo}
                                    onChange={cambiarNuevoCoautor("nombre_completo")}
                                    error={Boolean(erroresCoautor.nombre_completo)}
                                    helperText={erroresCoautor.nombre_completo}
                                    sx={inputSx}
                                  />
                                </Grid>
                                <Grid size={{ xs: 12, md: 4 }}>
                                  <TextField
                                    fullWidth
                                    size="small"
                                    type="email"
                                    label="Correo"
                                    id="coautor-correo"
                                    disabled={inputsDisabled}
                                    value={nuevoCoautor.correo}
                                    onChange={cambiarNuevoCoautor("correo")}
                                    error={Boolean(erroresCoautor.correo)}
                                    helperText={erroresCoautor.correo}
                                    sx={inputSx}
                                  />
                                </Grid>
                                <Grid size={{ xs: 12, md: 4 }}>
                                  <TextField
                                    fullWidth
                                    size="small"
                                    label="Afiliación"
                                    id="coautor-afiliacion"
                                    disabled={inputsDisabled}
                                    value={nuevoCoautor.afiliacion}
                                    onChange={cambiarNuevoCoautor("afiliacion")}
                                    error={Boolean(erroresCoautor.afiliacion)}
                                    helperText={erroresCoautor.afiliacion}
                                    sx={inputSx}
                                  />
                                </Grid>
                              </Grid>
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={handleAddCoauthor}
                                disabled={inputsDisabled}
                                sx={{
                                  mt: 1.25,
                                  fontFamily: FONT_FAMILY,
                                  textTransform: "none",
                                  fontWeight: 600,
                                  borderRadius: 2,
                                }}
                              >
                                Agregar coautor
                              </Button>
                              {errors.coautores?.message && (
                                <Typography
                                  variant="caption"
                                  color="error"
                                  sx={{ display: "block", mt: 0.75, fontFamily: FONT_FAMILY }}
                                >
                                  {errors.coautores.message}
                                </Typography>
                              )}

                              {coautores.length > 0 && (
                                <Stack
                                  direction="row"
                                  spacing={0.75}
                                  flexWrap="wrap"
                                  useFlexGap
                                  sx={{ mt: 1.25 }}
                                >
                                  {coautores.map((coautor, indice) => (
                                    <Chip
                                      key={coautor.correo}
                                      label={`${indice + 1}. ${coautor.nombre_completo} · ${coautor.correo} · ${coautor.afiliacion}`}
                                      size="small"
                                      variant="outlined"
                                      disabled={inputsDisabled}
                                      onDelete={
                                        inputsDisabled
                                          ? undefined
                                          : () => handleDeleteCoauthor(coautor.correo)
                                      }
                                      sx={{
                                        fontFamily: FONT_FAMILY,
                                        fontWeight: 500,
                                        fontSize: "0.75rem",
                                        borderColor: "#cbd5e1",
                                        color: "#334155",
                                        bgcolor: "#f8fafc",
                                      }}
                                    />
                                  ))}
                                </Stack>
                              )}
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>

                      {/* Card 2: Línea temática */}
                      <Card
                        elevation={0}
                        sx={{
                          borderRadius: 3,
                          border: "1px solid #e2e8f0",
                          bgcolor: "#ffffff",
                        }}
                      >
                        <CardContent sx={{ p: 3 }}>
                          <Stack spacing={2}>
                            <Box>
                              <Stack direction="row" spacing={1.25} alignItems="center">
                                <StepBadge number={2} />
                                <Typography
                                  variant="h6"
                                  sx={{
                                    fontFamily: FONT_FAMILY,
                                    fontWeight: 700,
                                    color: "#0f172a",
                                    fontSize: "1.05rem",
                                  }}
                                >
                                  Línea temática
                                </Typography>
                              </Stack>
                              <Typography
                                variant="caption"
                                sx={{ fontFamily: FONT_FAMILY, color: "#64748b", display: "block", mt: 0.5 }}
                              >
                                Elige la línea que mejor representa tu investigación.
                              </Typography>
                            </Box>

                            <Box>
                              <Typography variant="caption" sx={labelSx}>
                                Selección de línea temática *
                              </Typography>
                              <Controller
                                name="linea_tematica"
                                control={control}
                                render={({ field }) => (
                                  <TextField
                                    {...field}
                                    select
                                    fullWidth
                                    size="small"
                                    disabled={inputsDisabled}
                                    id="articulo-linea-tematica"
                                    error={Boolean(errors.linea_tematica)}
                                    helperText={
                                      errors.linea_tematica?.message ||
                                      "Selecciona una de las 5 líneas temáticas oficiales del evento."
                                    }
                                    slotProps={{
                                      select: {
                                        MenuProps: {
                                          disableScrollLock: true,
                                        },
                                      },
                                    }}
                                    sx={inputSx}
                                  >
                                    {thematicLines.map((linea) => (
                                      <MenuItem
                                        key={linea.id}
                                        value={linea.id}
                                        sx={{ fontFamily: FONT_FAMILY, fontSize: "0.88rem" }}
                                      >
                                        {linea.nombre}
                                      </MenuItem>
                                    ))}
                                  </TextField>
                                )}
                              />
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Stack>
                  </Grid>

                  {/* COLUMNA DERECHA: 3. Documento inicial PDF */}
                  {!isEditMode && (
                    <Grid size={{ xs: 12, lg: 5 }}>
                      <Card
                        elevation={0}
                        sx={{
                          borderRadius: 3,
                          border: "1px solid #e2e8f0",
                          bgcolor: "#ffffff",
                          position: { lg: "sticky" },
                          top: { lg: 84 },
                        }}
                      >
                        <CardContent sx={{ p: 3 }}>
                          <Stack spacing={2.25}>
                            <Box>
                              <Stack direction="row" spacing={1.25} alignItems="center">
                                <StepBadge number={3} />
                                <Typography
                                  variant="h6"
                                  sx={{
                                    fontFamily: FONT_FAMILY,
                                    fontWeight: 700,
                                    color: "#0f172a",
                                    fontSize: "1.05rem",
                                  }}
                                >
                                  Documento inicial PDF
                                </Typography>
                              </Stack>
                              <Typography
                                variant="caption"
                                sx={{ fontFamily: FONT_FAMILY, color: "#64748b", display: "block", mt: 0.5 }}
                              >
                                Adjunta el artículo completo en formato PDF para su evaluación.
                              </Typography>
                            </Box>

                            <PdfDropzoneField
                              file={selectedPdf}
                              error={pdfError}
                              uploadProgress={uploadProgress}
                              disabled={inputsDisabled}
                              helperText={
                                isLocked
                                  ? "La carga o reemplazo del documento PDF está deshabilitada tras el cierre."
                                  : "Arrastra tu manuscrito en formato PDF o haz clic para seleccionarlo (máx. 10 MB)."
                              }
                              onFileSelect={handlePdfSelect}
                              onFileRemove={handlePdfRemove}
                            />

                            <Box
                              sx={{
                                p: 1.5,
                                borderRadius: 2,
                                bgcolor: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                display: "flex",
                                gap: 1,
                                alignItems: "flex-start",
                              }}
                            >
                              <InfoOutlinedIcon sx={{ fontSize: 16, color: "#64748b", mt: 0.15 }} />
                              <Typography
                                variant="caption"
                                sx={{ fontFamily: FONT_FAMILY, color: "#64748b", lineHeight: 1.45 }}
                              >
                                Cargar el archivo no envía la propuesta automáticamente. Revisa todos los campos antes de confirmar.
                              </Typography>
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Grid>
                  )}
                </Grid>

                {/* Barra inferior de acciones (alineada a la derecha como en Figma) */}
                <Card
                  elevation={0}
                  sx={{
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                  }}
                >
                  <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: { xs: "column", sm: "row" },
                        justifyContent: "space-between",
                        alignItems: { xs: "stretch", sm: "center" },
                        gap: 2,
                        width: "100%",
                      }}
                    >
                      <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ flex: 1 }}>
                        {isLocked ? (
                          <LockClockIcon sx={{ fontSize: 20, color: "#d97706", mt: 0.15 }} />
                        ) : isReadyToSubmit ? (
                          <CheckCircleOutlineRoundedIcon sx={{ fontSize: 20, color: "#16a34a", mt: 0.15 }} />
                        ) : (
                          <InfoOutlinedIcon sx={{ fontSize: 20, color: "#64748b", mt: 0.15 }} />
                        )}
                        <Box>
                          <Typography
                            variant="body2"
                            sx={{ fontFamily: FONT_FAMILY, fontWeight: 700, color: "#0f172a" }}
                          >
                            {isLocked
                              ? "Plazo de modificación cerrado"
                              : isReadyToSubmit
                              ? isEditMode
                                ? "Cambios listos para guardar"
                                : "Tu propuesta está lista para enviar"
                              : "Completa los campos obligatorios"}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
                          >
                            {isLocked
                              ? "Los campos se muestran en modo de solo lectura."
                              : isEditMode
                              ? "Revisa los metadatos antes de guardar los cambios."
                              : "Se enviará el manuscrito PDF junto con los datos del artículo."}
                          </Typography>
                        </Box>
                      </Stack>

                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: { xs: "column-reverse", sm: "row" },
                          justifyContent: "flex-end",
                          gap: 1.5,
                          flexShrink: 0,
                          ml: { sm: "auto" },
                        }}
                      >
                        {onCancel && (
                          <Button
                            type="button"
                            variant="outlined"
                            disabled={isSubmitting}
                            onClick={onCancel}
                            sx={secondaryBtnSx}
                          >
                            Cancelar
                          </Button>
                        )}

                        <Button
                          type="submit"
                          variant="contained"
                          disabled={!isReadyToSubmit}
                          startIcon={
                            isSubmitting ? (
                              <CircularProgress size={16} color="inherit" />
                            ) : isLocked ? (
                              <LockClockIcon sx={{ fontSize: "18px !important" }} />
                            ) : isEditMode ? (
                              <SaveIcon sx={{ fontSize: "18px !important" }} />
                            ) : (
                              <SendIcon sx={{ fontSize: "18px !important" }} />
                            )
                          }
                          sx={primaryBtnSx}
                        >
                          {isLocked
                            ? "Plazo de modificación cerrado"
                            : isSubmitting
                            ? isEditMode
                              ? "Guardando..."
                              : "Registrando..."
                            : isEditMode
                            ? "Guardar cambios"
                            : "Enviar propuesta"}
                        </Button>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Stack>
            </Box>
          )}

          {/* Pie de página */}
          <Box sx={{ mt: 2, pt: 2.5, borderTop: "1px solid #e2e8f0" }}>
            <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
              © 2026 nexo · Gestión académica conectada · Centro de ayuda · Privacidad · Contactar soporte
            </Typography>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}