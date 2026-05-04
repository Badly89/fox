import { format, getYear, getQuarter } from "date-fns";
import { ru } from "date-fns/locale";

export type DateGroupLevel = "year" | "quarter" | "month" | "week" | "day";

export interface GroupConfig {
  column: string;
  expanded: boolean;
  isDate?: boolean;
  dateLevel?: DateGroupLevel;
}

export interface GroupItem {
  type: "group";
  id: string;
  level: number;
  column: string;
  key: string;
  count: number;
  expanded: boolean;
  items: (GroupItem | any)[];
  isDateGroup: boolean;
}

// Проверка является ли строка датой
export const isDateString = (value: any): boolean => {
  if (typeof value !== "string") return false;
  const datePatterns = [
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
    /^\d{4}-\d{2}-\d{2}$/,
    /^\d{2}\.\d{2}\.\d{4}$/,
  ];
  return (
    datePatterns.some((pattern) => pattern.test(value)) &&
    !isNaN(Date.parse(value))
  );
};

// Форматирование даты
export const formatDate = (
  dateValue: any,
  formatStr: string = "dd.MM.yyyy",
): string => {
  if (!dateValue) return "-";
  try {
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return String(dateValue);
    return format(date, formatStr, { locale: ru });
  } catch {
    return String(dateValue);
  }
};

// Форматирование значения ячейки (улучшенная версия для отображения всех типов связей)
// Форматирование значения ячейки - добавляем поддержку поля "Вопрос"
export const formatCellValue = (value: any): string => {
  if (value === null || value === undefined) return "-";

  // Обработка массива объектов
  if (Array.isArray(value)) {
    if (value.length === 0) return "-";

    const displayValues = value.map((item) => {
      if (typeof item === "object" && item !== null) {
        // Приоритет для отображения: Вопрос -> Name -> display_value -> name -> title
        return (
          item.Вопрос ||
          item.Name ||
          item.display_value ||
          item.name ||
          item.title ||
          item.question ||
          item.text ||
          item.label ||
          item.value ||
          item.row_id ||
          "?"
        );
      }
      return String(item);
    });

    if (displayValues.length === 1) {
      return displayValues[0];
    }

    const more =
      displayValues.length > 2 ? ` +${displayValues.length - 2}` : "";
    return `${displayValues.slice(0, 2).join(", ")}${more}`;
  }

  // Обработка объекта (одиночная связь)
  if (typeof value === "object" && value !== null) {
    // Приоритет для отображения: Вопрос -> Name -> display_value -> name -> title
    return (
      value.Вопрос ||
      value.Name ||
      value.display_value ||
      value.name ||
      value.title ||
      value.question ||
      value.text ||
      value.label ||
      value.value ||
      value.row_id ||
      "{...}"
    );
  }

  // Обработка дат
  if (isDateString(value)) return formatDate(value);

  // Обработка булевых значений
  if (typeof value === "boolean") return value ? "Да" : "Нет";

  // Обычная строка или число
  return String(value);
};

// Извлечение даты из ключа группы
export const extractDateFromGroupKey = (groupKey: string): Date | null => {
  const yearMatch = groupKey.match(/^(\d{4}) год/);
  if (yearMatch) {
    return new Date(parseInt(yearMatch[1]), 0, 1);
  }

  const quarterMatch = groupKey.match(/^(\d{4}) год, (\d)-й квартал/);
  if (quarterMatch) {
    const year = parseInt(quarterMatch[1]);
    const quarter = parseInt(quarterMatch[2]);
    return new Date(year, (quarter - 1) * 3, 1);
  }

  const monthMatch = groupKey.match(/^(\w+) (\d{4})/);
  if (monthMatch) {
    const monthNames = [
      "январь",
      "февраль",
      "март",
      "апрель",
      "май",
      "июнь",
      "июль",
      "август",
      "сентябрь",
      "октябрь",
      "ноябрь",
      "декабрь",
    ];
    const monthIndex = monthNames.indexOf(monthMatch[1].toLowerCase());
    const year = parseInt(monthMatch[2]);
    if (monthIndex !== -1) {
      return new Date(year, monthIndex, 1);
    }
  }

  return null;
};

// Получение ключа группировки по дате
export const getDateGroupKey = (
  dateValue: any,
  level: DateGroupLevel,
): string => {
  if (!dateValue) return "Без даты";

  try {
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return String(dateValue);

    switch (level) {
      case "year":
        return `${getYear(date)} год`;
      case "quarter":
        const quarter = getQuarter(date);
        return `${getYear(date)} год, ${quarter}-й квартал`;
      case "month":
        return format(date, "LLLL yyyy", { locale: ru });
      case "week":
        const weekNumber = format(date, "w", { locale: ru });
        return `${getYear(date)} год, ${weekNumber}-я неделя`;
      case "day":
        return format(date, "dd.MM.yyyy", { locale: ru });
      default:
        return format(date, "dd.MM.yyyy", { locale: ru });
    }
  } catch {
    return String(dateValue);
  }
};

