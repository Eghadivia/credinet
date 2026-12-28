import { NETWORK_PROVIDERS, NetworkProvider } from "@/types/airtime";
import { DataTypeOption } from "@/types/data.type";
import NetworkProviderCard from "../airtime/network-provder-card";
import DataTypePicker from "./data-type-picker";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

interface SelectNetworkStepProps {
  selectedProvider: NetworkProvider | null;
  selectedDataType: DataTypeOption | null;
  requiresDataTypeSelection: boolean;
  dataTypes: DataTypeOption[];
  loadingDataTypes: boolean;
  dataTypesError: boolean;
  onSelectProvider: (provider: NetworkProvider) => void;
  onSelectDataType: (dataType: DataTypeOption) => void;
}

export default function SelectNetworkStep({
  selectedProvider,
  selectedDataType,
  requiresDataTypeSelection,
  dataTypes,
  loadingDataTypes,
  dataTypesError,
  onSelectProvider,
  onSelectDataType,
}: SelectNetworkStepProps) {
  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Data Bundle Purchase"
        title="Select Network Provider"
        subtitle="Choose your telecommunication network to proceed with the data bundle purchase. We support all major providers with instant delivery."
      />

      <div className="grid w-full gap-4 sm:grid-cols-2">
        {NETWORK_PROVIDERS.map((provider) => (
          <NetworkProviderCard
            key={provider.id}
            provider={provider}
            isSelected={selectedProvider?.id === provider.id}
            onClick={() => onSelectProvider(provider)}
          />
        ))}
      </div>

      {selectedProvider && requiresDataTypeSelection && (
        <DataTypePicker
          providerName={selectedProvider.name}
          types={dataTypes}
          selectedDataType={selectedDataType}
          isLoading={loadingDataTypes}
          isError={dataTypesError}
          onSelect={onSelectDataType}
        />
      )}
    </div>
  );
}
