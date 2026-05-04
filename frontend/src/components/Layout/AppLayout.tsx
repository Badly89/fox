import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Tabs,
  Tab,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Chip,
  CircularProgress,
  Tooltip,
  TextField,
  InputAdornment,
  Button,
} from "@mui/material";
import {
  Settings as SettingsIcon,
  Logout as LogoutIcon,
  Person as PersonIcon,
  AdminPanelSettings as AdminIcon,
  Refresh as RefreshIcon,
  Add as AddIcon,
  Search as SearchIcon,
  GroupWork as GroupIcon,
  ViewColumn as ViewColumnIcon,
  Restore as RestoreIcon,
  Close as CloseIcon,
  CalendarMonth as CalendarIcon,
  Clear as ClearIcon,
  School as SchoolIcon,
  Help as HelpIcon,
} from "@mui/icons-material";
import { useFullData, useAvailableTables } from "@hooks/useData";
import { DataTable } from "@components/Tables/DataTable";
import { RowDialog } from "@components/Tables/RowDialog";
import { GroupByMenu } from "@components/Tables/GroupByMenu";
import { ColumnVisibilityMenu } from "@components/Tables/ColumnVisibilityMenu";
import { DateGroupDialog } from "@components/Tables/DateGroupDialog";
import { PrintForm } from "@components/Tables/PrintForm";
import { LoadingSpinner } from "@components/Common/LoadingSpinner";
import { useAuth } from "@contexts/AuthContext";
import { UserRole, Permission } from "@types/auth.types";
import { useNavigate } from "react-router-dom";
import { authService } from "@services/auth.service";
import { UserSettings } from "@components/Settings/UserSettings";
import { TourGuide } from "@components/TourGuide/TourGuide";
import { UserGuide } from "@components/TourGuide/UserGuide";
import toast from "react-hot-toast";

