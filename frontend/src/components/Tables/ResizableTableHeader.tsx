import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  TableCell,
  TableHead,
  TableRow,
  TableSortLabel,
  Box,
} from "@mui/material";
import { CalendarMonth as CalendarIcon } from "@mui/icons-material";

interface ColumnWidth {
  [key: string]: number;
}

interface ResizableTableHeaderProps {
  columns: string[];
  columnTypes: Record<string, "date" | "string" | "number" | "unknown">;
  orderBy: string;
  order: "asc" | "desc";
  onSort: (column: string) => void;
  showRelations: boolean;
  onColumnResize: (column: string, width: number) => void;
  columnWidths: ColumnWidth;
  tableName: string;
  hasActions?: boolean;
}

export const ResizableTableHeader: React.FC<ResizableTableHeaderProps> = ({
  columns,
  columnTypes,
  orderBy,
  order,
  onSort,
  showRelations,
  onColumnResize,
  columnWidths,
  tableName,
  hasActions = false,
}) => {
  const [resizingColumn, setResizingColumn] = useState<string | null>(null);
  const [startX, setStartX] = useState(0);
  const [startWidth, setStartWidth] = useState(0);
  const tableRef = useRef<HTMLTableSectionElement>(null);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (resizingColumn) {
        const diff = e.clientX - startX;
        const newWidth = Math.max(50, startWidth + diff);
        onColumnResize(resizingColumn, newWidth);
      }
    },
    [resizingColumn, startX, startWidth, onColumnResize],
  );

  const handleMouseUp = useCallback(() => {
    setResizingColumn(null);
    document.body.style.cursor = "default";
    document.body.style.userSelect = "auto";
  }, []);

  useEffect(() => {
    if (resizingColumn) {
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [resizingColumn, handleMouseMove, handleMouseUp]);

  const handleResizeStart = (column: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const cell = (e.target as HTMLElement).closest("th");
    if (cell) {
      const currentWidth = columnWidths[column] || cell.offsetWidth;
      setResizingColumn(column);
      setStartX(e.clientX);
      setStartWidth(currentWidth);
    }
  };

  const getColumnWidth = (column: string): number => {
    return columnWidths[column] || 150;
  };

  return (
    <TableHead ref={tableRef}>
      <TableRow>
        {columns.map((column) => (
          <TableCell
            key={column}
            sx={{
              width: getColumnWidth(column),
              minWidth: 50,
              maxWidth: 500,
              position: "sticky",
              fontWeight: 600,
              whiteSpace: "nowrap",
              backgroundColor: "#F5EDE8",
              borderBottom: "2px solid #E8D5C8",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <TableSortLabel
                active={orderBy === column}
                direction={orderBy === column ? order : "asc"}
                onClick={() => onSort(column)}
                sx={{ fontWeight: 600 }}
              >
                {column}
                {columnTypes[column] === "date" && (
                  <CalendarIcon sx={{ ml: 0.5, fontSize: 14, opacity: 0.6 }} />
                )}
              </TableSortLabel>

              <Box
                onMouseDown={(e) => handleResizeStart(column, e)}
                sx={{
                  position: "absolute",
                  right: 0,
                  top: 0,
                  height: "100%",
                  width: "5px",
                  cursor: "col-resize",
                  backgroundColor:
                    resizingColumn === column ? "#C17A60" : "transparent",
                  "&:hover": {
                    backgroundColor: "#C17A60",
                  },
                  transition: "background-color 0.2s",
                  zIndex: 10,
                }}
              />
            </Box>
          </TableCell>
        ))}

        {showRelations && (
          <TableCell
            sx={{
              width: columnWidths["_relations"] || 200,
              minWidth: 100,
              maxWidth: 400,
              fontWeight: 600,
              whiteSpace: "nowrap",
              backgroundColor: "#F5EDE8",
              borderBottom: "2px solid #E8D5C8",
              position: "relative",
            }}
          >
            Связанные данные
            <Box
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setResizingColumn("_relations");
                setStartX(e.clientX);
                setStartWidth(columnWidths["_relations"] || 200);
              }}
              sx={{
                position: "absolute",
                right: 0,
                top: 0,
                height: "100%",
                width: "5px",
                cursor: "col-resize",
                backgroundColor:
                  resizingColumn === "_relations" ? "#C17A60" : "transparent",
                "&:hover": {
                  backgroundColor: "#C17A60",
                },
                transition: "background-color 0.2s",
                zIndex: 10,
              }}
            />
          </TableCell>
        )}

        {/* Колонка действий */}
        {hasActions && (
          <TableCell
            sx={{
              width: 100,
              minWidth: 100,
              maxWidth: 100,
              fontWeight: 600,
              whiteSpace: "nowrap",
              backgroundColor: "#F5EDE8",
              borderBottom: "2px solid #E8D5C8",
              textAlign: "center",
            }}
          >
            Действия
          </TableCell>
        )}
      </TableRow>
    </TableHead>
  );
};
