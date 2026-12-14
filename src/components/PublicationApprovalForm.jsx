
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  publicationApprovalSchema,
} from "../validations/publicationApprovalSchema";

import {
  submitPublicationApproval,
} from "../services/publicationApprovalService";

function getErrorMessage(error) {
  const data = error?.response?.data;

  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (typeof data === "string") {
    return data;
  }

  if (Array.isArray(data?.non_field_errors)) {
    return data.non_field_errors.join(" ");
  }

  return "No fue posible registrar el aval. Inténtalo nuevamente.";
}

export default function PublicationApprovalForm({
  articleId,
  onSubmitted,
}) {
  const [decision, setDecision] = useState("");
  const [comentarios, setComentarios] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    setServerError("");

    const result = publicationApprovalSchema.safeParse({
      decision,
      comentarios,
    });

    if (!result.success) {
      const errors = {};

      result.error.issues.forEach((issue) => {
        const field = issue.path[0];

        if (field) {
          errors[field] = issue.message;
        }
      });

      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setComentarios(result.data.comentarios);
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!articleId) {
      setServerError("No se recibió el identificador del artículo.");
      setConfirmOpen(false);
      return;
    }

    setSubmitting(true);
    setServerError("");

    try {
      const response = await submitPublicationApproval(articleId, {
        decision,
        comentarios,
      });

      setConfirmOpen(false);
      onSubmitted?.(response);
    } catch (error) {
      setConfirmOpen(false);
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ width: "100%" }}
      >
        <Stack spacing={2}>
          <Typography variant="h6" fontWeight={700}>
            Aval de publicación
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Revisa los documentos y registra tu decisión sobre la publicación.
          </Typography>

          {serverError && (
            <Alert
              severity="error"
              onClose={() => setServerError("")}
            >
              {serverError}
            </Alert>
          )}

          <FormControl error={Boolean(fieldErrors.decision)}>
            <Typography fontWeight={600} gutterBottom>
              Decisión del jurado
            </Typography>

            <RadioGroup
              value={decision}
              onChange={(event) => {
                setDecision(event.target.value);
                setFieldErrors((previous) => ({
                  ...previous,
                  decision: "",
                }));
              }}
            >
              <FormControlLabel
                value="OTORGADO"
                control={<Radio />}
                label="Aprobado"
              />

              <FormControlLabel
                value="DENEGADO"
                control={<Radio />}
                label="Rechazado"
              />
            </RadioGroup>

            {fieldErrors.decision && (
              <FormHelperText>
                {fieldErrors.decision}
              </FormHelperText>
            )}
          </FormControl>

          <TextField
            label="Comentarios"
            value={comentarios}
            onChange={(event) => {
              setComentarios(event.target.value);
              setFieldErrors((previous) => ({
                ...previous,
                comentarios: "",
              }));
            }}
            multiline
            minRows={4}
            fullWidth
            required
            inputProps={{ maxLength: 5000 }}
            error={Boolean(fieldErrors.comentarios)}
            helperText={
              fieldErrors.comentarios ||
              `${comentarios.length}/5000 caracteres`
            }
            placeholder="Escribe los motivos de tu decisión..."
          />

          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
          >
            Revisar decisión
          </Button>
        </Stack>
      </Box>

      <Dialog
        open={confirmOpen}
        onClose={() => {
          if (!submitting) {
            setConfirmOpen(false);
          }
        }}
      >
        <DialogTitle>Confirmar aval de publicación</DialogTitle>

        <DialogContent>
          <DialogContentText>
            ¿Estás seguro de registrar esta decisión? Una vez enviada,
            quedará registrada para el artículo.
          </DialogContentText>

          <Stack spacing={1} sx={{ mt: 2 }}>
            <Typography>
              <strong>Decisión:</strong>{" "}
              {decision === "OTORGADO" ? "Aprobado" : "Rechazado"}
            </Typography>

            <Typography>
              <strong>Comentarios:</strong>
            </Typography>

            <Typography
              variant="body2"
              sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
            >
              {comentarios}
            </Typography>
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => setConfirmOpen(false)}
            disabled={submitting}
          >
            Volver
          </Button>

          <Button
            onClick={handleConfirm}
            variant="contained"
            disabled={submitting}
          >
            {submitting ? "Enviando..." : "Confirmar aval"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
