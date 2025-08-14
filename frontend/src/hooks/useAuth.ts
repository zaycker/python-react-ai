import { useEffect } from 'react';
import useAuthStore from '../stores/authStore';
import { LoginRequest, RegisterRequest } from '../types';

export const useAuth = () => {
  const {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    refreshAuth,
    getCurrentUser,
    clearError,
    setLoading,
  } = useAuthStore();

  // Initialize auth state on mount
  useEffect(() => {
    const initializeAuth = async () => {
      if (token && isAuthenticated) {
        try {
          // Verify token is still valid and get fresh user data
          await getCurrentUser();
        } catch (error) {
          console.error('Failed to initialize auth:', error);
          // Token might be expired, let interceptor handle it
        }
      }
    };

    initializeAuth();
  }, []);

  const handleLogin = async (credentials: LoginRequest) => {
    try {
      await login(credentials);
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Login failed'
      };
    }
  };

  const handleRegister = async (userData: RegisterRequest) => {
    try {
      await register(userData);
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Registration failed'
      };
    }
  };

  const handleLogout = () => {
    logout();
    // Redirect to login page
    window.location.href = '/login';
  };

  return {
    // State
    user,
    token,
    isAuthenticated,
    isLoading,
    error,

    // Actions
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    refreshAuth,
    getCurrentUser,
    clearError,
    setLoading,

    // Computed properties
    isAdmin: user?.is_superuser || false,
    userName: user ? `${user.first_name} ${user.last_name}`.trim() : '',
    userEmail: user?.email || '',
  };
};
