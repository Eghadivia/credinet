"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import DashboardNav from "@/features/dashboard-nav/dashboard-nav";
import SelectEducationExam, {
  type EducationExam,
} from "@/features/education/select-education-exam";
import EducationPurchaseForm, {
  type EducationPurchaseDraft,
} from "@/features/education/education-purchase-form";
import { initiateEducationPayment } from "@/services/education.api";
import {
  goToPurchaseResult,
  isWalletFundingError,
  redirectToFundWallet,
} from "@/lib/payments/payment-return";
import { useActiveUtilityProvider } from "@/queries/utility-provider";

type Step = "exam" | "purchase";

export default function EducationPaymentPage() {
  const router = useRouter();
  const { data: utilityProvider, isLoading: providerLoading } =
    useActiveUtilityProvider();
  const [step, setStep] = useState<Step>("exam");
  const [exam, setExam] = useState<EducationExam | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (providerLoading) return;
    if (utilityProvider && !utilityProvider.educationAvailable) {
      toast.error("Education pins are only available when VTUGate is active");
      router.replace("/payments");
    }
  }, [providerLoading, utilityProvider, router]);

  const goBack = () => {
    if (step === "purchase") {
      setStep("exam");
      return;
    }
    router.push("/payments");
  };

  const handlePay = async (draft: EducationPurchaseDraft) => {
    setPaying(true);
    try {
      const res = await initiateEducationPayment({
        serviceId: draft.exam.serviceId,
        productCode: draft.productCode,
        phone: draft.phone,
        quantity: draft.quantity,
        amount: draft.amount,
        provider: draft.exam.provider,
      });
      goToPurchaseResult(res.reference);
    } catch (e) {
      if (isWalletFundingError(e)) {
        redirectToFundWallet();
        return;
      }
      toast.error(
        e instanceof Error ? e.message : "Failed to complete education purchase",
      );
      setPaying(false);
    }
  };

  if (providerLoading || utilityProvider?.educationAvailable === false) {
    return (
      <DashboardNav title="Payment">
        <div className="mx-auto w-full max-w-[1580px] px-4 py-16 text-center text-[#6b6b76]">
          Loading…
        </div>
      </DashboardNav>
    );
  }

  return (
    <DashboardNav title="Payment">
      <div className="mx-auto w-full max-w-[1580px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {step === "exam" ? (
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
          {step === "exam" && (
            <SelectEducationExam
              selectedExamId={exam?.id}
              onSelect={(selected) => {
                setExam(selected);
                setStep("purchase");
              }}
            />
          )}

          {step === "purchase" && exam ? (
            <EducationPurchaseForm
              exam={exam}
              loading={paying}
              onBack={() => setStep("exam")}
              onSubmit={handlePay}
            />
          ) : null}
        </div>
      </div>
    </DashboardNav>
  );
}
