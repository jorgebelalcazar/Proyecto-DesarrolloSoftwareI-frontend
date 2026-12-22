import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Autocomplete,
  TextField,
  Chip,
  Box,
  Typography,
  Alert,
  CircularProgress,
  Stack,
  Tooltip,
} from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import PersonIcon from "@mui/icons-material/Person";
import SchoolIcon from "@mui/icons-material/School";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import { validateAssignEvaluators } from "../validations/assignEvaluatorsSchema";
import {
  assignArticleEvaluators,
  fetchCommitteeEvaluators,
} from "../services/articlesService";

/**
 * HU-26.2a & HU-26.2b [FE]: Modal de selección y reasignación manual de jurados
 * con validación Zod (3 jurados únicos) y compatibilidad MUI v7.
 */
/**
 * Jurados que el artículo ya tiene asignados, para precargar la selección.
 * Si el jurado está en la lista del Comité se usa ese objeto (el Autocomplete
 * los compara por referencia); si no, se arma con los datos de la revisión.
 */
function evaluadoresPrecargados(articulo, disponibles) {
  const asignados = articulo.evaluadores_asignados || articulo.revisiones || [];

  return asignados.map((item) => {
    const id = item.revisor_id || item.revisor?.id || item.id;
    const encontrado = disponibles.find((ev) => ev.id === id);
    if (encontrado) return encontrado;

    const base = item.revisor || item;
    return {
      id,
      nombres: base.nombres || "",
      apellidos: base.apellidos || "",
      correo: base.correo || "",
      especialidad: base.especialidad || "",
      articulos_asignados: base.articulos_asignados ?? 0,
    };
  });
}