export const AppLayout: React.FC = () => {
  const [selectedTab, setSelectedTab] = useState(0);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [groupMenuAnchor, setGroupMenuAnchor] = useState<null | HTMLElement>(
    null,
  );
  const [columnsMenuAnchor, setColumnsMenuAnchor] =
    useState<null | HTMLElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any>(null);
  const [selectedTable, setSelectedTable] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [showRelations, setShowRelations] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState("");
  const [groupByColumns, setGroupByColumns] = useState<any[]>([]);
  const [dateGroupDialog, setDateGroupDialog] = useState<{
    open: boolean;
    column: string;
  }>({ open: false, column: "" });
  const [selectedDateLevel, setSelectedDateLevel] = useState<string>("year");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [selectedRowForPrint, setSelectedRowForPrint] = useState<any>(null);

  const dataTableRef = useRef<any>(null);

  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set());
  const [allTableColumns, setAllTableColumns] = useState<string[]>([]);

  const { data: fullData, isLoading: dataLoading, refetch } = useFullData();
  const { data: availableTables, isLoading: tablesLoading } =
    useAvailableTables();
  const { user, logout, hasPermission, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Получение типов колонок для текущей таблицы
  const getColumnTypes = () => {
    const currentData =
      fullData?.data?.[selectedTable as keyof typeof fullData.data] || [];
    if (!currentData.length) return {};

    const types: Record<string, string> = {};
    const sample = currentData[0];

    Object.keys(sample).forEach((key) => {
      if (key.startsWith("_")) return;
      const value = sample[key];
      if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        types[key] = "date";
      }
    });

    return types;
  };

  useEffect(() => {
    if (availableTables && availableTables.length > 0 && !selectedTable) {
      setSelectedTable(availableTables[0]);
      setSelectedTab(0);
    }
  }, [availableTables, selectedTable]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setSelectedTab(newValue);
    if (availableTables && availableTables[newValue]) {
      setSelectedTable(availableTables[newValue]);
    }
    setSearchOpen(false);
    setGlobalSearchTerm("");
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setGroupMenuAnchor(null);
    setColumnsMenuAnchor(null);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
    handleMenuClose();
  };

  const handleUsersClick = () => {
    navigate("/users");
    handleMenuClose();
  };

  const handleRefresh = () => {
    refetch();
    toast.success("Данные обновлены");
  };

  const handleAddRow = () => {
    setEditingRow(null);
    setDialogOpen(true);
  };

  const handleEditRow = (row: any) => {
    setEditingRow(row);
    setDialogOpen(true);
  };

  const handleDeleteRow = async (row: any) => {
    const rowId = row._id || row.id;
    if (!rowId) {
      toast.error("Не удалось определить ID записи");
      return;
    }

    if (window.confirm(`Удалить запись?`)) {
      setLoading(true);
      try {
        const response = await fetch(
          `http://localhost:8002/api/tables/${selectedTable}/rows/${rowId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${authService.getToken()}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error("Ошибка при удалении");
        }

        toast.success("Запись удалена");
        refetch();
      } catch (error) {
        toast.error("Ошибка при удалении");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSaveRow = async (rowData: any) => {
    setLoading(true);
    try {
      const url = `http://localhost:8002/api/tables/${selectedTable}/rows`;
      const method = editingRow ? "PUT" : "POST";

      let requestUrl = url;
      let requestData = { ...rowData };

      if (editingRow && (editingRow._id || editingRow.id)) {
        const rowId = editingRow._id || editingRow.id;
        requestUrl = `${url}/${rowId}`;
      }

      delete requestData._id;
      delete requestData._ctime;
      delete requestData._mtime;
      delete requestData._creator;
      delete requestData._last_modifier;

      const response = await fetch(requestUrl, {
        method: method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authService.getToken()}`,
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Ошибка сохранения");
      }

      toast.success(editingRow ? "Запись обновлена" : "Запись создана");
      await refetch();

      setTimeout(() => {
        setDialogOpen(false);
        setEditingRow(null);
      }, 500);
    } catch (error: any) {
      toast.error(error.message || "Ошибка при сохранении");
    } finally {
      setLoading(false);
    }
  };

  // Обработчики для группировки
  const handleGroupClick = (event: React.MouseEvent<HTMLElement>) => {
    setGroupMenuAnchor(event.currentTarget);
  };

  const handleAddGroupBy = (column: string) => {
    const isDateColumn = getColumnTypes()[column] === "date";
    if (isDateColumn) {
      setDateGroupDialog({ open: true, column });
    } else {
      setGroupByColumns([
        ...groupByColumns,
        { column, expanded: true, isDate: false },
      ]);
    }
    setGroupMenuAnchor(null);
  };

  const handleAddDateGroupBy = () => {
    setGroupByColumns([
      ...groupByColumns,
      {
        column: dateGroupDialog.column,
        expanded: true,
        isDate: true,
        dateLevel: selectedDateLevel,
      },
    ]);
    setDateGroupDialog({ open: false, column: "" });
  };

  const handleRemoveGroupBy = (index: number) => {
    setGroupByColumns(groupByColumns.filter((_, i) => i !== index));
  };

  const handleClearGroups = () => {
    setGroupByColumns([]);
  };

  // Сброс ширины столбцов
  const handleResetWidths = () => {
    if (dataTableRef.current) {
      dataTableRef.current.resetWidths();
    }
    toast.success("Ширина столбцов сброшена");
  };

  // Получение списка колонок для текущей таблицы
  const getAllColumns = () => {
    const currentData =
      fullData?.data?.[selectedTable as keyof typeof fullData.data] || [];
    if (!currentData.length) return [];
    return Object.keys(currentData[0]).filter(
      (key) => !key.startsWith("_") && !key.endsWith("_data"),
    );
  };

  // Загрузка сохраненных настроек видимости
  useEffect(() => {
    const columns = getAllColumns();
    setAllTableColumns(columns);

    const saved = localStorage.getItem(
      `table_columns_visibility_${selectedTable}`,
    );
    if (saved) {
      try {
        const visible = JSON.parse(saved);
        setVisibleColumns(new Set(visible));
      } catch (e) {
        setVisibleColumns(new Set(columns));
      }
    } else {
      setVisibleColumns(new Set(columns));
    }
  }, [selectedTable, fullData]);

  // Убедитесь, что эти функции правильно обновляют состояние
  const handleToggleColumn = (column: string) => {
    console.log("handleToggleColumn called:", column);
    setVisibleColumns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(column)) {
        newSet.delete(column);
        console.log("Removed column:", column);
      } else {
        newSet.add(column);
        console.log("Added column:", column);
      }
      // Сохраняем в localStorage
      localStorage.setItem(
        `table_columns_visibility_${selectedTable}`,
        JSON.stringify(Array.from(newSet)),
      );
      console.log("New visible columns:", Array.from(newSet));
      return newSet;
    });
  };

  const handleShowAllColumns = () => {
    console.log("handleShowAllColumns called");
    setVisibleColumns(new Set(allTableColumns));
    localStorage.setItem(
      `table_columns_visibility_${selectedTable}`,
      JSON.stringify(allTableColumns),
    );
  };

  const handleHideAllColumns = () => {
    console.log("handleHideAllColumns called");
    if (allTableColumns.length > 0) {
      setVisibleColumns(new Set([allTableColumns[0]]));
      localStorage.setItem(
        `table_columns_visibility_${selectedTable}`,
        JSON.stringify([allTableColumns[0]]),
      );
    }
  };

  const handleColumnsClick = (event: React.MouseEvent<HTMLElement>) => {
    setColumnsMenuAnchor(event.currentTarget);
  };

  const handleOpenPrintForm = (row: any) => {
    setSelectedRowForPrint(row);
    setPrintDialogOpen(true);
  };

  useEffect(() => {
    const hasSeenTour = localStorage.getItem("has_seen_tour");
    if (!hasSeenTour && user) {
      setTimeout(() => {
        setTourOpen(true);
        localStorage.setItem("has_seen_tour", "true");
      }, 1000);
    }
  }, [user]);

  const currentTableData =
    fullData?.data?.[selectedTable as keyof typeof fullData.data] || [];
  const canEdit = hasPermission(Permission.EDIT_DATA);
  const canDelete = hasPermission(Permission.DELETE_DATA);
  const allColumns = getAllColumns();

  if (dataLoading || tablesLoading) {
    return <LoadingSpinner text="Загрузка данных..." />;
  }

  if (!availableTables || availableTables.length === 0) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <Typography color="text.secondary">Нет доступных таблиц</Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        overflow: "hidden",
      }}
    >
      <AppBar position="sticky" sx={{ bgcolor: "#C17A60", flexShrink: 0 }}>
        <Toolbar sx={{ justifyContent: "space-between", minHeight: 48 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h6" sx={{ fontSize: "3rem" }}>
              🦊
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: "2rem" }}>
              Реестр документов
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Tooltip title="Обновить данные">
              <IconButton color="inherit" onClick={handleRefresh} size="small">
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            {canEdit && (
              <Tooltip title="Добавить запись">
                <IconButton
                  color="inherit"
                  onClick={handleAddRow}
                  size="small"
                  sx={{
                    bgcolor: "rgba(255,255,255,0.15)",
                    "&:hover": { bgcolor: "rgba(255,255,255,0.25)" },
                  }}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            {isAdmin && (
              <Chip
                icon={<AdminIcon />}
                label="Admin"
                size="small"
                sx={{
                  bgcolor: "rgba(255,255,255,0.2)",
                  color: "white",
                  height: 24,
                }}
              />
            )}

            <Box
              sx={{ display: "flex", alignItems: "center", gap: 1.5, ml: 1 }}
            >
              <Box sx={{ textAlign: "right" }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 500, lineHeight: 1.2, color: "white" }}
                >
                  {user?.full_name || user?.username || "Пользователь"}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: "rgba(255,255,255,0.8)", lineHeight: 1.2 }}
                >
                  {user?.role === UserRole.ADMIN
                    ? "Администратор"
                    : user?.role === UserRole.RESPONSIBLE
                      ? "Ответственный"
                      : "Наблюдатель"}
                </Typography>
              </Box>

              <IconButton onClick={handleMenuOpen} size="small">
                <Avatar
                  sx={{
                    bgcolor: "#A85C42",
                    width: 36,
                    height: 36,
                    fontSize: "1rem",
                  }}
                >
                  {user?.full_name?.[0] || user?.username?.[0] || "U"}
                </Avatar>
              </IconButton>
            </Box>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
            >
              <MenuItem disabled>
                <PersonIcon sx={{ mr: 1 }} />{" "}
                {user?.full_name || user?.username}
              </MenuItem>
              <MenuItem disabled>
                <Typography variant="caption" color="text.secondary">
                  Роль:{" "}
                  {user?.role === UserRole.ADMIN
                    ? "Администратор"
                    : user?.role === UserRole.RESPONSIBLE
                      ? "Ответственный"
                      : "Наблюдатель"}
                </Typography>
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setSettingsOpen(true);
                  handleMenuClose();
                }}
              >
                <SettingsIcon sx={{ mr: 1 }} /> Настройки
              </MenuItem>
              {hasPermission(Permission.MANAGE_USERS) && (
                <MenuItem onClick={handleUsersClick}>
                  <AdminIcon sx={{ mr: 1 }} /> Управление пользователями
                </MenuItem>
              )}
              <MenuItem
                onClick={() => {
                  setTourOpen(true);
                  handleMenuClose();
                }}
              >
                <SchoolIcon sx={{ mr: 1 }} /> Обучение
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setGuideOpen(true);
                  handleMenuClose();
                }}
              >
                <HelpIcon sx={{ mr: 1 }} /> Руководство
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <LogoutIcon sx={{ mr: 1 }} /> Выйти
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Вкладки + панель инструментов */}
      <Box
        sx={{
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: "#FDF8F5",
          flexShrink: 0,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 2,
            minHeight: 48,
          }}
        >
          <Tabs
            value={selectedTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              flex: 1,
              minHeight: 48,
              "& .MuiTab-root": {
                textTransform: "none",
                fontSize: "0.8rem",
                py: 1,
                minHeight: 48,
              },
              "& .Mui-selected": { color: "#C17A60" },
              "& .MuiTabs-indicator": { backgroundColor: "#C17A60" },
            }}
          >
            {availableTables.map((table, index) => {
              const stats =
                fullData?.data?.[table as keyof typeof fullData.data]?.length ||
                0;
              return (
                <Tab
                  key={table}
                  label={
                    <Box
                      sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
                    >
                      <Typography variant="body2">{table}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        ({stats})
                      </Typography>
                    </Box>
                  }
                />
              );
            })}
          </Tabs>

          {/* Панель инструментов */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, ml: 2 }}>
            <Tooltip title="Группировать">
              <span>
                <IconButton
                  size="small"
                  onClick={handleGroupClick}
                  sx={{ color: "#7A5A48" }}
                >
                  <GroupIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Настройка столбцов">
              <span>
                <IconButton
                  size="small"
                  onClick={handleColumnsClick}
                  sx={{ color: "#7A5A48" }}
                >
                  <ViewColumnIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Сбросить ширину">
              <span>
                <IconButton
                  size="small"
                  onClick={handleResetWidths}
                  sx={{ color: "#7A5A48" }}
                >
                  <RestoreIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Поиск">
              <span>
                <IconButton
                  size="small"
                  onClick={() => setSearchOpen(!searchOpen)}
                  sx={{ color: searchOpen ? "#C17A60" : "#7A5A48" }}
                >
                  <SearchIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Box>

        {/* Поиск */}
        {searchOpen && (
          <Box sx={{ px: 2, pb: 1.5 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Поиск по всем полям таблицы..."
              value={globalSearchTerm}
              onChange={(e) => setGlobalSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "#C17A60", fontSize: 20 }} />
                  </InputAdornment>
                ),
                endAdornment: globalSearchTerm && (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setGlobalSearchTerm("")}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </Box>
        )}

        {/* Активные группировки */}
        {groupByColumns.length > 0 && (
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 0.5,
              px: 2,
              pb: 1.5,
              pt: 0.5,
            }}
          >
            {groupByColumns.map((group, idx) => (
              <Chip
                key={idx}
                icon={group.isDate ? <CalendarIcon /> : <GroupIcon />}
                label={`Группировка: ${group.column}${group.isDate ? ` (${group.dateLevel})` : ""}`}
                onDelete={() => handleRemoveGroupBy(idx)}
                size="small"
                sx={{ backgroundColor: "#F5EDE8" }}
              />
            ))}
            <Button
              size="small"
              onClick={handleClearGroups}
              startIcon={<ClearIcon />}
              sx={{ textTransform: "none", color: "#C17A60" }}
            >
              Очистить все
            </Button>
          </Box>
        )}
      </Box>

      {/* Основной контент */}
      <Box sx={{ flex: 1, overflow: "auto", bgcolor: "#FDF8F5", minHeight: 0 }}>
        <Box
          sx={{
            px: 2,
            pb: 2,
            height: "calc(100vh - 100px)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <DataTable
            ref={dataTableRef}
            data={currentTableData}
            tableName={selectedTable}
            onRowClick={canEdit ? handleEditRow : undefined}
            onEditRow={canEdit ? handleEditRow : undefined}
            onDeleteRow={canDelete ? handleDeleteRow : undefined}
            showRelations={showRelations}
            initialRowsPerPage={50}
            globalSearchTerm={globalSearchTerm}
            externalGroupByColumns={groupByColumns}
            externalColumnTypes={getColumnTypes()}
            externalVisibleColumns={visibleColumns}
            onPrintRow={handleOpenPrintForm}
          />
        </Box>
      </Box>

      {/* Меню группировки */}
      <GroupByMenu
        anchorEl={groupMenuAnchor}
        columns={allColumns}
        groupedColumns={groupByColumns.map((g) => g.column)}
        columnTypes={getColumnTypes()}
        onClose={() => setGroupMenuAnchor(null)}
        onSelect={handleAddGroupBy}
      />

      {/* Диалог группировки по дате */}
      <DateGroupDialog
        open={dateGroupDialog.open}
        column={dateGroupDialog.column}
        selectedLevel={selectedDateLevel}
        onLevelChange={setSelectedDateLevel}
        onConfirm={handleAddDateGroupBy}
        onCancel={() => setDateGroupDialog({ open: false, column: "" })}
      />

      {/* Меню видимости столбцов */}
      <ColumnVisibilityMenu
        anchorEl={columnsMenuAnchor}
        columns={allTableColumns}
        visibleColumns={visibleColumns}
        onToggleColumn={handleToggleColumn}
        onShowAll={handleShowAllColumns}
        onHideAll={handleHideAllColumns}
        onClose={() => setColumnsMenuAnchor(null)}
      />

      {/* Диалог редактирования */}
      <RowDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditingRow(null);
        }}
        onSave={handleSaveRow}
        rowData={editingRow}
        tableName={selectedTable}
        columns={
          currentTableData[0]
            ? Object.keys(currentTableData[0]).filter(
                (k) => !k.startsWith("_") && !k.endsWith("_data"),
              )
            : []
        }
        existingData={currentTableData}
        externalGroupByColumns={groupByColumns}
        externalColumnTypes={getColumnTypes()}
      />

      {/* Печатная форма */}
      <PrintForm
        open={printDialogOpen}
        onClose={() => {
          setPrintDialogOpen(false);
          setSelectedRowForPrint(null);
        }}
        rowData={selectedRowForPrint}
        tableName={selectedTable}
      />

      {/* Настройки */}
      <UserSettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Обучение и руководство */}
      <TourGuide open={tourOpen} onClose={() => setTourOpen(false)} />
      <UserGuide open={guideOpen} onClose={() => setGuideOpen(false)} />
    </Box>
  );
};
