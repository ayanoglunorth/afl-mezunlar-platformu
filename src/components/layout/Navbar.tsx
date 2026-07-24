'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';
import { getInitials } from '@/lib/utils';
import { getTestRole, isAuthBypassEnabled, setTestRole, testProfiles, type TestRole } from '@/lib/test-auth';

const NAV_ITEMS = [
  { label: 'Eşleşmeler', href: '/eslesmeler', disabled: false },
  { label: 'Mesajlar', href: '/mesajlar', disabled: false },
  { label: 'Forum', href: '/forum', disabled: true },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user && isAuthBypassEnabled) {
        setProfile(testProfiles[getTestRole()]);
        setLoading(false);
        return;
      }
      if (user) {
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        setProfile(data);
      }
      setLoading(false);
    }
    loadUser();
  }, [supabase]);

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    setProfile(null);
    setSigningOut(false);
    router.push('/');
    router.refresh();
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-surface-0/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <Image
            src="/afl-logo.svg"
            alt="AFL Logo"
            width={841}
            height={493}
            className="h-10 md:h-12 w-auto transition-transform group-hover:scale-95"
          />
          <span className="text-lg font-bold tracking-tight text-surface-900">
            AFL Mezun Platformu
          </span>
        </Link>
        
        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-6">
          {profile && !loading && (
            <div className="flex items-center gap-6 mr-4">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.disabled ? '#' : item.href}
                  onClick={item.disabled ? (e) => {
                    e.preventDefault();
                    alert('Bu özellik çok yakında aktif edilecektir! Şu an için sadece mentor ve öğrenci kayıtlarını alıyoruz.');
                  } : undefined}
                  className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
                    item.disabled ? 'text-surface-400 cursor-not-allowed opacity-70' :
                    pathname.startsWith(item.href)
                      ? 'text-brand-500'
                      : 'text-surface-600 hover:text-surface-900'
                  }`}
                >
                  {item.label}
                  {item.disabled && (
                    <span className="text-[9px] font-bold tracking-widest bg-surface-200/60 text-surface-500 px-1.5 py-0.5 rounded uppercase">
                      Yakında
                    </span>
                  )}
                </Link>
              ))}
              {profile.role === 'admin' && (
                <Link href="/admin" className="text-sm font-medium text-amber-500 hover:text-amber-600 transition-colors">
                  Yönetim Paneli
                </Link>
              )}
            </div>
          )}

          {!loading && (
            <div className="flex items-center gap-4">
              {profile ? (
                <div className="flex items-center gap-4">
                  <Link href="/profil" className="flex items-center gap-2 group">
                    <div className="w-8 h-8 rounded-full bg-brand-500/10 flex items-center justify-center border border-brand-500/20 group-hover:border-brand-500/50 transition-colors">
                      <span className="text-xs font-bold text-brand-500">
                        {getInitials(profile.full_name)}
                      </span>
                    </div>
                  </Link>
                  {isAuthBypassEnabled && (
                    <select
                      value={profile.role}
                      onChange={(event) => setTestRole(event.target.value as TestRole)}
                      className="rounded-lg border border-surface-200 bg-surface-50 px-2 py-1.5 text-xs font-medium text-surface-700"
                    >
                      <option value="student">Öğrenci</option>
                      <option value="alumni">Mezun</option>
                      <option value="admin">Admin</option>
                    </select>
                  )}
                  <button 
                    onClick={handleSignOut} 
                    disabled={signingOut} 
                    className="flex items-center gap-1.5 text-sm font-medium text-surface-500 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
                  >
                    {signingOut ? (
                      <>
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Çıkılıyor...</span>
                      </>
                    ) : (
                      <>
                        <span>Çıkış Yap</span>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <>
                  <Link href="/giris" className="text-sm font-medium text-surface-600 hover:text-surface-900 transition-colors">
                    Giriş Yap
                  </Link>
                  <Link href="/kayit" className="btn-primary text-sm shadow-sm px-4">
                    Kayıt Ol
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 -mr-2 rounded-lg text-surface-500 hover:bg-surface-100"
        >
          {mobileMenuOpen ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-16 left-0 right-0 bg-surface-0 shadow-lg p-4 space-y-4">
          {profile && (
            <div className="flex flex-col space-y-3 pb-4 border-b border-surface-100">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.disabled ? '#' : item.href}
                  onClick={(e) => {
                    if (item.disabled) {
                      e.preventDefault();
                      alert('Bu özellik çok yakında aktif edilecektir! Şu an için sadece mentor ve öğrenci kayıtlarını alıyoruz.');
                    } else {
                      setMobileMenuOpen(false);
                    }
                  }}
                  className={`flex items-center justify-between text-sm font-medium py-1 ${
                    item.disabled ? 'text-surface-400 cursor-not-allowed' :
                    pathname.startsWith(item.href) ? 'text-brand-500' : 'text-surface-600'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.disabled && (
                    <span className="text-[9px] font-bold tracking-widest bg-surface-200/60 text-surface-500 px-1.5 py-0.5 rounded uppercase">
                      Yakında
                    </span>
                  )}
                </Link>
              ))}
              <Link href="/profil" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium text-surface-600">
                Profil
              </Link>
              {profile.role === 'admin' && (
                <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium text-amber-500">
                  Yönetim Paneli
                </Link>
              )}
            </div>
          )}
          <div className="flex flex-col space-y-3 pt-2">
            {profile ? (
              <>
              {isAuthBypassEnabled && (
                <select
                  value={profile.role}
                  onChange={(event) => setTestRole(event.target.value as TestRole)}
                  className="rounded-lg border border-surface-200 bg-surface-50 px-2 py-2 text-sm font-medium text-surface-700"
                >
                  <option value="student">Öğrenci</option>
                  <option value="alumni">Mezun</option>
                  <option value="admin">Admin</option>
                </select>
              )}
              <button 
                onClick={() => { handleSignOut(); setMobileMenuOpen(false); }} 
                disabled={signingOut} 
                className="flex items-center gap-2 text-sm font-medium text-left text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors disabled:opacity-50"
              >
                {signingOut ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Çıkılıyor...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span>Çıkış Yap</span>
                  </>
                )}
              </button>
              </>
            ) : (
              <>
                <Link href="/giris" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium text-surface-600">
                  Giriş Yap
                </Link>
                <Link href="/kayit" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium text-brand-500">
                  Kayıt Ol
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
