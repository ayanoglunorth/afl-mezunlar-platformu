import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { requirePlatformAdmin } from '@/lib/admin-auth';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hasKey = typeof process.env.SUPABASE_SERVICE_ROLE_KEY === 'string' && process.env.SUPABASE_SERVICE_ROLE_KEY.length > 0;
  const adminContext = await requirePlatformAdmin();

  if (!adminContext) redirect('/profil');

  return (
    <>
      {!hasKey && (
        <div className="bg-red-500 p-4 text-center font-bold text-white">
          CRITICAL: SUPABASE_SERVICE_ROLE_KEY is MISSING in process.env at runtime!
        </div>
      )}
      <AdminShell>{children}</AdminShell>
    </>
  );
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
            <span className="text-sm font-semibold text-amber-500">Yönetim Paneli</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin/kullanicilar" className="btn-ghost text-xs">
              Kullanıcılar
            </Link>
            <Link href="/" className="btn-secondary text-xs">
              Panele Dön
            </Link>
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
