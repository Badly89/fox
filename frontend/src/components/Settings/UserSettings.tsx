import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Divider,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip,
  Tab,
  Tabs,
} from "@mui/material";
import {
  Close as CloseIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  Person as PersonIcon,
  Palette as PaletteIcon,
  VpnKey as VpnKeyIcon,
} from "@mui/icons-material";
import { useThemeContext } from "@contexts/ThemeContext";
import { useAuth } from "@contexts/AuthContext";
import { authService } from "@services/auth.service";
import toast from "react-hot-toast";

interface UserSettingsProps {
  open: boolean;
  onClose: () => void;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div hidden={value !== index} {...other}>
      {value === index && <Box sx={{ pt: 2 }}>{children}</Box>}
    </div>
  );
}

const colorOptions = [
  { name: "Терракотовый", value: "#C17A60" },
  { name: "Синий", value: "#4A90E2" },
  { name: "Зеленый", value: "#5CB85C" },
  { name: "Фиолетовый", value: "#9B59B6" },
  { name: "Оранжевый", value: "#F39C12" },
];

export const UserSettings: React.FC<UserSettingsProps> = ({
  open,
  onClose,
}) => {
  const [tabValue, setTabValue] = useState(0);
  const {
    mode,
    fontSize,
    primaryColor,
    toggleTheme,
    setFontSize,
    setPrimaryColor,
    resetToDefaults,
  } = useThemeContext();
  const { user, logout } = useAuth();

  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [userData, setUserData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setMessage(null);
  };

  useEffect(() => {
    if (open && user) {
      setUserData({
        full_name: user.full_name || "",
        email: user.email || "",
      });
      setPasswordData({ newPassword: "", confirmPassword: "" });
      setMessage(null);
    }
  }, [open, user]);

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({ type: "error", text: "Новые пароли не совпадают" });
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setMessage({
        type: "error",
        text: "Пароль должен быть не менее 6 символов",
      });
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(
        `http://localhost:8002/auth/users/${user?.id}/password`,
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
        setMessage({ type: "success", text: "Пароль успешно изменен" });
        setPasswordData({ newPassword: "", confirmPassword: "" });
        setTimeout(() => {
          logout();
          window.location.href = "/login";
        }, 2000);
      } else {
        const error = await response.json();
        setMessage({
          type: "error",
          text: error.detail || "Ошибка смены пароля",
        });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Ошибка при смене пароля" });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(
        `http://localhost:8002/auth/users/${user?.id}/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify({ full_name: userData.full_name }),
        },
      );

      if (response.ok) {
        setMessage({ type: "success", text: "Данные обновлены" });
        const currentUser = authService.getUser();
        if (currentUser) {
          currentUser.full_name = userData.full_name;
          localStorage.setItem("user", JSON.stringify(currentUser));
        }
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        const error = await response.json();
        setMessage({
          type: "error",
          text: error.detail || "Ошибка обновления данных",
        });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Ошибка обновления данных" });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (
      window.confirm(
        "Сбросить все настройки темы? Это вернет исходные цвета и размеры.",
      )
    ) {
      resetToDefaults();
      toast.success("Настройки сброшены");
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">⚙️ Настройки</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          <Tab icon={<PersonIcon />} iconPosition="start" label="Профиль" />
          <Tab icon={<PaletteIcon />} iconPosition="start" label="Оформление" />
          <Tab icon={<VpnKeyIcon />} iconPosition="start" label="Пароль" />
        </Tabs>

        {/* Вкладка Профиль */}
        <TabPanel value={tabValue} index={0}>
          {message && message.type === "error" && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {message.text}
            </Alert>
          )}
          {message && message.type === "success" && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {message.text}
            </Alert>
          )}

          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Личная информация
          </Typography>

          <TextField
            fullWidth
            label="ФИО"
            value={userData.full_name}
            onChange={(e) =>
              setUserData({ ...userData, full_name: e.target.value })
            }
            margin="normal"
            size="small"
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={userData.email}
            margin="normal"
            size="small"
            disabled
          />
          <Button
            variant="contained"
            onClick={handleUpdateProfile}
            disabled={loading}
            sx={{ mt: 2, bgcolor: "#C17A60" }}
          >
            {loading ? <CircularProgress size={24} /> : "Сохранить изменения"}
          </Button>
        </TabPanel>

        {/* Вкладка Оформление */}
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Режим отображения
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  checked={mode === "dark"}
                  onChange={toggleTheme}
                  icon={<LightModeIcon />}
                  checkedIcon={<DarkModeIcon />}
                />
              }
              label={mode === "dark" ? "Темная тема" : "Светлая тема"}
            />
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Цветовая схема
            </Typography>
            <Box
              sx={{
                display: "flex",
                gap: 1,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              {colorOptions.map((color) => (
                <Tooltip key={color.value} title={color.name}>
                  <Box
                    onClick={() => setPrimaryColor(color.value)}
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: "50%",
                      backgroundColor: color.value,
                      cursor: "pointer",
                      border:
                        primaryColor === color.value
                          ? "3px solid #333"
                          : "1px solid #ccc",
                      "&:hover": { transform: "scale(1.1)" },
                      transition: "transform 0.2s",
                    }}
                  />
                </Tooltip>
              ))}
            </Box>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Размер шрифта
            </Typography>
            <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
              <Button
                variant={fontSize === "small" ? "contained" : "outlined"}
                onClick={() => setFontSize("small")}
                size="small"
              >
                Маленький
              </Button>
              <Button
                variant={fontSize === "medium" ? "contained" : "outlined"}
                onClick={() => setFontSize("medium")}
                size="small"
              >
                Средний
              </Button>
              <Button
                variant={fontSize === "large" ? "contained" : "outlined"}
                onClick={() => setFontSize("large")}
                size="small"
              >
                Большой
              </Button>
            </Box>
          </Box>

          <Button
            variant="outlined"
            color="error"
            onClick={handleReset}
            size="small"
          >
            Сбросить настройки темы
          </Button>
        </TabPanel>

        {/* Вкладка Пароль */}
        <TabPanel value={tabValue} index={2}>
          {message && message.type === "error" && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {message.text}
            </Alert>
          )}
          {message && message.type === "success" && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {message.text}
            </Alert>
          )}

          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Смена пароля
          </Typography>

          <TextField
            fullWidth
            label="Новый пароль"
            type="password"
            value={passwordData.newPassword}
            onChange={(e) =>
              setPasswordData({ ...passwordData, newPassword: e.target.value })
            }
            margin="normal"
            size="small"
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
            size="small"
          />
          <Button
            variant="contained"
            onClick={handleChangePassword}
            disabled={loading}
            sx={{ mt: 2, bgcolor: "#C17A60" }}
          >
            {loading ? <CircularProgress size={24} /> : "Сменить пароль"}
          </Button>
        </TabPanel>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
      </DialogActions>
    </Dialog>
  );
};
