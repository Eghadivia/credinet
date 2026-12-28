import axios, { AxiosInstance } from "axios";
import { toast } from "sonner";

import { getApiBaseUrl } from "@/lib/api/get-api-url";
import { redirectToLoginAfterAuthFailure, isPaymentReturnPath } from "@/lib/auth/clear-client-session";
import { getBrowserAuthToken } from "@/lib/auth/get-browser-auth-token";
import {
  InactivityExpiredError,
  refreshAccessToken,
} from "@/lib/auth/schedule-access-token-refresh";

const REFRESH_PATH = "/auth/refresh";

function isRefreshRequest(url: string | undefined): boolean {
  return Boolean(url?.includes(REFRESH_PATH));
}

export const createAxiosInstance = (baseURL?: string): AxiosInstance => {
  const instance = axios.create({
    baseURL: baseURL || getApiBaseUrl(),
    withCredentials: true, // IMPORTANT for refresh cookie
    headers: {
      "Content-Type": "application/json",
    },
  });

  // =========================
  // REQUEST INTERCEPTOR
  // =========================
  instance.interceptors.request.use((config) => {
    // Dynamic base URL resolution for LAN IP & Production fallback
    if (!config.baseURL || (typeof window !== "undefined" && window.location.hostname !== "localhost" && config.baseURL.includes("localhost"))) {
      config.baseURL = getApiBaseUrl();
    }

    const token = getBrowserAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  // =========================
  // RESPONSE INTERCEPTOR (AUTO REFRESH)
  // =========================
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      if (error.response?.status === 401 && !originalRequest._retry) {
        const onPaymentReturn =
          typeof window !== "undefined" &&
          isPaymentReturnPath(window.location.pathname);

        if (isRefreshRequest(originalRequest?.url)) {
          if (!onPaymentReturn) {
            toast.error("Session expired. Please login again.");
            redirectToLoginAfterAuthFailure();
          }
          return Promise.reject(error);
        }

        originalRequest._retry = true;

        const token = getBrowserAuthToken();
        const isJwt = Boolean(token && token.split(".").length === 3);

        if (!isJwt) {
          if (!onPaymentReturn) {
            redirectToLoginAfterAuthFailure();
          }
          return Promise.reject(error);
        }

        try {
          const newAccessToken = await refreshAccessToken();

          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

          return instance(originalRequest);
        } catch (err) {
          if (
            !(err instanceof InactivityExpiredError) &&
            (typeof window === "undefined" ||
              !isPaymentReturnPath(window.location.pathname))
          ) {
            toast.error("Session expired. Please login again.");
            redirectToLoginAfterAuthFailure();
          }
          return Promise.reject(err);
        }
      }

      const isSilent = originalRequest?.silent;

      if (!isSilent && error.response?.data?.message) {
        toast.dismiss();
        toast.error(error.response.data.message);
      }

      return Promise.reject(error);
    }
  );

  return instance;
};