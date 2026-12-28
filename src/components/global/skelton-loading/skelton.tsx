import { Skeleton } from "@/components/ui/skeleton";

export function TableSkeletonRow() {
  return (
    <tr className="border-b border-[#F0F0F4]">
      <td className="px-5 py-4">
        <Skeleton className="h-4 w-24" />
      </td>
      <td className="px-5 py-4">
        <Skeleton className="h-4 w-16" />
      </td>
      <td className="px-5 py-4">
        <Skeleton className="h-4 w-16" />
      </td>
      <td className="px-5 py-4">
        <Skeleton className="h-4 w-36" />
      </td>
      <td className="px-5 py-4">
        <Skeleton className="h-6 w-24 rounded-full" />
      </td>
      <td className="px-5 py-4">
        <div className="flex gap-3">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-4" />
        </div>
      </td>
    </tr>
  );
}
