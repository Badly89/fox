import React from "react";
import { Box, Typography } from "@mui/material";
import { ReactComponent as FoxIcon } from "@assets/fox-icon.svg";

interface LogoProps {
  variant?: "light" | "dark";
  size?: "small" | "medium" | "large";
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  variant = "light",
  size = "medium",
  showText = true,
}) => {
  const sizes = {
    small: { fontSize: "1rem", iconSize: 24 },
    medium: { fontSize: "1.25rem", iconSize: 32 },
    large: { fontSize: "1.5rem", iconSize: 40 },
  };

  const colors = {
    light: { color: "#FFFFFF", iconColor: "#FFFFFF" },
    dark: { color: "#4A3728", iconColor: "#C17A60" },
  };

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Box
        sx={{
          width: sizes[size].iconSize,
          height: sizes[size].iconSize,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        🦊
      </Box>
      {showText && (
        <Typography
          variant="h6"
          sx={{
            fontWeight: 600,
            fontSize: sizes[size].fontSize,
            color: colors[variant].color,
          }}
        >
          Реестр документов
        </Typography>
      )}
    </Box>
  );
};
