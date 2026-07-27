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
  
  try {
    const adminContext = await requirePlatformAdmin();
    if (!adminContext) redirect('/profil');

    return (
      <>
        {!hasKey && (
          <div className="bg-red-500 text-white p-4 text-center font-bold">
            CRITICAL: SUPABASE_SERVICE_ROLE_KEY is MISSING in process.env at runtime!
          </div>
        )}
        <AdminShell>{children}</AdminShell>
      </>
    );
  } catch (error: any) {
    return (
      <div className="min-h-screen bg-red-50 p-8 flex items-center justify-center">
        <div className="bg-white p-6 rounded-lg shadow-lg border border-red-200 max-w-2xl w-full">
          <h1 className="text-xl font-bold text-red-700 mb-4">AdminLayout Error</h1>
          <p className="text-sm font-semibold mb-4 text-red-800">Has Key: {hasKey ? 'YES' : 'NO'}</p>
          <pre className="text-sm text-red-600 whitespace-pre-wrap font-mono">
            {error.message || String(error)}
          </pre>
        </div>
      </div>
    );
  }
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
            <Link href="/admin" className="btn-ghost text-xs">
              Genel Bakış
            </Link>
            <Link href="/admin/csv-yukle" className="btn-ghost text-xs">
              CSV Yükle
            </Link>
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
