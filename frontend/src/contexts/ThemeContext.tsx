import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useMemo,
} from "react";
import {
  createTheme,
  ThemeProvider as MuiThemeProvider,
  Theme,
} from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

type ThemeMode = "light" | "dark";
type FontSize = "small" | "medium" | "large";

interface ThemeContextType {
  mode: ThemeMode;
  fontSize: FontSize;
  primaryColor: string;
  secondaryColor: string;
  toggleTheme: () => void;
  setFontSize: (size: FontSize) => void;
  setPrimaryColor: (color: string) => void;
  setSecondaryColor: (color: string) => void;
  resetToDefaults: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useThemeContext = () => {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error("useThemeContext must be used within ThemeProvider");
  return context;
};

interface ThemeProviderProps {
  children: ReactNode;
}

// Базовые цвета (существующая терракотовая тема)
const DEFAULT_PRIMARY = "#C17A60";
const DEFAULT_SECONDARY = "#E8B4A0";
const DEFAULT_BACKGROUND = "#FDF8F5";
const DEFAULT_BACKGROUND_DARK = "#1E1E1E";
const DEFAULT_TEXT = "#4A3728";
const DEFAULT_TEXT_DARK = "#FFFFFF";

// Цветовые схемы (расширяем существующую)
const colorSchemes = {
  terracotta: {
    primary: "#C17A60",
    secondary: "#E8B4A0",
    background: "#FDF8F5",
    text: "#4A3728",
  },
  blue: {
    primary: "#4A90E2",
    secondary: "#A8C8F0",
    background: "#F5F8FF",
    text: "#2C3E50",
  },
  green: {
    primary: "#5CB85C",
    secondary: "#A8E6A8",
    background: "#F0FFF0",
    text: "#2E5E2E",
  },
  purple: {
    primary: "#9B59B6",
    secondary: "#D4AEF0",
    background: "#F9F0FF",
    text: "#4A2E5E",
  },
  orange: {
    primary: "#F39C12",
    secondary: "#FFD699",
    background: "#FFF8F0",
    text: "#5E3A2E",
  },
};

// Размеры шрифтов (сохраняем пропорции)
const fontSizes = {
  small: {
    root: 12,
    h6: "1rem",
    body1: "0.875rem",
    body2: "0.75rem",
    caption: "0.7rem",
  },
  medium: {
    root: 14,
    h6: "1.1rem",
    body1: "1rem",
    body2: "0.875rem",
    caption: "0.75rem",
  },
  large: {
    root: 16,
    h6: "1.25rem",
    body1: "1.125rem",
    body2: "1rem",
    caption: "0.875rem",
  },
};

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("theme_mode");
    return (saved as ThemeMode) || "light";
  });

  const [fontSize, setFontSize] = useState<FontSize>(() => {
    const saved = localStorage.getItem("theme_font_size");
    return (saved as FontSize) || "medium";
  });

  const [primaryColor, setPrimaryColor] = useState<string>(() => {
    const saved = localStorage.getItem("theme_primary_color");
    return saved || DEFAULT_PRIMARY;
  });

  const [secondaryColor, setSecondaryColor] = useState<string>(() => {
    const saved = localStorage.getItem("theme_secondary_color");
    return saved || DEFAULT_SECONDARY;
  });

  const toggleTheme = () => {
    const newMode = mode === "light" ? "dark" : "light";
    setMode(newMode);
    localStorage.setItem("theme_mode", newMode);
  };

  const handleSetFontSize = (size: FontSize) => {
    setFontSize(size);
    localStorage.setItem("theme_font_size", size);
  };

  const handleSetPrimaryColor = (color: string) => {
    setPrimaryColor(color);
    localStorage.setItem("theme_primary_color", color);
  };

  const handleSetSecondaryColor = (color: string) => {
    setSecondaryColor(color);
    localStorage.setItem("theme_secondary_color", color);
  };

  const resetToDefaults = () => {
    setMode("light");
    setFontSize("medium");
    setPrimaryColor(DEFAULT_PRIMARY);
    setSecondaryColor(DEFAULT_SECONDARY);
    localStorage.removeItem("theme_mode");
    localStorage.removeItem("theme_font_size");
    localStorage.removeItem("theme_primary_color");
    localStorage.removeItem("theme_secondary_color");
  };

  const theme = useMemo(() => {
    const isDark = mode === "dark";
    const fontSizeConfig = fontSizes[fontSize];

    // Базовые цвета для темной/светлой темы
    const background = isDark
      ? DEFAULT_BACKGROUND_DARK
      : primaryColor === DEFAULT_PRIMARY
        ? DEFAULT_BACKGROUND
        : "#FFFFFF";
    const textColor = isDark
      ? DEFAULT_TEXT_DARK
      : primaryColor === DEFAULT_PRIMARY
        ? DEFAULT_TEXT
        : "#2C3E50";

    return createTheme({
      palette: {
        mode,
        primary: {
          main: primaryColor,
          light: isDark ? primaryColor : `${primaryColor}dd`,
          dark: isDark ? `${primaryColor}aa` : `${primaryColor}99`,
          contrastText: isDark ? "#FFFFFF" : "#FFFFFF",
        },
        secondary: {
          main: secondaryColor,
          light: isDark ? secondaryColor : `${secondaryColor}dd`,
          dark: isDark ? `${secondaryColor}aa` : `${secondaryColor}99`,
          contrastText: isDark ? "#FFFFFF" : "#4A3728",
        },
        background: {
          default: background,
          paper: isDark ? "#1E1E1E" : "#FFFFFF",
        },
        text: {
          primary: textColor,
          secondary: isDark ? "#B0B0B0" : "#7A5A48",
        },
      },
      typography: {
        fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
        fontSize: fontSizeConfig.root,
        h4: {
          fontWeight: 600,
          fontSize: "2rem",
          [`@media (max-width:600px)`]: {
            fontSize: "1.5rem",
          },
        },
        h5: {
          fontWeight: 600,
          fontSize: "1.5rem",
          [`@media (max-width:600px)`]: {
            fontSize: "1.25rem",
          },
        },
        h6: {
          fontWeight: 500,
          fontSize: fontSizeConfig.h6,
        },
        body1: {
          fontSize: fontSizeConfig.body1,
        },
        body2: {
          fontSize: fontSizeConfig.body2,
        },
        caption: {
          fontSize: fontSizeConfig.caption,
        },
      },
      shape: {
        borderRadius: 8,
      },
      components: {
        MuiAppBar: {
          styleOverrides: {
            root: {
              backgroundColor: primaryColor,
              backgroundImage: isDark
                ? "none"
                : `linear-gradient(135deg, ${primaryColor} 0%, ${primaryColor}dd 100%)`,
            },
          },
        },
        MuiButton: {
          styleOverrides: {
            root: {
              textTransform: "none",
              borderRadius: 8,
            },
            contained: {
              backgroundColor: primaryColor,
              "&:hover": {
                backgroundColor: isDark ? primaryColor : `${primaryColor}dd`,
              },
            },
            outlined: {
              borderColor: primaryColor,
              color: primaryColor,
              "&:hover": {
                borderColor: isDark ? primaryColor : `${primaryColor}dd`,
                backgroundColor: `rgba(${parseInt(primaryColor.slice(1, 3), 16)}, ${parseInt(primaryColor.slice(3, 5), 16)}, ${parseInt(primaryColor.slice(5, 7), 16)}, 0.04)`,
              },
            },
          },
        },
        MuiDrawer: {
          styleOverrides: {
            paper: {
              backgroundColor: isDark ? "#1E1E1E" : DEFAULT_BACKGROUND,
              borderRight: `1px solid ${isDark ? "#333" : "#E8D5C8"}`,
            },
          },
        },
        MuiTableCell: {
          styleOverrides: {
            head: {
              backgroundColor: isDark ? "#2D2D2D" : "#F5EDE8",
              color: textColor,
              fontWeight: 600,
            },
            root: {
              borderBottom: `1px solid ${isDark ? "#333" : "#E8D5C8"}`,
            },
          },
        },
        MuiChip: {
          styleOverrides: {
            root: {
              backgroundColor: isDark ? "#2D2D2D" : "#F5EDE8",
              color: textColor,
            },
          },
        },
        MuiPaper: {
          styleOverrides: {
            root: {
              backgroundImage: "none",
            },
          },
        },
      },
    });
  }, [mode, fontSize, primaryColor, secondaryColor]);

  return (
    <ThemeContext.Provider
      value={{
        mode,
        fontSize,
        primaryColor,
        secondaryColor,
        toggleTheme,
        setFontSize: handleSetFontSize,
        setPrimaryColor: handleSetPrimaryColor,
        setSecondaryColor: handleSetSecondaryColor,
        resetToDefaults,
      }}
    >
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
};