export default function AssignEvaluatorsDialog({
  open,
  onClose,
  articulo,
  evaluadoresProp = null,
  onSuccess,
}) {
  const [evaluadoresDelComite, setEvaluadoresDelComite] = useState([]);
  const [cargandoEvaluadores, setCargandoEvaluadores] = useState(false);
  const [seleccionados, setSeleccionados] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Si el padre envía la lista de jurados se usa esa; si no, la del back-end.
  const vienenPorProps = Array.isArray(evaluadoresProp);
  const evaluadoresDisponibles = vienenPorProps ? evaluadoresProp : evaluadoresDelComite;

  // Ajustes al abrir el modal y al llegar la lista o el artículo. Se hacen
  // DURANTE el render, comparando con los valores anteriores: es el patrón de
  // React 19 para reaccionar a un cambio de props sin setState en un efecto.
  const [anterior, setAnterior] = useState({ open: false, articulo: null, lista: null });
  if (
    anterior.open !== open ||
    anterior.articulo !== articulo ||
    anterior.lista !== evaluadoresDisponibles
  ) {
    setAnterior({ open, articulo, lista: evaluadoresDisponibles });

    // Al abrir: limpiar el error y, si hay que pedir la lista, mostrar "cargando".
    if (open && !anterior.open) {
      setErrorMsg("");
      if (!vienenPorProps) setCargandoEvaluadores(true);
    }

    // Precargar los evaluadores que ya tiene asignados el artículo.
    if (open && articulo) {
      setSeleccionados(evaluadoresPrecargados(articulo, evaluadoresDisponibles));
    }
  }

  // Cargar miembros del Comité al abrir el modal si no vienen por props
  useEffect(() => {
    if (!open || vienenPorProps) return;

    let activo = true;
    fetchCommitteeEvaluators()
      .then((lista) => {
        if (activo) setEvaluadoresDelComite(lista);
      })
      .catch((err) => {
        if (activo) setErrorMsg(err.message);
      })
      .finally(() => {
        if (activo) setCargandoEvaluadores(false);
      });

    return () => {
      activo = false;
    };
  }, [open, vienenPorProps]);

  // IDs de jurados cuya revisión ya está en estado COMPLETADA (no se pueden quitar)
  const idsCompletados = useMemo(() => {
    const asignados =
      articulo?.evaluadores_asignados || articulo?.revisiones || [];
    return new Set(
      asignados
        .filter((item) => item.estado === "COMPLETADA" || item.completada === true)
        .map((item) => item.revisor_id || item.revisor?.id || item.id)
    );
  }, [articulo]);

  // Correos de autor responsable y coautores para bloquear conflicto de interés en UI
  const correosAutores = useMemo(() => {
    const setCorreos = new Set();
    if (articulo?.autor_responsable?.correo) {
      setCorreos.add(articulo.autor_responsable.correo.toLowerCase());
    }
    if (articulo?.autor_correo) {
      setCorreos.add(articulo.autor_correo.toLowerCase());
    }
    (articulo?.coautores || []).forEach((c) => {
      if (c?.correo) setCorreos.add(c.correo.toLowerCase());
    });
    return setCorreos;
  }, [articulo]);


  // Validación reactiva con Zod (HU-26.2b)
  const validacionZod = useMemo(() => {
    const autorId =
      articulo?.autor_responsable?.id || articulo?.autor_responsable_id || null;
    return validateAssignEvaluators(seleccionados, {
      autorId,
      correosAutores,
    });
  }, [seleccionados, articulo, correosAutores]);

  const handleChangeEvaluadores = (event, nuevaLista, reason) => {
    // Evitar que Backspace intente borrar chips bloqueados mientras escribes
    if (reason === "removeOption" && event?.key === "Backspace") {
      return;
    }

    setErrorMsg("");

    // Impedir retirar a un jurado que ya registró su evaluación (HU-26 Criterio 3)
    const nuevosIds = new Set(nuevaLista.map((u) => u.id));
    const intentaQuitarCompletado = [...idsCompletados].some(
      (id) => !nuevosIds.has(id)
    );

    if (intentaQuitarCompletado) {
      setErrorMsg(
        "No se puede retirar a un jurado que ya registró su evaluación definitiva."
      );
      return;
    }

    if (nuevaLista.length > 3) return;
    setSeleccionados(nuevaLista);
  };

  const handleConfirmar = async () => {
    if (!validacionZod.success) {
      setErrorMsg(validacionZod.error);
      return;
    }

    try {
      setGuardando(true);
      setErrorMsg("");
      const resultado = await assignArticleEvaluators(
        articulo.id,
        validacionZod.ids
      );
      if (onSuccess) onSuccess(resultado);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || "Error al guardar la asignación de jurados.");
    } finally {
      setGuardando(false);
    }
  };

  const obtenerEspecialidad = (usuario) => {
    if (typeof usuario.especialidad === "string" && usuario.especialidad.trim()) {
      return usuario.especialidad;
    }
    if (usuario.especialidad?.nombre) {
      return usuario.especialidad.nombre;
    }
    if (Array.isArray(usuario.lineas_tematicas) && usuario.lineas_tematicas.length > 0) {
      return usuario.lineas_tematicas.map((l) => l.nombre || l).join(", ");
    }
    return "Sin especialidad registrada";
  };

  const obtenerCargaActual = (usuario) =>
    usuario.articulos_asignados ??
    usuario.revisiones_pendientes ??
    usuario.carga_actual ??
    0;

  return (
    <Dialog
      open={open}
      onClose={guardando ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ pb: 1 }}>
        Asignar o reasignar jurados
        {articulo?.titulo && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Artículo: <strong>{articulo.titulo}</strong>
          </Typography>
        )}
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Alert severity="info" variant="outlined">
            Selecciona exactamente <strong>3 miembros del Comité Científico</strong>.
            {idsCompletados.size > 0 &&
              " Los jurados con candado ya entregaron su evaluación y están bloqueados."}
          </Alert>

          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg("")}>
              {errorMsg}
            </Alert>
          )}

          <Autocomplete
            multiple
            disableClearable
            id="autocomplete-evaluadores-hu26"
            options={evaluadoresDisponibles}
            value={seleccionados}
            onChange={handleChangeEvaluadores}
            loading={cargandoEvaluadores}
            disableCloseOnSelect
            isOptionEqualToValue={(option, value) => option.id === value.id}
            getOptionLabel={(option) =>
              `${option.nombres || ""} ${option.apellidos || ""} (${option.correo || ""})`.trim()
            }
            filterOptions={(options, state) => {
              const q = state.inputValue.trim().toLowerCase();
              if (!q) return options;
              return options.filter((opt) => {
                const nombre = `${opt.nombres || ""} ${opt.apellidos || ""}`.toLowerCase();
                const correo = (opt.correo || "").toLowerCase();
                const esp = obtenerEspecialidad(opt).toLowerCase();
                return (
                  nombre.includes(q) || correo.includes(q) || esp.includes(q)
                );
              });
            }}
            getOptionDisabled={(option) => {
              const autorId =
                articulo?.autor_responsable?.id || articulo?.autor_responsable_id;
              const esConflicto =
                option.id === autorId ||
                correosAutores.has((option.correo || "").toLowerCase());
              const yaElegido = seleccionados.some((s) => s.id === option.id);
              const cupoCompleto = seleccionados.length >= 3 && !yaElegido;

              return esConflicto || cupoCompleto;
            }}
            renderOption={(props, option) => {
              const { key, ...restProps } = props;
              const autorId =
                articulo?.autor_responsable?.id || articulo?.autor_responsable_id;
              const esConflicto =
                option.id === autorId ||
                correosAutores.has((option.correo || "").toLowerCase());
              const carga = obtenerCargaActual(option);

              return (
                <Box
                  component="li"
                  key={key}
                  {...restProps}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    width: "100%",
                    py: 1,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Box sx={{ pr: 1 }}>
                    <Typography variant="subtitle2">
                      {option.nombres} {option.apellidos}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                    >
                      {option.correo}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="primary.main"
                      fontWeight={600}
                      display="block"
                    >
                      Especialidad: {obtenerEspecialidad(option)}
                    </Typography>
                    {esConflicto && (
                      <Typography variant="caption" color="error" display="block">
                        Conflicto de interés (Autor / Coautor del artículo)
                      </Typography>
                    )}
                  </Box>

                  <Chip
                    size="small"
                    icon={<AssignmentTurnedInIcon fontSize="small" />}
                    label={`${carga} ${carga === 1 ? "asignado" : "asignados"}`}
                    color={carga >= 5 ? "warning" : "default"}
                    variant="outlined"
                  />
                </Box>
              );
            }}
            renderValue={(tagValue, getItemProps) =>
              tagValue.map((option, index) => {
                const { key, ...itemProps } = getItemProps({ index });
                const bloqueado = idsCompletados.has(option.id);
                const esp = obtenerEspecialidad(option);

                return (
                  <Tooltip
                    key={key}
                    title={
                      bloqueado
                        ? `Evaluación ya entregada (Bloqueado) • ${esp}`
                        : `Especialidad: ${esp}`
                    }
                  >
                    <Chip
                      {...itemProps}
                      icon={bloqueado ? <LockIcon fontSize="small" /> : <PersonIcon />}
                      label={`${option.nombres} ${option.apellidos} · ${esp}`}
                      color={bloqueado ? "success" : "primary"}
                      variant={bloqueado ? "filled" : "outlined"}
                      onDelete={bloqueado ? undefined : itemProps.onDelete}
                    />
                  </Tooltip>
                );
              })
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label={`Jurados seleccionados (${seleccionados.length}/3)`}
                placeholder={
                  seleccionados.length < 3
                    ? "Buscar por nombre, correo o especialidad..."
                    : "Terna completa (3/3)"
                }
                helperText={
                  seleccionados.length < 3
                    ? `Selecciona ${3 - seleccionados.length} jurado(s) más para habilitar el guardado.`
                    : "Terna completa. Puedes confirmar la asignación."
                }
              />
            )}
          />

          {/* Chips destacados de especialidad de la terna seleccionada (HU-26.2b) */}
          {seleccionados.length > 0 && (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1.5,
                bgcolor: "grey.50",
                border: "1px solid",
                borderColor: validacionZod.success ? "success.light" : "divider",
              }}
            >
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={600}
                display="block"
                sx={{ mb: 1 }}
              >
                Especialidades cubiertas por la terna ({seleccionados.length}/3):
              </Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
                {seleccionados.map((ev) => (
                  <Chip
                    key={ev.id}
                    size="small"
                    icon={<SchoolIcon fontSize="small" />}
                    label={`${ev.nombres} ${ev.apellidos}: ${obtenerEspecialidad(ev)}`}
                    color={idsCompletados.has(ev.id) ? "success" : "secondary"}
                    variant="filled"
                  />
                ))}
              </Stack>
            </Box>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={guardando} color="inherit">
          Cancelar
        </Button>
        <Button
          onClick={handleConfirmar}
          variant="contained"
          disabled={guardando || !validacionZod.success}
          startIcon={
            guardando ? <CircularProgress size={18} color="inherit" /> : null
          }
        >
          {guardando ? "Guardando..." : "Confirmar terna"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}