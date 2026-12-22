import { useState } from "react";
import SearchIcon from "@mui/icons-material/Search";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import GavelIcon from "@mui/icons-material/Gavel";
import BlockIcon from "@mui/icons-material/Block";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  InputAdornment,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useSearchParams } from "react-router-dom";
import { ARTICLE_LINES, ARTICLE_STATES } from "../constants/articleFilters";
import { useAuth } from "../context/AuthContext";
import { disableArticle } from "../services/articlesService";
import { mensajesDelBack } from "../utils/backendErrors";
import ArticleDisableDialog from "./ArticleDisableDialog";
import AssignEvaluatorsDialog from "./AssignEvaluatorsDialog";
import ArticleStatusBadge from "./ArticleStatusBadge";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";
const emptyFilters = { linea: "", estado: "", texto: "" };

const labelSx = {
  display: "block",
  fontFamily: FONT_FAMILY,
  fontWeight: 600,
  color: "#1e293b",
  mb: 0.65,
  fontSize: "0.8rem",
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    fontFamily: FONT_FAMILY,
    borderRadius: 2,
    bgcolor: "#ffffff",
    height: 40,
    "& fieldset": { borderColor: "#cbd5e1" },
    "&:hover fieldset": { borderColor: "#94a3b8" },
    "&.Mui-focused fieldset": { borderColor: "#245CD6" },
  },
  "& input, & .MuiSelect-select": {
    fontFamily: FONT_FAMILY,
    fontSize: "0.9rem",
  },
};

function filtersFromSearchParams(searchParams) {
  return {
    linea: searchParams.get("linea") || "",
    estado: searchParams.get("estado") || "",
    texto: searchParams.get("q") || "",
  };
}

function normalizeArticle(article) {
  const rawLinea = article.linea_tematica ?? article.linea;
  const lineaTexto =
    rawLinea && typeof rawLinea === "object"
      ? rawLinea.nombre || rawLinea.titulo || "Sin línea"
      : rawLinea || "Sin línea";

  const rawAutor =
    article.autores ?? article.autor_responsable ?? article.autor ?? article.autor_nombre;
  const autorTexto = Array.isArray(rawAutor)
    ? rawAutor
        .map((a) =>
          typeof a === "object"
            ? `${a.nombres || ""} ${a.apellidos || ""}`.trim() || a.nombre || a.correo
            : a
        )
        .join(", ")
    : rawAutor && typeof rawAutor === "object"
      ? `${rawAutor.nombres || ""} ${rawAutor.apellidos || ""}`.trim() ||
        rawAutor.nombre ||
        rawAutor.correo ||
        "Sin autor"
      : rawAutor || "Sin autor";

  return {
    ...article,
    id: article.id,
    titulo: article.titulo || article.title || "Sin título",
    autores: autorTexto,
    linea: lineaTexto,
    estado: article.estado || "Sin estado",
  };
}

