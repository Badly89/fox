import React, { useState } from "react";
import {
  TableCell,
  TableRow,
  Chip,
  Tooltip,
  Typography,
  Box,
  Popover,
  List,
  ListItem,
  ListItemText,
  Divider,
} from "@mui/material";
import { Link as LinkIcon } from "@mui/icons-material";
import { formatCellValue, getStatusColor, getRelatedData } from "./tableUtils";
import { ContextMenu } from "./ContextMenu";

interface TableDataRowProps {
  row: any;
  columns: string[];
  groupLevel: number;
  showRelations: boolean;
  onRowClick?: (row: any) => void;
  onEditRow?: (row: any) => void;
  onDeleteRow?: (row: any) => void;
  onPrintRow?: (row: any) => void;
  columnWidths: Record<string, number>;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const TableDataRow: React.FC<TableDataRowProps> = ({
  row,
  columns,
  groupLevel,
  showRelations,
  onRowClick,
  onEditRow,
  onDeleteRow,
  onPrintRow,
  columnWidths,
  canEdit = true,
  canDelete = true,
}) => {
  const [contextMenu, setContextMenu] = useState<{
    mouseX: number;
    mouseY: number;
  } | null>(null);

  const relatedData = getRelatedData(row);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [selectedRelation, setSelectedRelation] = useState<any | null>(null);

  // Обработка правой кнопки мыши
  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setContextMenu({
      mouseX: event.clientX - 2,
      mouseY: event.clientY - 4,
    });
  };

  const handleCloseContextMenu = () => {
    setContextMenu(null);
  };

  const handleEdit = () => {
    handleCloseContextMenu();
    onEditRow?.(row);
  };

  const handleDelete = () => {
    handleCloseContextMenu();
    onDeleteRow?.(row);
  };

  const handlePrint = () => {
    handleCloseContextMenu();
    onPrintRow?.(row);
  };

  const handleRelationClick = (
    event: React.MouseEvent<HTMLElement>,
    relation: any,
  ) => {
    event.stopPropagation();
    setSelectedRelation(relation);
    setAnchorEl(event.currentTarget);
  };

  const handlePopoverClose = () => {
    setAnchorEl(null);
    setSelectedRelation(null);
  };

  const open = Boolean(anchorEl);

  const getColumnWidth = (column: string): number => {
    return columnWidths[column] || 150;
  };

  const renderRelationContent = (relation: any) => {
    if (relation.type === "array" && relation.items) {
      return (
        <List
          dense
          sx={{
            minWidth: 250,
            maxWidth: 400,
            maxHeight: 300,
            overflow: "auto",
          }}
        >
          <ListItem>
            <ListItemText
              primary={
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {relation.table} ({relation.count} записей)
                </Typography>
              }
            />
          </ListItem>
          <Divider />
          {relation.items.map((item: any, idx: number) => (
            <ListItem key={idx} divider>
              <ListItemText
                primary={
                  item.display_value ||
                  item.name ||
                  item.title ||
                  item.label ||
                  `Запись ${idx + 1}`
                }
                secondary={item.row_id || item.id || item._id}
                primaryTypographyProps={{ variant: "body2" }}
              />
            </ListItem>
          ))}
        </List>
      );
    }

    const obj = relation.data || relation;
    const displayFields = [
      "display_value",
      "name",
      "title",
      "label",
      "code",
      "description",
      "status",
      "email",
      "phone",
      "value",
      "text",
      "row_id",
    ];
    const fieldsToShow = Object.keys(obj).filter(
      (key) =>
        !key.startsWith("_") &&
        (displayFields.some((field) => key.toLowerCase().includes(field)) ||
          key === "row_id" ||
          key === "id" ||
          key === "_id"),
    );

    return (
      <List dense sx={{ minWidth: 250, maxWidth: 350 }}>
        <ListItem>
          <ListItemText
            primary={
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                {relation.table}
              </Typography>
            }
          />
        </ListItem>
        <Divider />
        {fieldsToShow.slice(0, 8).map((field) => (
          <ListItem key={field}>
            <ListItemText
              primary={field}
              secondary={String(obj[field] || "-")}
              primaryTypographyProps={{
                variant: "caption",
                color: "text.secondary",
              }}
              secondaryTypographyProps={{ variant: "body2" }}
            />
          </ListItem>
        ))}
        {Object.keys(obj).filter((k) => !k.startsWith("_")).length > 8 && (
          <ListItem>
            <ListItemText
              secondary={`+ еще ${Object.keys(obj).filter((k) => !k.startsWith("_")).length - 8} полей`}
              secondaryTypographyProps={{ variant: "caption" }}
            />
          </ListItem>
        )}
      </List>
    );
  };

