"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTypeOption } from "@/types/data.type";
import { cn } from "@/lib/utils";
import { CN } from "@/features/dashboard-nav/dashboard-nav";

export default function DataTypePicker({
  providerName,
  types,
  selectedDataType,
  isLoading,
  isError,
  onSelect,
}: {
  providerName: string;
  types: DataTypeOption[];
  selectedDataType: DataTypeOption | null;
  isLoading: boolean;
  isError: boolean;
  onSelect: (dataType: DataTypeOption) => void;
}) {
  return (
    <div className="mt-6 overflow-hidden rounded-[20px] border border-[#ECEEF3] bg-white p-6 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
      <p
        className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em]"
        style={{ color: CN.welcomeRed }}
      >
        Bundle Category
      </p>
      <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#111111]">
        Select Data Type
      </h2>
      <p className="mt-1.5 mb-5 max-w-2xl text-[14px] text-[#6B7280]">
        Choose a data category for {providerName}, then pick your bundle.
      </p>

      {isLoading ? (
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-28 rounded-full" />
          ))}
        </div>
      ) : isError || !types.length ? (
        <p className="text-sm text-rose-600">
          Could not load data types for this network. Please try again.
        </p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {types.map((item) => {
            const isSelected = selectedDataType?.serviceId === item.serviceId;
            return (
              <Button
                key={item.serviceId}
                type="button"
                variant="outline"
                onClick={() => onSelect(item)}
                className={cn(
                  "h-11 rounded-full border px-5 py-2 text-sm font-semibold transition",
                  isSelected
                    ? "border-transparent text-white hover:text-white"
                    : "border-[#ECEEF3] bg-white text-[#55555d] hover:border-[#F85E5E]",
                )}
                style={isSelected ? { background: CN.gradient } : undefined}
              >
                {item.label}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}
