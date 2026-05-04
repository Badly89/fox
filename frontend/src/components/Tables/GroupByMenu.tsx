import React from "react";
import { Menu, MenuItem, ListItemText } from "@mui/material";

interface GroupByMenuProps {
  anchorEl: HTMLElement | null;
  columns: string[];
  groupedColumns: string[];
  columnTypes: Record<string, "date" | "string" | "number" | "unknown">;
  onClose: () => void;
  onSelect: (column: string) => void;
}

export const GroupByMenu: React.FC<GroupByMenuProps> = ({
  anchorEl,
  columns,
  groupedColumns,
  columnTypes,
  onClose,
  onSelect,
}) => {
  const availableColumns = columns.filter(
    (col) => !groupedColumns.includes(col),
  );

  return (
    <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={onClose}>
      {availableColumns.map((column) => (
        <MenuItem key={column} onClick={() => onSelect(column)}>
          <ListItemText
            primary={column}
            secondary={columnTypes[column] === "date" ? "📅 дата" : ""}
          />
        </MenuItem>
      ))}
      {availableColumns.length === 0 && (
        <MenuItem disabled>Нет доступных колонок</MenuItem>
      )}
    </Menu>
  );
};
