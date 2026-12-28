import axiosInstance from "@/lib/api/axios-instance";

export type UtilityProviderName = "TOPUPBOX" | "VTUGATE";

export type ActiveUtilityProvider = {
  provider: UtilityProviderName;
  educationAvailable: boolean;
};

/** GET /utility-provider/active */
export async function fetchActiveUtilityProvider(): Promise<ActiveUtilityProvider> {
  const { data } = await axiosInstance.get<{
    success?: boolean;
    provider?: string;
    educationAvailable?: boolean;
  }>("/utility-provider/active", { silent: true });

  const provider =
    data?.provider === "VTUGATE" ? "VTUGATE" : "TOPUPBOX";

  return {
    provider,
    educationAvailable:
      typeof data?.educationAvailable === "boolean"
        ? data.educationAvailable
        : provider === "VTUGATE",
  };
}
