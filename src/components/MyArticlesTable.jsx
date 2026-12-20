import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Collapse,
  Container,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import TuneIcon from "@mui/icons-material/Tune";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import NorthEastIcon from "@mui/icons-material/NorthEast";
import SortIcon from "@mui/icons-material/Sort";
import EditIcon from "@mui/icons-material/Edit";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useAuth } from "../context/AuthContext.jsx";
import ReplaceInitialPdfDialog from "./ReplaceInitialPdfDialog";
import {
  getActiveCallConfig,
  getArticleVersions,
  getMyArticles,
  getThematicLines,
} from "../services/articleService";

const LINEAS_TEMATICAS_BASE = [
  { id: 1, nombre: "Sistemas Inteligentes" },
  { id: 2, nombre: "Tecnologías en Informática" },
  { id: 3, nombre: "Educación en Informática" },
  { id: 4, nombre: "Sistemas de Software" },
  { id: 5, nombre: "Software en la práctica" },
];

const FILTER_STATUS_OPTIONS = [
  { key: "POSTULADO", label: "Enviado" },
  { key: "EN_REVISION", label: "En Revisión" },
  { key: "APROBADO", label: "Aceptado" },
  { key: "RECHAZADO", label: "Rechazado" },
  { key: "CON_AVAL", label: "Con Aval" },
];

function normalizeStatusKey(rawStatus = "") {
  const s = String(rawStatus).trim().toUpperCase().replace(/\s+/g, "_");
  if (s === "ACEPTADO" || s === "APROBADO") return "APROBADO";
  if (s === "CON_AVAL_PRESENTACION" || s === "CON_AVAL_PUBLICACION" || s === "CON_AVAL") {
    return "CON_AVAL";
  }
  if (s === "EN_REVISION") return "EN_REVISION";
  if (s === "RECHAZADO" || s === "NO_SELECCIONADO") return "RECHAZADO";
  return "POSTULADO";
}

function getThematicLineName(article, linesCatalog) {
  if (typeof article.linea_tematica_nombre === "string" && article.linea_tematica_nombre) {
    return article.linea_tematica_nombre;
  }
  if (article.linea_tematica && typeof article.linea_tematica === "object") {
    return article.linea_tematica.nombre || "Sin línea asignada";
  }
  const found = linesCatalog.find(
    (line) => Number(line.id) === Number(article.linea_tematica)
  );
  return found ? found.nombre : "Sin línea asignada";
}

function formatShortDate(dateValue) {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(dateValue).slice(0, 10);
  return date.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatLongDate(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(dateValue);
  return date.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function renderArticleStatusPills(article) {
  const raw = String(article.estado || "").trim().toUpperCase().replace(/\s+/g, "_");
  const hasAval =
    raw === "CON_AVAL_PRESENTACION" ||
    raw === "CON_AVAL_PUBLICACION" ||
    Boolean(article.tiene_aval || article.aval_presentacion);

  let mainBadge = {
    label: "Enviado",
    bgcolor: "#eff6ff",
    color: "#245CD6",
    icon: <SendOutlinedIcon sx={{ fontSize: 13 }} />,
  };

  if (raw === "EN_REVISION") {
    mainBadge = {
      label: "En Revisión",
      bgcolor: "#fef3c7",
      color: "#b45309",
      icon: <AccessTimeRoundedIcon sx={{ fontSize: 13 }} />,
    };
  } else if (raw === "APROBADO" || raw === "ACEPTADO" || raw === "CON_AVAL_PRESENTACION") {
    mainBadge = {
      label: "Aceptado",
      bgcolor: "#dcfce7",
      color: "#15803d",
      icon: <CheckCircleOutlineRoundedIcon sx={{ fontSize: 13 }} />,
    };
  } else if (raw === "RECHAZADO" || raw === "NO_SELECCIONADO") {
    mainBadge = {
      label: "Rechazado",
      bgcolor: "#fee2e2",
      color: "#b91c1c",
      icon: <CancelOutlinedIcon sx={{ fontSize: 13 }} />,
    };
  } else if (raw === "DESHABILITADO") {
    mainBadge = {
      label: "Deshabilitado",
      bgcolor: "#f1f5f9",
      color: "#475569",
      icon: <CancelOutlinedIcon sx={{ fontSize: 13 }} />,
    };
  }

  return (
    <Stack spacing={0.6} alignItems="flex-start">
      <Box
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.6,
          px: 1.25,
          py: 0.35,
          borderRadius: "999px",
          bgcolor: mainBadge.bgcolor,
          color: mainBadge.color,
          fontSize: "0.75rem",
          fontWeight: 600,
          whiteSpace: "nowrap",
        }}
      >
        {mainBadge.icon}
        <span>{mainBadge.label}</span>
      </Box>

      {hasAval && (
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.6,
            px: 1.25,
            py: 0.35,
            borderRadius: "999px",
            bgcolor: "#dcfce7",
            color: "#15803d",
            fontSize: "0.75rem",
            fontWeight: 600,
            whiteSpace: "nowrap",
          }}
        >
          <CheckCircleOutlineRoundedIcon sx={{ fontSize: 13 }} />
          <span>Con Aval</span>
        </Box>
      )}
    </Stack>
  );
}