export default function ArticlesCatalog({ fetchArticles, onViewVerdict }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [draftFilters, setDraftFilters] = useState(() => filtersFromSearchParams(searchParams));
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  // Estado del modal de asignación de jurados (HU-26)
  const [articuloSeleccionado, setArticuloSeleccionado] = useState(null);
  const [toastMsg, setToastMsg] = useState("");

  // Deshabilitar un artículo (HU-21): solo el Comité Científico.
  const { activeRole } = useAuth();
  const esComite = activeRole === "COMITE";
  const [articuloADeshabilitar, setArticuloADeshabilitar] = useState(null);
  const [deshabilitando, setDeshabilitando] = useState(false);
  const [errorDeshabilitar, setErrorDeshabilitar] = useState("");

  const abrirDeshabilitar = (article) => {
    setErrorDeshabilitar("");
    setArticuloADeshabilitar(article);
  };

  const cerrarDeshabilitar = () => {
    if (deshabilitando) return;
    setArticuloADeshabilitar(null);
    setErrorDeshabilitar("");
  };

  // PATCH /api/articulos/{id}/deshabilitar/ con el motivo. Si sale bien, la
  // fila pasa a DESHABILITADO sin volver a consultar el catálogo.
  const confirmarDeshabilitar = async (motivo) => {
    const articulo = articuloADeshabilitar;
    setDeshabilitando(true);
    setErrorDeshabilitar("");
    try {
      const respuesta = await disableArticle(articulo.id, motivo);
      setArticles((prev) =>
        prev.map((art) =>
          art.id === articulo.id ? { ...art, estado: respuesta?.estado || "DESHABILITADO" } : art
        )
      );
      setArticuloADeshabilitar(null);
      setToastMsg(
        respuesta?.aviso_enviado === false
          ? "Artículo deshabilitado. No se pudo enviar el correo al autor."
          : "Artículo deshabilitado. Se avisó al autor por correo."
      );
    } catch (err) {
      const { general, campos } = mensajesDelBack(
        err,
        "No fue posible deshabilitar el artículo. Intenta de nuevo."
      );
      setErrorDeshabilitar(general || campos.motivo || Object.values(campos)[0]);
    } finally {
      setDeshabilitando(false);
    }
  };

  const search = async (filters) => {
    setError("");
    setLoading(true);
    setSearched(true);
    try {
      const results = await fetchArticles(filters);
      setArticles(results.map(normalizeArticle));
    } catch {
      setArticles([]);
      setError("No fue posible consultar los artículos. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const cleanFilters = {
      linea: draftFilters.linea,
      estado: draftFilters.estado,
      texto: draftFilters.texto.trim(),
    };

    setSearchParams(
      Object.fromEntries(Object.entries(cleanFilters).filter(([, value]) => value))
    );
    search(cleanFilters);
  };

  const reset = () => {
    setDraftFilters(emptyFilters);
    setSearchParams({});
    setArticles([]);
    setError("");
    setSearched(false);
  };

  const handleEvaluatorsAssigned = (respuestaBackend) => {
    setArticles((prev) =>
      prev.map((art) => {
        if (art.id !== articuloSeleccionado?.id) return art;
        return {
          ...art,
          estado: respuestaBackend?.estado || "EN_REVISION",
          evaluadores_asignados:
            respuestaBackend?.evaluadores || art.evaluadores_asignados,
        };
      })
    );
    setToastMsg("Terna de jurados asignada correctamente.");
  };

  return (
    <Box sx={{ bgcolor: "#f8fafc", minHeight: "calc(100dvh - 68px)", py: 4 }}>
      <Container maxWidth="xl">
        {/* Breadcrumb y encabezado */}
        <Box sx={{ mb: 3 }}>
          <Stack
            direction="row"
            spacing={0.5}
            alignItems="center"
            sx={{ mb: 0.75, color: "#64748b" }}
          >
            <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 500 }}>
              Administración
            </Typography>
            <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
            <Typography
              variant="caption"
              sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
            >
              Catálogo de artículos
            </Typography>
          </Stack>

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
            Catálogo de artículos
          </Typography>
          <Typography
            variant="body2"
            sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
          >
            Consulta las recepciones del evento usando filtros opcionales y gestiona la asignación de jurados.
          </Typography>
        </Box>

        <Stack spacing={2.5}>
          {/* Tarjeta de filtros */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 3 },
              borderRadius: 3,
              border: "1px solid #e2e8f0",
              bgcolor: "#ffffff",
            }}
          >
            <Box component="form" onSubmit={submit} noValidate>
              <Stack
                direction={{ xs: "column", lg: "row" }}
                spacing={2}
                alignItems={{ xs: "stretch", lg: "flex-start" }}
              >
                <Box sx={{ flex: 1.4 }}>
                  <Typography variant="caption" sx={labelSx}>
                    Autor o palabra clave
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Buscar por título, autor o palabra clave"
                    value={draftFilters.texto}
                    onChange={(event) =>
                      setDraftFilters((current) => ({ ...current, texto: event.target.value }))
                    }
                    sx={inputSx}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" sx={{ color: "#94a3b8" }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" sx={labelSx}>
                    Línea temática
                  </Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={draftFilters.linea}
                    onChange={(event) =>
                      setDraftFilters((current) => ({ ...current, linea: event.target.value }))
                    }
                    sx={inputSx}
                    slotProps={{
                      select: { displayEmpty: true },
                    }}
                  >
                    <MenuItem value="">Todas las líneas</MenuItem>
                    {ARTICLE_LINES.map((line) => (
                      <MenuItem key={line} value={line}>
                        {line}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" sx={labelSx}>
                    Estado
                  </Typography>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    value={draftFilters.estado}
                    onChange={(event) =>
                      setDraftFilters((current) => ({ ...current, estado: event.target.value }))
                    }
                    sx={inputSx}
                    slotProps={{
                      select: { displayEmpty: true },
                    }}
                  >
                    <MenuItem value="">Todos los estados</MenuItem>
                    {ARTICLE_STATES.map((state) => (
                      <MenuItem key={state} value={state}>
                        {state}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>

                <Box sx={{ flexShrink: 0 }}>
                  <Typography
                    variant="caption"
                    aria-hidden="true"
                    sx={{ ...labelSx, visibility: "hidden", display: { xs: "none", lg: "block" } }}
                  >
                    Acciones
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1.25}
                    alignItems="center"
                    sx={{ height: 40 }}
                  >
                    <Button
                      type="button"
                      variant="outlined"
                      size="small"
                      onClick={reset}
                      startIcon={<RestartAltIcon sx={{ fontSize: "18px !important" }} />}
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "0.85rem",
                        borderRadius: 2,
                        color: "#475569",
                        borderColor: "#cbd5e1",
                        whiteSpace: "nowrap",
                        height: 40,
                        px: 2,
                        "&:hover": {
                          borderColor: "#94a3b8",
                          bgcolor: "#f8fafc",
                        },
                      }}
                    >
                      Limpiar
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      size="small"
                      startIcon={<SearchIcon sx={{ fontSize: "18px !important" }} />}
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "0.85rem",
                        borderRadius: 2,
                        bgcolor: "#245CD6",
                        boxShadow: "none",
                        whiteSpace: "nowrap",
                        height: 40,
                        px: 2.25,
                        "&:hover": {
                          bgcolor: "#1d4ed8",
                          boxShadow: "none",
                        },
                      }}
                    >
                      Aplicar filtros
                    </Button>
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </Paper>

          {error && (
            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Paper
              elevation={0}
              sx={{
                display: "grid",
                placeItems: "center",
                minHeight: 200,
                borderRadius: 3,
                border: "1px solid #e2e8f0",
                bgcolor: "#ffffff",
              }}
            >
              <CircularProgress
                size={28}
                sx={{ color: "#245CD6" }}
                aria-label="Consultando artículos"
              />
            </Paper>
          ) : searched && !error ? (
            <TableContainer
              component={Paper}
              elevation={0}
              sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}
            >
              <Table aria-label="Resultados del catálogo de artículos">
                <TableHead sx={{ bgcolor: "#f8fafc" }}>
                  <TableRow>
                    <TableCell
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Artículo
                    </TableCell>
                    <TableCell
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Autor responsable
                    </TableCell>
                    <TableCell
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Línea temática
                    </TableCell>
                    <TableCell
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Estado
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Acciones
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {articles.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        align="center"
                        sx={{ py: 5, fontFamily: FONT_FAMILY, color: "#64748b" }}
                      >
                        No hay artículos que coincidan con los filtros.
                      </TableCell>
                    </TableRow>
                  ) : (
                    articles.map((article) => {
                      const esAsignable = ["POSTULADO", "EN_REVISION"].includes(article.estado);
                      const hasVerdict = ["APROBADO", "RECHAZADO", "NO_SELECCIONADO"].includes(
                        article.estado
                      );
                      return (
                        <TableRow key={article.id} hover>
                          <TableCell
                            sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
                          >
                            {article.titulo}
                          </TableCell>
                          <TableCell sx={{ fontFamily: FONT_FAMILY, color: "#475569" }}>
                            {article.autores}
                          </TableCell>
                          <TableCell sx={{ fontFamily: FONT_FAMILY, color: "#475569" }}>
                            {article.linea}
                          </TableCell>
                          <TableCell>
                            <ArticleStatusBadge article={article} />
                          </TableCell>
                          <TableCell align="right">
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<PersonAddAlt1Icon />}
                              disabled={!esAsignable}
                              onClick={() => setArticuloSeleccionado(article)}
                              sx={{
                                fontFamily: FONT_FAMILY,
                                textTransform: "none",
                                fontWeight: 600,
                                borderRadius: 2,
                                color: "#245CD6",
                                borderColor: "#bfdbfe",
                              }}
                            >
                              {article.estado === "EN_REVISION"
                                ? "Reasignar jurados"
                                : "Asignar jurados"}
                            </Button>
                            {hasVerdict && onViewVerdict && (
                              <Button
                                size="small"
                                variant="text"
                                startIcon={<GavelIcon />}
                                onClick={() => onViewVerdict(article)}
                                sx={{
                                  fontFamily: FONT_FAMILY,
                                  textTransform: "none",
                                  fontWeight: 600,
                                  ml: 1,
                                  color: "#245CD6",
                                }}
                              >
                                Ver dictamen
                              </Button>
                            )}
                            {esComite && article.estado !== "DESHABILITADO" && (
                              <Button
                                size="small"
                                variant="text"
                                color="error"
                                startIcon={<BlockIcon />}
                                onClick={() => abrirDeshabilitar(article)}
                                sx={{
                                  fontFamily: FONT_FAMILY,
                                  textTransform: "none",
                                  fontWeight: 600,
                                  ml: 1,
                                }}
                              >
                                Deshabilitar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Alert
              severity="info"
              sx={{
                fontFamily: FONT_FAMILY,
                borderRadius: 2.5,
                bgcolor: "#eff6ff",
                border: "1px solid #dbeafe",
                color: "#1e40af",
              }}
            >
              Aún no se han aplicado filtros al catálogo.
            </Alert>
          )}
        </Stack>

        {/* Pie de página */}
        <Box sx={{ mt: 5, pt: 2.5, borderTop: "1px solid #e2e8f0" }}>
          <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
            © 2026 nexo · Gestión académica conectada · Centro de ayuda · Privacidad · Contactar soporte
          </Typography>
        </Box>
      </Container>

      <AssignEvaluatorsDialog
        open={Boolean(articuloSeleccionado)}
        onClose={() => setArticuloSeleccionado(null)}
        articulo={articuloSeleccionado}
        onSuccess={handleEvaluatorsAssigned}
      />

      <ArticleDisableDialog
        open={Boolean(articuloADeshabilitar)}
        article={articuloADeshabilitar}
        onClose={cerrarDeshabilitar}
        onConfirm={confirmarDeshabilitar}
        loading={deshabilitando}
        error={errorDeshabilitar}
      />

      <Snackbar
        open={Boolean(toastMsg)}
        autoHideDuration={4000}
        onClose={() => setToastMsg("")}
        message={toastMsg}
      />
    </Box>
  );
}