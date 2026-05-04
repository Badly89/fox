import React, { useState } from "react";
import {
  Menu,
  MenuItem,
  ListItemText,
  Checkbox,
  Divider,
  Button,
  Box,
  Typography,
  TextField,
  InputAdornment,
} from "@mui/material";
import {
  Search as SearchIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from "@mui/icons-material";

interface ColumnVisibilityMenuProps {
  anchorEl: HTMLElement | null;
  columns: string[];
  visibleColumns: Set<string>;
  onToggleColumn: (column: string) => void;
  onShowAll: () => void;
  onHideAll: () => void;
  onClose: () => void;
}

export const ColumnVisibilityMenu: React.FC<ColumnVisibilityMenuProps> = ({
  anchorEl,
  columns,
  visibleColumns,
  onToggleColumn,
  onShowAll,
  onHideAll,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredColumns = columns.filter((col) =>
    col.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const visibleCount = visibleColumns.size;
  const totalCount = columns.length;

  const handleToggle = (column: string) => {
    console.log(
      "Toggling column:",
      column,
      "Current visible:",
      visibleColumns.has(column),
    );
    onToggleColumn(column);
  };

  return (
    <Menu
      anchorEl={anchorEl}
      open={Boolean(anchorEl)}
      onClose={onClose}
      PaperProps={{
        sx: {
          maxHeight: 400,
          width: 280,
          p: 1,
        },
      }}
    >
      <Box sx={{ p: 1 }}>
        <TextField
          size="small"
          placeholder="Поиск столбцов..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <Box sx={{ px: 2, py: 0.5 }}>
        <Typography variant="caption" color="text.secondary">
          Показано {visibleCount} из {totalCount}
        </Typography>
      </Box>

      <Divider />

      <Box sx={{ maxHeight: 280, overflow: "auto" }}>
        {filteredColumns.map((column) => {
          const isVisible = visibleColumns.has(column);
          return (
            <MenuItem
              key={column}
              onClick={() => handleToggle(column)}
              dense
              sx={{
                backgroundColor: isVisible
                  ? "rgba(193, 122, 96, 0.04)"
                  : "transparent",
              }}
            >
              <Checkbox
                checked={isVisible}
                size="small"
                sx={{
                  color: "#C17A60",
                  "&.Mui-checked": {
                    color: "#C17A60",
                  },
                }}
              />
              <ListItemText
                primary={column}
                primaryTypographyProps={{
                  sx: {
                    fontSize: "0.875rem",
                    textDecoration: isVisible ? "none" : "line-through",
                    opacity: isVisible ? 1 : 0.6,
                  },
                }}
              />
              {isVisible ? (
                <VisibilityIcon
                  fontSize="small"
                  sx={{ color: "#C17A60", opacity: 0.6 }}
                />
              ) : (
                <VisibilityOffIcon fontSize="small" sx={{ opacity: 0.4 }} />
              )}
            </MenuItem>
          );
        })}
        {filteredColumns.length === 0 && (
          <MenuItem disabled>
            <ListItemText primary="Столбцы не найдены" />
          </MenuItem>
        )}
      </Box>

      <Divider />

      <Box sx={{ p: 1, display: "flex", gap: 1 }}>
        <Button
          size="small"
          onClick={onShowAll}
          fullWidth
          variant="outlined"
          sx={{ borderColor: "#C17A60", color: "#C17A60" }}
        >
          Показать все
        </Button>
        <Button
          size="small"
          onClick={onHideAll}
          fullWidth
          variant="outlined"
          color="error"
        >
          Скрыть все
        </Button>
      </Box>
    </Menu>
  );
};
