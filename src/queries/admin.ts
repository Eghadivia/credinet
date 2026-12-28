import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { AdminApiService } from '@/services/admin.api'
import type {
  AdminPricingListQuery,
  AdminRefundListQuery,
  AdminSupportTicketListQuery,
  AdminTransactionListQuery,
  ApiTicketStatus,
  ApiTxStatus,
  UpdatePricingMarkupBody,
  ApiUtilityProvider,
  CreateAdminInvitationBody,
} from '@/types/admin-api'
import type { ProfitListQuery } from '@/types/profit'

export const adminQueryKeys = {
  root: ['admin'] as const,
  me: () => [...adminQueryKeys.root, 'me'] as const,
  dashboard: () => [...adminQueryKeys.root, 'dashboard'] as const,
  search: (q: string) => [...adminQueryKeys.root, 'search', q] as const,
  notifications: () => [...adminQueryKeys.root, 'notifications'] as const,
  weeklyActivity: (date?: string) =>
    [...adminQueryKeys.root, 'analytics', 'weekly-activity', date ?? 'current'] as const,
  monthlyRevenue: (year: number) => [...adminQueryKeys.root, 'analytics', 'monthly-revenue', year] as const,
  monthlyVolume: (year: number) => [...adminQueryKeys.root, 'analytics', 'tx-volume', year] as const,
  transactions: (q: AdminTransactionListQuery) => [...adminQueryKeys.root, 'transactions', q] as const,
  transaction: (id: string) => [...adminQueryKeys.root, 'transaction', id] as const,
  refunds: (q: AdminRefundListQuery) => [...adminQueryKeys.root, 'refunds', q] as const,
  tickets: (q: AdminSupportTicketListQuery) => [...adminQueryKeys.root, 'tickets', q] as const,
  services: () => [...adminQueryKeys.root, 'services'] as const,
  pricing: (q: AdminPricingListQuery) => [...adminQueryKeys.root, 'pricing', q] as const,
  staff: () => [...adminQueryKeys.root, 'staff'] as const,
  walletTotal: () => [...adminQueryKeys.root, 'wallet-total'] as const,
  invitations: () => [...adminQueryKeys.root, 'invitations'] as const,
  providerSettings: () => [...adminQueryKeys.root, 'provider-settings'] as const,
  profitSummary: () => [...adminQueryKeys.root, 'profit', 'summary'] as const,
  profitHistory: (q: ProfitListQuery) => [...adminQueryKeys.root, 'profit', 'history', q] as const,
  profitRange: (q: ProfitListQuery) => [...adminQueryKeys.root, 'profit', 'range', q] as const,
  profitGrouped: (q: ProfitListQuery) => [...adminQueryKeys.root, 'profit', 'grouped', q] as const,
  profitByService: (q: ProfitListQuery) => [...adminQueryKeys.root, 'profit', 'by-service', q] as const,
  profitProviders: (serviceType?: string) =>
    [...adminQueryKeys.root, 'profit', 'providers', serviceType ?? 'all'] as const,
}

export function useAdminMe(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.me(),
    queryFn: () => AdminApiService.getMe(),
    enabled,
    staleTime: 60_000,
  })
}

export function useAdminDashboard(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.dashboard(),
    queryFn: () => AdminApiService.getDashboard(),
    enabled,
    staleTime: 30_000,
  })
}

export function useAdminWeeklyActivity(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.weeklyActivity(),
    queryFn: () => AdminApiService.getWeeklyActivity(),
    enabled,
    staleTime: 30_000,
  })
}

export function useAdminGlobalSearch(q: string, enabled: boolean) {
  return useQuery({
    queryKey: adminQueryKeys.search(q),
    queryFn: () => AdminApiService.globalSearch(q),
    enabled: enabled && q.trim().length >= 2,
    staleTime: 15_000,
  })
}

export function useAdminNotifications(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.notifications(),
    queryFn: () => AdminApiService.getNotifications(),
    enabled,
    staleTime: 30_000,
  })
}

export function useAdminMonthlyRevenue(year: number, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.monthlyRevenue(year),
    queryFn: () => AdminApiService.getMonthlyRevenueAnalytics(year),
    enabled,
    staleTime: 60_000,
  })
}

export function useAdminMonthlyVolume(year: number, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.monthlyVolume(year),
    queryFn: () => AdminApiService.getMonthlyTransactionVolume(year),
    enabled,
    staleTime: 60_000,
  })
}

export function useAdminTransactions(query: AdminTransactionListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.transactions(query),
    queryFn: () => AdminApiService.listTransactions(query),
    enabled,
    placeholderData: (prev) => prev,
  })
}

export function useAdminTransaction(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.transaction(id ?? ''),
    queryFn: () => AdminApiService.getTransactionById(id!),
    enabled: Boolean(enabled && id),
  })
}

export function useUpdateTransactionStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApiTxStatus }) =>
      AdminApiService.updateTransactionStatus(id, status),
    onSuccess: () => {
      toast.success('Transaction status updated')
      qc.invalidateQueries({ queryKey: adminQueryKeys.root })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useExportTransactions() {
  return useMutation({
    mutationFn: (filters: Omit<AdminTransactionListQuery, 'page' | 'limit'>) =>
      AdminApiService.exportTransactionsCsv(filters),
    onSuccess: () => toast.success('Export started'),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAdminRefunds(query: AdminRefundListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.refunds(query),
    queryFn: () => AdminApiService.listRefunds(query),
    enabled,
    placeholderData: (prev) => prev,
  })
}

export function useAdminSupportTickets(query: AdminSupportTicketListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.tickets(query),
    queryFn: () => AdminApiService.listSupportTickets(query),
    enabled,
    placeholderData: (prev) => prev,
  })
}

