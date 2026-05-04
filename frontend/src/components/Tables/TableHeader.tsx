import React from "react";
import { TableCell, TableHead, TableRow, TableSortLabel } from "@mui/material";
import { CalendarMonth as CalendarIcon } from "@mui/icons-material";

interface TableHeaderProps {
  columns: string[];
  columnTypes: Record<string, "date" | "string" | "number" | "unknown">;
  orderBy: string;
  order: "asc" | "desc";
  onSort: (column: string) => void;
  showRelations: boolean;
}

export const TableHeader: React.FC<TableHeaderProps> = ({
  columns,
  columnTypes,
  orderBy,
  order,
  onSort,
  showRelations,
}) => {
  return (
    <TableHead>
      <TableRow>
        {columns.map((column) => (
          <TableCell key={column}>
            <TableSortLabel
              active={orderBy === column}
              direction={orderBy === column ? order : "asc"}
              onClick={() => onSort(column)}
              sx={{ fontWeight: 600, whiteSpace: "nowrap" }}
            >
              {column}
              {columnTypes[column] === "date" && (
                <CalendarIcon sx={{ ml: 0.5, fontSize: 14, opacity: 0.6 }} />
              )}
            </TableSortLabel>
          </TableCell>
        ))}
        {showRelations && (
          <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
            Связанные данные
          </TableCell>
        )}
      </TableRow>
    </TableHead>
  );
};