  const getRelationLabel = (relation: any) => {
    if (relation.type === "array") {
      if (relation.count === 0) return "—";
      if (relation.count === 1) {
        const item = relation.items[0];
        return (
          item.display_value ||
          item.name ||
          item.title ||
          item.label ||
          "Связано"
        );
      }
      const names = relation.items
        .slice(0, 2)
        .map(
          (item: any) =>
            item.display_value || item.name || item.title || item.label || "?",
        );
      const more = relation.count > 2 ? ` +${relation.count - 2}` : "";
      return `${names.join(", ")}${more}`;
    }
    return relation.displayValue || relation.preview || "Связано";
  };

  return (
    <>
      <TableRow
        hover
        onClick={() => onRowClick?.(row)}
        onContextMenu={handleContextMenu}
        sx={{
          cursor: onRowClick ? "pointer" : "default",
          "&:hover": { backgroundColor: "rgba(193, 122, 96, 0.04)" },
        }}
      >
        {columns.map((column, colIndex) => {
          const value = row[column];
          const formattedValue = formatCellValue(value);
          const isFirstColumn = column === columns[0];

          return (
            <TableCell
              key={column}
              sx={{
                width: getColumnWidth(column),
                minWidth: 50,
                maxWidth: 500,
                pl: isFirstColumn ? 16 + groupLevel * 4 : undefined,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              <Tooltip title={formattedValue.length > 50 ? formattedValue : ""}>
                <Box sx={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                  {column === "status" ? (
                    <Chip
                      label={getStatusColor(value).label}
                      size="small"
                      sx={{
                        bgcolor: getStatusColor(value).bg,
                        color: getStatusColor(value).color,
                        fontWeight: 500,
                      }}
                    />
                  ) : (
                    formattedValue
                  )}
                </Box>
              </Tooltip>
            </TableCell>
          );
        })}

        {showRelations && (
          <TableCell
            sx={{
              width: columnWidths["_relations"] || 200,
              minWidth: 100,
              maxWidth: 400,
              overflow: "hidden",
            }}
          >
            {relatedData.length > 0 ? (
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                {relatedData.map((rel, idx) => (
                  <Tooltip
                    key={`${rel.table}_${idx}_${rel.displayValue}`}
                    title={
                      <Box>
                        <Typography variant="caption">
                          {rel.type === "array"
                            ? `${rel.table}: ${rel.count} записей. Нажмите для просмотра`
                            : `Связано с ${rel.table}: ${rel.displayValue}`}
                        </Typography>
                      </Box>
                    }
                  >
                    <Chip
                      icon={<LinkIcon sx={{ fontSize: 14 }} />}
                      label={
                        getRelationLabel(rel).length > 25
                          ? getRelationLabel(rel).slice(0, 25) + "..."
                          : getRelationLabel(rel)
                      }
                      size="small"
                      onClick={(e) => handleRelationClick(e, rel)}
                      sx={{
                        maxWidth: "100%",
                        backgroundColor: "rgba(193, 122, 96, 0.1)",
                        "&:hover": {
                          backgroundColor: "rgba(193, 122, 96, 0.2)",
                          cursor: "pointer",
                        },
                      }}
                    />
                  </Tooltip>
                ))}
              </Box>
            ) : (
              <Typography variant="caption" color="text.secondary">
                —
              </Typography>
            )}
          </TableCell>
        )}
      </TableRow>

      {/* Контекстное меню */}
      <ContextMenu
        anchorEl={
          contextMenu
            ? (document.elementFromPoint(
                contextMenu.mouseX,
                contextMenu.mouseY,
              ) as HTMLElement)
            : null
        }
        onClose={handleCloseContextMenu}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onPrint={handlePrint}
        canEdit={canEdit && !!onEditRow}
        canDelete={canDelete && !!onDeleteRow}
      />

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handlePopoverClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "left",
        }}
        PaperProps={{
          sx: {
            maxHeight: 400,
            overflow: "auto",
            borderRadius: 2,
            boxShadow: 3,
          },
        }}
      >
        {selectedRelation && renderRelationContent(selectedRelation)}
      </Popover>
    </>
  );
};
