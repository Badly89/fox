import axios from 'axios';
import { User, UserRole, Permission } from '@types/auth.types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8002';

class AuthService {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('access_token');
    if (this.token) {
      this.setupAxiosInterceptor();
    }
  }

  async login(username: string, password: string): Promise<any> {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      username,
      password,
    });
    
    if (response.data.access_token) {
      this.token = response.data.access_token;
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      this.setupAxiosInterceptor();
    }
    
    return response.data;
  }

  logout(): void {
    this.token = null;
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
  }

  getToken(): string | null {
    return this.token;
  }

  getUser(): any {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
    return null;
  }

  setupAxiosInterceptor(): void {
    // Устанавливаем заголовок для всех будущих запросов
    if (this.token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
    }
    
    // Также добавляем интерсептор для каждого запроса
    axios.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        console.log(`📤 ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );
    
    // Интерсептор для ответов
    axios.interceptors.response.use(
      (response) => {
        console.log(`📥 ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        if (error.response?.status === 401) {
          console.error('Unauthorized, redirecting to login...');
          this.logout();
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  async getCurrentUser(): Promise<any> {
    const response = await axios.get(`${API_BASE_URL}/auth/me`);
    return response.data;
  }

  async register(userData: any): Promise<any> {
    const response = await axios.post(`${API_BASE_URL}/auth/register`, userData);
    return response.data;
  }

  async getAllUsers(): Promise<any[]> {
    const response = await axios.get(`${API_BASE_URL}/auth/users`);
    return response.data;
  }

  async updateUserRole(username: string, role: UserRole): Promise<any> {
    const response = await axios.put(`${API_BASE_URL}/auth/users/${username}/role`, null, {
      params: { role },
    });
    return response.data;
  }

  async deleteUser(username: string): Promise<any> {
    const response = await axios.delete(`${API_BASE_URL}/auth/users/${username}`);
    return response.data;
  }

  hasPermission(permission: Permission): boolean {
    const user = this.getUser();
    if (!user) return false;
    return user.permissions?.includes(permission) || false;
  }

  isAdmin(): boolean {
    const user = this.getUser();
    if (!user) return false;
    return user.role === 'admin';
  }

  isResponsible(): boolean {
    const user = this.getUser();
    if (!user) return false;
    return user.role === 'responsible' || user.role === 'admin';
  }
}

export const authService = new AuthService();