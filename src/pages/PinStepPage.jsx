import { useState } from "react";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import MarkEmailReadOutlinedIcon from "@mui/icons-material/MarkEmailReadOutlined";
import CheckIcon from "@mui/icons-material/Check";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

export default function PinStepPage({ email, navigate }) {
  const [pin, setPin] = useState("");

  function handlePinChange(event) {
    setPin(event.target.value.replace(/\D/g, "").slice(0, 6));
  }

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        bgcolor: "#f4f7fb",
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Barra superior pública */}
      <Box
        component="header"
        sx={{
          width: "100%",
          bgcolor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          px: { xs: 2.5, md: 5 },
          py: 1.5,
          display: "flex",
          justifyContent: "flex-start",
          alignItems: "center",
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: "#245CD6",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 6px rgba(36, 92, 214, 0.25)",
            }}
          >
            <LayersRoundedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Box>
            <Typography
              variant="subtitle1"
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: 1.15,
                fontSize: "0.95rem",
              }}
            >
              Sistema de Gestión
            </Typography>
            <Typography
              variant="caption"
              sx={{
                fontFamily: FONT_FAMILY,
                color: "#64748b",
                fontWeight: 600,
                letterSpacing: "0.06em",
                fontSize: "0.62rem",
                display: "block",
                mt: 0.15,
              }}
            >
              CONGRESOS ACADÉMICOS
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Contenedor central */}
      <Box
        sx={{
          flexGrow: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: 2,
          py: 2.5,
        }}
      >
        <Card
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: 510,
            border: "1px solid #e2e8f0",
            borderRadius: 4,
            bgcolor: "#ffffff",
            boxShadow: "0 4px 24px rgba(15, 23, 42, 0.04)",
          }}
        >
          <CardContent
            sx={{
              p: { xs: 3.5, sm: 5 },
              "&:last-child": { pb: { xs: 3.5, sm: 4.5 } },
            }}
          >
            <Stack spacing={3}>
              {/* Indicador de pasos */}
              <Box
                aria-label="Paso 2 de 2"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: "#dcfce7",
                      color: "#15803d",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CheckIcon sx={{ fontSize: 15 }} />
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 600,
                      color: "#15803d",
                      fontSize: "0.7rem",
                    }}
                  >
                    SOLICITAR CÓDIGO
                  </Typography>
                </Stack>

                <Box sx={{ flexGrow: 1, height: "2px", bgcolor: "#245CD6" }} />

                <Stack direction="row" spacing={1} alignItems="center">
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: "#245CD6",
                      color: "#ffffff",
                      fontFamily: FONT_FAMILY,
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    2
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 700,
                      color: "#245CD6",
                      fontSize: "0.7rem",
                    }}
                  >
                    VERIFICAR CÓDIGO
                  </Typography>
                </Stack>
              </Box>

              {/* Encabezado */}
              <Box>
                <Box
                  component="span"
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.6,
                    px: 1.5,
                    py: 0.4,
                    borderRadius: 1.5,
                    bgcolor: "#eff6ff",
                    color: "#245CD6",
                    fontFamily: FONT_FAMILY,
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    mb: 1.5,
                  }}
                >
                  <MarkEmailReadOutlinedIcon sx={{ fontSize: 14 }} />
                  Paso 2 de 2
                </Box>

                <Typography
                  variant="h4"
                  component="h1"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    fontWeight: 800,
                    color: "#0f172a",
                    fontSize: "1.75rem",
                    letterSpacing: "-0.02em",
                  }}
                >
                  Revisa tu correo
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    color: "#64748b",
                    mt: 0.85,
                    lineHeight: 1.55,
                  }}
                >
                  Si encontramos una cuenta asociada a{" "}
                  <Box component="strong" sx={{ color: "#0f172a", fontWeight: 700 }}>
                    {email}
                  </Box>
                  , recibirás un código de seis dígitos. Escríbelo aquí para continuar.
                </Typography>
              </Box>

              {/* Campo PIN */}
              <Box>
                <Typography
                  variant="caption"
                  component="label"
                  htmlFor="recovery-pin"
                  sx={{
                    display: "block",
                    fontFamily: FONT_FAMILY,
                    fontWeight: 600,
                    color: "#1e293b",
                    mb: 0.85,
                    fontSize: "0.8rem",
                  }}
                >
                  Código de verificación <Box component="span">*</Box>
                </Typography>
                <TextField
                  id="recovery-pin"
                  name="pin"
                  fullWidth
                  size="small"
                  placeholder="000000"
                  value={pin}
                  onChange={handlePinChange}
                  inputProps={{
                    inputMode: "numeric",
                    autoComplete: "one-time-code",
                    pattern: "[0-9]{6}",
                    maxLength: 6,
                    style: {
                      fontFamily: FONT_FAMILY,
                      textAlign: "center",
                      letterSpacing: "0.45em",
                      fontWeight: 700,
                      fontSize: "1.2rem",
                    },
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      fontFamily: FONT_FAMILY,
                      borderRadius: 2,
                      bgcolor: "#ffffff",
                      "& fieldset": { borderColor: "#cbd5e1" },
                      "&:hover fieldset": { borderColor: "#94a3b8" },
                      "&.Mui-focused fieldset": { borderColor: "#245CD6" },
                    },
                    "& input": { py: 1.3 },
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    color: "#64748b",
                    display: "block",
                    mt: 1,
                  }}
                >
                  El código vence en 15 minutos.
                </Typography>
              </Box>

              <Alert
                severity="info"
                sx={{ fontFamily: FONT_FAMILY, borderRadius: 2, py: 0.75 }}
              >
                La validación se habilitará al integrar el backend de HU-07.
              </Alert>

              <Button
                type="button"
                variant="contained"
                size="large"
                disabled
                title="La verificación se habilitará al integrar HU-07"
                sx={{
                  fontFamily: FONT_FAMILY,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  letterSpacing: "-0.01em",
                  borderRadius: 2,
                  py: 1.35,
                  bgcolor: "#245CD6",
                  boxShadow: "none",
                  "&.Mui-disabled": {
                    bgcolor: "#e2e8f0",
                    color: "#64748b",
                  },
                }}
              >
                Validar código
              </Button>

              {/* Enlaces inferiores */}
              <Box sx={{ width: "100%", pt: 0.5 }}>
                <Divider sx={{ width: "100%", borderColor: "#f1f5f9", mb: 2 }} />
                <Box
                  sx={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 3.5,
                    flexWrap: "wrap",
                  }}
                >
                  <Button
                    type="button"
                    variant="text"
                    onClick={() => navigate("/recuperacion")}
                    sx={{
                      fontFamily: FONT_FAMILY,
                      textTransform: "none",
                      color: "#475569",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                      letterSpacing: "-0.01em",
                      p: 0,
                      minWidth: "auto",
                      "&:hover": {
                        bgcolor: "transparent",
                        textDecoration: "underline",
                      },
                    }}
                  >
                    Cambiar correo
                  </Button>

                  <Button
                    type="button"
                    variant="text"
                    onClick={() => navigate("/login")}
                    sx={{
                      fontFamily: FONT_FAMILY,
                      textTransform: "none",
                      color: "#245CD6",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                      letterSpacing: "-0.01em",
                      p: 0,
                      minWidth: "auto",
                      "&:hover": {
                        bgcolor: "transparent",
                        textDecoration: "underline",
                      },
                    }}
                  >
                    Volver al inicio de sesión
                  </Button>
                </Box>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Box>

      {/* Pie de página inferior izquierdo */}
      <Box
        component="footer"
        sx={{
          width: "100%",
          px: { xs: 2.5, md: 5 },
          py: 1.75,
        }}
      >
        <Typography
          variant="caption"
          sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
        >
          © 2026 nexo · Gestión académica conectada
        </Typography>
      </Box>
    </Box>
  );
}