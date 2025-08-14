import api, { tokenManager } from './api';
import {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  User,
  ApiResponse
} from '../types';
import config from '../config/env';

export class AuthService {
  // Login user
  static async login(credentials: LoginRequest): Promise<AuthResponse> {
    const formData = new FormData();
    formData.append('username', credentials.username);
    formData.append('password', credentials.password);

    const response = await api.post<AuthResponse>('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    const authData = response.data;

    // Store tokens and user data
    tokenManager.setToken(authData.access_token);
    if ('refresh_token' in authData) {
      tokenManager.setRefreshToken((authData as any).refresh_token);
    }
    localStorage.setItem(config.USER_STORAGE_KEY, JSON.stringify(authData.user));

    return authData;
  }

  // Register new user
  static async register(userData: RegisterRequest): Promise<User> {
    const response = await api.post<ApiResponse<User>>('/auth/register', userData);
    return response.data.data;
  }

  // Logout user
  static async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout API call failed:', error);
    } finally {
      tokenManager.clearTokens();
    }
  }

  // Get current user profile
  static async getCurrentUser(): Promise<User> {
    const response = await api.get<ApiResponse<User>>('/auth/me');
    const userData = response.data.data;

    // Update stored user data
    localStorage.setItem(config.USER_STORAGE_KEY, JSON.stringify(userData));

    return userData;
  }

  // Refresh authentication token
  static async refreshToken(): Promise<AuthResponse> {
    const refreshToken = tokenManager.getRefreshToken();

    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await api.post<AuthResponse>('/auth/refresh', {
      refresh_token: refreshToken,
    });

    const authData = response.data;

    // Update stored tokens
    tokenManager.setToken(authData.access_token);
    if ('refresh_token' in authData) {
      tokenManager.setRefreshToken((authData as any).refresh_token);
    }

    return authData;
  }

  // Update user profile
  static async updateProfile(userData: Partial<User>): Promise<User> {
    const response = await api.put<ApiResponse<User>>('/auth/profile', userData);
    const updatedUser = response.data.data;

    // Update stored user data
    localStorage.setItem(config.USER_STORAGE_KEY, JSON.stringify(updatedUser));

    return updatedUser;
  }

  // Change password
  static async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.post('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  }

  // Request password reset
  static async requestPasswordReset(email: string): Promise<void> {
    await api.post('/auth/password-reset/request', { email });
  }

  // Reset password with token
  static async resetPassword(token: string, newPassword: string): Promise<void> {
    await api.post('/auth/password-reset/confirm', {
      token,
      new_password: newPassword,
    });
  }

  // Verify email
  static async verifyEmail(token: string): Promise<void> {
    await api.post('/auth/verify-email', { token });
  }

  // Resend email verification
  static async resendEmailVerification(): Promise<void> {
    await api.post('/auth/resend-verification');
  }

  // Get stored user data
  static getStoredUser(): User | null {
    try {
      const userData = localStorage.getItem(config.USER_STORAGE_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error parsing stored user data:', error);
      return null;
    }
  }

  // Check if user is authenticated
  static isAuthenticated(): boolean {
    const token = tokenManager.getToken();
    return token !== null && !tokenManager.isTokenExpired(token);
  }
}

export default AuthService;
