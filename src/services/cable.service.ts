import axiosInstance from "@/lib/api/axios-instance";
import axios from "axios";
import { withPaymentCallback } from "@/lib/payments/payment-return";

/* ---------------- TYPES ---------------- */

export type CableProviderDto = {
  service_id?: string | number;
  serviceId?: string | number;
  tv_name?: string;
  name?: string;
  network_name?: string;
  provider?: string;
};

export type CablePlanDto = {
  code: string;
  name: string;
  price: number;
  monthsPaidFor: number;
};

export type CablePlansResponse = {
  status: string;
  description: string;
  data: CablePlanDto[];
};

type CatalogResponse<T> = {
  status: string | number;
  description?: string;
  data: T[];
};

export type ValidateCablePayload = {
  provider: string;
  smartcardNumber: string;
  serviceId?: string;
};

export type ValidateCableResponse = {
  status: string;
  description: string;
  data: Array<{
    id: number;
    price: number;
    code: string | null;
    name: string;
    customerName: string;
    customerNumber: string | null;
    serviceType: string;
    accountNumber: string;
    currentBouquet: string | null;
  }>;
  plans?: CablePlanDto[];
};

function isSuccessStatus(status: string | number | undefined): boolean {
  return status === "200" || status === "2000" || status === 200;
}

function mapAxiosError(err: unknown, fallback: string): Error {
  if (axios.isAxiosError(err)) {
    const serverMessage =
      (err.response?.data as any)?.message ||
      (err.response?.data as any)?.error ||
      (err.response?.data as any)?.description;
    if (typeof serverMessage === "string" && serverMessage.trim()) {
      return new Error(serverMessage);
    }
  }
  return err instanceof Error ? err : new Error(fallback);
}

/* ---------------- PROVIDERS (VTUGate fetchservices tv) ---------------- */

/** GET /cable/providers */
export async function fetchCableProviders(): Promise<CableProviderDto[]> {
  try {
    const { data } =
      await axiosInstance.get<CatalogResponse<CableProviderDto>>(
        "/cable/providers",
      );

    if (!isSuccessStatus(data.status) || !Array.isArray(data.data)) {
      throw new Error(data.description || "Failed to load cable providers");
    }

    return data.data;
  } catch (err) {
    throw mapAxiosError(err, "Failed to load cable providers");
  }
}

/* ---------------- FETCH PLANS ---------------- */

export async function fetchCablePlans(provider: string) {
  if (!provider) return { data: [] };

  const res = await axiosInstance.get<CablePlansResponse>(
    `/cable/billers/${provider}`,
  );

  return res?.data ?? { data: [] };
}

/* ---------------- VALIDATE CABLE ---------------- */

export async function validateCable(
  payload: ValidateCablePayload,
): Promise<ValidateCableResponse> {
  const { data } = await axiosInstance.post<ValidateCableResponse>(
    "/cable/validate",
    payload,
  );

  return data;
}

/* ---------------- INITIATE PAYMENT ---------------- */

export type InitiateCablePayload = {
  provider: string;
  smartcardNumber: string;
  amount: number;
  productCode: string;
  serviceId?: string;
};

export type InitiateCableResponse = {
  message: string;
  reference: string;
  status?: string;
  authorization_url?: string;
};

export async function initiateCablePayment(
  payload: InitiateCablePayload,
): Promise<InitiateCableResponse> {
  const { data } = await axiosInstance.post<InitiateCableResponse>(
    "/cable",
    withPaymentCallback(payload),
  );

  if (!data?.reference) {
    throw new Error(data?.message || "Cable purchase failed");
  }

  return data;
}
