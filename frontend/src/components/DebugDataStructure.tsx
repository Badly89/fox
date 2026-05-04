import React from "react";
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Paper,
} from "@mui/material";

interface DebugDataStructureProps {
  data: any[];
  tableName: string;
}

export const DebugDataStructure: React.FC<DebugDataStructureProps> = ({
  data,
  tableName,
}) => {
  const [open, setOpen] = React.useState(false);

  if (!data || data.length === 0) return null;

  const firstRow = data[0];
  const columns = Object.keys(firstRow);

  return (
    <>
      <Button
        size="small"
        onClick={() => setOpen(true)}
        sx={{ position: "fixed", bottom: 10, right: 10, zIndex: 9999 }}
      >
        🐛 Debug
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Структура данных: {tableName}</DialogTitle>
        <DialogContent>
          <Typography variant="subtitle2" gutterBottom>
            Всего записей: {data.length}
          </Typography>
          <Typography variant="subtitle2" gutterBottom>
            Столбцы: {columns.length}
          </Typography>
          <Paper sx={{ p: 2, maxHeight: 400, overflow: "auto" }}>
            {columns.map((col) => (
              <Box
                key={col}
                sx={{ mb: 2, borderBottom: "1px solid #eee", pb: 1 }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {col}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Тип: {typeof firstRow[col]}
                </Typography>
                <pre
                  style={{
                    fontSize: 11,
                    margin: "4px 0",
                    background: "#f5f5f5",
                    padding: 4,
                    borderRadius: 4,
                  }}
                >
                  {JSON.stringify(firstRow[col], null, 2).substring(0, 200)}
                </pre>
              </Box>
            ))}
          </Paper>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Закрыть</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
