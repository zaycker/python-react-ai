import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import config from '../config/env';

// Create axios instance
export const api = axios.create({
  baseURL: config.API_BASE_URL,
  timeout: config.API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management utilities
export const tokenManager = {
  getToken: (): string | null => {
    return localStorage.getItem(config.TOKEN_STORAGE_KEY);
  },

  setToken: (token: string): void => {
    localStorage.setItem(config.TOKEN_STORAGE_KEY, token);
  },

  getRefreshToken: (): string | null => {
    return localStorage.getItem(config.REFRESH_TOKEN_STORAGE_KEY);
  },

  setRefreshToken: (token: string): void => {
    localStorage.setItem(config.REFRESH_TOKEN_STORAGE_KEY, token);
  },

  clearTokens: (): void => {
    localStorage.removeItem(config.TOKEN_STORAGE_KEY);
    localStorage.removeItem(config.REFRESH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(config.USER_STORAGE_KEY);
  },

  isTokenExpired: (token: string): boolean => {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp * 1000; // Convert to milliseconds
      return Date.now() >= exp;
    } catch (error) {
      return true;
    }
  }
};

// Request interceptor for adding auth tokens
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenManager.getToken();

    if (token && !tokenManager.isTokenExpired(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling errors and token refresh
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = tokenManager.getRefreshToken();

        if (refreshToken && !tokenManager.isTokenExpired(refreshToken)) {
          // Attempt to refresh token
          const refreshResponse = await axios.post(`${config.API_BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          });

          const { access_token, refresh_token: newRefreshToken } = refreshResponse.data;

          tokenManager.setToken(access_token);
          if (newRefreshToken) {
            tokenManager.setRefreshToken(newRefreshToken);
          }

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${access_token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
      }

      // If refresh fails or no refresh token, clear tokens and redirect to login
      tokenManager.clearTokens();

      // Dispatch custom event for auth store to handle
      window.dispatchEvent(new CustomEvent('auth:logout'));

      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }

    // Handle other error types
    if (error.response?.status === 403) {
      console.error('Access forbidden:', error.response.data);
    }

    if (error.response && error.response.status >= 500) {
      console.error('Server error:', error.response.data);
    }

    return Promise.reject(error);
  }
);

export default api;
