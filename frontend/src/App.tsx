import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

import { AuthProvider, useAuth } from "@contexts/AuthContext";
import { LoginPage } from "@components/Auth/LoginPage";
import { UsersPage } from "@components/Auth/UsersPage";
import { ProtectedRoute } from "@components/Auth/ProtectedRoute";
import { Permission } from "@types/auth.types";
import { AppLayout } from "@components/Layout/AppLayout";
import { ThemeProvider } from "@contexts/ThemeContext"; // ← импортируем наш ThemeProvider

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const AppRoutes: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<AppLayout />} />
      <Route
        path="/users"
        element={
          <ProtectedRoute requiredPermission={Permission.MANAGE_USERS}>
            <UsersPage />
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {" "}
        {/* ← используем наш ThemeProvider */}
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
        <Toaster position="top-right" />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
