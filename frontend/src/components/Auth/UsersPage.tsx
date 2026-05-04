import React, { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
  Tab,
  Tabs,
  Checkbox,
  Breadcrumbs,
  Link,
  Grid,
  Card,
  CardContent,
} from "@mui/material";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Home as HomeIcon,
  Security as SecurityIcon,
  Save as SaveIcon,
  ArrowBack as ArrowBackIcon,
  Key as KeyIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { authService } from "@services/auth.service";
import toast from "react-hot-toast";

interface User {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  last_login?: string;
}

interface TablePermission {
  table_name: string;
  can_view: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [tables, setTables] = useState<string[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [openPermissionsDialog, setOpenPermissionsDialog] = useState(false);
  const [openPasswordDialog, setOpenPasswordDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [permissions, setPermissions] = useState<TablePermission[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [formData, setFormData] = useState({
    username: "",
    full_name: "",
    email: "",
    password: "",
    role: "viewer",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    loadUsers();
    loadTables();
  }, []);

  const loadUsers = async () => {
    try {
      const response = await fetch("http://localhost:8002/auth/users", {
        headers: {
          Authorization: `Bearer ${authService.getToken()}`,
        },
      });
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      console.error("Error loading users:", err);
    }
  };

  const loadTables = async () => {
    try {
      const response = await fetch(
        "http://localhost:8002/auth/permissions/tables",
      );
      const data = await response.json();
      setTables(data.tables);
    } catch (err) {
      console.error("Error loading tables:", err);
    }
  };

  const loadUserPermissions = async (userId: string) => {
    setLoadingPermissions(true);
    try {
      const response = await fetch(
        `http://localhost:8002/auth/permissions/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        },
      );
      const data = await response.json();
      console.log("Loaded permissions:", data);
      setPermissions(data);
    } catch (err) {
      console.error("Error loading permissions:", err);
    } finally {
      setLoadingPermissions(false);
    }
  };

  // Открытие формы создания пользователя
  const handleOpenCreate = () => {
    setDialogMode("create");
    setEditingUser(null);
    setFormData({
      username: "",
      full_name: "",
      email: "",
      password: "",
      role: "viewer",
    });
    setOpenDialog(true);
  };

  // Открытие формы редактирования роли
  const handleOpenEdit = (user: User) => {
    setDialogMode("edit");
    setEditingUser(user);
    setFormData({
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      password: "",
      role: user.role,
    });
    setOpenDialog(true);
  };

  // Открытие диалога смены пароля
  const handleOpenPassword = (user: User) => {
    setEditingUser(user);
    setPasswordData({ newPassword: "", confirmPassword: "" });
    setOpenPasswordDialog(true);
  };

  // Открытие диалога прав доступа
  const handleOpenPermissions = async (user: User) => {
    setSelectedUser(user);
    await loadUserPermissions(user.id);
    setOpenPermissionsDialog(true);
  };

  // Создание нового пользователя
  const handleCreateUser = async () => {
    try {
      if (!formData.username || !formData.full_name || !formData.password) {
        setError("Заполните все обязательные поля");
        return;
      }

      const response = await fetch("http://localhost:8002/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authService.getToken()}`,
        },
        body: JSON.stringify({
          username: formData.username,
          full_name: formData.full_name,
          email: `${formData.username}@example.com`, // Автоматический email
          password: formData.password,
          role: formData.role,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success("Пользователь создан");
        setOpenDialog(false);
        loadUsers();
        setError("");
      } else {
        setError(data.detail || "Ошибка создания");
        toast.error(data.detail || "Ошибка создания");
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    }
  };

  // Обновление роли пользователя
  const handleUpdateRole = async () => {
    if (!editingUser) return;

    try {
      const response = await fetch(
        `http://localhost:8002/auth/users/${editingUser.id}/role?role=${formData.role}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        },
      );

      if (response.ok) {
        toast.success("Роль пользователя обновлена");
        setOpenDialog(false);
        loadUsers();
        setError("");
      } else {
        const error = await response.json();
        setError(error.detail || "Ошибка обновления роли");
        toast.error(error.detail || "Ошибка обновления роли");
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    }
  };

  // Смена пароля
  const handleChangePassword = async () => {
    if (!editingUser) return;

    if (!passwordData.newPassword) {
      toast.error("Введите новый пароль");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("Пароли не совпадают");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error("Пароль должен содержать минимум 6 символов");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:8002/auth/users/${editingUser.id}/password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify({ password: passwordData.newPassword }),
        },
      );

      if (response.ok) {
        toast.success("Пароль успешно изменен");
        setOpenPasswordDialog(false);
        setPasswordData({ newPassword: "", confirmPassword: "" });
      } else {
        const error = await response.json();
        toast.error(error.detail || "Ошибка смены пароля");
      }
    } catch (err) {
      toast.error("Ошибка при смене пароля");
    }
  };

  // Удаление пользователя
  const handleDeleteUser = async (userId: string, username: string) => {
    if (username === "admin") {
      toast.error("Нельзя удалить администратора");
      return;
    }

    if (window.confirm(`Удалить пользователя ${username}?`)) {
      try {
        const response = await fetch(
          `http://localhost:8002/auth/users/${userId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${authService.getToken()}`,
            },
          },
        );

        if (response.ok) {
          toast.success("Пользователь удален");
          loadUsers();
        } else {
          const error = await response.json();
          toast.error(error.detail || "Ошибка удаления");
        }
      } catch (err) {
        toast.error("Ошибка при удалении");
      }
    }
  };

  // Сохранение прав доступа
  const handleSavePermissions = async () => {
    if (!selectedUser) return;

    try {
      for (const perm of permissions) {
        await fetch(
          `http://localhost:8002/auth/permissions/${selectedUser.id}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authService.getToken()}`,
            },
            body: JSON.stringify(perm),
          },
        );
      }
      toast.success("Права сохранены");
      setOpenPermissionsDialog(false);
    } catch (err) {
      toast.error("Ошибка при сохранении прав");
    }
  };

