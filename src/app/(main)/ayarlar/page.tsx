'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle,
  EnvelopeSimple,
  LockKey,
  SignOut,
  SpinnerGap,
  UserCircle,
  WarningCircle,
} from '@phosphor-icons/react';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';
import { ROLE_LABELS } from '@/lib/utils';
import { sanitizeProfile } from '@/lib/turkish-text';

type Notice = {
  type: 'success' | 'error';
  message: string;
} | null;

const ROLE_TEXT: Record<string, string> = {
  student: 'Öğrenci',
  alumni: 'Mezun',
  admin: 'Yönetici',
};

function SettingPanel({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-surface-200 bg-white p-5 shadow-[0_16px_42px_-36px_rgba(17,17,17,0.38)] sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold tracking-tight text-surface-900">{title}</h2>
          <p className="mt-1 max-w-[62ch] text-sm leading-6 text-surface-500">{description}</p>
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-surface-100 py-3 last:border-0 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-sm font-medium text-surface-500">{label}</dt>
      <dd className="min-w-0 text-sm font-semibold text-surface-900">{value}</dd>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [resetLoading, setResetLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    async function loadSettings() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace('/giris');
        return;
      }

      setEmail(user.email || '');

      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) {
        setProfile(sanitizeProfile(data as Profile));
      }

      setLoading(false);
    }

    void loadSettings();
  }, [router, supabase]);

  async function handlePasswordReset() {
    if (!email) return;

    setNotice(null);
    setResetLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/sifre-yenile`,
    });

    if (error) {
      setNotice({ type: 'error', message: error.message });
    } else {
      setNotice({
        type: 'success',
        message: 'Şifre yenileme bağlantısı e-posta adresine gönderildi.',
      });
    }

    setResetLoading(false);
  }

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div className="space-y-3">
          <div className="skeleton h-8 w-48 rounded-lg" />
          <div className="skeleton h-5 w-80 max-w-full rounded-lg" />
        </div>
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="skeleton h-48 rounded-2xl" />
          <div className="space-y-4">
            <div className="skeleton h-52 rounded-2xl" />
            <div className="skeleton h-48 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const roleLabel = ROLE_TEXT[profile.role] || ROLE_LABELS[profile.role] || profile.role;

  return (
    <div className="mx-auto max-w-5xl pb-12 fade-in">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">Ayarlar</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-surface-900">Hesap Ayarları</h1>
          <p className="mt-2 max-w-[62ch] text-sm leading-6 text-surface-500">
            Hesap erişimi, güvenlik işlemleri ve profil bağlantılarını buradan yönet.
          </p>
        </div>
        <Link href="/profil" className="btn-secondary h-11 px-4">
          <UserCircle className="h-4 w-4" weight="duotone" />
          Profili düzenle
        </Link>
      </div>

      <div className="mx-auto w-full max-w-3xl space-y-5">
        <SettingPanel
            title="Hesap bilgileri"
            description="Giriş yaptığın temel hesap bilgileri. E-posta değişikliği için şimdilik Supabase doğrulama akışını kırmamak adına sadece görüntülenir."
            icon={<EnvelopeSimple className="h-5 w-5" weight="duotone" />}
          >
            <dl id="hesap" className="scroll-mt-24 rounded-xl border border-surface-100 bg-surface-50 px-4">
              <InfoRow label="E-posta" value={<span className="break-all">{email}</span>} />
              <InfoRow label="Nickname" value={profile.nickname ? `@${profile.nickname}` : 'Belirtilmemiş'} />
              <InfoRow label="Hesap türü" value={roleLabel} />
              <InfoRow
                label="Profil durumu"
                value={profile.is_profile_complete ? 'Tamamlandı' : 'Eksik bilgiler var'}
              />
            </dl>
        </SettingPanel>

        <SettingPanel
            title="Güvenlik"
            description="Şifreni yenilemek için doğrulama bağlantısı kayıtlı e-posta adresine gönderilir."
            icon={<LockKey className="h-5 w-5" weight="duotone" />}
          >
            <div id="guvenlik" className="scroll-mt-24 space-y-4">
              {notice && (
                <div
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                    notice.type === 'success'
                      ? 'border-brand-100 bg-brand-50 text-brand-800'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {notice.type === 'success' ? (
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" weight="fill" />
                  ) : (
                    <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" weight="fill" />
                  )}
                  <span>{notice.message}</span>
                </div>
              )}

              <div className="flex flex-col gap-3 rounded-xl border border-surface-100 bg-surface-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-surface-900">Şifre yenileme</p>
                  <p className="mt-1 text-sm text-surface-500">Bağlantı {email} adresine gider.</p>
                </div>
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={resetLoading}
                  className="btn-primary h-11 px-4"
                >
                  {resetLoading ? (
                    <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" />
                  ) : (
                    <LockKey className="h-4 w-4" weight="bold" />
                  )}
                  Bağlantı gönder
                </button>
              </div>
            </div>
        </SettingPanel>

        <SettingPanel
            title="Profil bağlantıları"
            description="Mentorluk eşleşmelerinde görünen bilgileri profil sayfasından düzenleyebilirsin."
            icon={<UserCircle className="h-5 w-5" weight="duotone" />}
          >
            <div id="profil" className="scroll-mt-24 grid gap-3 sm:grid-cols-2">
              <Link
                href="/profil"
                className="group rounded-xl border border-surface-100 bg-surface-50 p-4 transition-colors hover:border-brand-100 hover:bg-brand-50/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-surface-900">Profil bilgileri</p>
                    <p className="mt-1 text-sm text-surface-500">Okul, hedef ve mentorluk bilgilerini düzenle.</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5" weight="bold" />
                </div>
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="group rounded-xl border border-red-100 bg-red-50 p-4 text-left transition-colors hover:bg-red-100/70 disabled:opacity-60"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-red-700">Çıkış yap</p>
                    <p className="mt-1 text-sm text-red-600/80">Bu cihazdaki oturumu kapat.</p>
                  </div>
                  {signingOut ? (
                    <SpinnerGap className="h-4 w-4 shrink-0 animate-spin text-red-700" weight="bold" />
                  ) : (
                    <SignOut className="h-4 w-4 shrink-0 text-red-700 transition-transform group-hover:translate-x-0.5" weight="bold" />
                  )}
                </div>
              </button>
            </div>
        </SettingPanel>
      </div>
    </div>
  );
}
