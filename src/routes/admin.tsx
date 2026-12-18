import { Outlet, createFileRoute } from '@tanstack/react-router'

import AdminPinGate from '@/features/admin-dashboard/components/AdminPinGate'

export const Route = createFileRoute('/admin')({
  component: AdminLayout,
})

function AdminLayout() {
  return (
    <AdminPinGate>
      <Outlet />
    </AdminPinGate>
  )
}
