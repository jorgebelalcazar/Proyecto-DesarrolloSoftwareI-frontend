import { useEffect, useState } from "react";
import { MenuItem, TextField } from "@mui/material";
import { fetchConferenceOptions } from "../services/dashboardService";

/**
 * Selector de edición de los dashboards (HU-44): "Todas las ediciones" o una
 * edición en particular. El dashboard la envía como ?conferencia=<id>.
 *
 * Props:
 *   - value:    id de la edición elegida, o null para "Todas las ediciones".
 *   - onChange: recibe el id elegido, o null.
 *   - disabled: bloquea el selector mientras el dashboard carga.
 *
 * Si la lista de ediciones no carga, el selector queda solo con "Todas las
 * ediciones" y el dashboard sigue funcionando.
 */
export default function DashboardConferenceFilter({ value, onChange, disabled = false }) {
  const [options, setOptions] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    fetchConferenceOptions({ signal: controller.signal })
      .then(setOptions)
      .catch(() => {
        // Sin la lista, se mantiene "Todas las ediciones": no bloquea el dashboard.
      });
    return () => controller.abort();
  }, []);

  return (
    <TextField
      select
      size="small"
      label="Edición"
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))}
      disabled={disabled}
      slotProps={{
        select: { displayEmpty: true },
        inputLabel: { shrink: true },
      }}
      sx={{
        minWidth: 210,
        "& .MuiOutlinedInput-root": { borderRadius: 2, height: 36, fontSize: "0.85rem" },
      }}
    >
      <MenuItem value="">Todas las ediciones</MenuItem>
      {options.map((opcion) => (
        <MenuItem key={opcion.id} value={opcion.id}>
          {opcion.nombre}
        </MenuItem>
      ))}
    </TextField>
  );
}
