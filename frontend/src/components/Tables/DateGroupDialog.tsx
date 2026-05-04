import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  RadioGroup,
  FormControlLabel,
  Radio,
} from "@mui/material";
import { DateGroupLevel } from "./tableUtils";

interface DateGroupDialogProps {
  open: boolean;
  column: string;
  selectedLevel: DateGroupLevel;
  onLevelChange: (level: DateGroupLevel) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DateGroupDialog: React.FC<DateGroupDialogProps> = ({
  open,
  column,
  selectedLevel,
  onLevelChange,
  onConfirm,
  onCancel,
}) => {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle>Группировка по дате</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Выберите уровень группировки для колонки <strong>{column}</strong>
        </Typography>
        <RadioGroup
          value={selectedLevel}
          onChange={(e) => onLevelChange(e.target.value as DateGroupLevel)}
        >
          <FormControlLabel
            value="year"
            control={<Radio />}
            label="По годам (2024 год, 2025 год...)"
          />
          <FormControlLabel
            value="quarter"
            control={<Radio />}
            label="По кварталам (1-й квартал 2024...)"
          />
          <FormControlLabel
            value="month"
            control={<Radio />}
            label="По месяцам (Январь 2024...)"
          />
          <FormControlLabel
            value="week"
            control={<Radio />}
            label="По неделям (1-я неделя 2024...)"
          />
          <FormControlLabel
            value="day"
            control={<Radio />}
            label="По дням (день в день)"
          />
        </RadioGroup>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Отмена</Button>
        <Button
          onClick={onConfirm}
          variant="contained"
          sx={{ bgcolor: "#C17A60" }}
        >
          Применить
        </Button>
      </DialogActions>
    </Dialog>
  );
};
