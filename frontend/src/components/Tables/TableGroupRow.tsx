import React from "react";
import {
  TableCell,
  TableRow,
  Box,
  IconButton,
  Typography,
  Chip,
} from "@mui/material";
import {
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  CalendarMonth as CalendarIcon,
} from "@mui/icons-material";
import { GroupItem } from "./tableUtils";

interface TableGroupRowProps {
  item: GroupItem;
  level: number;
  colSpan: number;
  onToggle: (id: string) => void;
}

export const TableGroupRow: React.FC<TableGroupRowProps> = ({
  item,
  level,
  colSpan,
  onToggle,
}) => {
  const isExpanded = item.expanded;

  return (
    <TableRow
      sx={{
        backgroundColor: level === 0 ? "#F5EDE8" : "#FAF5F0",
        "&:hover": { backgroundColor: level === 0 ? "#EDE0D8" : "#F5EDE8" },
        cursor: "pointer",
      }}
      onClick={() => onToggle(item.id)}
    >
      <TableCell colSpan={colSpan}>
        <Box
          sx={{ display: "flex", alignItems: "center", gap: 1, ml: level * 4 }}
        >
          <IconButton size="small">
            {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
          {item.isDateGroup && (
            <CalendarIcon sx={{ fontSize: 18, color: "#C17A60" }} />
          )}
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            {item.column}: {item.key}
          </Typography>
          <Chip
            label={`${item.count} записей`}
            size="small"
            sx={{ ml: 1, backgroundColor: "#C17A60", color: "white" }}
          />
        </Box>
      </TableCell>
    </TableRow>
  );
};
