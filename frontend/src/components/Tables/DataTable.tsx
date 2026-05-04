import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  forwardRef,
  useImperativeHandle,
} from "react";
import {
  Table,
  TableBody,
  TableContainer,
  Paper,
  Box,
  Tooltip,
  Typography,
  IconButton,
} from "@mui/material";

import {
  Search as SearchIcon,
  Link as LinkIcon,
  GroupWork as GroupIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Clear as ClearIcon,
  CalendarMonth as CalendarIcon,
  ViewColumn as ViewColumnIcon,
  Restore as RestoreIcon,
  NavigateBefore as NavigateBeforeIcon,
  NavigateNext as NavigateNextIcon,
  FirstPage as FirstPageIcon,
  LastPage as LastPageIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";
import {
  TableGroupRow,
  TableDataRow,
  GroupByMenu,
  DateGroupDialog,
  ColumnVisibilityMenu,
  DraggableTableHeader,
} from "./index";
import {
  GroupConfig,
  GroupItem,
  formatCellValue,
  getColumnType,
  getDateGroupKey,
  extractDateFromGroupKey,
  DateGroupLevel,
  loadColumnVisibility,
  saveColumnVisibility,
  loadColumnWidths,
  saveColumnWidths,
  resetColumnWidths,
  getDateLevelText,
} from "./tableUtils";

interface DataTableProps {
  data: any[];
  tableName?: string;
  onRowClick?: (row: any) => void;
  onEditRow?: (row: any) => void;
  onDeleteRow?: (row: any) => void;
  showRelations?: boolean;
  initialRowsPerPage?: number;
  globalSearchTerm?: string;
  externalGroupByColumns?: GroupConfig[];
  externalVisibleColumns?: Set<string>;
  onPrintRow?: (row: any) => void;
}

const generateGroupId = (keys: string[]): string => keys.join("|");

const DEFAULT_COLUMN_WIDTH = 150;
const DEFAULT_RELATIONS_WIDTH = 200;

const DataTableComponent = (
  {
    data,
    tableName = "default",
    onRowClick,
    onEditRow,
    onDeleteRow,
    showRelations = true,
    initialRowsPerPage = 50,
    globalSearchTerm = "",
    externalGroupByColumns = [],
    externalVisibleColumns,
    onPrintRow,
  }: DataTableProps,
  ref: React.ForwardedRef<any>,
) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(initialRowsPerPage);
  const [orderBy, setOrderBy] = useState<string>("");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState(globalSearchTerm || "");

  const [groupByColumns, setGroupByColumns] = useState<GroupConfig[]>(
    externalGroupByColumns,
  );
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [groupMenuAnchor, setGroupMenuAnchor] = useState<null | HTMLElement>(
    null,
  );
  const [columnsMenuAnchor, setColumnsMenuAnchor] =
    useState<null | HTMLElement>(null);
  const [dateGroupDialog, setDateGroupDialog] = useState<{
    open: boolean;
    column: string;
  }>({ open: false, column: "" });
  const [selectedDateLevel, setSelectedDateLevel] =
    useState<DateGroupLevel>("year");

  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set());
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [columnOrder, setColumnOrder] = useState<string[]>([]);

  // Пагинация для группировки
  const [expandedPage, setExpandedPage] = useState(0);
  const [expandedRowsPerPage, setExpandedRowsPerPage] =
    useState(initialRowsPerPage);

  const allColumns = useMemo(() => {
    if (!data || data.length === 0) return [];
    const excludeFields = ["_id", "_ctime", "_mtime", "id"];
    return Object.keys(data[0])
      .filter((key) => !excludeFields.includes(key))
      .filter((key) => !key.startsWith("_"))
      .filter((key) => !key.endsWith("_data"));
  }, [data]);

  // Загрузка настроек
  useEffect(() => {
    if (allColumns.length === 0) return;

    const savedVisible = loadColumnVisibility(tableName, allColumns);
    setVisibleColumns(savedVisible);

    const savedOrder = localStorage.getItem(`table_columns_order_${tableName}`);
    if (savedOrder) {
      try {
        const order = JSON.parse(savedOrder);
        const validOrder = order.filter((col: string) =>
          allColumns.includes(col),
        );
        setColumnOrder(validOrder);
      } catch (e) {
        setColumnOrder(allColumns);
      }
    } else {
      setColumnOrder(allColumns);
    }

    const defaultWidths: Record<string, number> = {};
    allColumns.forEach((col) => {
      defaultWidths[col] = DEFAULT_COLUMN_WIDTH;
    });
    if (showRelations) defaultWidths["_relations"] = DEFAULT_RELATIONS_WIDTH;
    const savedWidths = loadColumnWidths(tableName, defaultWidths);
    setColumnWidths(savedWidths);
  }, [tableName, allColumns, showRelations]);

  useEffect(() => {
    if (externalVisibleColumns) {
      console.log("External visible columns changed:", externalVisibleColumns);
      setVisibleColumns(externalVisibleColumns);
    }
  }, [externalVisibleColumns]);

  useEffect(() => {
    if (Object.keys(columnWidths).length > 0)
      saveColumnWidths(tableName, columnWidths);
  }, [tableName, columnWidths]);

  useEffect(() => {
    setPage(0);
  }, [tableName, searchTerm, orderBy, order]);

  useEffect(() => {
    if (globalSearchTerm !== undefined) {
      setSearchTerm(globalSearchTerm);
      setPage(0);
    }
  }, [globalSearchTerm]);

  useEffect(() => {
    if (externalGroupByColumns) {
      setGroupByColumns(externalGroupByColumns);
      setExpandedGroups(new Set());
    }
  }, [externalGroupByColumns]);

  const handleColumnResize = (column: string, newWidth: number) => {
    setColumnWidths((prev) => ({ ...prev, [column]: newWidth }));
  };

  const handleResetWidths = () => {
    const defaultWidths: Record<string, number> = {};
    allColumns.forEach((col) => {
      defaultWidths[col] = DEFAULT_COLUMN_WIDTH;
    });
    if (showRelations) defaultWidths["_relations"] = DEFAULT_RELATIONS_WIDTH;
    setColumnWidths(defaultWidths);
    resetColumnWidths(tableName);
  };

  useImperativeHandle(ref, () => ({
    resetWidths: () => handleResetWidths(),
    getColumnWidths: () => columnWidths,
  }));

  const handleReorderColumns = (newOrder: string[]) => {
    setColumnOrder(newOrder);
    localStorage.setItem(
      `table_columns_order_${tableName}`,
      JSON.stringify(newOrder),
    );
  };

  const columnTypes = useMemo(
    () => getColumnType(data || [], allColumns),
    [data, allColumns],
  );

  const filteredData = useMemo(() => {
    if (!data) return [];
    if (!searchTerm) return data;
    return data.filter((row) =>
      Array.from(visibleColumns).some((col) =>
        String(formatCellValue(row[col]) || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()),
      ),
    );
  }, [data, searchTerm, visibleColumns]);

  const sortedData = useMemo(() => {
    if (!filteredData) return [];
    if (!orderBy) return filteredData;
    return [...filteredData].sort((a, b) => {
      let aValue = a[orderBy] || "";
      let bValue = b[orderBy] || "";
      const isDateA = columnTypes[orderBy] === "date";
      const isDateB = columnTypes[orderBy] === "date";
      if (isDateA && isDateB) {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }
      return order === "asc"
        ? aValue > bValue
          ? 1
          : -1
        : aValue < bValue
          ? 1
          : -1;
    });
  }, [filteredData, orderBy, order, columnTypes]);

  const getGroupValue = useCallback(
    (row: any, column: string, groupConfig?: GroupConfig): string => {
      const value = row[column];
      const isDateColumn = columnTypes[column] === "date";
      if (isDateColumn && groupConfig?.isDate && groupConfig.dateLevel) {
        return getDateGroupKey(value, groupConfig.dateLevel);
      }
      return formatCellValue(value);
    },
    [columnTypes],
  );

  const buildGroupTree = useCallback(
    (
      items: any[],
      groupIndex: number,
      parentKeys: string[] = [],
    ): (GroupItem | any)[] => {
      if (groupIndex >= groupByColumns.length) return items;
      const groupConfig = groupByColumns[groupIndex];
      const groupColumn = groupConfig.column;
      const groups = new Map<string, any[]>();
      items.forEach((item) => {
        const groupKey = getGroupValue(item, groupColumn, groupConfig);
        if (!groups.has(groupKey)) groups.set(groupKey, []);
        groups.get(groupKey)!.push(item);
      });
      const sortedGroups = Array.from(groups.entries()).sort((a, b) => {
        if (groupConfig.isDate) {
          const dateA = extractDateFromGroupKey(a[0]);
          const dateB = extractDateFromGroupKey(b[0]);
          if (dateA && dateB) return dateA.getTime() - dateB.getTime();
        }
        return a[0].localeCompare(b[0]);
      });
      const result: (GroupItem | any)[] = [];
      for (const [groupKey, groupItems] of sortedGroups) {
        const currentKeys = [...parentKeys, groupKey];
        const groupId = generateGroupId(currentKeys);
        const isExpanded = expandedGroups.has(groupId);
        const children = buildGroupTree(
          groupItems,
          groupIndex + 1,
          currentKeys,
        );
        result.push({
          type: "group",
          id: groupId,
          level: groupIndex,
          column: groupColumn,
          key: groupKey,
          count: groupItems.length,
          expanded: isExpanded,
          items: isExpanded ? children : [],
          originalItems: groupItems,
          isDateGroup: groupConfig.isDate || false,
        });
      }
      return result;
    },
    [groupByColumns, getGroupValue, expandedGroups],
  );

  const groupedData = useMemo(() => {
    if (!sortedData || groupByColumns.length === 0) return null;
    return buildGroupTree(sortedData, 0);
  }, [sortedData, groupByColumns, buildGroupTree]);

  // Отображаемые колонки (учитываем порядок И видимость)
  const displayColumns = useMemo(() => {
    const visible = Array.from(visibleColumns);
    if (columnOrder.length === 0) return visible;
    return columnOrder.filter((col) => visible.includes(col));
  }, [columnOrder, visibleColumns]);

  const handleSort = (column: string) => {
    const isAsc = orderBy === column && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(column);
  };

  const toggleGroup = useCallback((groupId: string) => {
    setExpandedGroups((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) newSet.delete(groupId);
      else newSet.add(groupId);
      return newSet;
    });
  }, []);

  const toggleColumn = (column: string) => {
    setVisibleColumns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(column)) newSet.delete(column);
      else newSet.add(column);
      return newSet;
    });
  };

  const showAllColumns = () => setVisibleColumns(new Set(allColumns));
  const hideAllColumns = () =>
    allColumns.length > 0 && setVisibleColumns(new Set([allColumns[0]]));

  const addGroupBy = (column: string) => {
    const isDateColumn = columnTypes[column] === "date";
    if (isDateColumn) setDateGroupDialog({ open: true, column });
    else {
      setGroupByColumns([
        ...groupByColumns,
        { column, expanded: true, isDate: false },
      ]);
      setExpandedGroups(new Set());
    }
    setGroupMenuAnchor(null);
  };

  const addDateGroupBy = () => {
    setGroupByColumns([
      ...groupByColumns,
      {
        column: dateGroupDialog.column,
        expanded: true,
        isDate: true,
        dateLevel: selectedDateLevel,
      },
    ]);
    setExpandedGroups(new Set());
    setDateGroupDialog({ open: false, column: "" });
    setSelectedDateLevel("year");
  };

  const removeGroupBy = (index: number) => {
    setGroupByColumns(groupByColumns.filter((_, i) => i !== index));
    setExpandedGroups(new Set());
  };

  const clearAllGroups = () => {
    setGroupByColumns([]);
    setExpandedGroups(new Set());
  };

  // Функция для подсчета общего количества развернутых записей
  const getTotalExpandedRows = useCallback(() => {
    if (!groupedData) return sortedData.length;

    const countExpanded = (items: any[]): number => {
      let count = 0;
      for (const item of items) {
        if (item.type === "group") {
          if (item.expanded) {
            count += countExpanded(item.items);
          }
        } else {
          count++;
        }
      }
      return count;
    };

    return countExpanded(groupedData);
  }, [groupedData, sortedData]);

  // Функция для получения отображаемых элементов с пагинацией для групп
  const getPaginatedGroupedData = useCallback(() => {
    if (!groupedData) return [];

    const start = expandedPage * expandedRowsPerPage;
    const end = start + expandedRowsPerPage;
    let currentIndex = 0;
    let result: any[] = [];

    const collectItems = (items: any[]): void => {
      for (const item of items) {
        if (currentIndex >= end) return;

        if (item.type === "group") {
          result.push(item);
          currentIndex++;
          if (item.expanded) {
            collectItems(item.items);
          }
        } else {
          if (currentIndex >= start && currentIndex < end) {
            result.push(item);
          }
          currentIndex++;
        }
      }
    };

    collectItems(groupedData);
    return result;
  }, [groupedData, expandedPage, expandedRowsPerPage]);

  // Пагинация для плоского списка
  const paginatedData = !groupedData
    ? sortedData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
    : [];

  // Данные для отображения (с учетом пагинации)
  const displayData = groupedData ? getPaginatedGroupedData() : paginatedData;

  // Функция для рендера строк
  const renderGroupRows = (
    items: any[],
    currentLevel: number = 0,
  ): React.ReactNode => {
    return items.map((item: any, idx: number) => {
      if (item.type === "group") {
        return (
          <React.Fragment key={`group_${item.id}_${idx}`}>
            <TableGroupRow
              item={item}
              level={currentLevel}
              colSpan={
                displayColumns.length +
                (showRelations ? 1 : 0) +
                (onEditRow || onDeleteRow || onPrintRow ? 1 : 0)
              }
              onToggle={toggleGroup}
            />
            {item.expanded && renderGroupRows(item.items, currentLevel + 1)}
          </React.Fragment>
        );
      }
      return (
        <TableDataRow
          key={`row_${item._id || item.id || idx}_${idx}`}
          row={item}
          columns={displayColumns}
          groupLevel={currentLevel}
          showRelations={showRelations}
          onRowClick={onRowClick}
          onEditRow={onEditRow}
          onDeleteRow={onDeleteRow}
          onPrintRow={onPrintRow}
          columnWidths={columnWidths}
          canEdit={!!onEditRow}
          canDelete={!!onDeleteRow}
        />
      );
    });
  };

  const PaginationToolbar = () => {
    const totalCount = groupedData ? getTotalExpandedRows() : sortedData.length;
    const currentPage = groupedData ? expandedPage : page;
    const currentRowsPerPage = groupedData ? expandedRowsPerPage : rowsPerPage;
    const startIndex = currentPage * currentRowsPerPage + 1;
    const endIndex = Math.min(
      (currentPage + 1) * currentRowsPerPage,
      totalCount,
    );

    const handlePageChange = (newPage: number) => {
      if (groupedData) {
        setExpandedPage(newPage);
      } else {
        setPage(newPage);
      }
    };

    const handleRowsPerPageChange = (
      event: React.ChangeEvent<HTMLInputElement>,
    ) => {
      const newRowsPerPage = parseInt(event.target.value, 10);
      if (groupedData) {
        setExpandedRowsPerPage(newRowsPerPage);
        setExpandedPage(0);
      } else {
        setRowsPerPage(newRowsPerPage);
        setPage(0);
      }
    };

    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2,
          py: 1,
          borderBottom: "1px solid #E8D5C8",
          bgcolor: "#FAF5F0",
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Показано {startIndex}-{endIndex} из {totalCount}
          </Typography>

          <Box sx={{ display: "flex", alignItems: "center", ml: 2 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>
              Строк:
            </Typography>
            <select
              value={currentRowsPerPage}
              onChange={handleRowsPerPageChange}
              style={{
                padding: "4px 8px",
                borderRadius: "6px",
                border: "1px solid #E8D5C8",
                backgroundColor: "white",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              {[25, 50, 100, 250, 500].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Box>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Tooltip title="Первая страница">
            <span>
              <IconButton
                size="small"
                onClick={() => handlePageChange(0)}
                disabled={currentPage === 0}
                sx={{ color: "#C17A60" }}
              >
                <FirstPageIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Предыдущая страница">
            <span>
              <IconButton
                size="small"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 0}
                sx={{ color: "#C17A60" }}
              >
                <NavigateBeforeIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Typography
            variant="body2"
            sx={{ mx: 1, minWidth: 60, textAlign: "center" }}
          >
            Страница {currentPage + 1} из{" "}
            {Math.max(1, Math.ceil(totalCount / currentRowsPerPage))}
          </Typography>

          <Tooltip title="Следующая страница">
            <span>
              <IconButton
                size="small"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={endIndex >= totalCount}
                sx={{ color: "#C17A60" }}
              >
                <NavigateNextIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Последняя страница">
            <span>
              <IconButton
                size="small"
                onClick={() =>
                  handlePageChange(
                    Math.max(0, Math.ceil(totalCount / currentRowsPerPage) - 1),
                  )
                }
                disabled={endIndex >= totalCount}
                sx={{ color: "#C17A60" }}
              >
                <LastPageIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
    );
  };

  if (!data || data.length === 0) {
    return (
      <Paper
        sx={{ p: 4, textAlign: "center", borderRadius: 2, height: "100%" }}
      >
        <Typography color="text.secondary">
          Нет данных для отображения
        </Typography>
      </Paper>
    );
  }

  // Условие показа пагинации
  const showPagination = groupedData
    ? getTotalExpandedRows() > expandedRowsPerPage
    : sortedData.length > rowsPerPage;

  return (
    <Paper
      sx={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        borderRadius: 2,
      }}
    >
      {showPagination && <PaginationToolbar />}

      <GroupByMenu
        anchorEl={groupMenuAnchor}
        columns={allColumns}
        groupedColumns={groupByColumns.map((g) => g.column)}
        columnTypes={columnTypes}
        onClose={() => setGroupMenuAnchor(null)}
        onSelect={addGroupBy}
      />
      <ColumnVisibilityMenu
        anchorEl={columnsMenuAnchor}
        columns={allColumns}
        visibleColumns={visibleColumns}
        onToggleColumn={toggleColumn}
        onShowAll={showAllColumns}
        onHideAll={hideAllColumns}
        onClose={() => setColumnsMenuAnchor(null)}
      />
      <DateGroupDialog
        open={dateGroupDialog.open}
        column={dateGroupDialog.column}
        selectedLevel={selectedDateLevel}
        onLevelChange={setSelectedDateLevel}
        onConfirm={addDateGroupBy}
        onCancel={() => setDateGroupDialog({ open: false, column: "" })}
      />

      <TableContainer sx={{ flex: 1, overflow: "auto", minHeight: 0 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <DraggableTableHeader
            columns={displayColumns}
            columnTypes={columnTypes}
            orderBy={orderBy}
            order={order}
            onSort={handleSort}
            showRelations={showRelations}
            onColumnResize={handleColumnResize}
            columnWidths={columnWidths}
            tableName={tableName}
            hasActions={!!(onEditRow || onDeleteRow || onPrintRow)}
            onReorderColumns={handleReorderColumns}
          />
          <tbody>
            {groupedData
              ? renderGroupRows(displayData, 0)
              : displayData.map((row: any, idx: number) => (
                  <TableDataRow
                    key={`row_${row._id || row.id || idx}_${idx}`}
                    row={row}
                    columns={displayColumns}
                    groupLevel={0}
                    showRelations={showRelations}
                    onRowClick={onRowClick}
                    onEditRow={onEditRow}
                    onDeleteRow={onDeleteRow}
                    onPrintRow={onPrintRow}
                    columnWidths={columnWidths}
                    canEdit={!!onEditRow}
                    canDelete={!!onDeleteRow}
                  />
                ))}
          </tbody>
        </table>
      </TableContainer>

      {groupedData && (
        <Box sx={{ p: 2, borderTop: "1px solid #E8D5C8", bgcolor: "#FAF5F0" }}>
          <Typography variant="caption" color="text.secondary">
            💡 <strong>Группировка:</strong>{" "}
            {groupByColumns.map((g) => g.column).join(" → ")} • Кликните по
            группе для раскрытия/скрытия •
            {groupByColumns.some((g) => g.isDate) &&
              " 📅 Даты сгруппированы по периодам • "}{" "}
            Всего групп: {groupedData.length}
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

export const DataTable = forwardRef(DataTableComponent);
