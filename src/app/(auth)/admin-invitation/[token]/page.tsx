import AcceptAdminInvitation from '@/features/auth/admin-invitation/accept-invitation'

export default async function AdminInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <AcceptAdminInvitation token={token} />
}
