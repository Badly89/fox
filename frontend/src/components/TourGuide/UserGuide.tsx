import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Tabs,
  Tab,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  IconButton,
} from "@mui/material";
import {
  Close as CloseIcon,
  ExpandMore as ExpandMoreIcon,
  TableChart as TableIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Print as PrintIcon,
  Settings as SettingsIcon,
  Security as SecurityIcon,
  Help as HelpIcon,
  School as SchoolIcon,
} from "@mui/icons-material";

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div hidden={value !== index} {...other}>
      {value === index && <Box sx={{ p: 2 }}>{children}</Box>}
    </div>
  );
}

interface UserGuideProps {
  open: boolean;
  onClose: () => void;
}

export const UserGuide: React.FC<UserGuideProps> = ({ open, onClose }) => {
  const [tabValue, setTabValue] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={1}>
            <SchoolIcon sx={{ color: "#C17A60" }} />
            <Typography variant="h6">Руководство пользователя</Typography>
          </Box>
          <Button
            size="small"
            onClick={() => {
              const printContent = document.getElementById("guide-content");
              if (printContent) {
                const printWindow = window.open("", "_blank");
                printWindow?.document.write(`
                  <!DOCTYPE html>
                  <html>
                    <head><title>Руководство пользователя</title><meta charset="utf-8" /></head>
                    <body>${printContent.innerHTML}</body>
                  </html>
                `);
                printWindow?.print();
              }
            }}
          >
            🖨️ Печать
          </Button>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent dividers id="guide-content">
        <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="🚀 Быстрый старт" />
            <Tab label="📋 Работа с данными" />
            <Tab label="🔧 Настройки" />
            <Tab label="❓ Частые вопросы" />
          </Tabs>
        </Box>

        {/* Быстрый старт */}
        <TabPanel value={tabValue} index={0}>
          <Typography variant="h6" gutterBottom>
            Вход в систему
          </Typography>
          <Typography variant="body2" paragraph>
            1. Откройте браузер и перейдите по адресу{" "}
            <strong>http://10.87.0.59:4444</strong>
            <br />
            2. Введите ваше имя пользователя и пароль
            <br />
            3. Нажмите кнопку "Войти"
          </Typography>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" gutterBottom>
            Интерфейс системы
          </Typography>
          <List>
            <ListItem>
              <ListItemIcon>
                <TableIcon sx={{ color: "#C17A60" }} />
              </ListItemIcon>
              <ListItemText
                primary="Вкладки таблиц"
                secondary="Переключение между таблицами базы данных"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <SearchIcon sx={{ color: "#C17A60" }} />
              </ListItemIcon>
              <ListItemText
                primary="Поиск"
                secondary="Быстрый поиск по всем полям таблицы"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <AddIcon sx={{ color: "#C17A60" }} />
              </ListItemIcon>
              <ListItemText
                primary="Добавление записей"
                secondary="Создание новых документов"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <SettingsIcon sx={{ color: "#C17A60" }} />
              </ListItemIcon>
              <ListItemText
                primary="Настройки профиля"
                secondary="Смена пароля, тема оформления"
              />
            </ListItem>
          </List>
        </TabPanel>

        {/* Работа с данными */}
        <TabPanel value={tabValue} index={1}>
          <Typography variant="h6" gutterBottom>
            Просмотр данных
          </Typography>
          <Typography variant="body2" paragraph>
            Данные отображаются в виде таблицы. Вы можете:
          </Typography>
          <List>
            <ListItem>
              <ListItemIcon>📊</ListItemIcon>
              <ListItemText
                primary="Сортировка"
                secondary="Кликните на заголовок столбца для сортировки"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>🔍</ListItemIcon>
              <ListItemText
                primary="Поиск"
                secondary="Используйте поле поиска для фильтрации данных"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>📄</ListItemIcon>
              <ListItemText
                primary="Пагинация"
                secondary="Навигация по страницам в верхней части таблицы"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>📏</ListItemIcon>
              <ListItemText
                primary="Ширина столбцов"
                secondary="Перетаскивайте границы столбцов для изменения ширины"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>🔄</ListItemIcon>
              <ListItemText
                primary="Порядок столбцов"
                secondary="Перетаскивайте столбцы за иконку ⋮⋮"
              />
            </ListItem>
          </List>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" gutterBottom>
            Создание и редактирование
          </Typography>
          <List>
            <ListItem>
              <ListItemIcon>➕</ListItemIcon>
              <ListItemText
                primary="Добавление"
                secondary="Нажмите кнопку 'Добавить' в правом верхнем углу"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>✏️</ListItemIcon>
              <ListItemText
                primary="Редактирование"
                secondary="Кликните правой кнопкой мыши на строке → 'Редактировать'"
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>🗑️</ListItemIcon>
              <ListItemText
                primary="Удаление"
                secondary="Кликните правой кнопкой мыши на строке → 'Удалить'"
              />
            </ListItem>
          </List>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" gutterBottom>
            Печатные формы
          </Typography>
          <Typography variant="body2" paragraph>
            Для печати документа: кликните правой кнопкой мыши на строке →
            'Печатная форма'. Доступны форматы: печать, DOCX, JSON.
          </Typography>
        </TabPanel>

        {/* Настройки */}
        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom>
            Настройки профиля
          </Typography>
          <Typography variant="body2" paragraph>
            Для доступа к настройкам нажмите на аватар в правом верхнем углу →
            'Настройки'.
          </Typography>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography>🎨 Оформление</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2">
                - <strong>Тема</strong>: переключение между светлой и темной
                темой
                <br />- <strong>Цветовая схема</strong>: выбор основного цвета
                интерфейса
                <br />- <strong>Размер шрифта</strong>: маленький, средний или
                большой
              </Typography>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography>👤 Профиль</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2">
                - Изменение ФИО пользователя
                <br />- Смена пароля
              </Typography>
            </AccordionDetails>
          </Accordion>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" gutterBottom>
            Управление пользователями (только для администраторов)
          </Typography>
          <Typography variant="body2" paragraph>
            Администраторы могут управлять пользователями системы через пункт
            меню 'Управление пользователями'. Доступны действия:
            создание/удаление пользователей, назначение ролей, настройка прав
            доступа к таблицам.
          </Typography>
        </TabPanel>

        {/* Частые вопросы */}
        <TabPanel value={tabValue} index={3}>
          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography>❓ Как восстановить пароль?</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2">
                Обратитесь к администратору системы для сброса пароля.
              </Typography>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography>❓ Почему не сохраняется номер документа?</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2">
                Номер документа генерируется автоматически при создании записи.
                Проверьте, что поле "Номер регистрации" не редактируется
                вручную.
              </Typography>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography>❓ Как настроить отображение столбцов?</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2">
                Нажмите на иконку 📋 (Столбцы) в верхней панели и отметьте
                нужные для отображения столбцы.
              </Typography>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography>❓ Как изменить порядок столбцов?</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2">
                Перетащите заголовок столбца за иконку ⋮⋮ в нужное место.
              </Typography>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography>
                ❓ Что делать, если не отображаются связанные данные?
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2">
                Убедитесь, что в справочниках заполнены соответствующие
                значения. Связи отображаются автоматически.
              </Typography>
            </AccordionDetails>
          </Accordion>
        </TabPanel>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
      </DialogActions>
    </Dialog>
  );
};
