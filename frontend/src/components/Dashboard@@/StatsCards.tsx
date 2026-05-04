import React from "react";
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Skeleton,
} from "@mui/material";
import {
  Assignment as RegistrationsIcon,
  QuestionAnswer as QuestionsIcon,
  Business as DivisionsIcon,
} from "@mui/icons-material";
import { motion } from "framer-motion";

interface StatsCardsProps {
  stats?: {
    total_registrations: number;
    total_questions: number;
    total_divisions: number;
    registrations_by_division: Record<string, number>;
  };
  isLoading?: boolean;
}

const StatCard: React.FC<{
  title: string;
  value: number | undefined;
  icon: React.ReactNode;
  color: string;
  isLoading?: boolean;
}> = ({ title, value, icon, color, isLoading = false }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
  >
    <Card
      sx={{
        background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
        color: "white",
        height: "100%",
        cursor: "pointer",
        transition: "transform 0.3s",
        "&:hover": {
          transform: "translateY(-5px)",
          boxShadow: 3,
        },
      }}
    >
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="h6" gutterBottom>
              {title}
            </Typography>
            {isLoading ? (
              <Skeleton
                variant="text"
                width={100}
                height={60}
                sx={{ bgcolor: "rgba(255,255,255,0.2)" }}
              />
            ) : (
              <Typography variant="h3" component="div" fontWeight="bold">
                {value !== undefined ? value.toLocaleString() : "0"}
              </Typography>
            )}
          </Box>
          <Box sx={{ fontSize: 48, opacity: 0.8 }}>{icon}</Box>
        </Box>
      </CardContent>
    </Card>
  </motion.div>
);

export const StatsCards: React.FC<StatsCardsProps> = ({
  stats,
  isLoading = false,
}) => {
  return (
    <Grid container spacing={3} sx={{ mb: 4 }}>
      <Grid item xs={12} md={4}>
        <StatCard
          title="Всего регистраций"
          value={stats?.total_registrations}
          icon={<RegistrationsIcon sx={{ fontSize: 48 }} />}
          color="#667eea"
          isLoading={isLoading}
        />
      </Grid>
      <Grid item xs={12} md={4}>
        <StatCard
          title="Вопросов в справочнике"
          value={stats?.total_questions}
          icon={<QuestionsIcon sx={{ fontSize: 48 }} />}
          color="#f093fb"
          isLoading={isLoading}
        />
      </Grid>
      <Grid item xs={12} md={4}>
        <StatCard
          title="Подразделений"
          value={stats?.total_divisions}
          icon={<DivisionsIcon sx={{ fontSize: 48 }} />}
          color="#4facfe"
          isLoading={isLoading}
        />
      </Grid>
    </Grid>
  );
};
