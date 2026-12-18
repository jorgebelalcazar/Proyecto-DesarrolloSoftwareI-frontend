import { useEffect, useRef, useState } from "react";
import {
  Alert, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogContentText, DialogTitle, Stack,
} from "@mui/material";
import PublishIcon from "@mui/icons-material/Publish";
import { useAuth } from "../context/AuthContext";
import { getAgendaPublicationStatus, publishAgenda } from "../services/intelligentAgendaService";

function serverMessages(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(serverMessages);
  if (value && typeof value === "object") return Object.values(value).flatMap(serverMessages);
  return [];
}

function publicationError(error) {
  if (!error?.response) return "No se pudo conectar con el servidor. Comprueba la conexión y consulta el estado antes de reintentar.";
  const { status, data } = error.response;
  if (status === 401) return "Tu sesión venció. Inicia sesión nuevamente para continuar.";
  if (status === 403) return "Solo el Comité Científico tiene permiso para publicar la agenda.";
  if (status >= 500) return "El servidor no pudo publicar la agenda. Intenta de nuevo más tarde.";
  const detail = serverMessages(data).join(" ");
  return detail || "La agenda no pudo publicarse. Verifica las sesiones y las ponencias con aval pendientes de horario.";
}

export default function AgendaPublicationActions({ sessions = null, published, setPublished, busy = false, setPublicationBusy }) {
  const { activeRole } = useAuth();
  const [statusError, setStatusError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const requestInFlight = useRef(false);

  useEffect(() => {
    let mounted = true;
    getAgendaPublicationStatus()
      .then((status) => { if (mounted) setPublished(status); })
      .catch(() => { if (mounted) setStatusError("No se pudo consultar el estado de la agenda."); });
    return () => { mounted = false; };
  }, [setPublished]);

  const refreshStatus = async () => {
    try {
      const status = await getAgendaPublicationStatus();
      setPublished(status);
      setStatusError(accepted && !status ? "La publicación fue aceptada, pero el estado aún no está confirmado." : "");
    } catch {
      setPublished(null);
      setStatusError("No se pudo consultar el estado de la agenda.");
    }
  };

  const confirmPublication = async () => {
    if (requestInFlight.current || busy || activeRole !== "COMITE" || published !== false || accepted) return;
    requestInFlight.current = true;
    setPublishing(true);
    setPublicationBusy?.(true);
    setRequestError("");
    try {
      await publishAgenda();
      setAccepted(true);
      setPublished(null);
      setDialogOpen(false);
      try {
        const status = await getAgendaPublicationStatus();
        setPublished(status);
        setStatusError(status ? "" : "La publicación fue aceptada, pero el estado aún no está confirmado.");
      } catch {
        setPublished(null);
        setStatusError("La publicación fue aceptada, pero no se pudo verificar su estado.");
      }
    } catch (error) {
      if (!error?.response) {
        setPublished(null);
        setDialogOpen(false);
        setStatusError(publicationError(error));
      } else {
        setRequestError(publicationError(error));
      }
    } finally {
      requestInFlight.current = false;
      setPublishing(false);
      setPublicationBusy?.(false);
    }
  };

  const total = (sessions || []).reduce((count, session) => count + (session.presentaciones?.length || 0), 0);
  const canPublish = activeRole === "COMITE" && published === false && !accepted && sessions !== null;

  return (
    <Stack spacing={1.5} sx={{ alignItems: "flex-start" }}>
      {published === true && <Chip label="Publicada" color="success" size="small" />}
      {canPublish && (
        <Button
          variant="contained" startIcon={<PublishIcon />} disabled={publishing || busy || sessions.length === 0}
          onClick={() => { setRequestError(""); setDialogOpen(true); }}
          sx={{ textTransform: "none", borderRadius: 2, bgcolor: "#2859d8" }}
        >
          Publicar Agenda
        </Button>
      )}
      {canPublish && sessions.length === 0 && <Alert severity="info">No hay sesiones programadas para publicar.</Alert>}
      {statusError && activeRole === "COMITE" && (
        <Alert severity="warning" action={<Button color="inherit" onClick={refreshStatus}>Consultar estado</Button>}>
          {statusError}
        </Alert>
      )}
      <Dialog open={dialogOpen} onClose={publishing ? undefined : () => setDialogOpen(false)} fullWidth maxWidth="sm" aria-labelledby="publish-agenda-title">
        <DialogTitle id="publish-agenda-title">Confirmar publicación de agenda</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <DialogContentText>La agenda se hará visible oficialmente. Hay {total} {total === 1 ? "ponencia agendada" : "ponencias agendadas"}.</DialogContentText>
            {requestError && <Alert severity="error">{requestError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={publishing}>Cancelar</Button>
          <Button variant="contained" onClick={confirmPublication} disabled={publishing || busy}
            startIcon={publishing ? <CircularProgress size={18} color="inherit" /> : undefined}>
            {publishing ? "Publicando..." : "Confirmar publicación"}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
