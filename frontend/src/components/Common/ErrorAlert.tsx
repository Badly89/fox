import React from "react";
import { Alert, AlertTitle, Button, Box } from "@mui/material";

interface ErrorAlertProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({ message, onRetry }) => (
  <Box sx={{ p: 3 }}>
    <Alert
      severity="error"
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            Повторить
          </Button>
        )
      }
    >
      <AlertTitle>Ошибка</AlertTitle>
      {message}
    </Alert>
  </Box>
);
