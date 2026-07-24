import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { isAuthBypassEnabled } from '@/lib/test-auth';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (isAuthBypassEnabled) {
    return <AdminShell>{children}</AdminShell>;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/giris');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') redirect('/profil');

  return <AdminShell>{children}</AdminShell>;
}

function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-surface-0">
      {/* Admin Nav */}
      <nav className="border-b border-surface-200 bg-surface-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <Image src="/afl-logo.svg" alt="AFL Logo" width={841} height={493} className="h-8 w-auto" />
            </Link>
            <div className="h-5 w-px bg-surface-200" />
            <span className="text-sm font-semibold text-amber-400">Yönetim Paneli</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin" className="btn-ghost text-xs">
              Genel Bakış
            </Link>
            <Link href="/admin/csv-yukle" className="btn-ghost text-xs">
              CSV Yükle
            </Link>
            <Link href="/" className="btn-secondary text-xs">
              Panele Dön
            </Link>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  );
}
