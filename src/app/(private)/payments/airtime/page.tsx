'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { NetworkProvider } from '@/types/airtime';
import SelectNetworkStep from '@/features/airtime/select-network-step';
import EnterPhoneStep from '@/features/airtime/enter-phone-steps';
import SelectAmountStep from '@/features/airtime/select-amount-step';
import DashboardNav from '@/features/dashboard-nav/dashboard-nav';
import {
  initiateAirtimePayment,
  initiateBulkAirtimePayment,
} from '@/services/airtime.api';
import {
  continueAfterPurchaseInit,
  isWalletFundingError,
  redirectToFundWallet,
} from '@/lib/payments/payment-return';

type AirtimeStep = 'provider' | 'phone' | 'amount';
type RecipientType = 'self' | 'others' | 'bulk';

function normalizePhone(raw: string) {
  const digitsOnly = raw.replace(/[^\d]/g, '');
  if (digitsOnly.startsWith('234') && digitsOnly.length >= 12) {
    return digitsOnly.slice(3, 13);
  }
  return digitsOnly.startsWith('0') ? digitsOnly.slice(1) : digitsOnly;
}

function parseBulkPhones(raw: string): string[] {
  const parts = raw
    .split(/[\s,;]+/)
    .map((p) => normalizePhone(p.trim()))
    .filter((p) => p.length >= 10);
  return [...new Set(parts)].slice(0, 50);
}

export default function AirtimePaymentPage() {
  const [currentStep, setCurrentStep] = useState<AirtimeStep>('provider');
  const [selectedProvider, setSelectedProvider] =
    useState<NetworkProvider | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bulkPhonesText, setBulkPhonesText] = useState('');
  const [recipientType, setRecipientType] = useState<RecipientType>('self');
  const [amount, setAmount] = useState(0);
  const [initiatingPayment, setInitiatingPayment] = useState(false);

  const bulkPhones = parseBulkPhones(bulkPhonesText);
  const isBulk = recipientType === 'bulk';

  const handleSelectProvider = (provider: NetworkProvider) => {
    setSelectedProvider(provider);

    localStorage.setItem(
      'provider',
      JSON.stringify({
        providerId: provider.id,
        providerName: provider.name,
      }),
    );
    setCurrentStep('phone');
  };

  const handleBackToProvider = () => {
    setCurrentStep('provider');
  };

  const handlePhoneContinue = () => {
    if (isBulk) {
      if (bulkPhones.length >= 1) setCurrentStep('amount');
      return;
    }
    if (phoneNumber.trim()) {
      setCurrentStep('amount');
    }
  };

  const handleProceedToPayment = async () => {
    if (initiatingPayment) return;
    if (!(amount > 0) || !selectedProvider) return;

    setInitiatingPayment(true);
    try {
      if (isBulk) {
        const phones = parseBulkPhones(bulkPhonesText);
        if (!phones.length) return;
        const res = await initiateBulkAirtimePayment({
          provider: selectedProvider.id,
          phones,
          amount,
        });
        continueAfterPurchaseInit(res);
        return;
      }

      const phone = normalizePhone(phoneNumber.trim());
      if (!phone) return;

      const res = await initiateAirtimePayment({
        provider: selectedProvider.id,
        phone,
        amount,
      });

      continueAfterPurchaseInit(res);
    } catch (error) {
      if (isWalletFundingError(error)) {
        redirectToFundWallet();
        return;
      }
    } finally {
      setInitiatingPayment(false);
    }
  };

  return (
    <div>
      <DashboardNav title="Payment">
        <div className="mx-auto w-full max-w-[1580px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <Link
            href="/payments"
            className="mb-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#55555d] transition hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>

          <div className="w-full">
            {currentStep === 'provider' && (
              <SelectNetworkStep
                selectedProvider={selectedProvider}
                onSelect={handleSelectProvider}
              />
            )}

            {currentStep === 'phone' && selectedProvider && (
              <EnterPhoneStep
                selectedProvider={selectedProvider}
                onChangeProvider={handleBackToProvider}
                phoneNumber={phoneNumber}
                onPhoneChange={setPhoneNumber}
                recipientType={recipientType}
                onRecipientTypeChange={setRecipientType}
                bulkPhonesText={bulkPhonesText}
                onBulkPhonesChange={setBulkPhonesText}
                bulkPhoneCount={bulkPhones.length}
                enableBulk
                onContinue={handlePhoneContinue}
                isLoading={initiatingPayment}
              />
            )}

            {currentStep === 'amount' && (
              <SelectAmountStep
                amount={amount}
                onAmountChange={setAmount}
                onProceed={handleProceedToPayment}
                isLoading={initiatingPayment}
                recipientCount={isBulk ? Math.max(bulkPhones.length, 1) : 1}
              />
            )}
          </div>
        </div>
      </DashboardNav>
    </div>
  );
}
