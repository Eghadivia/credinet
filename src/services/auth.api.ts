import authApi from "@/lib/api/instance/authApi";
import requestData from "@/lib/api/request-data";
import { getStoredRefreshToken, persistClientAuthSession } from "@/lib/auth/clear-client-session";
import { extractAccessTokenFromLoginPayload } from "@/lib/auth/extract-login-token";
import { extractAuthTokenMeta } from "@/lib/auth/extract-token-meta";
import { normalizeEmail } from "@/lib/auth/normalize-email";
import { extractLoginRoleFromApiData } from "@/lib/auth/post-login-path";
import { scheduleAccessTokenRefresh } from "@/lib/auth/schedule-access-token-refresh";
import {
  RegisterFormData,
  SignInFormData,
  UserProfile,
} from "@/types/auth.type";

export const AuthService = {
  // LOGIN
  async signIn(
    values: SignInFormData
  ): Promise<{
    message: string;
    accessToken?: string;
    refreshToken?: string;
    role?: string;
    accessTokenCreatedAt?: string;
    accessTokenExpiresAt?: string;
    refreshTokenCreatedAt?: string;
    refreshTokenExpiresAt?: string;
  }> {
    const response = await requestData<SignInFormData, any>(
      authApi,
      "post",
      "/auth/login",
      {
        ...values,
        emailOrPhone: normalizeEmail(values.emailOrPhone),
      }
    );

    if (!response?.success) {
      throw new Error(response?.message || "Login failed");
    }

    const root = response as unknown as Record<string, unknown>;
    const nested = root.data;

    /** Flat Nest body: `{ success, message, accessToken, role, refreshToken }` — read root first. */
    const accessToken =
      (typeof root.accessToken === "string" && root.accessToken.trim()) ||
      (typeof root.token === "string" && root.token.trim()) ||
      extractAccessTokenFromLoginPayload(nested) ||
      extractAccessTokenFromLoginPayload(root);

    const refreshToken =
      (typeof root.refreshToken === "string" && root.refreshToken.trim()) ||
      (typeof (nested as any)?.refreshToken === "string" &&
        (nested as any).refreshToken.trim()) ||
      undefined;

    const role =
      (typeof root.role === "string" && root.role.trim()) ||
      extractLoginRoleFromApiData(nested) ||
      extractLoginRoleFromApiData(root);

    const tokenMeta = extractAuthTokenMeta(root) ?? extractAuthTokenMeta(nested);

    return {
      message: String(response.message ?? "Login successful"),
      accessToken,
      refreshToken,
      role,
      ...tokenMeta,
    };
  },

  // REGISTER
  async register(values: RegisterFormData): Promise<{ message: string }> {
    const response = await requestData<RegisterFormData, { message: string }>(
      authApi,
      "post",
      "/auth/register",
      {
        ...values,
        email: normalizeEmail(values.email),
      }
    );
    const data = response?.data ?? response;

    if (!data?.message) {
      throw new Error("Registration failed");
    }

    return { message: response.message! };
  },
  // VERIFY OTP
  async verifyOtp(email: string, code: string) {
    const response = await requestData<
      { email: string; code: string },
      any
    >(authApi, "post", "/auth/verify-otp", {
      email: normalizeEmail(email),
      code,
    });

    const data = response?.data ?? response;

    if (!data?.success && response?.success === false) {
      throw new Error(data?.message || response?.message || "OTP verification failed");
    }

    const root = response as unknown as Record<string, unknown>;
    const accessToken =
      (typeof root.accessToken === "string" && root.accessToken.trim()) ||
      extractAccessTokenFromLoginPayload(data) ||
      extractAccessTokenFromLoginPayload(root);

    const refreshToken =
      (typeof root.refreshToken === "string" && root.refreshToken.trim()) ||
      (typeof data?.refreshToken === "string" && data.refreshToken.trim()) ||
      undefined;

    const tokenMeta = extractAuthTokenMeta(root) ?? extractAuthTokenMeta(data);

    if (accessToken) {
      persistClientAuthSession(accessToken, tokenMeta, refreshToken, {
        resetActivity: true,
      });
      scheduleAccessTokenRefresh(tokenMeta);
    }

    const role =
      (typeof root.role === "string" && root.role) ||
      (typeof data?.role === "string" && data.role) ||
      undefined;

    return {
      message: String(response?.message || data?.message || "Account verified"),
      accessToken,
      refreshToken,
      role,
      ...tokenMeta,
    };
  },

  // FORGOT PASSWORD
  async forgotPassword(emailOrPhone: string): Promise<{ message: string }> {
    const response = await requestData<
      { emailOrPhone: string },
      { message: string }
    >(authApi, "post", "/auth/forgot-password", {
      emailOrPhone: normalizeEmail(emailOrPhone),
    });

    if (!response.success) {
      throw new Error(response.message || "Request failed");
    }
    return { message: response.message! };
  },

  // VERIFY RESET OTP
  async verifyResetOtp(
    email: string,
    code: string
  ): Promise<{ message: string }> {
    const response = await requestData<
      { email: string; code: string },
      { message: string }
    >(authApi, "post", "/auth/verify-reset-otp", {
      email: normalizeEmail(email),
      code,
    });
    if (!response.success) {
      throw new Error(response.message || "Request failed");
    }
    return { message: response.message! };
  },

  // RESET PASSWORD
  async resetPassword(
    email: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const response = await requestData<
      { email: string; newPassword: string },
      { message: string }
    >(authApi, "post", "/auth/reset-password", {
      email: normalizeEmail(email),
      newPassword,
    });

    const data = response?.data ?? response;
    if (!response.success) {
      throw new Error(response.message || "Request failed");
    }
    return { message: response.message! };
  },

  // CHANGE PASSWORD (LOGGED-IN USER)
  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const response = await requestData<
      { currentPassword: string; newPassword: string },
      { message: string }
    >(authApi, "post", "/auth/change-password", {
      currentPassword,
      newPassword,
    });

    if (!response.success) {
      throw new Error(response.message || "Change password failed");
    }

    return { message: response.message! };
  },

  // GET CURRENT USER (VERY IMPORTANT)
  async getCurrentUser(): Promise<UserProfile> {
    const response = await requestData<null, any>(authApi, "get", "/auth/me");

    // fallback for raw response
    if (response.success === undefined) {
      return response as unknown as UserProfile;
    }

    if (!response.success) {
      throw new Error(response.message || "Failed to fetch user");
    }

    return response.data;
  },

  /** Permanently deletes the logged-in customer's account. */
  async deleteAccount(password: string): Promise<{ message: string }> {
    const response = await requestData<
      { password: string },
      { message: string }
    >(authApi, "post", "/auth/delete-account", { password });

    if (!response.success) {
      throw new Error(response.message || "Could not delete your account");
    }

    return { message: response.message! };
  },

  async logout(): Promise<{ message: string }> {
    const response = await requestData<null, { message: string }>(
      authApi,
      "post",
      "/auth/logout"
    );

    if (!response.success) {
      throw new Error(response.message || "Logout failed");
    }

    return { message: response.message! };
  },

  async refresh(): Promise<{
    accessToken: string;
    refreshToken?: string;
    accessTokenCreatedAt?: string;
    accessTokenExpiresAt?: string;
    refreshTokenCreatedAt?: string;
    refreshTokenExpiresAt?: string;
  }> {
    const storedRefreshToken = getStoredRefreshToken();
    const response = await requestData<{ refreshToken?: string }, any>(
      authApi,
      "post",
      "/auth/refresh",
      { refreshToken: storedRefreshToken || undefined },
      { silent: true }
    );

    const accessToken = extractAccessTokenFromLoginPayload(response);
    const tokenMeta = extractAuthTokenMeta(response);
    const root = response as unknown as Record<string, unknown>;
    const newRefreshToken =
      (typeof root?.refreshToken === "string" && root.refreshToken.trim()) ||
      storedRefreshToken ||
      undefined;

    if (!accessToken) {
      throw new Error("Refresh response missing access token");
    }

    persistClientAuthSession(accessToken, tokenMeta, newRefreshToken);
    scheduleAccessTokenRefresh(tokenMeta);

    return {
      accessToken,
      refreshToken: newRefreshToken,
      ...tokenMeta,
    };
  },

  // RESEND REGISTRATION OTP
  async resendOtp(email: string): Promise<{ message: string }> {
    const response = await requestData<{ email: string }, { message: string }>(
      authApi,
      "post",
      "/auth/resend-otp",
      {
        email: normalizeEmail(email),
      }
    );

    if (!response.success) {
      throw new Error(response.message || "Resend OTP failed");
    }

    return { message: response.message! };
  },

  // RESEND RESET OTP
  async resendResetOtp(email: string): Promise<{ message: string }> {
    const response = await requestData<{ email: string }, { message: string }>(
      authApi,
      "post",
      "/auth/resend-reset-otp",
      {
        email: normalizeEmail(email),
      }
    );

    if (!response.success) {
      throw new Error(response.message || "Resend OTP failed");
    }

    return { message: response.message! };
  },

  // UPDATE PROFILE
  async updateProfile(values: {
    firstName: string;
    lastName: string;
    phone: string;
  }): Promise<{ message: string; data: UserProfile }> {
    const response = await requestData<
      {
        firstName: string;
        lastName: string;
        phone: string;
      },
      {
        message: string;
        data: UserProfile;
      }
    >(authApi, "put", "/auth/update-profile", values);

    if (!response.success) {
      throw new Error(response.message || "Profile update failed");
    }

    return {
      message: response.message!,
      data: response.data,
    };
  },
};
