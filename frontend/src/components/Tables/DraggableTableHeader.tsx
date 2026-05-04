import React, { useState, useCallback, useEffect } from "react";
import {
  TableCell,
  TableHead,
  TableRow,
  TableSortLabel,
  Box,
  Tooltip,
} from "@mui/material";
import {
  CalendarMonth as CalendarIcon,
  DragIndicator as DragIcon,
} from "@mui/icons-material";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface ColumnWidth {
  [key: string]: number;
}

interface DraggableTableHeaderProps {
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
  onReorderColumns: (newOrder: string[]) => void;
}

// Отдельный компонент для перетаскиваемой ячейки
const DraggableTableCell: React.FC<{
  column: string;
  columnType: "date" | "string" | "number" | "unknown";
  orderBy: string;
  order: "asc" | "desc";
  onSort: (column: string) => void;
  width: number;
  onResize: (column: string, width: number) => void;
}> = ({ column, columnType, orderBy, order, onSort, width, onResize }) => {
  const [isResizing, setIsResizing] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startWidth, setStartWidth] = useState(0);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    width: width,
    minWidth: 50,
    maxWidth: 500,
    position: "sticky" as const, // ← sticky
    top: 0, // ← прилипаем к верху
    backgroundColor: "#F5EDE8",
    borderBottom: "2px solid #E8D5C8",
    opacity: isDragging ? 0.5 : 1,
    cursor: "grab",
    zIndex: 10, // ← поверх содержимого
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setStartX(e.clientX);
    setStartWidth(width);
  };

  const handleResizeMove = useCallback(
    (e: MouseEvent) => {
      if (isResizing) {
        const diff = e.clientX - startX;
        const newWidth = Math.max(50, startWidth + diff);
        onResize(column, newWidth);
      }
    },
    [isResizing, startX, startWidth, column, onResize],
  );

  const handleResizeUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      window.addEventListener("mousemove", handleResizeMove);
      window.addEventListener("mouseup", handleResizeUp);
    }

    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", handleResizeMove);
      window.removeEventListener("mouseup", handleResizeUp);
    };
  }, [isResizing, handleResizeMove, handleResizeUp]);

  return (
    <TableCell ref={setNodeRef} style={style} {...attributes} {...listeners}>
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
          {columnType === "date" && (
            <CalendarIcon sx={{ ml: 0.5, fontSize: 14, opacity: 0.6 }} />
          )}
        </TableSortLabel>
        <Tooltip title="Перетащите для изменения порядка">
          <DragIcon
            sx={{ fontSize: 16, opacity: 0.5, ml: 1, cursor: "grab" }}
          />
        </Tooltip>
        <Box
          onMouseDown={handleResizeStart}
          sx={{
            position: "absolute",
            right: 0,
            top: 0,
            height: "100%",
            width: "5px",
            cursor: "col-resize",
            backgroundColor: isResizing ? "#C17A60" : "transparent",
            "&:hover": {
              backgroundColor: "#C17A60",
            },
            transition: "background-color 0.2s",
            zIndex: 20,
          }}
        />
      </Box>
    </TableCell>
  );
};

export const DraggableTableHeader: React.FC<DraggableTableHeaderProps> = ({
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
  onReorderColumns,
}) => {
  const [orderedColumns, setOrderedColumns] = useState<string[]>(columns);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    setOrderedColumns(columns);
  }, [columns]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = orderedColumns.indexOf(active.id as string);
      const newIndex = orderedColumns.indexOf(over?.id as string);

      const newOrder = arrayMove(orderedColumns, oldIndex, newIndex);
      setOrderedColumns(newOrder);
      onReorderColumns(newOrder);

      localStorage.setItem(
        `table_columns_order_${tableName}`,
        JSON.stringify(newOrder),
      );
    }
  };

  const getColumnWidth = (column: string): number => {
    return columnWidths[column] || 150;
  };

  const getColumnType = (
    column: string,
  ): "date" | "string" | "number" | "unknown" => {
    return columnTypes[column] || "string";
  };

  return (
    <TableHead>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={orderedColumns}
          strategy={verticalListSortingStrategy}
        >
          <TableRow>
            {orderedColumns.map((column) => (
              <DraggableTableCell
                key={column}
                column={column}
                columnType={getColumnType(column)}
                orderBy={orderBy}
                order={order}
                onSort={onSort}
                width={getColumnWidth(column)}
                onResize={onColumnResize}
              />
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
                  position: "sticky",
                  top: 0,
                  zIndex: 10,
                }}
              >
                Связанные данные
              </TableCell>
            )}
          </TableRow>
        </SortableContext>
      </DndContext>
    </TableHead>
  );
};
