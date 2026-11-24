import { redirect } from 'next/navigation';
import { AdminFrame } from '@/components/admin-frame';
import { isAdminRequest } from '@/lib/admin-auth';

export const metadata = { title: '콘팟 관리' };

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdminRequest())) redirect('/admin/login');
  return <AdminFrame>{children}</AdminFrame>;
}
