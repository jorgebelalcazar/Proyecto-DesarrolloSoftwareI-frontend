import { useEffect, useMemo, useState, useRef } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import ClearIcon from "@mui/icons-material/Clear";
import EditIcon from "@mui/icons-material/Edit";
import PersonOffIcon from "@mui/icons-material/PersonOff";

const ROLE_PILL_STYLES = {
  ADMIN: {
    label: "Administrador",
    bgcolor: "#fee2e2",
    color: "#b91c1c",
  },
  COMITE: {
    label: "Comité científico",
    bgcolor: "#e0e7ff",
    color: "#3730a3",
  },
  AUTOR: {
    label: "Autor",
    bgcolor: "#dcfce7",
    color: "#15803d",
  },
};

const DEFAULT_FILTERS = {
  search: "",
  rol: "TODOS",
  activo: "TODOS",
};

const normalizeRoles = (roles = []) =>
  roles.map((rol) => (typeof rol === "string" ? rol : rol?.nombre || "")).filter(Boolean);

function renderRoles(roles = []) {
  const normalized = normalizeRoles(roles);

  if (!normalized.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        Sin roles
      </Typography>
    );
  }

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
      {normalized.map((rol) => {
        const style = ROLE_PILL_STYLES[rol] || {
          label: rol,
          bgcolor: "#f1f5f9",
          color: "#475569",
        };
        return (
          <Chip
            key={rol}
            label={style.label}
            size="small"
            sx={{
              bgcolor: style.bgcolor,
              color: style.color,
              fontWeight: 600,
              fontSize: "0.75rem",
              height: 24,
              borderRadius: "999px",
            }}
          />
        );
      })}
    </Box>
  );
}

function renderEspecialidades(especialidades = []) {
  if (!Array.isArray(especialidades) || !especialidades.length) {
    return (
      <Typography variant="body2" sx={{ color: "#94a3b8" }}>
        No aplica
      </Typography>
    );
  }

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
      {especialidades.map((esp, index) => {
        const label = typeof esp === "string" ? esp : esp?.nombre || "";
        if (!label) return null;

        return (
          <Chip
            key={esp?.id ?? `${label}-${index}`}
            label={label}
            size="small"
            sx={{
              bgcolor: "#f1f5f9",
              color: "#334155",
              fontWeight: 500,
              fontSize: "0.72rem",
              height: 22,
            }}
          />
        );
      })}
    </Box>
  );
}

