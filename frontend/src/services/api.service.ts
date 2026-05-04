import axios, { AxiosInstance } from "axios";
import { authService } from "./auth.service";

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:8002");

class ApiService {
  private axiosInstance: AxiosInstance;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = authService.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        console.log(`📤 ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error("Request error:", error);
        return Promise.reject(error);
      },
    );

    this.axiosInstance.interceptors.response.use(
      (response) => {
        console.log(`📥 ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        if (error.response?.status === 401) {
          console.error("Unauthorized!");
          authService.logout();
          window.location.href = "/login";
        }
        console.error(
          "Response error:",
          error.response?.status,
          error.response?.data,
        );
        return Promise.reject(error);
      },
    );
  }

  async getFullData() {
    try {
      const response = await this.axiosInstance.get("/api/data");
      return response.data;
    } catch (error) {
      console.error("Error fetching full data:", error);
      throw error;
    }
  }

  async getStats() {
    try {
      const response = await this.axiosInstance.get("/api/stats");
      return response.data;
    } catch (error) {
      console.error("Error fetching stats:", error);
      throw error;
    }
  }

  async getTableData(tableName: string, limit: number = 100) {
    try {
      const response = await this.axiosInstance.get(
        `/api/tables/${tableName}`,
        {
          params: { limit },
        },
      );
      return response.data;
    } catch (error) {
      console.error(`Error fetching table ${tableName}:`, error);
      throw error;
    }
  }

  async getAvailableTables(): Promise<string[]> {
    try {
      const response = await this.axiosInstance.get("/auth/user/tables");
      return response.data.tables;
    } catch (error) {
      console.error("Error fetching available tables:", error);
      return [];
    }
  }

  async searchData(query: string, tables?: string[]) {
    try {
      const params = new URLSearchParams({ query });
      if (tables && tables.length) {
        params.append("tables", tables.join(","));
      }
      const response = await this.axiosInstance.get("/api/search", { params });
      return response.data;
    } catch (error) {
      console.error("Error searching:", error);
      throw error;
    }
  }

  async exportData(format: "json" | "csv" = "json") {
    try {
      const response = await this.axiosInstance.get(`/api/export/${format}`, {
        responseType: "blob",
      });
      return response.data;
    } catch (error) {
      console.error("Error exporting:", error);
      throw error;
    }
  }

  async createTableRow(tableName: string, rowData: any): Promise<any> {
    const response = await this.axiosInstance.post(
      `/api/tables/${tableName}/rows`,
      rowData,
    );
    return response.data;
  }

  async updateTableRow(
    tableName: string,
    rowId: string,
    rowData: any,
  ): Promise<any> {
    const response = await this.axiosInstance.put(
      `/api/tables/${tableName}/rows/${rowId}`,
      rowData,
    );
    return response.data;
  }

  async getSelectOptions(
    tableName: string,
    columnName: string,
  ): Promise<string[]> {
    try {
      const response = await this.axiosInstance.get(
        `/api/debug/select-options`,
        {
          params: { table_name: tableName, column_name: columnName },
        },
      );
      return response.data.options || [];
    } catch (error) {
      console.error("Error fetching select options:", error);
      return [];
    }
  }
}

export const apiService = new ApiService();