export function useUpdateTicketStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApiTicketStatus }) =>
      AdminApiService.updateTicketStatus(id, status),
    onSuccess: () => {
      toast.success('Ticket updated')
      qc.invalidateQueries({ queryKey: adminQueryKeys.root })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAdminServices(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.services(),
    queryFn: () => AdminApiService.listServiceConfigs(),
    enabled,
    staleTime: 30_000,
  })
}

export function useUpdateServiceConfig() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ serviceType, body }: { serviceType: string; body: Record<string, unknown> }) =>
      AdminApiService.updateServiceConfig(serviceType, body),
    onSuccess: () => {
      toast.success('Service configuration saved')
      qc.invalidateQueries({ queryKey: adminQueryKeys.services() })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAdminPricing(query: AdminPricingListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.pricing(query),
    queryFn: () => AdminApiService.listPricing(query),
    enabled,
    staleTime: 30_000,
  })
}

export function useUpdatePricingMarkup() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: AdminApiService.updatePricingMarkup,

    onSuccess: () => {
      toast.success('Markup updated')
      queryClient.invalidateQueries({
        queryKey: ['admin', 'pricing'],
      })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAdminProviderSettings(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.providerSettings(),
    queryFn: () => AdminApiService.getProviderSettings(),
    enabled,
    staleTime: 30_000,
  })
}

export function useUpdateProviderSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (provider: ApiUtilityProvider) =>
      AdminApiService.updateProviderSettings(provider),
    onSuccess: () => {
      toast.success('Utility provider updated')
      qc.invalidateQueries({ queryKey: adminQueryKeys.providerSettings() })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAdminStaff(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.staff(),
    queryFn: () => AdminApiService.listStaff(),
    enabled,
  })
}

export function useAdminWalletTotal(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.walletTotal(),
    queryFn: () => AdminApiService.getTotalWalletBalance(),
    enabled,
    staleTime: 30_000,
  })
}

export function useAdminInvitations(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.invitations(),
    queryFn: () => AdminApiService.listInvitations(),
    enabled,
    staleTime: 15_000,
  })
}

export function useCreateAdminInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateAdminInvitationBody) => AdminApiService.createInvitation(body),
    onSuccess: () => {
      toast.success('Invitation sent')
      qc.invalidateQueries({ queryKey: adminQueryKeys.invitations() })
    },
    onError: (e: Error) => toast.error(e.message || 'Could not send invitation'),
  })
}

export function useResendAdminInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => AdminApiService.resendInvitation(id),
    onSuccess: () => {
      toast.success('Invitation resent')
      qc.invalidateQueries({ queryKey: adminQueryKeys.invitations() })
    },
    onError: (e: Error) => toast.error(e.message || 'Could not resend invitation'),
  })
}

export function useDeleteAdminInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => AdminApiService.deleteInvitation(id),
    onSuccess: () => {
      toast.success('Invitation deleted')
      qc.invalidateQueries({ queryKey: adminQueryKeys.invitations() })
    },
    onError: (e: Error) => toast.error(e.message || 'Could not delete invitation'),
  })
}

export function useRevokeAdminInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => AdminApiService.revokeInvitation(id),
    onSuccess: () => {
      toast.success('Invitation revoked')
      qc.invalidateQueries({ queryKey: adminQueryKeys.invitations() })
    },
    onError: (e: Error) => toast.error(e.message || 'Could not revoke invitation'),
  })
}

export function useCreateStaff() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => AdminApiService.createStaff(body),
    onSuccess: () => {
      toast.success('Staff created')
      qc.invalidateQueries({ queryKey: adminQueryKeys.staff() })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateStaffRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ staffUserId, role }: { staffUserId: string; role: string }) =>
      AdminApiService.updateStaffRole(staffUserId, role),
    onSuccess: () => {
      toast.success('Role updated')
      qc.invalidateQueries({ queryKey: adminQueryKeys.staff() })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAdminProfitSummary(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.profitSummary(),
    queryFn: () => AdminApiService.getProfitSummary(),
    enabled,
    staleTime: 30_000,
  })
}

export function useAdminProfitHistory(query: ProfitListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.profitHistory(query),
    queryFn: () => AdminApiService.getProfitHistory(query),
    enabled,
    placeholderData: (prev) => prev,
  })
}

export function useAdminProfitRange(query: ProfitListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.profitRange(query),
    queryFn: () => AdminApiService.getProfitRange(query),
    enabled,
  })
}

export function useAdminProfitGrouped(query: ProfitListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.profitGrouped(query),
    queryFn: () => AdminApiService.getProfitGrouped(query),
    enabled,
  })
}

export function useAdminProfitByService(query: ProfitListQuery, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.profitByService(query),
    queryFn: () => AdminApiService.getProfitByService(query),
    enabled,
  })
}

export function useAdminProfitProviders(serviceType?: string, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.profitProviders(serviceType),
    queryFn: () => AdminApiService.getProfitProviders(serviceType),
    enabled,
    staleTime: 60_000,
  })
}