// Получение цвета для статуса
export const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case "new":
    case "новая":
      return { bg: "#E8F5E9", color: "#2E7D32", label: "Новая" };
    case "processing":
    case "в обработке":
      return { bg: "#FFF3E0", color: "#ED6C02", label: "В обработке" };
    case "completed":
    case "завершена":
      return { bg: "#E3F2FD", color: "#1976D2", label: "Завершена" };
    default:
      return { bg: "#F5EDE8", color: "#7A5A48", label: status || "-" };
  }
};

// Получение связанных данных
// Получение связанных данных
export const getRelatedData = (row: any) => {
  const relations: any[] = [];

  Object.entries(row).forEach(([key, value]) => {
    if (key.endsWith("_data") && value) {
      const tableName = key.replace("_data", "");

      if (Array.isArray(value) && value.length > 0) {
        relations.push({
          table: tableName,
          type: "array",
          count: value.length,
          items: value,
          preview: value
            .slice(0, 3)
            .map((v) => {
              if (typeof v === "object") {
                return (
                  v.Вопрос ||
                  v.Name ||
                  v.display_value ||
                  v.name ||
                  v.title ||
                  v.row_id ||
                  "?"
                );
              }
              return String(v);
            })
            .join(", "),
          displayValue:
            value.length === 1
              ? value[0].Вопрос ||
                value[0].Name ||
                value[0].display_value ||
                value[0].name ||
                "Связано"
              : `${tableName} (${value.length})`,
        });
      } else if (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
      ) {
        relations.push({
          table: tableName,
          type: "object",
          data: value,
          displayValue:
            value.Вопрос ||
            value.Name ||
            value.display_value ||
            value.name ||
            value.title ||
            value.row_id ||
            "Связано",
          preview:
            value.Вопрос ||
            value.Name ||
            value.display_value ||
            value.name ||
            value.title ||
            value.row_id ||
            "Связано",
        });
      }
    }
  });

  return relations;
};

// Текст уровня группировки
export const getDateLevelText = (level: DateGroupLevel): string => {
  switch (level) {
    case "year":
      return "годам";
    case "quarter":
      return "кварталам";
    case "month":
      return "месяцам";
    case "week":
      return "неделям";
    case "day":
      return "дням";
    default:
      return "датам";
  }
};

// Определение типа колонки
export const getColumnType = (data: any[], columns: string[]) => {
  const types: Record<string, "date" | "string" | "number" | "unknown"> = {};

  columns.forEach((column) => {
    const sampleValues = data
      .slice(0, 10)
      .map((row) => row[column])
      .filter((v) => v);
    const dateCount = sampleValues.filter((v) => isDateString(v)).length;

    if (dateCount > sampleValues.length / 2) {
      types[column] = "date";
    } else if (sampleValues.every((v) => typeof v === "number")) {
      types[column] = "number";
    } else {
      types[column] = "string";
    }
  });

  return types;
};

// Ключи для localStorage
const getVisibilityStorageKey = (tableName: string) =>
  `table_columns_visibility_${tableName}`;
const getWidthStorageKey = (tableName: string) =>
  `table_columns_width_${tableName}`;

// Сохранение настроек видимости столбцов
export const saveColumnVisibility = (
  tableName: string,
  visibleColumns: string[],
) => {
  try {
    localStorage.setItem(
      getVisibilityStorageKey(tableName),
      JSON.stringify(visibleColumns),
    );
  } catch (error) {
    console.error("Failed to save column visibility:", error);
  }
};

// Загрузка настроек видимости столбцов
export const loadColumnVisibility = (
  tableName: string,
  allColumns: string[],
): Set<string> => {
  try {
    const saved = localStorage.getItem(getVisibilityStorageKey(tableName));
    if (saved) {
      const visibleArray = JSON.parse(saved) as string[];
      const validVisible = visibleArray.filter((col) =>
        allColumns.includes(col),
      );
      if (validVisible.length > 0) {
        return new Set(validVisible);
      }
    }
  } catch (error) {
    console.error("Failed to load column visibility:", error);
  }
  return new Set(allColumns);
};

// Сохранение ширины столбцов
export const saveColumnWidths = (
  tableName: string,
  widths: Record<string, number>,
) => {
  try {
    localStorage.setItem(getWidthStorageKey(tableName), JSON.stringify(widths));
  } catch (error) {
    console.error("Failed to save column widths:", error);
  }
};

// Загрузка ширины столбцов
export const loadColumnWidths = (
  tableName: string,
  defaultWidths: Record<string, number>,
): Record<string, number> => {
  try {
    const saved = localStorage.getItem(getWidthStorageKey(tableName));
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaultWidths, ...parsed };
    }
  } catch (error) {
    console.error("Failed to load column widths:", error);
  }
  return defaultWidths;
};

// Сброс ширины столбцов
export const resetColumnWidths = (tableName: string) => {
  try {
    localStorage.removeItem(getWidthStorageKey(tableName));
  } catch (error) {
    console.error("Failed to reset column widths:", error);
  }
};
