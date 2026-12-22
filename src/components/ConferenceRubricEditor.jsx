import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";

import { getConferenceRubric, saveConferenceRubric } from "../services/rubricService";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const createEmptyCriterion = () => ({
  localKey: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  nombre: "",
  descripcion: "",
  puntaje_maximo: "",
});

function extractApiError(err) {
  const data = err?.response?.data;
  if (!data) return "No fue posible guardar la rúbrica de evaluación.";
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.criterios)) {
    const firstRowErr = data.criterios.find((row) => row && Object.keys(row).length > 0);
    if (firstRowErr) {
      const firstMsg = Object.values(firstRowErr).flat()[0];
      if (typeof firstMsg === "string") return firstMsg;
    }
  }
  const firstField = Object.values(data).flat()[0];
  if (typeof firstField === "string") return firstField;
  return "Revisa los datos de los criterios antes de guardar.";
}

const labelSx = {
  display: "block",
  fontFamily: FONT_FAMILY,
  fontWeight: 600,
  color: "#1e293b",
  mb: 0.5,
  fontSize: "0.78rem",
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    fontFamily: FONT_FAMILY,
    borderRadius: 2,
    bgcolor: "#ffffff",
    "& fieldset": { borderColor: "#cbd5e1" },
    "&:hover fieldset": { borderColor: "#94a3b8" },
    "&.Mui-focused fieldset": { borderColor: "#245CD6" },
    "&.Mui-disabled": { bgcolor: "#f8fafc" },
  },
  "& input, & textarea": {
    fontFamily: FONT_FAMILY,
    fontSize: "0.88rem",
  },
  "& .MuiFormHelperText-root": {
    fontFamily: FONT_FAMILY,
    mx: 0.25,
  },
};