export default function MyArticlesTable({
  onNewArticle,
  onSelectArticle,
  onEditArticle,
  onDeliverCorrection,
  isDashboard = false,
}) {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [thematicLines, setThematicLines] = useState(LINEAS_TEMATICAS_BASE);
  const [callConfig, setCallConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [articleToReplace, setArticleToReplace] = useState(null);
  const [replaceMessage, setReplaceMessage] = useState("");

  // Filtros y ordenamiento
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [selectedLines, setSelectedLines] = useState([]);
  const [sortOrder, setSortOrder] = useState("desc");

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const [articlesData, linesData, configData] = await Promise.all([
          getMyArticles(),
          getThematicLines().catch(() => []),
          getActiveCallConfig().catch(() => null),
        ]);

        const enrichedArticles = await Promise.all(
          articlesData.map(async (art) => {
            const versions = await getArticleVersions(art.id).catch(() => []);
            const maxVersion = versions.reduce(
              (max, v) => Math.max(max, Number(v.numero) || 0),
              0
            );
            return maxVersion > 0 ? { ...art, version_actual: maxVersion } : art;
          })
        );

        if (!active) return;
        setArticles(enrichedArticles);
        if (Array.isArray(linesData) && linesData.length > 0) {
          setThematicLines(linesData);
        }
        setCallConfig(configData);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.detail ||
            "No se pudo cargar el listado de tus artículos postulados."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  // Estadísticas KPI
  const stats = useMemo(() => {
    let postulados = 0;
    let enRevision = 0;
    let aceptados = 0;
    let rechazados = 0;
    let conAval = 0;

    articles.forEach((art) => {
      const raw = String(art.estado || "").trim().toUpperCase().replace(/\s+/g, "_");
      if (
        raw === "CON_AVAL_PRESENTACION" ||
        raw === "CON_AVAL_PUBLICACION" ||
        art.tiene_aval
      ) {
        conAval += 1;
      }

      const key = normalizeStatusKey(raw);
      if (key === "POSTULADO") postulados += 1;
      else if (key === "EN_REVISION") enRevision += 1;
      else if (key === "APROBADO" || key === "CON_AVAL") aceptados += 1;
      else if (key === "RECHAZADO") rechazados += 1;
    });

    return {
      total: articles.length,
      postulados,
      enRevision,
      aceptados,
      rechazados,
      conAval,
    };
  }, [articles]);

  const toggleStatusFilter = (statusKey) => {
    setSelectedStatuses((prev) =>
      prev.includes(statusKey)
        ? prev.filter((item) => item !== statusKey)
        : [...prev, statusKey]
    );
  };

  const toggleLineFilter = (lineId) => {
    setSelectedLines((prev) =>
      prev.includes(lineId)
        ? prev.filter((item) => item !== lineId)
        : [...prev, lineId]
    );
  };

  const handleClearFilters = () => {
    setSearchText("");
    setSelectedStatuses([]);
    setSelectedLines([]);
  };

  const filteredArticles = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    return [...articles]
      .filter((article) => {
        const code = `art-${String(article.id || "").padStart(4, "0")}`;
        const title = (article.titulo || "").toLowerCase();
        const matchesSearch = !query || title.includes(query) || code.includes(query);

        const raw = String(article.estado || "").trim().toUpperCase().replace(/\s+/g, "_");
        const statusKey = normalizeStatusKey(raw);
        const hasAval =
          raw === "CON_AVAL_PRESENTACION" ||
          raw === "CON_AVAL_PUBLICACION" ||
          Boolean(article.tiene_aval);

        const matchesStatus =
          selectedStatuses.length === 0 ||
          selectedStatuses.includes(statusKey) ||
          (selectedStatuses.includes("CON_AVAL") && hasAval);

        const articleLineId =
          typeof article.linea_tematica === "object"
            ? Number(article.linea_tematica?.id)
            : Number(article.linea_tematica);

        const matchesLine =
          selectedLines.length === 0 || selectedLines.includes(articleLineId);

        return matchesSearch && matchesStatus && matchesLine;
      })
      .sort((a, b) => {
        const idA = Number(a.id) || 0;
        const idB = Number(b.id) || 0;
        return sortOrder === "desc" ? idB - idA : idA - idB;
      });
  }, [articles, searchText, selectedStatuses, selectedLines, sortOrder]);

  const firstName = (user?.nombre || "Autor").trim().split(/\s+/)[0];
  const hasActiveFilters =
    Boolean(searchText.trim()) || selectedStatuses.length > 0 || selectedLines.length > 0;

  const rawDeadline =
    callConfig?.limite_postulacion || callConfig?.fecha_limite_postulacion;
  const deadlineDate = rawDeadline ? new Date(rawDeadline) : null;
  const isCallOpen = deadlineDate ? deadlineDate >= new Date() : true;

  return (
    <Container maxWidth="xl" sx={{ py: 3.5 }}>
      <Stack spacing={3} sx={{ width: "100%" }}>
        {/* Fila superior: Breadcrumb y nombre del congreso */}
        <Box
          sx={{
            width: "100%",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Typography variant="caption" sx={{ color: "#64748b" }}>
              Mi espacio
            </Typography>
            <ChevronRightIcon sx={{ fontSize: 14, color: "#94a3b8" }} />
            <Typography variant="caption" sx={{ fontWeight: 600, color: "#334155" }}>
              {isDashboard ? "Panel de autor" : "Mis artículos"}
            </Typography>
          </Stack>

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{ ml: { sm: "auto" } }}
          >
            <SchoolOutlinedIcon sx={{ fontSize: 16, color: "#245CD6" }} />
            {loading ? (
              <Skeleton variant="text" width={170} height={20} />
            ) : (
              <Typography variant="caption" sx={{ fontWeight: 600, color: "#245CD6" }}>
                {callConfig?.nombre || "Conferencia Académica 2026"}
              </Typography>
            )}
          </Stack>
        </Box>

        {/* Título + Botón Postular Nuevo Artículo */}
        <Box
          sx={{
            width: "100%",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              sx={{ fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em" }}
            >
              {isDashboard ? "Panel de autor" : "Mis artículos"}
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
              {isDashboard
                ? `Hola, ${firstName}. Sigue el avance de tus investigaciones en un solo lugar.`
                : "Consulta el estado actual, línea temática y versión vigente de tus trabajos enviados."}
            </Typography>
          </Box>

          {onNewArticle && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={onNewArticle}
              sx={{
                ml: { sm: "auto" },
                bgcolor: "#245CD6",
                color: "#ffffff",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                px: 2.5,
                py: 1.1,
                boxShadow: "none",
                "&:hover": { bgcolor: "#1d4ed8", boxShadow: "none" },
              }}
            >
              Postular Nuevo Artículo
            </Button>
          )}
        </Box>

        {/* 4 Tarjetas KPI + Banner de convocatoria (visibles en el Panel de autor) */}
        {isDashboard && (
          <>
            <Grid container spacing={2} sx={{ width: "100%" }}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                    height: "100%",
                  }}
                >
                  <Box
                    sx={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "#64748b" }}>
                      Total postulados
                    </Typography>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 2,
                        bgcolor: "#eff6ff",
                        color: "#245CD6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <DescriptionOutlinedIcon fontSize="small" />
                    </Box>
                  </Box>
                  {loading ? (
                    <>
                      <Skeleton variant="text" width="35%" height={40} sx={{ my: 1 }} />
                      <Skeleton variant="text" width="70%" height={18} />
                    </>
                  ) : (
                    <>
                      <Typography
                        variant="h4"
                        sx={{ fontWeight: 700, color: "#0f172a", my: 1.5 }}
                      >
                        {stats.total}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#64748b" }}>
                        {stats.postulados} enviado(s) · {stats.conAval} con aval
                      </Typography>
                    </>
                  )}
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                    height: "100%",
                  }}
                >
                  <Box
                    sx={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "#64748b" }}>
                      En revisión
                    </Typography>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 2,
                        bgcolor: "#fef3c7",
                        color: "#b45309",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <AccessTimeRoundedIcon fontSize="small" />
                    </Box>
                  </Box>
                  {loading ? (
                    <>
                      <Skeleton variant="text" width="35%" height={40} sx={{ my: 1 }} />
                      <Skeleton variant="text" width="60%" height={18} />
                    </>
                  ) : (
                    <>
                      <Typography
                        variant="h4"
                        sx={{ fontWeight: 700, color: "#0f172a", my: 1.5 }}
                      >
                        {stats.enRevision}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#64748b" }}>
                        Evaluación en curso
                      </Typography>
                    </>
                  )}
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                    height: "100%",
                  }}
                >
                  <Box
                    sx={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "#64748b" }}>
                      Aceptados
                    </Typography>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 2,
                        bgcolor: "#dcfce7",
                        color: "#15803d",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <CheckCircleOutlineRoundedIcon fontSize="small" />
                    </Box>
                  </Box>
                  {loading ? (
                    <>
                      <Skeleton variant="text" width="35%" height={40} sx={{ my: 1 }} />
                      <Skeleton variant="text" width="65%" height={18} />
                    </>
                  ) : (
                    <>
                      <Typography
                        variant="h4"
                        sx={{ fontWeight: 700, color: "#0f172a", my: 1.5 }}
                      >
                        {stats.aceptados}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#64748b" }}>
                        {stats.conAval} cuenta(n) con aval
                      </Typography>
                    </>
                  )}
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#ffffff",
                    height: "100%",
                  }}
                >
                  <Box
                    sx={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "#64748b" }}>
                      Rechazados
                    </Typography>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 2,
                        bgcolor: "#fee2e2",
                        color: "#b91c1c",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <CancelOutlinedIcon fontSize="small" />
                    </Box>
                  </Box>
                  {loading ? (
                    <>
                      <Skeleton variant="text" width="35%" height={40} sx={{ my: 1 }} />
                      <Skeleton variant="text" width="55%" height={18} />
                    </>
                  ) : (
                    <>
                      <Typography
                        variant="h4"
                        sx={{ fontWeight: 700, color: "#0f172a", my: 1.5 }}
                      >
                        {stats.rechazados}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#64748b" }}>
                        Dictamen disponible
                      </Typography>
                    </>
                  )}
                </Paper>
              </Grid>
            </Grid>

            {/* Banner de convocatoria */}
            {loading ? (
              <Skeleton
                variant="rounded"
                width="100%"
                height={68}
                sx={{ borderRadius: 2.5 }}
              />
            ) : (
              <Box
                sx={{
                  width: "100%",
                  p: 2,
                  px: 2.5,
                  borderRadius: 2.5,
                  bgcolor: isCallOpen ? "#eff6ff" : "#fef3c7",
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  alignItems: { xs: "flex-start", sm: "center" },
                  justifyContent: "space-between",
                  gap: 1.5,
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <CalendarTodayOutlinedIcon
                    sx={{ color: isCallOpen ? "#245CD6" : "#b45309", fontSize: 20 }}
                  />
                  <Box>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700,
                        color: isCallOpen ? "#1d4ed8" : "#92400e",
                        lineHeight: 1.25,
                      }}
                    >
                      {isCallOpen
                        ? "La convocatoria sigue abierta"
                        : "El plazo de postulación ha finalizado"}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: isCallOpen ? "#245CD6" : "#b45309",
                        display: "block",
                        mt: 0.25,
                      }}
                    >
                      {deadlineDate
                        ? isCallOpen
                          ? `Envía tu próximo artículo hasta el ${formatLongDate(deadlineDate)}.`
                          : `La recepción cerró el ${formatLongDate(deadlineDate)}.`
                        : "Consulta las fechas vigentes de recepción y evaluación en el calendario del evento."}
                    </Typography>
                  </Box>
                </Stack>

                {onNewArticle && isCallOpen && (
                  <Button
                    size="small"
                    endIcon={<NorthEastIcon sx={{ fontSize: 15 }} />}
                    onClick={onNewArticle}
                    sx={{
                      ml: { sm: "auto" },
                      color: "#245CD6",
                      fontWeight: 600,
                      textTransform: "none",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Postular ahora
                  </Button>
                )}
              </Box>
            )}
          </>
        )}

        {error && <Alert severity="error">{error}</Alert>}
        {replaceMessage && <Alert severity="success">{replaceMessage}</Alert>}

        {/* Contenedor principal: Mis artículos */}
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            borderRadius: 3,
            border: "1px solid #e2e8f0",
            bgcolor: "#ffffff",
            overflow: "hidden",
          }}
        >
          {/* Cabecera + buscador */}
          <Box sx={{ p: { xs: 2.5, md: 3 } }}>
            <Box
              sx={{
                width: "100%",
                display: "flex",
                flexDirection: { xs: "column", md: "row" },
                justifyContent: "space-between",
                alignItems: { xs: "flex-start", md: "center" },
                gap: 2,
              }}
            >
              <Stack direction="row" spacing={1.25} alignItems="center">
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 700, color: "#0f172a", fontSize: "1.1rem" }}
                >
                  Mis artículos
                </Typography>
                <Box
                  component="span"
                  sx={{
                    px: 1,
                    py: 0.2,
                    borderRadius: 1.5,
                    bgcolor: "#eff6ff",
                    color: "#245CD6",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                  }}
                >
                  {articles.length}
                </Box>
              </Stack>

              <TextField
                size="small"
                placeholder="Buscar por título o código..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                sx={{
                  ml: { md: "auto" },
                  width: { xs: "100%", md: 320 },
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    bgcolor: "#ffffff",
                    "& fieldset": { borderColor: "#e2e8f0" },
                  },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" sx={{ color: "#94a3b8" }} />
                    </InputAdornment>
                  ),
                  endAdornment: searchText ? (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => setSearchText("")}>
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                }}
              />
            </Box>

            {/* Panel de Filtros avanzados */}
            <Box
              sx={{
                mt: 2.5,
                p: 2,
                borderRadius: 2.5,
                bgcolor: "#f8fafc",
                border: "1px solid #f1f5f9",
              }}
            >
              <Box
                sx={{
                  width: "100%",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Button
                  size="small"
                  startIcon={<TuneIcon fontSize="small" />}
                  endIcon={filtersOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  onClick={() => setFiltersOpen((prev) => !prev)}
                  sx={{
                    color: "#334155",
                    fontWeight: 600,
                    textTransform: "none",
                    p: 0,
                    "&:hover": { bgcolor: "transparent" },
                  }}
                >
                  Filtros avanzados
                </Button>

                {hasActiveFilters && (
                  <Button
                    size="small"
                    onClick={handleClearFilters}
                    sx={{
                      ml: "auto",
                      color: "#245CD6",
                      fontWeight: 600,
                      textTransform: "none",
                      p: 0,
                    }}
                  >
                    Limpiar
                  </Button>
                )}
              </Box>

              <Collapse in={filtersOpen}>
                <Stack spacing={2} sx={{ mt: 2 }}>
                  {/* Filtro por Estado */}
                  <Box>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        color: "#334155",
                        display: "block",
                        mb: 1,
                      }}
                    >
                      Estado
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      {FILTER_STATUS_OPTIONS.map((opt) => {
                        const checked = selectedStatuses.includes(opt.key);
                        return (
                          <Box
                            key={opt.key}
                            onClick={() => toggleStatusFilter(opt.key)}
                            sx={{
                              display: "inline-flex",
                              alignItems: "center",
                              pr: 1.5,
                              pl: 0.5,
                              py: 0.25,
                              borderRadius: 2,
                              border: "1px solid",
                              borderColor: checked ? "#245CD6" : "#e2e8f0",
                              bgcolor: checked ? "#eff6ff" : "#ffffff",
                              cursor: "pointer",
                              userSelect: "none",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <Checkbox
                              size="small"
                              checked={checked}
                              sx={{ p: 0.5 }}
                            />
                            <Typography
                              variant="caption"
                              sx={{
                                fontWeight: checked ? 600 : 500,
                                color: checked ? "#245CD6" : "#334155",
                              }}
                            >
                              {opt.label}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                  </Box>

                  {/* Filtro por Línea Temática */}
                  <Box>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        color: "#334155",
                        display: "block",
                        mb: 1,
                      }}
                    >
                      Línea Temática
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      {thematicLines.map((linea) => {
                        const checked = selectedLines.includes(Number(linea.id));
                        return (
                          <Box
                            key={linea.id}
                            onClick={() => toggleLineFilter(Number(linea.id))}
                            sx={{
                              display: "inline-flex",
                              alignItems: "center",
                              pr: 1.5,
                              pl: 0.5,
                              py: 0.25,
                              borderRadius: 2,
                              border: "1px solid",
                              borderColor: checked ? "#245CD6" : "#e2e8f0",
                              bgcolor: checked ? "#eff6ff" : "#ffffff",
                              cursor: "pointer",
                              userSelect: "none",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <Checkbox
                              size="small"
                              checked={checked}
                              sx={{ p: 0.5 }}
                            />
                            <Typography
                              variant="caption"
                              sx={{
                                fontWeight: checked ? 600 : 500,
                                color: checked ? "#245CD6" : "#334155",
                              }}
                            >
                              {linea.nombre}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                  </Box>

                  <Typography variant="caption" sx={{ color: "#64748b" }}>
                    {hasActiveFilters
                      ? `Mostrando ${filteredArticles.length} de ${articles.length} artículos.`
                      : "Sin filtros aplicados. Puedes combinar estados y líneas temáticas."}
                  </Typography>
                </Stack>
              </Collapse>
            </Box>

            {/* Barra resumen encima de la tabla */}
            <Box
              sx={{
                mt: 2.5,
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography variant="caption" sx={{ color: "#64748b", fontWeight: 500 }}>
                {filteredArticles.length} artículo(s) ·{" "}
                {hasActiveFilters ? "Resultados filtrados" : "Todas las postulaciones"}
              </Typography>

              <Button
                size="small"
                endIcon={<SortIcon fontSize="small" />}
                onClick={() =>
                  setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
                }
                sx={{
                  ml: "auto",
                  color: "#475569",
                  fontWeight: 500,
                  textTransform: "none",
                  fontSize: "0.78rem",
                }}
              >
                {sortOrder === "desc" ? "Más recientes primero" : "Más antiguos primero"}
              </Button>
            </Box>
          </Box>

          <Divider />

          {/* Tabla de artículos */}
          {loading ? (
            <Box sx={{ py: 6, textAlign: "center" }}>
              <CircularProgress size={30} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                Cargando tus artículos postulados...
              </Typography>
            </Box>
          ) : filteredArticles.length === 0 ? (
            <Box sx={{ p: 5, textAlign: "center" }}>
              <DescriptionOutlinedIcon sx={{ fontSize: 42, color: "#94a3b8", mb: 1 }} />
              <Typography variant="subtitle1" fontWeight={600} color="#0f172a">
                {articles.length === 0
                  ? "Aún no tienes artículos postulados"
                  : "No hay artículos que coincidan con los filtros seleccionados"}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {articles.length === 0
                  ? "Postula tu primer manuscrito para comenzar el proceso de evaluación."
                  : "Prueba ajustando los estados o líneas temáticas seleccionadas."}
              </Typography>
            </Box>
          ) : (
            <TableContainer sx={{ overflowX: "auto" }}>
              <Table size="medium" aria-label="Tabla de mis artículos">
                <TableHead>
                  <TableRow sx={{ bgcolor: "#f1f5f9" }}>
                    <TableCell
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        letterSpacing: "0.04em",
                        color: "#64748b",
                        textTransform: "uppercase",
                        py: 1.5,
                        pl: 3,
                      }}
                    >
                      Artículo / Autores
                    </TableCell>
                    <TableCell
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        letterSpacing: "0.04em",
                        color: "#64748b",
                        textTransform: "uppercase",
                        py: 1.5,
                      }}
                    >
                      Línea temática
                    </TableCell>
                    <TableCell
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        letterSpacing: "0.04em",
                        color: "#64748b",
                        textTransform: "uppercase",
                        py: 1.5,
                      }}
                    >
                      Estado
                    </TableCell>
                    <TableCell
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        letterSpacing: "0.04em",
                        color: "#64748b",
                        textTransform: "uppercase",
                        py: 1.5,
                      }}
                    >
                      Enviado el
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        letterSpacing: "0.04em",
                        color: "#64748b",
                        textTransform: "uppercase",
                        py: 1.5,
                        pr: 3,
                      }}
                    >
                      Acción
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredArticles.map((article) => {
                    const lineName = getThematicLineName(article, thematicLines);
                    const code = `ART-${String(article.id || 0).padStart(4, "0")}`;
                    const versionLabel = `v${article.version_actual || 1}`;
                    const coautoresList = Array.isArray(article.coautores)
                      ? article.coautores
                          .map((c) => (typeof c === "string" ? c : c?.nombre))
                          .filter(Boolean)
                      : [];
                    const authorsSubtitle = [user?.nombre, ...coautoresList]
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <TableRow
                        key={article.id}
                        hover
                        sx={{
                          "& td": {
                            borderBottom: "1px solid #f1f5f9",
                            py: 2,
                          },
                        }}
                      >
                        <TableCell sx={{ pl: 3 }}>
                          <Stack direction="row" spacing={1.75} alignItems="center">
                            <Box
                              sx={{
                                width: 38,
                                height: 38,
                                borderRadius: 2,
                                bgcolor: "#f1f5f9",
                                color: "#64748b",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              <DescriptionOutlinedIcon fontSize="small" />
                            </Box>
                            <Box>
                              <Typography
                                variant="body2"
                                sx={{ fontWeight: 700, color: "#0f172a" }}
                              >
                                {article.titulo}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ color: "#64748b", display: "block", mt: 0.25 }}
                              >
                                {code} ({versionLabel})
                                {authorsSubtitle ? ` · ${authorsSubtitle}` : ""}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>

                        <TableCell sx={{ color: "#475569", fontSize: "0.875rem" }}>
                          {lineName}
                        </TableCell>

                        <TableCell>{renderArticleStatusPills(article)}</TableCell>

                        <TableCell
                          sx={{
                            color: "#64748b",
                            fontSize: "0.85rem",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {formatShortDate(
                            article.fecha_creacion ||
                              article.fecha_postulacion ||
                              article.created_at
                          )}
                        </TableCell>

                        <TableCell align="right" sx={{ pr: 3, whiteSpace: "nowrap" }}>
                          <Stack
                            direction="row"
                            spacing={0.5}
                            justifyContent="flex-end"
                            alignItems="center"
                          >
                            <Tooltip title="Reemplazar PDF inicial">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setReplaceMessage("");
                                  setArticleToReplace(article);
                                }}
                                sx={{ color: "#64748b", "&:hover": { color: "#dc2626" } }}
                              >
                                <PictureAsPdfIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>

                            {onEditArticle && (
                              <Tooltip title="Editar metadatos">
                                <span>
                                  <IconButton
                                    size="small"
                                    disabled={
                                      String(article.estado || "").toUpperCase() ===
                                      "DESHABILITADO"
                                    }
                                    onClick={() => onEditArticle(article)}
                                    sx={{
                                      color: "#64748b",
                                      "&:hover": { color: "#245CD6" },
                                    }}
                                  >
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            )}

                            {onDeliverCorrection &&
                              ["APROBADO", "CON_AVAL_PRESENTACION"].includes(
                                String(article.estado || "").toUpperCase()
                              ) && (
                                <Tooltip title="Entregar versión corregida">
                                  <IconButton
                                    size="small"
                                    color="success"
                                    onClick={() => onDeliverCorrection(article)}
                                  >
                                    <AssignmentTurnedInIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}

                            <Button
                              size="small"
                              endIcon={<NorthEastIcon sx={{ fontSize: 15 }} />}
                              onClick={() => onSelectArticle?.(article)}
                              sx={{
                                color: "#245CD6",
                                fontWeight: 600,
                                textTransform: "none",
                                ml: 0.5,
                              }}
                            >
                              Ver
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Stack>

      <ReplaceInitialPdfDialog
        article={articleToReplace}
        open={Boolean(articleToReplace)}
        onClose={() => setArticleToReplace(null)}
        onSuccess={(version) => {
          setArticles((current) =>
            current.map((item) =>
              item.id === version.articulo
                ? { ...item, version_actual: version.numero, numero_version: version.numero }
                : item
            )
          );
          setReplaceMessage(
            `PDF reemplazado correctamente. Se registró la versión ${version.numero}.`
          );
        }}
      />
    </Container>
  );
}