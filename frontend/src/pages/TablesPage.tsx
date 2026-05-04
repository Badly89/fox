import React, { useState } from "react";
import {
  Box,
  Tabs,
  Tab,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  Chip,
  Button,
  Breadcrumbs,
  Link,
} from "@mui/material";
import {
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  Home as HomeIcon,
  TableChart as TableIcon,
} from "@mui/icons-material";
import { useFullData } from "@hooks/useData";
import { DataTable } from "@components/Tables/DataTable";
import { LoadingSpinner } from "@components/Common/LoadingSpinner";
import { ErrorAlert } from "@components/Common/ErrorAlert";
import toast from "react-hot-toast";

const AVAILABLE_TABLES = [
  "Регистрация",
  "Справочник подразделения",
  "Справочник вопросы",
  "Список рассылки",
  "Богданович ОА",
  "Скворцова ОН",
];

export const TablesPage: React.FC = () => {
  const [selectedTable, setSelectedTable] = useState(0);
  const { data: fullData, isLoading, error, refetch } = useFullData();
  const [rowsPerPage, setRowsPerPage] = useState(50);

  const handleTableChange = (event: React.SyntheticEvent, newValue: number) => {
    setSelectedTable(newValue);
  };

  const handleTableSelect = (event: SelectChangeEvent<number>) => {
    setSelectedTable(Number(event.target.value));
  };

  const handleExport = () => {
    if (!fullData) return;

    const tableName = AVAILABLE_TABLES[selectedTable];
    const tableData = fullData.data[tableName as keyof typeof fullData.data];

    if (!tableData || tableData.length === 0) {
      toast.error("Нет данных для экспорта");
      return;
    }

    const headers = Object.keys(tableData[0]).filter(
      (key) => !key.startsWith("_"),
    );
    const csvRows = [
      headers.join(","),
      ...tableData.map((row) =>
        headers
          .map((header) => {
            const value = row[header];
            if (typeof value === "object") return `"${JSON.stringify(value)}"`;
            if (typeof value === "string" && value.includes(","))
              return `"${value}"`;
            return value || "";
          })
          .join(","),
      ),
    ];

    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute("download", `${tableName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Экспортировано ${tableData.length} записей`);
  };

  const handleRefresh = async () => {
    toast.loading("Обновление данных...", { id: "refresh" });
    await refetch();
    toast.success("Данные обновлены", { id: "refresh" });
  };

  if (isLoading) {
    return <LoadingSpinner text="Загрузка таблиц..." />;
  }

  if (error) {
    return <ErrorAlert message="Ошибка загрузки данных" onRetry={refetch} />;
  }

  if (!fullData) {
    return <ErrorAlert message="Нет данных" />;
  }

  const currentTableName = AVAILABLE_TABLES[selectedTable];
  const currentTableData =
    fullData.data[currentTableName as keyof typeof fullData.data] || [];

  const getTableStats = (tableName: string) => {
    const data = fullData.data[tableName as keyof typeof fullData.data];
    if (!data || !Array.isArray(data)) return 0;
    return data.length;
  };

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%", // ← Добавьте
      }}
    >
      {/* Хлебные крошки */}
      <Breadcrumbs sx={{ mb: 2, flexShrink: 0 }}>
        <Link
          underline="hover"
          color="inherit"
          href="/"
          sx={{ display: "flex", alignItems: "center" }}
        >
          <HomeIcon sx={{ mr: 0.5, fontSize: 18 }} />
          Главная
        </Link>
        <Typography
          color="primary"
          sx={{ display: "flex", alignItems: "center" }}
        >
          <TableIcon sx={{ mr: 0.5, fontSize: 18 }} />
          {currentTableName}
        </Typography>
      </Breadcrumbs>

      {/* Заголовок и действия */}
      <Box
        sx={{
          mb: 3,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          flexShrink: 0,
          gap: 2,
        }}
      >
        <Typography variant="h5" component="h1" sx={{ fontWeight: 600 }}>
          📋 {currentTableName}
        </Typography>

        <Box sx={{ display: "flex", gap: 1.5 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            size="medium"
          >
            Обновить
          </Button>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleExport}
            size="medium"
          >
            Экспорт CSV
          </Button>
        </Box>
      </Box>

      {/* Desktop Tabs */}
      <Paper
        sx={{ display: { xs: "none", md: "block" }, mb: 3, borderRadius: 2 }}
      >
        <Tabs
          value={selectedTable}
          onChange={handleTableChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: 1,
            borderColor: "divider",
            "& .MuiTab-root": {
              py: 2,
              fontSize: "0.9rem",
            },
          }}
        >
          {AVAILABLE_TABLES.map((table, index) => (
            <Tab
              key={table}
              label={
                <Box sx={{ textTransform: "none" }}>
                  <Typography variant="body2">{table}</Typography>
                  <Chip
                    size="small"
                    label={`${getTableStats(table)} зап.`}
                    sx={{
                      mt: 0.5,
                      height: 20,
                      fontSize: "0.7rem",
                      backgroundColor: "rgba(193, 122, 96, 0.1)",
                    }}
                  />
                </Box>
              }
            />
          ))}
        </Tabs>
      </Paper>

      {/* Mobile Select */}
      <Box sx={{ display: { xs: "block", md: "none" }, mb: 3 }}>
        <FormControl fullWidth size="small">
          <InputLabel>Выберите таблицу</InputLabel>
          <Select
            value={selectedTable}
            onChange={handleTableSelect}
            label="Выберите таблицу"
          >
            {AVAILABLE_TABLES.map((table, index) => (
              <MenuItem key={table} value={index}>
                {table} ({getTableStats(table)} зап.)
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Информационная панель */}
      <Paper sx={{ p: 1.5, mb: 3, bgcolor: "#F5EDE8", borderRadius: 2 }}>
        <Typography variant="body2" sx={{ color: "#4A3728" }}>
          📊 <strong>{currentTableName}</strong> • Всего записей:{" "}
          <strong>{currentTableData.length}</strong> • Столбцов:{" "}
          <strong>
            {currentTableData[0]
              ? Object.keys(currentTableData[0]).filter(
                  (k) => !k.startsWith("_"),
                ).length
              : 0}
          </strong>
          {currentTableData.some((row: any) =>
            Object.keys(row).some((key) => key.endsWith("_data")),
          ) && (
            <>
              {" "}
              • 🔗 <strong>Есть связанные данные</strong> (отображаются
              автоматически)
            </>
          )}
        </Typography>
      </Paper>

      {/* Таблица данных */}
      <DataTable
        data={currentTableData}
        onRowClick={(row) => {
          console.log("Clicked row:", row);
        }}
        showRelations={true}
        initialRowsPerPage={rowsPerPage}
        onRowsPerPageChange={setRowsPerPage}
      />
    </Box>
  );
};
