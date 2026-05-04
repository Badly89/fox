import {
  useQuery,
  useQueryClient,
  UseQueryResult,
} from "@tanstack/react-query";
import { apiService } from "@services/api.service";
import { StructuredData, DashboardStats } from "@types/ditable.types";

export const useFullData = (): UseQueryResult<StructuredData, Error> => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["fullData"],
    queryFn: async () => {
      console.log("🔄 Fetching full data...");
      const data = await apiService.getFullData();
      console.log("✅ Full data received");
      return data;
    },
    staleTime: 0, // Изменено с 5 минут на 0 - данные сразу считаются устаревшими
    refetchOnWindowFocus: true, // Включено
    refetchOnMount: true, // Включено
    refetchOnReconnect: true, // Включено
    retry: 1,
  });
};

export const useStats = (): UseQueryResult<DashboardStats, Error> => {
  return useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      console.log("🔄 Fetching stats...");
      const stats = await apiService.getStats();
      console.log("✅ Stats received");
      return stats;
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: 1,
  });
};

export const useAvailableTables = (): UseQueryResult<string[], Error> => {
  return useQuery({
    queryKey: ["availableTables"],
    queryFn: async () => {
      console.log("🔄 Fetching available tables...");
      const tables = await apiService.getAvailableTables();
      console.log("✅ Available tables:", tables);
      return tables;
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

export const useTableData = (tableName: string, limit?: number) => {
  return useQuery({
    queryKey: ["table", tableName, limit],
    queryFn: () => apiService.getTableData(tableName, limit),
    enabled: !!tableName,
    staleTime: 0,
  });
};
