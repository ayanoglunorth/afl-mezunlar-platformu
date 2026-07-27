import Link from 'next/link';
import { Newsreader } from 'next/font/google';
import {
  ArrowRight,
  CaretRight,
  ChatCircleText,
  GraduationCap,
  Student,
  Target,
  UserCircleGear,
} from '@phosphor-icons/react/dist/ssr';
import { Navbar } from '@/components/layout/Navbar';
import { YksTimeline } from '@/components/home/YksTimeline';
import { ProcessExplanation } from '@/components/home/ProcessExplanation';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/database';

const heroSerif = Newsreader({
  subsets: ['latin', 'latin-ext'],
  style: ['normal', 'italic'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

type DashboardCard = {
  title: string;
  description: string;
  href: string;
  cta: string;
  icon: React.ReactNode;
  accent: string;
};

function getRoleLabel(role: Profile['role']) {
  if (role === 'student') return 'AFL Öğrencisi';
  if (role === 'alumni') return 'AFL Mezunu';
  if (role === 'teacher') return 'AFL Öğretmeni';
  return 'Yönetici';
}

function getDashboardCards(profile: Profile): DashboardCard[] {
  if (profile.role === 'student') {
    return [
      {
        title: 'Tercih mentorlarını aç',
        description: 'Hedeflerine göre eşleşen mezunları gör, istek gönder ve görüşmeleri başlat.',
        href: '/eslesmeler',
        cta: 'Eşleşmelere git',
        icon: <Target className="h-5 w-5" weight="duotone" />,
        accent: 'bg-blue-50 text-blue-700 border-blue-100',
      },
      {
        title: 'Profilini güçlendir',
        description: 'Hedef üniversite, bölüm ve beklentilerini güncel tut ki öneriler daha isabetli olsun.',
        href: '/profil',
        cta: 'Profili düzenle',
        icon: <UserCircleGear className="h-5 w-5" weight="duotone" />,
        accent: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      },
      {
        title: 'Mesajlarını takip et',
        description: 'Kabul edilen mentorluk isteklerin ve aktif görüşmelerin tek yerde dursun.',
        href: '/mesajlar',
        cta: 'Mesajlara git',
        icon: <ChatCircleText className="h-5 w-5" weight="duotone" />,
        accent: 'bg-amber-50 text-amber-700 border-amber-100',
      },
    ];
  }

  if (profile.role === 'teacher') {
    return [
      {
        title: 'Profilini güncelle',
        description: 'Öğretmen hesabında görünen temel bilgileri güncel tut.',
        href: '/profil',
        cta: 'Profili düzenle',
        icon: <UserCircleGear className="h-5 w-5" weight="duotone" />,
        accent: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      },
      {
        title: 'Ayarlarını kontrol et',
        description: 'E-posta, şifre ve hesap güvenliği ayarlarını yönet.',
        href: '/ayarlar',
        cta: 'Ayarları aç',
        icon: <GraduationCap className="h-5 w-5" weight="duotone" />,
        accent: 'bg-blue-50 text-blue-700 border-blue-100',
      },
      {
        title: 'Platform akışı',
        description: 'Tercih süreci başladığında ilgili öğrenci ve iletişim akışlarını buradan takip edebileceksin.',
        href: '/profil',
        cta: 'Profiline git',
        icon: <ChatCircleText className="h-5 w-5" weight="duotone" />,
        accent: 'bg-amber-50 text-amber-700 border-amber-100',
      },
    ];
  }

  return [
    {
      title: 'Gelen istekleri yönet',
      description: 'Öğrencilerden gelen mentorluk taleplerini incele, kabul et veya beklemeye al.',
      href: '/eslesmeler',
      cta: 'İstekleri aç',
      icon: <GraduationCap className="h-5 w-5" weight="duotone" />,
      accent: 'bg-brand-50 text-brand-700 border-brand-100',
    },
    {
      title: 'Mentor profilini güncelle',
      description: 'Üniversite, bölüm, iş deneyimi ve mentorluk konularını görünür tut.',
      href: '/profil',
      cta: 'Profili güncelle',
      icon: <UserCircleGear className="h-5 w-5" weight="duotone" />,
      accent: 'bg-blue-50 text-blue-700 border-blue-100',
    },
    {
      title: 'Sohbet akışını kontrol et',
      description: 'Kabul ettiğin öğrencilerle aktif konuşmaları hızlıca sürdür.',
      href: '/mesajlar',
      cta: 'Sohbetlere git',
      icon: <ChatCircleText className="h-5 w-5" weight="duotone" />,
      accent: 'bg-amber-50 text-amber-700 border-amber-100',
    },
  ];
}

function LandingHero() {
  return (
    <>
      <main className="flex-1 flex items-center pt-32 pb-24">
        <div className="max-w-7xl mx-auto px-6 w-full">
          <div className="grid lg:grid-cols-12 gap-16 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-8 relative z-10 animate-fade-in-up">
              <h1 className={`${heroSerif.className} text-5xl sm:text-[3.5rem] md:text-[4.5rem] lg:text-[5rem] font-medium tracking-tight text-surface-900 leading-[1.05]`}>
                Okulundan <br />
                <span className="italic text-brand-700">güç al.</span>
              </h1>

              <p className="text-lg text-surface-600 leading-relaxed max-w-[42ch]">
                Akhisar Fen Lisesi mezunlarıyla tanış, üniversite tercihlerin için ilk elden mentorluk al ve kariyerine net bir yön ver.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                <Link href="/kayit" className="btn-primary text-base px-8 py-3.5 w-full sm:w-auto group">
                  Ağa Katıl
                  <CaretRight weight="bold" className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link href="/giris" className="btn-secondary text-base px-8 py-3.5 w-full sm:w-auto">
                  Giriş Yap
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 relative z-10 lg:pl-12">
              <ProcessExplanation />
            </div>
          </div>
        </div>
      </main>

      <div className="bg-surface-0 border-t border-surface-200">
        <YksTimeline />
      </div>
    </>
  );
}

function AuthDashboard({ profile }: { profile: Profile }) {
  const cards = getDashboardCards(profile);
  const quickStats = [
    {
      label: profile.role === 'student' ? 'Hedef üniversite' : profile.role === 'teacher' ? 'Rol' : 'Mentorluk konusu',
      value:
        profile.role === 'student'
          ? String(profile.target_universities?.length || 0)
          : profile.role === 'teacher'
            ? 'Öğretmen'
          : String(profile.mentorship_topics?.length || 0),
    },
    {
      label: profile.role === 'student' ? 'Hedef bölüm' : profile.role === 'teacher' ? 'Durum' : 'Durum',
      value:
        profile.role === 'student'
          ? String(profile.target_departments?.length || 0)
          : profile.role === 'teacher'
            ? 'Aktif'
          : profile.mentorship_availability === 'unavailable'
            ? 'Pasif'
            : 'Aktif',
    },
    {
      label: profile.role === 'student' ? 'Beklenti' : 'Profil',
      value:
        profile.role === 'student'
          ? String(profile.mentorship_expectations?.length || 0)
          : profile.is_profile_complete
            ? 'Hazır'
            : 'Eksik',
    },
  ];

  return (
    <main className="flex-1 pt-28 pb-16">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6">
        <section className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="rounded-[2rem] border border-surface-200 bg-white px-7 py-8 shadow-[0_20px_50px_-40px_rgba(17,17,17,0.35)]">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-700">
                  {profile.role === 'student' ? <Student className="h-6 w-6" weight="duotone" /> : <GraduationCap className="h-6 w-6" weight="duotone" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-surface-500">{getRoleLabel(profile.role)}</p>
                  <h1 className="text-3xl font-bold tracking-tight text-surface-900">{profile.full_name}</h1>
                </div>
              </div>

              <p className="max-w-[56ch] text-base leading-7 text-surface-600">
                {profile.role === 'student'
                  ? 'Bugün platformda en kısa yol: hedeflerini güncelle, doğru mentorla eşleş ve aktif görüşmelerini buradan sürdür.'
                  : profile.role === 'teacher'
                    ? 'Bugün platformda en kısa yol: profilini güncel tut ve platform akışını öğretmen hesabınla takip et.'
                  : 'Bugün platformda en kısa yol: gelen talepleri gözden geçir, mentor profilini netleştir ve öğrencilerle sohbet akışını canlı tut.'}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link href={profile.role === 'student' ? '/eslesmeler' : '/profil'} className="btn-primary px-5 py-3 text-sm">
                  {profile.role === 'student' ? 'Mentor önerilerini aç' : profile.role === 'teacher' ? 'Profilini aç' : 'Mentor profilini aç'}
                </Link>
                <Link href="/mesajlar" className="btn-secondary px-5 py-3 text-sm">
                  Mesajlara git
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-surface-200 bg-white px-6 py-7 shadow-[0_20px_50px_-40px_rgba(17,17,17,0.35)]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-surface-500">Hızlı Durum</h2>
              <span className="rounded-full bg-surface-100 px-2.5 py-1 text-xs font-semibold text-surface-600">
                {profile.is_profile_complete ? 'Profil tamam' : 'Profil eksik'}
              </span>
            </div>
            <div className="mt-5 space-y-3">
              {quickStats.map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-2xl border border-surface-100 bg-surface-50 px-4 py-3">
                  <span className="text-sm text-surface-500">{item.label}</span>
                  <span className="text-base font-bold text-surface-900">{item.value}</span>
                </div>
              ))}
            </div>
            <Link
              href="/ayarlar"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
            >
              Ayarları aç
              <ArrowRight className="h-4 w-4" weight="bold" />
            </Link>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-[1.75rem] border border-surface-200 bg-white p-6 shadow-[0_16px_40px_-36px_rgba(17,17,17,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-surface-300 hover:shadow-[0_24px_48px_-32px_rgba(17,17,17,0.28)]"
            >
              <div className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${card.accent}`}>
                {card.icon}
              </div>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-surface-900">{card.title}</h3>
              <p className="mt-2 text-sm leading-6 text-surface-600">{card.description}</p>
              <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700">
                {card.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" weight="bold" />
              </div>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: Profile | null = null;

  if (user) {
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    profile = data as Profile | null;
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-surface-0 selection:bg-brand-200 selection:text-brand-900">
      <Navbar />
      {profile ? <AuthDashboard profile={profile} /> : <LandingHero />}
    </div>
  );
}