export default function UsersDirectoryTable({
  users = [],
  loading = false,
  error = "",
  filters = { search: "", rol: "TODOS", activo: "TODOS" },
  onFiltersChange,
  onRefresh,
  onEditUser,
  onDeactivateUser,
  headerActions = null,
}) {
  const [userToDeactivate, setUserToDeactivate] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState("");

  const [searchInput, setSearchInput] = useState(filters.search || "");
  const [orderBy, setOrderBy] = useState("nombres");
  const [order, setOrder] = useState("asc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const debounceTimerRef = useRef(null);

  const hasActionsColumn = Boolean(onEditUser || onDeactivateUser);

  const getDisplayName = (u) =>
    u?.nombre || `${u?.nombres || ""} ${u?.apellidos || ""}`.trim() || u?.correo;

  const handleConfirmDeactivate = async () => {
    if (!userToDeactivate || !onDeactivateUser) return;
    setDeactivating(true);
    setDeactivateError("");
    try {
      await onDeactivateUser(userToDeactivate.id);
      setUserToDeactivate(null);
    } catch (err) {
      setDeactivateError(
        err.response?.data?.detail ||
          "No se pudo dar de baja al usuario. Intenta de nuevo."
      );
    } finally {
      setDeactivating(false);
    }
  };

  useEffect(() => {
    setSearchInput(filters.search || "");
  }, [filters.search]);

  useEffect(() => {
    debounceTimerRef.current = setTimeout(() => {
      if (searchInput !== (filters.search || "")) {
        setPage(0);
        onFiltersChange?.({
          ...filters,
          search: searchInput,
        });
      }
    }, 400);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchInput, filters, onFiltersChange]);

  const handleRoleChange = (event) => {
    setPage(0);
    onFiltersChange?.({
      ...filters,
      rol: event.target.value,
    });
  };

  const handleStatusChange = (event) => {
    setPage(0);
    onFiltersChange?.({
      ...filters,
      activo: event.target.value,
    });
  };

  const handleClearFilters = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setSearchInput(DEFAULT_FILTERS.search);
    setRowsPerPage(10);
    setPage(0);
    setOrderBy("nombres");
    setOrder("asc");

    const hasAppliedCriteria =
      (filters.search || "") !== DEFAULT_FILTERS.search ||
      (filters.rol || "TODOS") !== DEFAULT_FILTERS.rol ||
      (filters.activo || "TODOS") !== DEFAULT_FILTERS.activo;

    if (hasAppliedCriteria) {
      onFiltersChange?.({ ...DEFAULT_FILTERS });
    } else {
      onRefresh?.();
    }
  };

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    (filters.rol && filters.rol !== DEFAULT_FILTERS.rol) ||
    (filters.activo && filters.activo !== DEFAULT_FILTERS.activo);

  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      const valA = (a[orderBy] || "").toString().toLowerCase();
      const valB = (b[orderBy] || "").toString().toLowerCase();
      if (valA < valB) return order === "asc" ? -1 : 1;
      if (valA > valB) return order === "asc" ? 1 : -1;
      return 0;
    });
  }, [users, orderBy, order]);

  const paginatedUsers = useMemo(() => {
    const start = page * rowsPerPage;
    return sortedUsers.slice(start, start + rowsPerPage);
  }, [sortedUsers, page, rowsPerPage]);

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          overflow: "hidden",
          borderRadius: 3,
          border: "1px solid #e2e8f0",
          bgcolor: "#ffffff",
        }}
      >
        {/* Cabecera y filtros */}
        <Box sx={{ p: { xs: 2.5, md: 3 } }}>
          <Stack spacing={2.5} sx={{ width: "100%" }}>
            <Box
              sx={{
                width: "100%",
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                alignItems: { xs: "flex-start", sm: "center" },
                gap: 1.5,
              }}
            >
              <Box>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, color: "#0f172a", fontSize: "1.1rem" }}
                  >
                    Directorio de usuarios registrados
                  </Typography>
                  <Box
                    component="span"
                    sx={{
                      px: 1,
                      py: 0.2,
                      borderRadius: 1.5,
                      bgcolor: "#eff6ff",
                      color: "#2563eb",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                    }}
                  >
                    {sortedUsers.length}
                  </Box>
                </Stack>
                <Typography variant="body2" sx={{ color: "#64748b", mt: 0.25 }}>
                  Consulta los usuarios registrados y sus roles asignados.
                </Typography>
              </Box>

              <Stack
                direction="row"
                spacing={1.25}
                alignItems="center"
                sx={{ ml: { sm: "auto" } }}
              >
                {onRefresh && (
                  <Tooltip title="Recargar datos desde el servidor">
                    <span>
                      <IconButton
                        onClick={onRefresh}
                        disabled={loading}
                        sx={{
                          border: "1px solid #e2e8f0",
                          borderRadius: 2,
                          width: 40,
                          height: 40,
                          color: "#2563eb",
                          "&:hover": { bgcolor: "#f8fafc" },
                        }}
                      >
                        <RefreshIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                )}
                {headerActions}
              </Stack>
            </Box>

            {/* Filtros con etiquetas superiores */}
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", md: "flex-end" }}
              sx={{ width: "100%" }}
            >
              <Box sx={{ flexGrow: 1, minWidth: { xs: "100%", md: 280 } }}>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 600, color: "#334155", display: "block", mb: 0.6 }}
                >
                  Buscar usuario
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Buscar usuario"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      height: 40,
                      borderRadius: 2,
                      bgcolor: "#ffffff",
                      "& fieldset": { borderColor: "#e2e8f0" },
                      "&:hover fieldset": { borderColor: "#cbd5e1" },
                    },
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" sx={{ color: "#94a3b8" }} />
                      </InputAdornment>
                    ),
                    endAdornment: searchInput ? (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          aria-label="Limpiar texto de búsqueda"
                          onClick={() => setSearchInput("")}
                        >
                          <ClearIcon fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ) : null,
                  }}
                />
              </Box>

              <Box sx={{ minWidth: { xs: "100%", md: 190 } }}>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 600, color: "#334155", display: "block", mb: 0.6 }}
                >
                  Filtrar por rol
                </Typography>
                <FormControl fullWidth size="small">
                  <Select
                    value={filters.rol || "TODOS"}
                    onChange={handleRoleChange}
                    MenuProps={{ disableScrollLock: true }}
                    sx={{
                      height: 40,
                      borderRadius: 2,
                      bgcolor: "#ffffff",
                      "& .MuiOutlinedInput-notchedOutline": { borderColor: "#e2e8f0" },
                      "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#cbd5e1",
                      },
                    }}
                  >
                    <MenuItem value="TODOS">Todos los roles</MenuItem>
                    <MenuItem value="ADMIN">Administrador</MenuItem>
                    <MenuItem value="COMITE">Comité científico</MenuItem>
                    <MenuItem value="AUTOR">Autor</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <Box sx={{ minWidth: { xs: "100%", md: 180 } }}>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 600, color: "#334155", display: "block", mb: 0.6 }}
                >
                  Estado de cuenta
                </Typography>
                <FormControl fullWidth size="small">
                  <Select
                    value={filters.activo || "TODOS"}
                    onChange={handleStatusChange}
                    MenuProps={{ disableScrollLock: true }}
                    sx={{
                      height: 40,
                      borderRadius: 2,
                      bgcolor: "#ffffff",
                      "& .MuiOutlinedInput-notchedOutline": { borderColor: "#e2e8f0" },
                      "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#cbd5e1",
                      },
                    }}
                  >
                    <MenuItem value="TODOS">Todos los estados</MenuItem>
                    <MenuItem value="true">Activos</MenuItem>
                    <MenuItem value="false">Inactivos</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <Button
                variant="outlined"
                onClick={handleClearFilters}
                disabled={!hasActiveFilters || loading}
                sx={{
                  height: 40,
                  px: 2,
                  flexShrink: 0,
                  alignSelf: { xs: "stretch", md: "flex-end" },
                  borderRadius: 2,
                  borderColor: "#e2e8f0",
                  bgcolor: "#f8fafc",
                  color: "#475569",
                  fontWeight: 600,
                  textTransform: "none",
                  whiteSpace: "nowrap",
                  "&:hover": {
                    borderColor: "#cbd5e1",
                    bgcolor: "#f1f5f9",
                  },
                }}
              >
                Limpiar filtros
              </Button>
            </Stack>
          </Stack>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mx: 3, mb: 2, borderRadius: 2 }}>
            {error}
          </Alert>
        )}

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table size="medium" aria-label="Tabla de directorio de usuarios">
            <TableHead>
              <TableRow sx={{ bgcolor: "#f1f5f9" }}>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    letterSpacing: "0.04em",
                    color: "#64748b",
                    textTransform: "uppercase",
                    py: 1.5,
                    pl: 3,
                    whiteSpace: "nowrap",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <TableSortLabel
                    active={orderBy === "nombres"}
                    direction={orderBy === "nombres" ? order : "asc"}
                    onClick={() => handleRequestSort("nombres")}
                  >
                    Nombre completo
                  </TableSortLabel>
                </TableCell>

                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    letterSpacing: "0.04em",
                    color: "#64748b",
                    textTransform: "uppercase",
                    py: 1.5,
                    whiteSpace: "nowrap",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <TableSortLabel
                    active={orderBy === "correo"}
                    direction={orderBy === "correo" ? order : "asc"}
                    onClick={() => handleRequestSort("correo")}
                  >
                    Correo electrónico
                  </TableSortLabel>
                </TableCell>

                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    letterSpacing: "0.04em",
                    color: "#64748b",
                    textTransform: "uppercase",
                    py: 1.5,
                    whiteSpace: "nowrap",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <TableSortLabel
                    active={orderBy === "afiliacion"}
                    direction={orderBy === "afiliacion" ? order : "asc"}
                    onClick={() => handleRequestSort("afiliacion")}
                  >
                    Afiliación
                  </TableSortLabel>
                </TableCell>

                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    letterSpacing: "0.04em",
                    color: "#64748b",
                    textTransform: "uppercase",
                    py: 1.5,
                    whiteSpace: "nowrap",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  País
                </TableCell>

                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    letterSpacing: "0.04em",
                    color: "#64748b",
                    textTransform: "uppercase",
                    py: 1.5,
                    whiteSpace: "nowrap",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  Roles asignados
                </TableCell>

                {hasActionsColumn && (
                  <TableCell
                    align="right"
                    sx={{
                      fontWeight: 600,
                      fontSize: "0.75rem",
                      letterSpacing: "0.04em",
                      color: "#64748b",
                      textTransform: "uppercase",
                      py: 1.5,
                      pr: 3,
                      whiteSpace: "nowrap",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    Acciones
                  </TableCell>
                )}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={hasActionsColumn ? 6 : 5} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Consultando usuarios...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : paginatedUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={hasActionsColumn ? 6 : 5} align="center" sx={{ py: 5 }}>
                    <Typography variant="body2" color="text.secondary">
                      No se encontraron usuarios con los criterios seleccionados.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedUsers.map((user, index) => (
                  <TableRow
                    key={user.id || user.correo || index}
                    hover
                    sx={{
                      "& td": {
                        borderBottom: "1px solid #f1f5f9",
                        py: 2,
                        whiteSpace: "nowrap",
                      },
                    }}
                  >
                    <TableCell sx={{ pl: 3 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "#0f172a" }}>
                        {((user.nombres || "") + " " + (user.apellidos || "")).trim() || "—"}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ color: "#64748b", fontSize: "0.875rem" }}>
                      {user.correo || "—"}
                    </TableCell>

                    <TableCell sx={{ color: "#475569", fontSize: "0.875rem" }}>
                      {user.afiliacion || "—"}
                    </TableCell>

                    <TableCell sx={{ color: "#475569", fontSize: "0.875rem" }}>
                      {user.pais || "—"}
                    </TableCell>

                    <TableCell>{renderRoles(user.roles)}</TableCell>

                    {hasActionsColumn && (
                      <TableCell align="right" sx={{ pr: 3 }}>
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          {onEditUser && (
                            <Tooltip title="Editar usuario y roles">
                              <IconButton
                                size="small"
                                onClick={() => onEditUser(user)}
                                sx={{
                                  color: "#475569",
                                  border: "1px solid #e2e8f0",
                                  borderRadius: 1.5,
                                  "&:hover": { bgcolor: "#f8fafc", color: "#245CD6" },
                                }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {onDeactivateUser && user.activo !== false && (
                            <Tooltip title="Dar de baja">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setDeactivateError("");
                                  setUserToDeactivate(user);
                                }}
                                sx={{
                                  color: "#dc2626",
                                  border: "1px solid #fee2e2",
                                  borderRadius: 1.5,
                                  "&:hover": { bgcolor: "#fef2f2" },
                                }}
                              >
                                <PersonOffIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pie de tabla con conteo a la izquierda y paginación a la derecha */}
        <Box
          sx={{
            px: 3,
            py: 1,
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
          }}
        >
          <Typography variant="caption" sx={{ color: "#64748b" }}>
            {sortedUsers.length} usuarios encontrados
          </Typography>

          <TablePagination
            component="div"
            count={sortedUsers.length}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(event) => {
              setRowsPerPage(parseInt(event.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 25, 50]}
            labelRowsPerPage="Filas por página:"
            labelDisplayedRows={({ from, to, count }) =>
              from + "–" + to + " de " + (count !== -1 ? count : "más de " + to)
            }
            sx={{
              border: 0,
              ".MuiTablePagination-toolbar": { minHeight: 44, px: 0 },
              ".MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows": {
                fontSize: "0.75rem",
                color: "#64748b",
              },
            }}
          />
        </Box>
      </Paper>

      <Dialog
        open={Boolean(userToDeactivate)}
        onClose={() => !deactivating && setUserToDeactivate(null)}
        disableScrollLock
        aria-labelledby="deactivate-user-title"
        aria-describedby="deactivate-user-description"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle id="deactivate-user-title" fontWeight={700}>
          Confirmar baja de usuario
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="deactivate-user-description">
            {userToDeactivate && (
              <>
                ¿Confirmas que deseas desactivar a{" "}
                <strong>{getDisplayName(userToDeactivate)}</strong>
                {userToDeactivate.correo ? ` (${userToDeactivate.correo})` : ""}? Se
                revocará su acceso y se conservará su historial.
              </>
            )}
          </DialogContentText>
          {deactivateError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {deactivateError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setUserToDeactivate(null)}
            disabled={deactivating}
            sx={{ textTransform: "none" }}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirmDeactivate}
            color="error"
            variant="contained"
            disabled={deactivating}
            sx={{ textTransform: "none" }}
          >
            {deactivating ? "Procesando…" : "Confirmar baja"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}