export default function ConferenceRubricEditor({
  conferenciaId,
  conferenciaNombre = "",
  limitePostulacion = null,
}) {
  const [criterios, setCriterios] = useState([]);
  const [loading, setLoading] = useState(Boolean(conferenciaId));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [rowErrors, setRowErrors] = useState({});

  const isLocked = useMemo(() => {
    if (!limitePostulacion) return false;
    const deadline = new Date(limitePostulacion);
    if (Number.isNaN(deadline.getTime())) return false;
    return new Date() > deadline;
  }, [limitePostulacion]);

  // Al cambiar de edición se reinician "cargando" y el error DURANTE el
  // render (patrón de React 19 para reaccionar a un cambio de props sin
  // setState dentro del efecto). Sin edición no hay nada que cargar.
  const [edicionAnterior, setEdicionAnterior] = useState(conferenciaId);
  if (conferenciaId !== edicionAnterior) {
    setEdicionAnterior(conferenciaId);
    setLoading(Boolean(conferenciaId));
    setErrorMsg("");
  }

  useEffect(() => {
    if (!conferenciaId) return;

    let isMounted = true;

    getConferenceRubric(conferenciaId)
      .then((data) => {
        if (!isMounted) return;
        const loaded = (data.criterios || []).map((c, idx) => ({
          localKey: `criterio-${c.id ?? idx}-${Date.now()}`,
          nombre: c.nombre || "",
          descripcion: c.descripcion || "",
          puntaje_maximo: c.puntaje_maximo ?? "",
        }));
        setCriterios(loaded.length > 0 ? loaded : [createEmptyCriterion()]);
      })
      .catch((err) => {
        if (!isMounted) return;
        setErrorMsg(extractApiError(err));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [conferenciaId]);

  const totalScore = useMemo(() => {
    return criterios.reduce((acc, item) => {
      const val = Number(item.puntaje_maximo);
      return acc + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [criterios]);

  const handleFieldChange = (index, field, rawValue) => {
    setSuccessMsg("");
    setErrorMsg("");

    let nextValue = rawValue;

    if (field === "puntaje_maximo") {
      const digitsOnly = String(rawValue).replace(/\D/g, "");
      if (digitsOnly === "") {
        nextValue = "";
      } else {
        const numeric = Math.min(100, Number(digitsOnly));
        nextValue = String(numeric);
      }
    }

    setCriterios((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: nextValue } : item))
    );

    setRowErrors((prev) => {
      const currentRowErr = { ...(prev[index] || {}) };
      if (field === "puntaje_maximo") {
        if (nextValue !== "" && Number(nextValue) < 1) {
          currentRowErr.puntaje_maximo = "El mínimo es 1.";
        } else {
          delete currentRowErr.puntaje_maximo;
        }
      } else {
        delete currentRowErr[field];
      }
      return { ...prev, [index]: currentRowErr };
    });
  };

  const handleAddCriterion = () => {
    setSuccessMsg("");
    setErrorMsg("");
    setCriterios((prev) => [...prev, createEmptyCriterion()]);
  };

  const handleRemoveCriterion = (index) => {
    setSuccessMsg("");
    setErrorMsg("");
    setRowErrors({});
    setCriterios((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMoveCriterion = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= criterios.length) return;
    setSuccessMsg("");
    setRowErrors({});
    setCriterios((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const validateClientSide = () => {
    if (criterios.length === 0) {
      setErrorMsg("Debes configurar al menos un criterio de evaluación.");
      return false;
    }

    const errors = {};
    const seenNames = new Set();
    let hasError = false;

    criterios.forEach((item, index) => {
      const itemErr = {};
      const cleanName = String(item.nombre || "").trim();
      const score = Number(item.puntaje_maximo);

      if (!cleanName) {
        itemErr.nombre = "El nombre del criterio es obligatorio.";
        hasError = true;
      } else if (seenNames.has(cleanName.toLowerCase())) {
        itemErr.nombre = "Ya existe un criterio con este nombre.";
        hasError = true;
      } else {
        seenNames.add(cleanName.toLowerCase());
      }

      if (
        item.puntaje_maximo === "" ||
        !Number.isInteger(score) ||
        score < 1 ||
        score > 100
      ) {
        itemErr.puntaje_maximo = "Entero entre 1 y 100.";
        hasError = true;
      }

      if (Object.keys(itemErr).length > 0) {
        errors[index] = itemErr;
      }
    });

    setRowErrors(errors);
    return !hasError;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    if (!validateClientSide()) return;

    setSaving(true);
    try {
      const saved = await saveConferenceRubric(conferenciaId, criterios);
      setCriterios(
        saved.criterios.map((c, idx) => ({
          localKey: `criterio-${c.id ?? idx}-${Date.now()}`,
          nombre: c.nombre,
          descripcion: c.descripcion || "",
          puntaje_maximo: c.puntaje_maximo,
        }))
      );
      setRowErrors({});
      setSuccessMsg(
        `Rúbrica guardada correctamente (${saved.criterios.length} criterios · Total: ${saved.puntaje_total} pts).`
      );
    } catch (err) {
      setErrorMsg(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (!conferenciaId) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3.5 },
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        bgcolor: "#ffffff",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={1.5}
        sx={{ width: "100%" }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flex: 1 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: "#eff6ff",
              color: "#245CD6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <FactCheckOutlinedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography
              variant="h6"
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 700,
                color: "#0f172a",
                fontSize: "1.1rem",
                lineHeight: 1.25,
              }}
            >
              Criterios de arbitraje científico
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontFamily: FONT_FAMILY, color: "#64748b", fontSize: "0.85rem" }}
            >
              Puntajes máximos para evaluar artículos
              {conferenciaNombre ? ` en ${conferenciaNombre}` : ""}.
            </Typography>
          </Box>
        </Stack>

        <Chip
          label={`Puntaje total: ${totalScore} pts`}
          sx={{
            fontFamily: FONT_FAMILY,
            fontWeight: 700,
            fontSize: "0.8rem",
            flexShrink: 0,
            ml: { sm: "auto" },
            bgcolor: totalScore === 100 ? "#dcfce7" : "#eff6ff",
            color: totalScore === 100 ? "#166534" : "#245CD6",
            border: "1px solid",
            borderColor: totalScore === 100 ? "#bbf7d0" : "#dbeafe",
          }}
        />
      </Stack>

      <Divider sx={{ my: 2.25, borderColor: "#f1f5f9" }} />

      {isLocked && (
        <Alert
          severity="warning"
          sx={{ mb: 2.25, fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          La postulación de esta conferencia ya cerró. La rúbrica se encuentra bloqueada en
          modo lectura para garantizar equidad entre todas las evaluaciones.
        </Alert>
      )}

      {errorMsg && (
        <Alert
          severity="error"
          sx={{ mb: 2.25, fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          {errorMsg}
        </Alert>
      )}

      {successMsg && (
        <Alert
          severity="success"
          sx={{ mb: 2.25, fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          {successMsg}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress size={28} sx={{ color: "#245CD6" }} />
        </Box>
      ) : (
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={1.75}>
            {criterios.map((criterio, index) => {
              const err = rowErrors[index] || {};
              return (
                <Paper
                  key={criterio.localKey}
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 2.5,
                    border: "1px solid #e2e8f0",
                    bgcolor: isLocked ? "#f8fafc" : "#ffffff",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 1.25 }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontFamily: FONT_FAMILY,
                        fontWeight: 700,
                        color: "#0f172a",
                        fontSize: "0.85rem",
                      }}
                    >
                      Criterio #{index + 1}
                    </Typography>

                    {!isLocked && (
                      <Stack direction="row" spacing={0.25}>
                        <Tooltip title="Subir orden">
                          <span>
                            <IconButton
                              size="small"
                              disabled={index === 0 || saving}
                              onClick={() => handleMoveCriterion(index, -1)}
                              aria-label="Subir criterio"
                            >
                              <ArrowUpwardRoundedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Bajar orden">
                          <span>
                            <IconButton
                              size="small"
                              disabled={index === criterios.length - 1 || saving}
                              onClick={() => handleMoveCriterion(index, 1)}
                              aria-label="Bajar criterio"
                            >
                              <ArrowDownwardRoundedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Eliminar criterio">
                          <span>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={criterios.length <= 1 || saving}
                              onClick={() => handleRemoveCriterion(index)}
                              aria-label="Eliminar criterio"
                            >
                              <DeleteOutlineRoundedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    )}
                  </Stack>

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="caption" sx={labelSx}>
                        Nombre del criterio *
                      </Typography>
                      <TextField
                        placeholder="Ej. Originalidad e innovación"
                        value={criterio.nombre}
                        disabled={isLocked || saving}
                        error={Boolean(err.nombre)}
                        helperText={err.nombre || ""}
                        onChange={(e) => handleFieldChange(index, "nombre", e.target.value)}
                        fullWidth
                        size="small"
                        sx={inputSx}
                      />
                    </Box>

                    <Box sx={{ minWidth: { xs: "100%", sm: 160 }, maxWidth: { sm: 160 } }}>
                      <Typography variant="caption" sx={labelSx}>
                        Puntaje máximo *
                      </Typography>
                      <TextField
                        placeholder="1 - 100"
                        type="number"
                        value={criterio.puntaje_maximo}
                        disabled={isLocked || saving}
                        error={Boolean(err.puntaje_maximo)}
                        helperText={err.puntaje_maximo || "Rango: 1 a 100 pts"}
                        onChange={(e) =>
                          handleFieldChange(index, "puntaje_maximo", e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (["e", "E", "+", "-", ".", ","].includes(e.key)) {
                            e.preventDefault();
                          }
                        }}
                        slotProps={{
                          htmlInput: { min: 1, max: 100, step: 1, inputMode: "numeric" },
                        }}
                        fullWidth
                        size="small"
                        sx={inputSx}
                      />
                    </Box>
                  </Stack>

                  <Box sx={{ mt: 1.25 }}>
                    <Typography variant="caption" sx={labelSx}>
                      Descripción / guía para el jurado (opcional)
                    </Typography>
                    <TextField
                      placeholder="Describe qué aspectos debe valorar el evaluador en este criterio"
                      value={criterio.descripcion}
                      disabled={isLocked || saving}
                      onChange={(e) =>
                        handleFieldChange(index, "descripcion", e.target.value)
                      }
                      fullWidth
                      multiline
                      minRows={2}
                      size="small"
                      sx={inputSx}
                    />
                  </Box>
                </Paper>
              );
            })}
          </Stack>

          {!isLocked && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={1.5}
              sx={{ mt: 2.5 }}
            >
              <Button
                type="button"
                variant="outlined"
                startIcon={<AddRoundedIcon />}
                onClick={handleAddCriterion}
                disabled={saving}
                sx={{
                  fontFamily: FONT_FAMILY,
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: 2,
                  color: "#245CD6",
                  borderColor: "#bfdbfe",
                  "&:hover": {
                    borderColor: "#245CD6",
                    bgcolor: "#eff6ff",
                  },
                }}
              >
                Agregar criterio
              </Button>

              <Button
                type="submit"
                variant="contained"
                disabled={saving}
                startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
                sx={{
                  fontFamily: FONT_FAMILY,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  borderRadius: 2,
                  px: 3,
                  py: 1.05,
                  bgcolor: "#245CD6",
                  boxShadow: "none",
                  "&:hover": {
                    bgcolor: "#1d4ed8",
                    boxShadow: "none",
                  },
                }}
              >
                {saving ? "Guardando..." : "Guardar rúbrica"}
              </Button>
            </Stack>
          )}
        </Box>
      )}
    </Paper>
  );
}