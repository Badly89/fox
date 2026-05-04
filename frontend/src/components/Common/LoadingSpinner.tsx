import React from "react";
import { Box, CircularProgress, Typography } from "@mui/material";

interface LoadingSpinnerProps {
  text?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  text = "Загрузка...",
}) => (
  <Box
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: 400,
    }}
  >
    <CircularProgress size={60} sx={{ color: "#C17A60" }} />
    <Typography sx={{ mt: 2 }} color="text.secondary">
      {text}
    </Typography>
  </Box>
);
