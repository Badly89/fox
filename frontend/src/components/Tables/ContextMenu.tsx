import React from "react";
import {
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
} from "@mui/material";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Print as PrintIcon,
} from "@mui/icons-material";

interface ContextMenuProps {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPrint: () => void;
  canEdit: boolean;
  canDelete: boolean;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  anchorEl,
  onClose,
  onEdit,
  onDelete,
  onPrint,
  canEdit,
  canDelete,
}) => {
  const open = Boolean(anchorEl);

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{
        vertical: "mouse",
        horizontal: "mouse",
      }}
      transformOrigin={{
        vertical: "top",
        horizontal: "left",
      }}
      PaperProps={{
        sx: {
          minWidth: 180,
          boxShadow: 3,
          borderRadius: 2,
        },
      }}
    >
      <MenuItem onClick={onPrint}>
        <ListItemIcon>
          <PrintIcon fontSize="small" sx={{ color: "#4facfe" }} />
        </ListItemIcon>
        <ListItemText primary="Печатная форма" />
      </MenuItem>

      <Divider />

      {canEdit && (
        <MenuItem onClick={onEdit}>
          <ListItemIcon>
            <EditIcon fontSize="small" sx={{ color: "#C17A60" }} />
          </ListItemIcon>
          <ListItemText primary="Редактировать" />
        </MenuItem>
      )}

      {canDelete && (
        <MenuItem onClick={onDelete} sx={{ color: "error.main" }}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText primary="Удалить" />
        </MenuItem>
      )}
    </Menu>
  );
};
