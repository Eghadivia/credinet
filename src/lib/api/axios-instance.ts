import axios, { AxiosInstance } from "axios";
import { toast } from "sonner";

import { getAccessToken, setAccessToken } from "@/lib/api/access-token-store";
import { getApiBaseUrl } from "@/lib/api/get-api-url";
import { redirectToLoginAfterAuthFailure, isPaymentReturnPath } from "@/lib/auth/clear-client-session";
import { getBrowserAuthToken } from "@/lib/auth/get-browser-auth-token";
import {
  InactivityExpiredError,
  refreshAccessToken,
} from "@/lib/auth/schedule-access-token-refresh";

declare module "axios" {
  export interface AxiosRequestConfig {
    _retry?: boolean;
    silent?: boolean;
  }
}

export { setAccessToken, getAccessToken };

const REFRESH_PATH = "/auth/refresh";

function isRefreshRequest(url: string | undefined): boolean {
  return Boolean(url?.includes(REFRESH_PATH));
}

const axiosInstance: AxiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true, // for refresh cookie
});

/**
 * REQUEST INTERCEPTOR
 */
axiosInstance.interceptors.request.use((config) => {
  if (!config.baseURL || (typeof window !== "undefined" && window.location.hostname !== "localhost" && config.baseURL.includes("localhost"))) {
    config.baseURL = getApiBaseUrl();
  }

  const token = getBrowserAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/**
 * RESPONSE INTERCEPTOR
 */
axiosInstance.interceptors.response.use(
  (res) => res,

  async (error) => {
    const originalRequest = error.config;

    const is401 = error.response?.status === 401;

    if (is401 && !originalRequest._retry) {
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
          redirectToLoginAfterAuthFailure("/login?force=1");
        }
        return Promise.reject(error);
      }

      try {
        const newToken = await refreshAccessToken();

        originalRequest.headers.Authorization = `Bearer ${newToken}`;

        return axiosInstance(originalRequest);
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

    if (!originalRequest?.silent && error.response?.data?.message) {
      toast.error(error.response.data.message);
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
