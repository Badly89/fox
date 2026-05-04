import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Stepper,
  Step,
  StepLabel,
  IconButton,
  Paper,
  Avatar,
  Fade,
  Chip,
} from "@mui/material";
import {
  Close as CloseIcon,
  NavigateNext as NextIcon,
  NavigateBefore as PrevIcon,
  School as SchoolIcon,
  MenuBook as GuideIcon,
  RestartAlt as RestartIcon,
  SmartToy as RobotIcon,
} from "@mui/icons-material";
import { useAuth } from "@contexts/AuthContext";
import toast from "react-hot-toast";

// Шаги тура
const tourSteps = [
  {
    title: "Добро пожаловать! 🦊",
    content:
      'Рады приветствовать вас в системе "Реестр документов". Давайте проведем краткий обзор возможностей.',
    target: "welcome",
    image: "🦊",
  },
  {
    title: "📋 Навигация по таблицам",
    content:
      "В верхней части экрана находятся вкладки со всеми доступными таблицами. Нажмите на любую вкладку, чтобы переключиться между таблицами.",
    target: "tabs",
  },
  {
    title: "📊 Таблица данных",
    content:
      "Здесь отображаются все записи выбранной таблицы. Вы можете сортировать данные, кликая на заголовки столбцов.",
    target: "table",
  },
  {
    title: "🔍 Поиск",
    content:
      "Используйте кнопку поиска 🔍 в правой части, чтобы быстро найти нужную запись по любому полю.",
    target: "search",
  },
  {
    title: "📝 Создание записи",
    content:
      'Нажмите на кнопку "➕ Добавить" в правом верхнем углу, чтобы создать новую запись. Поля с датой и номером заполнятся автоматически.',
    target: "add-button",
  },
  {
    title: "✏️ Редактирование",
    content:
      'Кликните правой кнопкой мыши на любой строке, чтобы открыть контекстное меню. Выберите "Редактировать" для изменения записи.',
    target: "table-row",
  },
  {
    title: "🖨️ Печать",
    content:
      "В контекстном меню также доступна печатная форма документа. Вы можете распечатать или экспортировать запись в DOCX или JSON.",
    target: "print",
  },
  {
    title: "⚙️ Настройки",
    content:
      "В меню пользователя (аватар в правом верхнем углу) вы можете изменить тему оформления, размер шрифта и сменить пароль.",
    target: "settings",
  },
  {
    title: "👥 Управление пользователями",
    content:
      "Администраторы могут управлять пользователями и их правами доступа к таблицам.",
    target: "admin",
  },
  {
    title: "Готово! 🎉",
    content:
      "Вы ознакомились с основными возможностями системы. Приятной работы!",
    target: "complete",
    isLast: true,
  },
];

interface TourGuideProps {
  open: boolean;
  onClose: () => void;
  onRestart?: () => void;
}

export const TourGuide: React.FC<TourGuideProps> = ({
  open,
  onClose,
  onRestart,
}) => {
  const [activeStep, setActiveStep] = useState(0);
  const [completed, setCompleted] = useState(false);

  const handleNext = () => {
    if (activeStep === tourSteps.length - 1) {
      setCompleted(true);
      onClose();
      toast.success("🎉 Отличное начало! Тур завершен");
    } else {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleRestart = () => {
    setActiveStep(0);
    setCompleted(false);
    onRestart?.();
    toast.info("Тур начат заново");
  };

  const currentStep = tourSteps[activeStep];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          background: "linear-gradient(135deg, #FFF 0%, #FDF8F5 100%)",
        },
      }}
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={1}>
            <Avatar sx={{ bgcolor: "#C17A60", width: 40, height: 40 }}>
              <RobotIcon />
            </Avatar>
            <Typography variant="h6">Помощник</Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ textAlign: "center", mb: 3 }}>
          <Fade in timeout={500}>
            <Typography variant="h1" sx={{ fontSize: "4rem" }}>
              {currentStep.image || "🦊"}
            </Typography>
          </Fade>
        </Box>

        <Typography
          variant="h5"
          gutterBottom
          textAlign="center"
          sx={{ fontWeight: 600 }}
        >
          {currentStep.title}
        </Typography>

        <Typography
          variant="body1"
          color="text.secondary"
          paragraph
          textAlign="center"
        >
          {currentStep.content}
        </Typography>

        <Box sx={{ mt: 3 }}>
          <Stepper activeStep={activeStep} alternativeLabel>
            {tourSteps.map((step, index) => (
              <Step key={step.title} completed={index < activeStep}>
                <StepLabel
                  StepIconProps={{
                    sx: { color: index <= activeStep ? "#C17A60" : "#ccc" },
                  }}
                />
              </Step>
            ))}
          </Stepper>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
        <Button
          onClick={handleRestart}
          size="small"
          startIcon={<RestartIcon />}
        >
          Пройти заново
        </Button>
        <Box>
          <Button
            onClick={handleBack}
            disabled={activeStep === 0}
            startIcon={<PrevIcon />}
          >
            Назад
          </Button>
          <Button
            onClick={handleNext}
            variant="contained"
            endIcon={!currentStep.isLast ? <NextIcon /> : null}
            sx={{
              ml: 1,
              bgcolor: "#C17A60",
              "&:hover": { bgcolor: "#A85C42" },
            }}
          >
            {currentStep.isLast ? "Завершить" : "Далее"}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};
