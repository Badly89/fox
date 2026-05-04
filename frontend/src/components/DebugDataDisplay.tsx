import React from "react";
import { Paper, Typography, Box, Alert, CircularProgress } from "@mui/material";
import { useFullData, useStats } from "@hooks/useData";

export const DebugDataDisplay: React.FC = () => {
  const {
    data: fullData,
    isLoading: dataLoading,
    error: dataError,
  } = useFullData();
  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
  } = useStats();

  if (dataLoading || statsLoading) {
    return (
      <Paper sx={{ p: 2, m: 2 }}>
        <Box display="flex" alignItems="center" gap={2}>
          <CircularProgress size={20} />
          <Typography>Загрузка данных...</Typography>
        </Box>
      </Paper>
    );
  }

  if (dataError || statsError) {
    return (
      <Paper sx={{ p: 2, m: 2 }}>
        <Alert severity="error">
          <Typography variant="subtitle2">Ошибка загрузки:</Typography>
          <Typography variant="body2">
            {dataError?.message || statsError?.message}
          </Typography>
        </Alert>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 2, m: 2, maxHeight: 400, overflow: "auto" }}>
      <Typography variant="h6" gutterBottom>
        📊 Отладка данных
      </Typography>

      <Box sx={{ mb: 2 }}>
        <Typography variant="subtitle2">Статистика:</Typography>
        <pre
          style={{
            background: "#f5f5f5",
            padding: 8,
            borderRadius: 4,
            fontSize: 12,
          }}
        >
          {JSON.stringify(stats, null, 2)}
        </pre>
      </Box>

      <Box>
        <Typography variant="subtitle2">Доступные таблицы:</Typography>
        <pre
          style={{
            background: "#f5f5f5",
            padding: 8,
            borderRadius: 4,
            fontSize: 12,
          }}
        >
          {JSON.stringify(Object.keys(fullData?.data || {}), null, 2)}
        </pre>
      </Box>

      <Box sx={{ mt: 2 }}>
        <Typography variant="subtitle2">Количество записей:</Typography>
        {fullData &&
          Object.entries(fullData.data).map(([key, value]: [string, any]) => (
            <Typography key={key} variant="body2">
              • {key}: {Array.isArray(value) ? value.length : "0"} записей
            </Typography>
          ))}
      </Box>
    </Paper>
  );
};
