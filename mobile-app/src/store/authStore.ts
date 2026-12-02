import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import apiClient, { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/services/apiClient";

export type UserRole = "ROLE_CUSTOMER" | "ROLE_SELLER" | "ROLE_DELIVERY" | "ROLE_ADMIN";

interface AuthState {
  userId: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  requestOTP: (mobile: string, role: UserRole) => Promise<void>;
  verifyOTP: (mobile: string, otp: string) => Promise<void>;
  refresh: () => Promise<boolean>;
  logout: () => Promise<void>;
  loadSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  userId: null,
  role: null,
  isAuthenticated: false,
  isLoading: true,

  requestOTP: async (mobile, role) => {
    await apiClient.post("/auth/request-otp", { mobile, role });
  },

  verifyOTP: async (mobile, otp) => {
    const { data } = await apiClient.post("/auth/verify-otp", { mobile, otp });
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, data.access_token);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, data.refresh_token);

    const me = await apiClient.get("/auth/me");
    set({
      userId: me.data.id,
      role: me.data.role as UserRole,
      isAuthenticated: true,
    });
  },

  refresh: async () => {
    try {
      const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
      if (!refreshToken) return false;

      const { data } = await apiClient.post("/auth/refresh", { refresh_token: refreshToken });
      await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, data.access_token);
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, data.refresh_token);
      return true;
    } catch {
      return false;
    }
  },

  logout: async () => {
    try {
      const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        await apiClient.post("/auth/logout", { refresh_token: refreshToken });
      }
    } finally {
      await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      set({ userId: null, role: null, isAuthenticated: false });
    }
  },

  loadSession: async () => {
    try {
      const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
      if (!token) {
        set({ isLoading: false });
        return;
      }
      const { data } = await apiClient.get("/auth/me");
      set({ userId: data.id, role: data.role, isAuthenticated: true, isLoading: false });
    } catch {
      await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      set({ isLoading: false });
    }
  },
}));
