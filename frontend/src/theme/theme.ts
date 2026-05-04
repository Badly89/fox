import { createTheme } from "@mui/material/styles";

export const terracottaTheme = createTheme({
  palette: {
    primary: {
      main: "#C17A60", // Терракотовый основной
      light: "#D49B82", // Светлый терракота
      dark: "#A85C42", // Темный терракота
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#E8B4A0", // Мягкий персиковый
      light: "#F2D1C2",
      dark: "#D49578",
      contrastText: "#4A3728",
    },
    background: {
      default: "#FDF8F5", // Теплый светло-бежевый
      paper: "#FFFFFF",
    },
    text: {
      primary: "#4A3728", // Темно-коричневый для текста
      secondary: "#7A5A48", // Мягкий коричневый
    },
    error: {
      main: "#D4785C",
    },
    warning: {
      main: "#E8A870",
    },
    info: {
      main: "#7A9E9E",
    },
    success: {
      main: "#8FAA7A",
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
      color: "#4A3728",
    },
    h5: {
      fontWeight: 600,
      color: "#4A3728",
    },
    h6: {
      fontWeight: 500,
      color: "#4A3728",
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "#C17A60",
          backgroundImage: "linear-gradient(135deg, #C17A60 0%, #A85C42 100%)",
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: "#FDF8F5",
          borderRight: "1px solid #E8D5C8",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 500,
        },
        contained: {
          backgroundColor: "#C17A60",
          "&:hover": {
            backgroundColor: "#A85C42",
          },
        },
        outlined: {
          borderColor: "#C17A60",
          color: "#C17A60",
          "&:hover": {
            borderColor: "#A85C42",
            backgroundColor: "rgba(193, 122, 96, 0.04)",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: "1px solid #E8D5C8",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: "#F5EDE8",
          "& .MuiTableCell-root": {
            fontWeight: 600,
            color: "#4A3728",
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: "1px solid #E8D5C8",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          backgroundColor: "#F5EDE8",
          color: "#4A3728",
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          "&.Mui-selected": {
            color: "#C17A60",
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          backgroundColor: "#C17A60",
        },
      },
    },
  },
});
