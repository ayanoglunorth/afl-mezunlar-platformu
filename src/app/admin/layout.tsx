import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { isAdminClientConfigError } from '@/lib/supabase/admin';
import { AdminNavActions } from './AdminNavActions';
import { SiteNotice } from '@/components/ui/SiteNotice';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let adminContext;
  try {
    adminContext = await requirePlatformAdmin();
  } catch (error) {
    if (isAdminClientConfigError(error)) {
      return (
        <AdminShell>
          <SiteNotice
            type="error"
            message="Yönetim paneli sunucu yapılandırması eksik. SUPABASE_SERVICE_ROLE_KEY üretim ortamına secret olarak eklenmeli."
          />
        </AdminShell>
      );
    }
    throw error;
  }

  if (!adminContext) redirect('/profil');

  return <AdminShell>{children}</AdminShell>;
}

function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-surface-0">
      <nav className="border-b border-surface-200 bg-surface-50">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <Image src="/afl-logo.svg" alt="AFL Logo" width={841} height={493} className="h-8 w-auto" />
            </Link>
            <div className="h-5 w-px bg-surface-200" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-surface-400">Admin Alanı</span>
              <span className="text-sm font-semibold text-surface-800">Yönetim Paneli</span>
            </div>
          </div>
          <AdminNavActions />
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
