"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import DashboardNav from "@/features/dashboard-nav/dashboard-nav";
import SelectElectricityProvider, {
  type ElectricityProvider,
} from "@/features/electricity/select-electricity-provider";
import EnterMeterDetails, { MeterType } from "@/features/electricity/enter-meter-details";
import MeterValidated, {
  MeterValidationResult,
  meterAccountToValidationResult,
} from "@/features/electricity/meter-validated";
import EnterPaymentAmount from "@/features/electricity/enter-payment-amount";
import { initiateElectricityPayment, validateElectricityMeter } from "@/services/electricity.api";
import {
  goToPurchaseResult,
  isWalletFundingError,
  redirectToFundWallet,
} from "@/lib/payments/payment-return";

type ElectricityStep = "provider" | "meter-details" | "validate-meter" | "amount";

export default function ElectricityPaymentPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<ElectricityStep>("provider");
  const [selectedProvider, setSelectedProvider] = useState<ElectricityProvider | null>(null);
  const [meterNumber, setMeterNumber] = useState("");
  const [meterType, setMeterType] = useState<MeterType | undefined>(undefined);
  const [validationResult, setValidationResult] = useState<MeterValidationResult | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [validatingMeter, setValidatingMeter] = useState(false);
  const [initiatingPayment, setInitiatingPayment] = useState(false);

  const handleSelectProvider = (provider: ElectricityProvider) => {
    setSelectedProvider(provider);
    setCurrentStep("meter-details");
  };

  const validateMeter = async () => {
    if (!selectedProvider || !meterType) return;
    const trimmed = meterNumber.trim();
    if (!trimmed) return;

    setValidatingMeter(true);
    try {
      const account = await validateElectricityMeter({
        serviceType: selectedProvider.serviceType,
        meterNumber: trimmed,
        meterType,
      });
      setValidationResult(meterAccountToValidationResult(account, selectedProvider.id));
      setCurrentStep("validate-meter");
    } catch {
      // Axios interceptor already toasts the backend message.
    } finally {
      setValidatingMeter(false);
    }
  };

  const resetToMeterDetails = () => {
    setValidationResult(null);
    setCurrentStep("meter-details");
  };

  const goBackOneStep = () => {
    if (currentStep === "amount") {
      setCurrentStep("validate-meter");
      return;
    }
    if (currentStep === "validate-meter") {
      setCurrentStep("meter-details");
      return;
    }
    if (currentStep === "meter-details") {
      setCurrentStep("provider");
      return;
    }
    router.push("/payments");
  };

  return (
    <DashboardNav title="Payment">
      <div className="mx-auto w-full max-w-[1580px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {currentStep === "provider" ? (
          <Link
            href="/payments"
            className="mb-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#55555d] transition hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        ) : (
          <button
            type="button"
            onClick={goBackOneStep}
            className="mb-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#55555d] transition hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        )}

        <div className="w-full">
          {currentStep === "provider" && (
            <SelectElectricityProvider
              selectedProviderId={selectedProvider?.id}
              onSelect={handleSelectProvider}
            />
          )}

          {currentStep === "meter-details" && (
            <EnterMeterDetails
              providerId={selectedProvider?.id}
              meterNumber={meterNumber}
              onMeterNumberChange={setMeterNumber}
              meterType={meterType}
              onMeterTypeChange={setMeterType}
              onChangeProvider={() => setCurrentStep("provider")}
              onValidate={validateMeter}
              validating={validatingMeter}
            />
          )}

          {currentStep === "validate-meter" && validationResult && (
            <MeterValidated
              result={validationResult}
              onReEnterMeter={resetToMeterDetails}
              onProceed={() => setCurrentStep("amount")}
            />
          )}

          {currentStep === "amount" && validationResult && (
            <EnterPaymentAmount
              result={validationResult}
              amount={amount}
              onAmountChange={setAmount}
              paying={initiatingPayment}
              onContinue={async () => {
                if (initiatingPayment) return;
                if (!validationResult?.serviceType) return;
                if (!validationResult?.meterNumber) return;
                if (!amount || amount <= 0) return;

                setInitiatingPayment(true);
                try {
                  const res = await initiateElectricityPayment({
                    serviceType: validationResult.serviceType,
                    meterNumber: validationResult.meterNumber,
                    amount,
                  });

                  goToPurchaseResult(res.reference);
                } catch (error) {
                  if (isWalletFundingError(error)) {
                    redirectToFundWallet();
                    return;
                  }
                } finally {
                  setInitiatingPayment(false);
                }
              }}
            />
          )}
        </div>
      </div>
    </DashboardNav>
  );
}
