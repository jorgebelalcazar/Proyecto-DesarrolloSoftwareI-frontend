import { useEffect, useState } from "react";
import axios from "axios";
import { Alert, Button, Snackbar } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CreateUserDialog from "./CreateUserDialog";
import { useAuth } from "../context/AuthContext.jsx";

const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const API_ROOT = API_URL.endsWith("/api") ? API_URL : `${API_URL}/api`;

export default function CreateUserDialogPreview({ onUserCreated }) {
  const [abierto, setAbierto] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const [lineas, setLineas] = useState([]);
  const [loading, setLoading] = useState(false);
  const { activeRole } = useAuth();

  const rolesDisponibles =
    activeRole === "COMITE"
      ? ["Miembro del comité científico", "Autor"]
      : ["Administrador", "Miembro del comité científico", "Autor"];

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    axios
      .get(`${API_ROOT}/lineas-tematicas/`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          "X-Rol-Activo": activeRole || localStorage.getItem("active_role"),
        },
      })
      .then(({ data }) => setLineas(data.results || data))
      .catch(() => setError("No se pudieron cargar las líneas temáticas."));
  }, [activeRole]);

  const crearUsuario = async (datos) => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("access_token");
      const roles = datos.roles.map(
        (rol) =>
          ({
            Administrador: "ADMIN",
            "Miembro del comité científico": "COMITE",
            Autor: "AUTOR",
          }[rol] || rol)
      );
      const especialidades = datos.lineas
        .map((nombre) => lineas.find((linea) => linea.nombre === nombre)?.id)
        .filter((id) => id !== undefined);

      await axios.post(
        `${API_ROOT}/usuarios/crear/`,
        {
          correo: datos.correo,
          nombres: datos.nombres,
          apellidos: datos.apellidos,
          afiliacion: datos.afiliacion,
          pais: datos.pais,
          clave: datos.clave,
          roles,
          especialidades,
        },
        {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            "X-Rol-Activo": activeRole || localStorage.getItem("active_role"),
          },
        }
      );
      setAviso("La cuenta se creó correctamente.");
      setAbierto(false);
      onUserCreated?.();
    } catch (err) {
      const body = err.response?.data || {};
      setError(
        body.detail || Object.values(body).flat().join(" ") || "No se pudo crear la cuenta."
      );
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        variant="contained"
        startIcon={<AddIcon />}
        onClick={() => {
          setAviso("");
          setAbierto(true);
        }}
        sx={{
          bgcolor: "#2563eb",
          color: "#ffffff",
          textTransform: "none",
          fontWeight: 600,
          borderRadius: 2,
          px: 2.25,
          py: 1,
          boxShadow: "none",
          "&:hover": {
            bgcolor: "#1d4ed8",
            boxShadow: "none",
          },
        }}
      >
        Agregar usuario
      </Button>

      <CreateUserDialog
        open={abierto}
        onClose={() => {
          setAbierto(false);
          setError("");
        }}
        onCreateUser={crearUsuario}
        rolesDisponibles={rolesDisponibles}
        lineasDisponibles={lineas.map((linea) => linea.nombre)}
        loading={loading}
        error={error}
      />

      <Snackbar
        open={Boolean(aviso)}
        autoHideDuration={4000}
        onClose={() => setAviso("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setAviso("")}
          severity="success"
          variant="filled"
          sx={{ width: "100%" }}
        >
          {aviso}
        </Alert>
      </Snackbar>
    </>
  );
}