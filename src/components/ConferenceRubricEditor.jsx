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

import { getConferenceRubric, saveConferenceRubric } from "../services/rubricService";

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

export default function ConferenceRubricEditor({
  conferenciaId,
  conferenciaNombre = "",
  limitePostulacion = null,
}) {
  const [criterios, setCriterios] = useState([]);
  const [loading, setLoading] = useState(true);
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

  useEffect(() => {
    if (!conferenciaId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setErrorMsg("");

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
      // Solo permite dígitos enteros y restringe el máximo a 100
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
        mt: 4,
        p: { xs: 2.5, sm: 4 },
        borderRadius: 3,
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={1.5}
        sx={{ mb: 1.5 }}
      >
        <Box>
          <Typography
            variant="caption"
            sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 0.6 }}
          >
            HU-22.2 · RÚBRICA DE EVALUACIÓN
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.25 }}>
            Criterios de arbitraje científico
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Define los criterios y puntajes máximos que aplicará el comité al evaluar
            artículos{conferenciaNombre ? ` en ${conferenciaNombre}` : ""}.
          </Typography>
        </Box>

        <Chip
          label={`Puntaje total: ${totalScore} pts`}
          color={totalScore === 100 ? "success" : totalScore > 0 ? "primary" : "default"}
          variant={totalScore === 100 ? "filled" : "outlined"}
          sx={{ fontWeight: 700, fontSize: "0.875rem", px: 1 }}
        />
      </Stack>

      <Divider sx={{ my: 2.5 }} />

      {isLocked && (
        <Alert severity="warning" sx={{ mb: 2.5 }}>
          La postulación de esta conferencia ya cerró. La rúbrica se encuentra bloqueada en
          modo lectura para garantizar equidad entre todas las evaluaciones.
        </Alert>
      )}

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          {errorMsg}
        </Alert>
      )}

      {successMsg && (
        <Alert severity="success" sx={{ mb: 2.5 }}>
          {successMsg}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress size={30} />
        </Box>
      ) : (
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2}>
            {criterios.map((criterio, index) => {
              const err = rowErrors[index] || {};
              return (
                <Paper
                  key={criterio.localKey}
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: isLocked ? "action.hover" : "background.paper",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 1.5 }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Criterio #{index + 1}
                    </Typography>

                    {!isLocked && (
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Subir orden">
                          <span>
                            <IconButton
                              size="small"
                              disabled={index === 0 || saving}
                              onClick={() => handleMoveCriterion(index, -1)}
                              aria-label="Subir criterio"
                            >
                              ↑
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
                              ↓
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
                              ✕
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    )}
                  </Stack>

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      label="Nombre del criterio *"
                      placeholder="Ej. Originalidad e innovación"
                      value={criterio.nombre}
                      disabled={isLocked || saving}
                      error={Boolean(err.nombre)}
                      helperText={err.nombre || ""}
                      onChange={(e) => handleFieldChange(index, "nombre", e.target.value)}
                      fullWidth
                      size="small"
                    />

                    <TextField
                      label="Puntaje máximo *"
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
                      sx={{ minWidth: { xs: "100%", sm: 190 }, maxWidth: { sm: 190 } }}
                      size="small"
                    />
                  </Stack>

                  <TextField
                    label="Descripción / guía para el jurado (opcional)"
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
                    sx={{ mt: 1.5 }}
                  />
                </Paper>
              );
            })}
          </Stack>

          {!isLocked && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={2}
              sx={{ mt: 3 }}
            >
              <Button
                type="button"
                variant="outlined"
                onClick={handleAddCriterion}
                disabled={saving}
              >
                + Agregar criterio
              </Button>

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={saving}
              >
                {saving ? "Guardando rúbrica..." : "Guardar rúbrica"}
              </Button>
            </Stack>
          )}
        </Box>
      )}
    </Paper>
  );
}