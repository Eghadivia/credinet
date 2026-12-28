import axiosInstance from "@/lib/api/axios-instance";
import axios from "axios";
import { withPaymentCallback } from "@/lib/payments/payment-return";

export type EducationServiceDto = {
  serviceId?: string | number;
  /** @deprecated Prefer serviceId */
  service_id?: string | number;
  provider?: string;
  name?: string;
  networkName?: string;
  /** @deprecated Prefer networkName */
  network_name?: string;
  /** VTUGate buyeducation code, e.g. nabteb_pin — not the price API `type`. */
  productCode?: string;
  /** @deprecated Prefer productCode */
  product_code?: string;
};

export type EducationPriceDto = {
  serviceId?: string;
  /** @deprecated Prefer serviceId */
  service_id?: string;
  type?: string;
  productCode?: string;
  /** @deprecated Prefer productCode */
  product_code?: string;
  price: number;
  description?: string | null;
};

type CatalogResponse<T> = {
  status: string | number;
  description?: string;
  data: T[];
};

/** VTUGate uses "200"; TopupBox uses "2000". */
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

/** GET /education/services?search= */
export async function fetchEducationServices(
  search?: string,
): Promise<EducationServiceDto[]> {
  try {
    const q = search?.trim();
    const { data } =
      await axiosInstance.get<CatalogResponse<EducationServiceDto>>(
        "/education/services",
        { params: q ? { search: q } : undefined },
      );

    if (!isSuccessStatus(data.status) || !Array.isArray(data.data)) {
      throw new Error(data.description || "Failed to load education services");
    }

    return data.data;
  } catch (err) {
    throw mapAxiosError(err, "Failed to load education services");
  }
}

/** GET /education/price/:serviceId */
export async function fetchEducationPrice(
  serviceId: string,
): Promise<EducationPriceDto> {
  try {
    const { data } = await axiosInstance.get<
      CatalogResponse<EducationPriceDto>
    >(`/education/price/${encodeURIComponent(serviceId)}`);

    if (
      !isSuccessStatus(data.status) ||
      !Array.isArray(data.data) ||
      !data.data[0]
    ) {
      throw new Error(data.description || "Failed to fetch education price");
    }

    return data.data[0];
  } catch (err) {
    throw mapAxiosError(err, "Failed to fetch education price");
  }
}

export type InitiateEducationPaymentPayload = {
  serviceId: string;
  productCode: string;
  phone: string;
  quantity: number;
  amount: number;
  provider?: string;
};

export type InitiateEducationPaymentResponse = {
  message: string;
  reference: string;
  status?: string;
  authorization_url?: string;
};

/** POST /education */
export async function initiateEducationPayment(
  payload: InitiateEducationPaymentPayload,
): Promise<InitiateEducationPaymentResponse> {
  const { data } =
    await axiosInstance.post<InitiateEducationPaymentResponse>(
      "/education",
      withPaymentCallback(payload),
    );

  if (!data?.reference) {
    throw new Error(data?.message || "Purchase failed");
  }

  return data;
}
