import { useState } from "react";
import SearchIcon from "@mui/icons-material/Search";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import GavelIcon from "@mui/icons-material/Gavel";
import {
  Alert,
  Box,
  Button,
  Chip,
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
import AssignEvaluatorsDialog from "./AssignEvaluatorsDialog";
import ArticleStatusBadge from "./ArticleStatusBadge";

const emptyFilters = { linea: "", estado: "", texto: "" };

function filtersFromSearchParams(searchParams) {
  return {
    linea: searchParams.get("linea") || "",
    estado: searchParams.get("estado") || "",
    texto: searchParams.get("q") || "",
  };
}

function activeFilterCount(filters) {
  return Object.values(filters).filter((value) => value.trim()).length;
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
        .map((a) => (typeof a === "object" ? `${a.nombres || ""} ${a.apellidos || ""}`.trim() || a.nombre || a.correo : a))
        .join(", ")
    : rawAutor && typeof rawAutor === "object"
      ? `${rawAutor.nombres || ""} ${rawAutor.apellidos || ""}`.trim() || rawAutor.nombre || rawAutor.correo || "Sin autor"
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

/**
 * Committee/admin article catalog. The fetcher can be swapped in tests or
 * previews; the real page uses Axios through articlesService.
 */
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

  const search = async (filters) => {
    const count = activeFilterCount(filters);
    if (count < 2) {
      setArticles([]);
      setSearched(false);
      setError("Selecciona al menos dos filtros para consultar el catálogo.");
      return;
    }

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
    if (activeFilterCount(cleanFilters) < 2) {
      setArticles([]);
      setSearched(false);
      setError("Selecciona al menos dos filtros para consultar el catálogo.");
      return;
    }

    setSearchParams(
      Object.fromEntries(Object.entries(cleanFilters).filter(([, value]) => value)),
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
      }),
    );
    setToastMsg("Terna de jurados asignada correctamente.");
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="h4" fontWeight={700} color="#1d3150">
            Catálogo de artículos
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            Usa al menos dos filtros para consultar las recepciones del evento.
          </Typography>
        </Box>

        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          <Box component="form" onSubmit={submit} noValidate>
            <Stack spacing={2}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  label="Línea temática"
                  value={draftFilters.linea}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, linea: event.target.value }))
                  }
                >
                  <MenuItem value="">Todas las líneas</MenuItem>
                  {ARTICLE_LINES.map((line) => (
                    <MenuItem key={line} value={line}>
                      {line}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Estado"
                  value={draftFilters.estado}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, estado: event.target.value }))
                  }
                >
                  <MenuItem value="">Todos los estados</MenuItem>
                  {ARTICLE_STATES.map((state) => (
                    <MenuItem key={state} value={state}>
                      {state}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  fullWidth
                  label="Autor o palabra clave"
                  value={draftFilters.texto}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, texto: event.target.value }))
                  }
                  slotProps={{
                    input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Stack>
            <Stack
                direction={{ xs: "column-reverse", sm: "row" }}
                spacing={1.5}
                sx={{ justifyContent: "flex-end" }}
              >
                <Button
                  type="button"
                  onClick={reset}
                  startIcon={<RestartAltIcon />}
                  sx={{ textTransform: "none" }}
                >
                  Restablecer filtros
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<SearchIcon />}
                  sx={{ textTransform: "none" }}
                >
                  Aplicar filtros
                </Button>
              </Stack>
            </Stack>
          </Box>
        </Paper>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <Box sx={{ display: "grid", placeItems: "center", minHeight: 180 }}>
            <CircularProgress aria-label="Consultando artículos" />
          </Box>
        ) : searched && !error ? (
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
            <Table aria-label="Resultados del catálogo de artículos">
              <TableHead sx={{ bgcolor: "#eef2f7" }}>
                <TableRow>
                  <TableCell>
                    <strong>Artículo</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Autor responsable</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Línea temática</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Estado</strong>
                  </TableCell>
                  <TableCell align="right">
                    <strong>Acciones</strong>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {articles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      No hay artículos que coincidan con los filtros.
                    </TableCell>
                  </TableRow>
                ) : (
                  articles.map((article) => {
                    const esAsignable = ["POSTULADO", "EN_REVISION"].includes(article.estado);
                    const hasVerdict = ["APROBADO", "RECHAZADO", "NO_SELECCIONADO"].includes(article.estado);
                    return (
                      <TableRow key={article.id} hover>
                        <TableCell>{article.titulo}</TableCell>
                        <TableCell>{article.autores}</TableCell>
                        <TableCell>{article.linea}</TableCell>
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
                            sx={{ textTransform: "none" }}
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
                              sx={{ textTransform: "none", ml: 1 }}
                            >
                              Ver dictamen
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
          <Alert severity="info">Aún no se han aplicado filtros al catálogo.</Alert>
        )}
      </Stack>

      <AssignEvaluatorsDialog
        open={Boolean(articuloSeleccionado)}
        onClose={() => setArticuloSeleccionado(null)}
        articulo={articuloSeleccionado}
        onSuccess={handleEvaluatorsAssigned}
      />

      <Snackbar
        open={Boolean(toastMsg)}
        autoHideDuration={4000}
        onClose={() => setToastMsg("")}
        message={toastMsg}
      />
    </Container>
  );
}
