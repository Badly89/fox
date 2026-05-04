import React from "react";
import {
  Box,
  Button,
  TextField,
  InputAdornment,
  Chip,
  Tooltip,
} from "@mui/material";
import {
  GroupWork as GroupIcon,
  Clear as ClearIcon,
  Search as SearchIcon,
  CalendarMonth as CalendarIcon,
  ViewColumn as ViewColumnIcon,
} from "@mui/icons-material";
import { GroupConfig, getDateLevelText } from "./tableUtils";

interface TableToolbarProps {
  groupByColumns: GroupConfig[];
  onGroupClick: (event: React.MouseEvent<HTMLElement>) => void;
  onRemoveGroup: (index: number) => void;
  onClearGroups: () => void;
  onColumnsClick: (event: React.MouseEvent<HTMLElement>) => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  visibleCount: number;
  totalColumns: number;
}

export const TableToolbar: React.FC<TableToolbarProps> = ({
  groupByColumns,
  onGroupClick,
  onRemoveGroup,
  onClearGroups,
  onColumnsClick,
  searchTerm,
  onSearchChange,
  visibleCount,
  totalColumns,
}) => {
  return (
    <Box sx={{ p: 2, borderBottom: "1px solid #E8D5C8" }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box
          sx={{
            display: "flex",
            gap: 1,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <Button
            size="small"
            variant="outlined"
            startIcon={<GroupIcon />}
            onClick={onGroupClick}
            sx={{ textTransform: "none" }}
          >
            Группировать
          </Button>

          <Tooltip
            title={`Показано ${visibleCount} из ${totalColumns} столбцов`}
          >
            <Button
              size="small"
              variant="outlined"
              startIcon={<ViewColumnIcon />}
              onClick={onColumnsClick}
              sx={{ textTransform: "none" }}
            >
              Столбцы
              {visibleCount !== totalColumns && (
                <Chip
                  label={`${visibleCount}/${totalColumns}`}
                  size="small"
                  sx={{ ml: 1, height: 20, fontSize: "0.7rem" }}
                />
              )}
            </Button>
          </Tooltip>

          {groupByColumns.length > 0 && (
            <>
              {groupByColumns.map((group, idx) => (
                <Chip
                  key={idx}
                  icon={group.isDate ? <CalendarIcon /> : undefined}
                  label={`Группа: ${group.column}${group.isDate ? ` (${getDateLevelText(group.dateLevel!)})` : ""}`}
                  onDelete={() => onRemoveGroup(idx)}
                  size="small"
                  sx={{ backgroundColor: "#F5EDE8" }}
                />
              ))}
              <Button
                size="small"
                onClick={onClearGroups}
                startIcon={<ClearIcon />}
                sx={{ textTransform: "none", color: "#C17A60" }}
              >
                Очистить
              </Button>
            </>
          )}
        </Box>

        <TextField
          size="small"
          placeholder="Поиск..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={{ width: 250 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: "#C17A60" }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>
    </Box>
  );
};
