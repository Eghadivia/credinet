"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CableProviderSelect, {
  type CableProvider,
} from "@/features/cable/select-cable-provider";
import CableTVValidate from "@/features/cable/validate-cable-subscription";
import CablePackageSelection from "@/features/cable/cable-package-selection";
import DashboardNav from "@/features/dashboard-nav/dashboard-nav";

type CableStep = "select" | "validate" | "packages";

export default function CablePage() {
  const [step, setStep] = useState<CableStep>("select");
  const [selectedProvider, setSelectedProvider] =
    useState<CableProvider | null>(null);
  const [validatedCable, setValidatedCable] = useState<any>(null);

  const goBack = () => {
    if (step === "packages") {
      setStep("validate");
      return;
    }
    if (step === "validate") {
      setStep("select");
      return;
    }
  };

  return (
    <DashboardNav title="Payment">
      <div className="mx-auto w-full max-w-[1580px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {step === "select" ? (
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
            onClick={goBack}
            className="mb-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#55555d] transition hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        )}

        <div className="w-full">
          {step === "select" && (
            <CableProviderSelect
              selectedProviderId={selectedProvider?.id}
              onSelect={(provider) => {
                setSelectedProvider(provider);
                setStep("validate");
              }}
            />
          )}

          {step === "validate" && selectedProvider && (
            <CableTVValidate
              provider={selectedProvider}
              onBack={() => setStep("select")}
              onContinue={(data) => {
                setValidatedCable(data);
                setStep("packages");
              }}
            />
          )}

          {step === "packages" && selectedProvider && (
            <CablePackageSelection
              provider={selectedProvider}
              smartCard={validatedCable?.smartCard}
              customerName={validatedCable?.customerName}
              customerNumber={validatedCable?.customerNumber}
              currentBouquet={validatedCable?.currentBouquet}
              verifiedPlans={validatedCable?.plans}
              onBack={() => setStep("validate")}
            />
          )}
        </div>
      </div>
    </DashboardNav>
  );
}
