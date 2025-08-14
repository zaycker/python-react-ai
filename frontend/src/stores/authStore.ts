import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { LoginRequest, RegisterRequest, User } from '../types';
import AuthService from '../services/authService';
import { tokenManager } from '../services/api';

// Auth Store State
interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// Auth Actions
interface AuthActions {
  login: (credentials: LoginRequest) => Promise<void>;
  register: (userData: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshAuth: () => Promise<void>;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
  getCurrentUser: () => Promise<void>;
}

interface AuthStore extends AuthState, AuthActions {}

const useAuthStore = create<AuthStore>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,

        // Actions
        login: async (credentials: LoginRequest) => {
          set({ isLoading: true, error: null });

          try {
            const authResponse = await AuthService.login(credentials);

            set({
              user: authResponse.user,
              token: authResponse.access_token,
              refreshToken: (authResponse as any).refresh_token || null,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
          } catch (error: any) {
            const errorMessage = error.response?.data?.detail ||
                               error.response?.data?.message ||
                               'Login failed';

            set({
              user: null,
              token: null,
              refreshToken: null,
              isAuthenticated: false,
              isLoading: false,
              error: errorMessage,
            });

            throw error;
          }
        },

        register: async (userData: RegisterRequest) => {
          set({ isLoading: true, error: null });

          try {
            await AuthService.register(userData);

            set({
              isLoading: false,
              error: null,
            });
          } catch (error: any) {
            const errorMessage = error.response?.data?.detail ||
                               error.response?.data?.message ||
                               'Registration failed';

            set({
              isLoading: false,
              error: errorMessage,
            });

            throw error;
          }
        },

        logout: () => {
          AuthService.logout();

          set({
            user: null,
            token: null,
            refreshToken: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
        },

        refreshAuth: async () => {
          try {
            const authResponse = await AuthService.refreshToken();

            set({
              user: authResponse.user,
              token: authResponse.access_token,
              refreshToken: (authResponse as any).refresh_token || get().refreshToken,
              isAuthenticated: true,
              error: null,
            });
          } catch (error: any) {
            // If refresh fails, logout user
            get().logout();
            throw error;
          }
        },

        getCurrentUser: async () => {
          set({ isLoading: true, error: null });

          try {
            const user = await AuthService.getCurrentUser();

            set({
              user,
              isLoading: false,
              error: null,
            });
          } catch (error: any) {
            const errorMessage = error.response?.data?.detail ||
                               error.response?.data?.message ||
                               'Failed to get user profile';

            set({
              isLoading: false,
              error: errorMessage,
            });

            throw error;
          }
        },

        clearError: () => {
          set({ error: null });
        },

        setLoading: (loading: boolean) => {
          set({ isLoading: loading });
        },
      }),
      {
        name: 'auth-storage',
        partialize: (state) => ({
          user: state.user,
          token: state.token,
          refreshToken: state.refreshToken,
          isAuthenticated: state.isAuthenticated,
        }),
        onRehydrateStorage: () => (state) => {
          if (state?.token && tokenManager.isTokenExpired(state.token)) {
            // Token is expired, clear auth state
            state.user = null;
            state.token = null;
            state.refreshToken = null;
            state.isAuthenticated = false;
            tokenManager.clearTokens();
          }
        },
      }
    ),
    {
      name: 'auth-store',
    }
  )
);

// Listen for logout events from API interceptor
window.addEventListener('auth:logout', () => {
  useAuthStore.getState().logout();
});

export default useAuthStore;
