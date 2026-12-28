import { NETWORK_PROVIDERS, NetworkProvider } from "@/types/airtime";
import NetworkProviderCard from "./network-provder-card";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

interface SelectNetworkStepProps {
  selectedProvider: NetworkProvider | null;
  onSelect: (provider: NetworkProvider) => void;
}

export default function SelectNetworkStep({
  selectedProvider,
  onSelect,
}: SelectNetworkStepProps) {
  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Airtime Recharge"
        title="Select Network Provider"
        subtitle="Choose your telecommunication network to proceed with the airtime recharge. We support all major providers with instant delivery."
      />

      <div className="grid w-full gap-4 sm:grid-cols-2">
        {NETWORK_PROVIDERS.map((provider) => (
          <NetworkProviderCard
            key={provider.id}
            provider={provider}
            isSelected={selectedProvider?.id === provider.id}
            onClick={() => onSelect(provider)}
          />
        ))}
      </div>
    </div>
  );
}
