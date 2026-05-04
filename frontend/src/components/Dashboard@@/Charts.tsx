import React from "react";
import { Card, CardContent, Typography, Box, Grid } from "@mui/material"; // Добавлен Grid
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";

const COLORS = ["#667eea", "#f093fb", "#4facfe", "#43e97b", "#fa709a"];

interface ChartsProps {
  registrationsByDivision: Record<string, number>;
  statusDistribution: Record<string, number>;
  isLoading?: boolean;
}

export const Charts: React.FC<ChartsProps> = ({
  registrationsByDivision = {},
  statusDistribution = {},
  isLoading = false,
}) => {
  // Преобразуем данные для барчарта
  const barData = Object.entries(registrationsByDivision).map(
    ([name, value]) => ({
      name: name.length > 15 ? name.substring(0, 15) + "..." : name,
      value: value || 0,
      fullName: name,
    }),
  );

  // Преобразуем данные для пайчарта
  const pieData = Object.entries(statusDistribution).map(([name, value]) => ({
    name:
      name === "new"
        ? "Новые"
        : name === "processing"
          ? "В обработке"
          : name === "completed"
            ? "Завершенные"
            : name,
    value: value || 0,
  }));

  if (isLoading) {
    return (
      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Загрузка данных...
              </Typography>
              <Box
                sx={{
                  height: 400,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography color="text.secondary">
                  Загрузка графиков...
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Загрузка...
              </Typography>
              <Box
                sx={{
                  height: 400,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography color="text.secondary">
                  Загрузка графиков...
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    );
  }

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={7}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Регистрации по подразделениям
            </Typography>
            {barData.length === 0 ? (
              <Box
                sx={{
                  height: 400,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography color="text.secondary">
                  Нет данных для отображения
                </Typography>
              </Box>
            ) : (
              <Box sx={{ height: 400 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      interval={0}
                    />
                    <YAxis />
                    <Tooltip
                      formatter={(value: number) => [value, "регистраций"]}
                      labelFormatter={(label) => {
                        const item = barData.find((d) => d.name === label);
                        return `Подразделение: ${item?.fullName || label}`;
                      }}
                    />
                    <Legend />
                    <Bar dataKey="value" fill="#667eea" name="Количество" />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            )}
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={5}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Статус регистраций
            </Typography>
            {pieData.length === 0 ? (
              <Box
                sx={{
                  height: 400,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography color="text.secondary">
                  Нет данных для отображения
                </Typography>
              </Box>
            ) : (
              <Box sx={{ height: 400 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};