  // Общий обработчик для диалога пользователя
  const handleSubmit = () => {
    if (dialogMode === "create") {
      handleCreateUser();
    } else {
      handleUpdateRole();
    }
  };

  const updatePermission = (
    tableName: string,
    field: keyof TablePermission,
    value: boolean,
  ) => {
    setPermissions((prev) =>
      prev.map((p) =>
        p.table_name === tableName ? { ...p, [field]: value } : p,
      ),
    );
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return { bg: "#FFEBEE", color: "#C62828", label: "Администратор" };
      case "responsible":
        return { bg: "#E3F2FD", color: "#1976D2", label: "Ответственный" };
      default:
        return { bg: "#F5F5F5", color: "#616161", label: "Наблюдатель" };
    }
  };

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link
          underline="hover"
          color="inherit"
          onClick={() => navigate("/")}
          sx={{ cursor: "pointer", display: "flex", alignItems: "center" }}
        >
          <HomeIcon sx={{ mr: 0.5, fontSize: 18 }} />
          Главная
        </Link>
        <Typography
          color="primary"
          sx={{ display: "flex", alignItems: "center" }}
        >
          <SecurityIcon sx={{ mr: 0.5, fontSize: 18 }} />
          Управление пользователями
        </Typography>
      </Breadcrumbs>

      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenCreate}
        >
          Добавить пользователя
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Имя пользователя</TableCell>
              <TableCell>Полное имя</TableCell>
              <TableCell>Роль</TableCell>
              <TableCell align="center">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>{user.username}</TableCell>
                <TableCell>{user.full_name}</TableCell>
                <TableCell>
                  <Chip
                    label={getRoleColor(user.role).label}
                    sx={{
                      bgcolor: getRoleColor(user.role).bg,
                      color: getRoleColor(user.role).color,
                    }}
                    size="small"
                  />
                </TableCell>
                <TableCell align="center">
                  <IconButton
                    onClick={() => handleOpenEdit(user)}
                    size="small"
                    title="Редактировать роль"
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    onClick={() => handleOpenPassword(user)}
                    size="small"
                    title="Сменить пароль"
                  >
                    <KeyIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    onClick={() => handleOpenPermissions(user)}
                    size="small"
                    color="primary"
                    title="Настроить права"
                  >
                    <SecurityIcon fontSize="small" />
                  </IconButton>
                  {user.username !== "admin" && (
                    <IconButton
                      onClick={() => handleDeleteUser(user.id, user.username)}
                      size="small"
                      color="error"
                      title="Удалить"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Диалог создания/редактирования пользователя */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {dialogMode === "create"
            ? "➕ Новый пользователь"
            : "✏️ Редактирование роли"}
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            fullWidth
            label="Имя пользователя"
            value={formData.username}
            onChange={(e) =>
              setFormData({ ...formData, username: e.target.value })
            }
            margin="normal"
            disabled={dialogMode === "edit"}
            required
          />
          <TextField
            fullWidth
            label="Полное имя"
            value={formData.full_name}
            onChange={(e) =>
              setFormData({ ...formData, full_name: e.target.value })
            }
            margin="normal"
            required
          />
          {dialogMode === "create" && (
            <TextField
              fullWidth
              label="Пароль"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              margin="normal"
              required
            />
          )}
          <FormControl fullWidth margin="normal">
            <InputLabel>Роль</InputLabel>
            <Select
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value })
              }
              label="Роль"
            >
              <MenuItem value="admin">Администратор</MenuItem>
              <MenuItem value="responsible">Ответственный</MenuItem>
              <MenuItem value="viewer">Наблюдатель</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Отмена</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            sx={{ bgcolor: "#C17A60" }}
          >
            {dialogMode === "create" ? "Создать" : "Сохранить"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог смены пароля */}
      <Dialog
        open={openPasswordDialog}
        onClose={() => setOpenPasswordDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Смена пароля для пользователя {editingUser?.username}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Новый пароль"
            type="password"
            value={passwordData.newPassword}
            onChange={(e) =>
              setPasswordData({ ...passwordData, newPassword: e.target.value })
            }
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Подтверждение пароля"
            type="password"
            value={passwordData.confirmPassword}
            onChange={(e) =>
              setPasswordData({
                ...passwordData,
                confirmPassword: e.target.value,
              })
            }
            margin="normal"
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPasswordDialog(false)}>Отмена</Button>
          <Button
            onClick={handleChangePassword}
            variant="contained"
            sx={{ bgcolor: "#C17A60" }}
          >
            Сменить пароль
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог прав доступа */}
      <Dialog
        open={openPermissionsDialog}
        onClose={() => setOpenPermissionsDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Права доступа для {selectedUser?.full_name}
          <Typography variant="caption" display="block" color="text.secondary">
            Роль: {selectedUser && getRoleColor(selectedUser.role).label}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Таблица</TableCell>
                  <TableCell align="center">Просмотр</TableCell>
                  <TableCell align="center">Редактирование</TableCell>
                  <TableCell align="center">Удаление</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tables.map((table) => {
                  const perm = permissions.find(
                    (p) => p.table_name === table,
                  ) || {
                    table_name: table,
                    can_view: false,
                    can_edit: false,
                    can_delete: false,
                  };
                  return (
                    <TableRow key={table}>
                      <TableCell>{table}</TableCell>
                      <TableCell align="center">
                        <Checkbox
                          checked={perm.can_view}
                          onChange={(e) =>
                            updatePermission(
                              table,
                              "can_view",
                              e.target.checked,
                            )
                          }
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Checkbox
                          checked={perm.can_edit}
                          onChange={(e) =>
                            updatePermission(
                              table,
                              "can_edit",
                              e.target.checked,
                            )
                          }
                          disabled={!perm.can_view}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Checkbox
                          checked={perm.can_delete}
                          onChange={(e) =>
                            updatePermission(
                              table,
                              "can_delete",
                              e.target.checked,
                            )
                          }
                          disabled={!perm.can_edit}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPermissionsDialog(false)}>
            Отмена
          </Button>
          <Button
            onClick={handleSavePermissions}
            variant="contained"
            sx={{ bgcolor: "#C17A60" }}
          >
            Сохранить права
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
