import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Grid,
  Typography,
  Box,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Autocomplete,
  IconButton,
  Tooltip,
} from "@mui/material";
import { Add as AddIcon } from "@mui/icons-material";
import { useFullData } from "@hooks/useData";
import { useAuth } from "@contexts/AuthContext";
import { authService } from "@services/auth.service";
import { apiService } from "@services/api.service";
import toast from "react-hot-toast";

interface RowDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  rowData: any;
  tableName: string;
  columns: string[];
  existingData?: any[];
}

const TABLE_RELATIONS: Record<string, Record<string, string>> = {
  Регистрация: {
    Откуда: "Справочник подразделения",
    Вопрос: "Справочник вопросы",
    Подразделение: "Справочник подразделения",
  },
  "Богданович ОА": {
    Откуда: "Справочник подразделения",
    Вопрос: "Справочник вопросы",
    Рассылка: "Список рассылки",
  },
  "Скворцова ОН": {
    Откуда: "Справочник подразделения",
    Вопрос: "Справочник вопросы",
    Рассылка: "Список рассылки",
    "Вид документа": "select",
  },
  "Список рассылки": {
    Регистрация: "Регистрация",
    registration_id: "Регистрация",
  },
};

export const RowDialog: React.FC<RowDialogProps> = ({
  open,
  onClose,
  onSave,
  rowData,
  tableName,
  columns,
  existingData = [],
}) => {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedNumber, setGeneratedNumber] = useState("");
  const { data: fullData, isLoading: dataLoading } = useFullData();
  const { user } = useAuth();

  const [selectOptions, setSelectOptions] = useState<Record<string, string[]>>(
    {},
  );
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [addOptionDialogOpen, setAddOptionDialogOpen] = useState(false);
  const [currentSelectColumn, setCurrentSelectColumn] = useState<string>("");
  const [newOptionValue, setNewOptionValue] = useState("");
  const [addingOption, setAddingOption] = useState(false);

  const isEditing = !!rowData;

  useEffect(() => {
    if (open && tableName === "Скворцова ОН") {
      loadSelectOptions("Вид документа");
    }
  }, [open, tableName]);

  const loadSelectOptions = async (columnName: string) => {
    setLoadingOptions(true);
    try {
      const response = await apiService.getSelectOptions(tableName, columnName);
      setSelectOptions((prev) => ({ ...prev, [columnName]: response }));
    } catch (error) {
      console.error("Error loading select options:", error);
    } finally {
      setLoadingOptions(false);
    }
  };

  const isSelectField = (column: string): boolean => {
    if (tableName === "Скворцова ОН" && column === "Вид документа") {
      return true;
    }
    return false;
  };

  const getSelectOptionsList = (column: string): string[] => {
    return selectOptions[column] || [];
  };

  const handleAddSelectOption = async () => {
    if (!newOptionValue.trim()) {
      toast.error("Введите название опции");
      return;
    }

    setAddingOption(true);
    try {
      const token = authService.getToken();
      const response = await fetch(
        `http://localhost:8002/api/table/${tableName}/add-select-option?column_name=${encodeURIComponent(currentSelectColumn)}&option_name=${encodeURIComponent(newOptionValue)}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (response.ok) {
        toast.success(`Опция "${newOptionValue}" добавлена`);
        setNewOptionValue("");
        setAddOptionDialogOpen(false);
        await loadSelectOptions(currentSelectColumn);
      } else {
        const error = await response.json();
        toast.error(error.detail || "Ошибка добавления опции");
      }
    } catch (error) {
      toast.error("Ошибка при добавлении опции");
    } finally {
      setAddingOption(false);
    }
  };

  useEffect(() => {
    if (fullData?.data) {
      console.log("📊 Доступные таблицы:", Object.keys(fullData.data));
    }
  }, [fullData]);

  const getRelatedOptions = (column: string) => {
    const relation = TABLE_RELATIONS[tableName]?.[column];
    if (!relation || !fullData?.data) return [];

    const relatedData = fullData.data[relation];
    if (!relatedData) return [];

    if (relation === "Справочник вопросы") {
      return relatedData.map((item: any) => ({
        id: item._id || item.id,
        label:
          item.Вопрос ||
          item.display_value ||
          item.name ||
          `Вопрос ${(item._id || "").slice(-6)}`,
        original: item,
      }));
    }

    if (relation === "Справочник подразделения") {
      return relatedData.map((item: any) => ({
        id: item._id || item.id || item.Name,
        label: item.Name || item.display_value || item.name || "Без названия",
        original: item,
      }));
    }

    if (relation === "Список рассылки") {
      return relatedData.map((item: any) => ({
        id: item._id || item.id,
        label:
          item.Кому ||
          item.email ||
          item.name ||
          `Рассылка ${(item._id || "").slice(-6)}`,
        original: item,
      }));
    }

    return [];
  };

  const isRelationField = (column: string): boolean => {
    if (column === "Рассылка") return true;
    return !!TABLE_RELATIONS[tableName]?.[column];
  };

  const isMultipleField = (column: string): boolean => {
    if (column === "Рассылка") {
      const value = rowData?.[column] || formData[column];
      return Array.isArray(value);
    }
    return false;
  };

  const shouldHideField = (column: string): boolean => {
    const hiddenFields = [
      "автор",
      "год",
      "Автор",
      "Год",
      "_locked",
      "_locked_by",
      "_archived",
      "_creator",
      "_ctime",
      "_last_modifier",
      "_mtime",
      "_id",
      "Исполнитель",
    ];
    return hiddenFields.includes(column);
  };

  const isReadOnlyField = (column: string): boolean => {
    if (column === "Исполнитель") return true;
    return column === "Номер регистрации" || column === "Дата регистрации";
  };

  const isAutoField = (column: string): boolean => {
    return column === "Дата регистрации" || column === "Номер регистрации";
  };

  useEffect(() => {
    if (rowData) {
      const initialData: Record<string, any> = {};

      for (const col of columns) {
        if (shouldHideField(col)) continue;
        let value = rowData[col];

        if (isRelationField(col) && value) {
          if (Array.isArray(value) && value.length > 0) {
            initialData[col] = value.map((item: any) => ({
              id: item.row_id || item._id || item.id,
              label:
                item.display_value ||
                item.Вопрос ||
                item.Name ||
                item.name ||
                "Без названия",
              original: item,
            }));
            if (value.length === 1 && !isMultipleField(col)) {
              const item = value[0];
              initialData[col] = {
                id: item.row_id || item._id || item.id,
                label:
                  item.display_value ||
                  item.Вопрос ||
                  item.Name ||
                  item.name ||
                  "Без названия",
                original: item,
              };
            }
          } else if (
            typeof value === "object" &&
            value !== null &&
            !Array.isArray(value)
          ) {
            const id = value.row_id || value._id || value.id;
            const label =
              value.display_value ||
              value.Вопрос ||
              value.Name ||
              value.name ||
              "Без названия";
            initialData[col] = { id, label, original: value };
          } else if (typeof value === "string") {
            const options = getRelatedOptions(col);
            const found = options.find((opt) => opt.id === value);
            initialData[col] = found || value;
          } else {
            initialData[col] = value;
          }
        } else {
          initialData[col] = value || "";
        }
      }

      if (rowData["Номер регистрации"]) {
        setGeneratedNumber(rowData["Номер регистрации"]);
      }

      setFormData(initialData);
    } else {
      const emptyData: Record<string, any> = {};
      columns.forEach((col) => {
        if (shouldHideField(col)) return;
        if (isRelationField(col)) {
          emptyData[col] = null;
        } else {
          emptyData[col] = "";
        }
      });
      setFormData(emptyData);
    }
  }, [rowData, columns, open]);

  const handleChange = (column: string, value: any) => {
    setFormData((prev) => ({ ...prev, [column]: value }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError("");

    try {
      const submitData: Record<string, any> = {};

      for (const col of columns) {
        if (shouldHideField(col)) continue;
        if (isAutoField(col)) continue;

        let value = formData[col];

        if (isRelationField(col)) {
          if (value === null || value === undefined || value === "") {
            submitData[col] = null;
          } else if (Array.isArray(value)) {
            submitData[col] = value.map((v: any) => ({
              row_id: v.id,
              display_value: v.label,
            }));
          } else if (value && typeof value === "object" && value.id) {
            submitData[col] = [
              { row_id: value.id, display_value: value.label },
            ];
          } else {
            submitData[col] = value;
          }
        } else {
          submitData[col] = value;
        }
      }

      console.log("📤 Отправка данных:", submitData);
      await onSave(submitData);
      onClose();
    } catch (err: any) {
      setError(err.message || "Ошибка при сохранении");
    } finally {
      setLoading(false);
    }
  };

  const renderField = (column: string) => {
    if (shouldHideField(column)) return null;

    const isRelation = isRelationField(column);
    const isReadOnly = isReadOnlyField(column);
    const isSelect = isSelectField(column);
    const options = getRelatedOptions(column);

    if (isReadOnly) {
      let displayValue = "";
      if (column === "Номер регистрации") {
        displayValue = isEditing
          ? formData[column] || generatedNumber || "Не задан"
          : "Будет сгенерирован автоматически";
      } else {
        displayValue = isEditing
          ? formData[column] || "Не задана"
          : "Будет установлена автоматически";
      }
      return (
        <TextField
          fullWidth
          label={column}
          value={displayValue}
          disabled
          variant="outlined"
          size="small"
          helperText={
            column === "Номер регистрации"
              ? "Номер генерируется автоматически"
              : "Дата устанавливается автоматически"
          }
        />
      );
    }

    if (column === "Исполнитель") {
      const displayValue =
        formData[column] || user?.full_name || "Будет назначен автоматически";
      return (
        <TextField
          fullWidth
          label={column}
          value={displayValue}
          disabled
          variant="outlined"
          size="small"
          helperText="Назначается автоматически при создании"
        />
      );
    }

    if (isSelect) {
      const selectOptionsList = getSelectOptionsList(column);

      if (loadingOptions) {
        return (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <CircularProgress size={20} />
            <Typography variant="caption">Загрузка вариантов...</Typography>
          </Box>
        );
      }

      return (
        <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
          <FormControl fullWidth size="small" disabled={loading || dataLoading}>
            <InputLabel>{column}</InputLabel>
            <Select
              value={formData[column] || ""}
              onChange={(e) => handleChange(column, e.target.value)}
              label={column}
            >
              <MenuItem value="">— Не выбрано —</MenuItem>
              {selectOptionsList.map((option, idx) => (
                <MenuItem key={`select_${idx}`} value={option}>
                  {option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Tooltip title="Добавить новый вариант">
            <IconButton
              size="small"
              onClick={() => {
                setCurrentSelectColumn(column);
                setAddOptionDialogOpen(true);
              }}
              sx={{ mt: 1, color: "#C17A60" }}
            >
              <AddIcon />
            </IconButton>
          </Tooltip>
        </Box>
      );
    }

    if (isRelation) {
      if (options.length === 0) {
        return (
          <TextField
            fullWidth
            label={column}
            disabled
            variant="outlined"
            size="small"
            helperText="Нет данных в справочнике"
          />
        );
      }

      const currentValue = formData[column];
      const isMulti =
        isMultipleField(column) ||
        (currentValue && Array.isArray(currentValue));

      if (isMulti) {
        const selectedValues = Array.isArray(currentValue)
          ? currentValue
          : currentValue
            ? [currentValue]
            : [];

        return (
          <Autocomplete
            multiple
            options={options}
            getOptionLabel={(option) => option?.label || ""}
            isOptionEqualToValue={(option, val) => option?.id === val?.id}
            value={selectedValues}
            onChange={(_, newValue) => handleChange(column, newValue || [])}
            renderInput={(params) => (
              <TextField
                {...params}
                label={column}
                placeholder="Выберите значения"
                variant="outlined"
                size="small"
              />
            )}
            renderTags={(tagValues, getTagProps) =>
              tagValues.map((tag, tagIndex) => (
                <Chip
                  key={`chip_${tag.id}_${tagIndex}`}
                  label={tag.label}
                  {...getTagProps({ index: tagIndex })}
                  size="small"
                />
              ))
            }
            disabled={loading || dataLoading}
          />
        );
      } else {
        const selectedValue = currentValue?.id ? currentValue : null;

        return (
          <Autocomplete
            options={options}
            getOptionLabel={(option) => option?.label || ""}
            isOptionEqualToValue={(option, val) => option?.id === val?.id}
            value={selectedValue}
            onChange={(_, newValue) => handleChange(column, newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                label={column}
                placeholder="Выберите значение"
                variant="outlined"
                size="small"
              />
            )}
            disabled={loading || dataLoading}
            clearOnEscape
            autoHighlight
          />
        );
      }
    }

    const multiline =
      column.includes("описание") ||
      column.includes("содержание") ||
      column.includes("комментарий");
    return (
      <TextField
        fullWidth
        label={column}
        value={formData[column] || ""}
        onChange={(e) => handleChange(column, e.target.value)}
        variant="outlined"
        size="small"
        disabled={loading}
        multiline={multiline}
        rows={multiline ? 3 : 1}
      />
    );
  };

  const visibleColumns = columns.filter((col) => !shouldHideField(col));

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle>
          {isEditing ? "✏️ Редактирование записи" : "➕ Новая запись"}
          <Typography variant="caption" display="block" color="text.secondary">
            Таблица: {tableName}
          </Typography>
        </DialogTitle>

        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {dataLoading && (
            <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
              <CircularProgress size={30} />
            </Box>
          )}

          <Grid container spacing={2} sx={{ mt: 1 }}>
            {visibleColumns.map((column, idx) => (
              <Grid item xs={12} sm={6} key={`field_${idx}`}>
                {renderField(column)}
              </Grid>
            ))}
          </Grid>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={loading}>
            Отмена
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={loading || dataLoading}
            sx={{ bgcolor: "#C17A60", "&:hover": { bgcolor: "#A85C42" } }}
          >
            {loading ? (
              <CircularProgress size={24} />
            ) : isEditing ? (
              "Сохранить"
            ) : (
              "Создать"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={addOptionDialogOpen}
        onClose={() => {
          setAddOptionDialogOpen(false);
          setNewOptionValue("");
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Добавить новый вариант</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Название"
            value={newOptionValue}
            onChange={(e) => setNewOptionValue(e.target.value)}
            margin="normal"
            autoFocus
            placeholder="Например: Приказ, Распоряжение и т.д."
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setAddOptionDialogOpen(false);
              setNewOptionValue("");
            }}
          >
            Отмена
          </Button>
          <Button
            onClick={handleAddSelectOption}
            variant="contained"
            disabled={addingOption}
            sx={{ bgcolor: "#C17A60" }}
          >
            {addingOption ? <CircularProgress size={24} /> : "Добавить"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
