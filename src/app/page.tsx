import Link from 'next/link';
import Image from 'next/image';
import { UsersThree, ChatCircleText, Quotes, CaretRight, Sparkle } from '@phosphor-icons/react/dist/ssr';

export default function HomePage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-surface-0 relative selection:bg-brand-200 selection:text-brand-900">

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-surface-0/90 backdrop-blur-md border-b border-surface-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <Image
              src="/afl-logo.svg"
              alt="Akhisar Fen Lisesi Logo"
              width={841}
              height={493}
              className="h-10 md:h-12 w-auto transition-transform group-hover:scale-95"
            />
            <span className="text-lg font-semibold tracking-tight text-surface-900">
              <span className="md:hidden">AFL Mezun Platformu</span>
              <span className="hidden md:inline">Akhisar Fen Lisesi Mezun Platformu</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/giris" className="text-sm font-medium text-surface-600 hover:text-surface-900 transition-colors hidden sm:inline">
              Giriş Yap
            </Link>
            <Link href="/kayit" className="btn-primary text-sm shadow-sm px-4 sm:px-5">
              Kayıt Ol
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex items-center pt-32 pb-24">
        <div className="max-w-7xl mx-auto px-6 w-full">
          <div className="grid lg:grid-cols-12 gap-16 lg:gap-12 items-center">

            {/* Left Content */}
            <div className="lg:col-span-5 space-y-8 relative z-10 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-surface-200 px-3 py-1.5 shadow-sm bg-surface-50 text-brand-700">
                <Sparkle weight="fill" className="text-brand-500 w-3.5 h-3.5" />
                <span className="text-xs font-semibold tracking-widest uppercase">AFL Mentorshıp</span>
              </div>

              <h1 className="text-5xl sm:text-[3.5rem] md:text-[4.5rem] lg:text-[5rem] font-serif font-medium tracking-tight text-surface-900 leading-[1.05]">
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

            {/* Right — Flat Editorial Bento Grid */}
            <div className="lg:col-span-7 grid grid-cols-2 gap-4 lg:gap-6 relative z-10 lg:pl-12">

              {/* Large Feature Block */}
              <div className="card-hover col-span-2 md:col-span-1 row-span-2 flex flex-col justify-between min-h-[320px] bg-surface-50 border border-surface-200 shadow-sm">
                <div className="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center border border-brand-100">
                  <UsersThree weight="duotone" className="w-6 h-6 text-brand-600" />
                </div>
                <div className="space-y-3 mt-8">
                  <h3 className="text-xl font-serif font-semibold text-surface-900">Akıllı Eşleşme</h3>
                  <p className="text-sm text-surface-600 leading-relaxed">
                    İlgi alanlarına ve hedeflediğin bölüme en uygun mezunları yapay zeka destekli algoritma ile keşfet. Tek tıkla bağlantı kur.
                  </p>
                </div>
              </div>

              {/* Top Right Mini Block */}
              <div className="card-hover col-span-2 md:col-span-1 flex flex-col justify-center bg-surface-50 border border-surface-200 shadow-sm">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-10 h-10 rounded-full bg-[#EBE5F5] flex items-center justify-center border border-[#DCD3EE]">
                    <ChatCircleText weight="duotone" className="w-5 h-5 text-[#4B33A8]" />
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-surface-900">Süreli Sohbet</h3>
                </div>
                <p className="text-sm text-surface-600 leading-relaxed">
                  14 günlük odaklı sohbet oturumlarıyla verimli mentorluk al.
                </p>
              </div>

              {/* Bottom Right Mini Block */}
              <div className="card-hover col-span-2 md:col-span-1 flex flex-col justify-center bg-surface-50 border border-surface-200 shadow-sm">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-10 h-10 rounded-full bg-gold-100 flex items-center justify-center border border-gold-400/30">
                    <Quotes weight="duotone" className="w-5 h-5 text-[#956400]" />
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-surface-900">Forum</h3>
                </div>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Üniversite, Erasmus ve kulüp deneyimlerini toplulukla paylaş.
                </p>
              </div>

            </div>
          </div>
        </div>
      </main>

      {/* Stats Strip - Clean Editorial Data */}
      <div className="border-t border-surface-200 bg-surface-0 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-4 text-center md:text-left divide-x-0 md:divide-x divide-surface-200">
            <div className="md:px-6">
              <div className="text-4xl font-serif font-semibold text-surface-900">482</div>
              <div className="text-xs font-semibold text-surface-500 mt-2 uppercase tracking-widest">Kayıtlı Mezun</div>
            </div>
            <div className="md:px-6">
              <div className="text-4xl font-serif font-semibold text-surface-900">1,204</div>
              <div className="text-xs font-semibold text-surface-500 mt-2 uppercase tracking-widest">Aktif Bağlantı</div>
            </div>
            <div className="md:px-6">
              <div className="text-4xl font-serif font-semibold text-brand-700">14<span className="text-2xl text-brand-700/60 font-sans">G</span></div>
              <div className="text-xs font-semibold text-surface-500 mt-2 uppercase tracking-widest">Sohbet Süresi</div>
            </div>
            <div className="md:px-6">
              <div className="text-4xl font-serif font-semibold text-surface-900">3</div>
              <div className="text-xs font-semibold text-surface-500 mt-2 uppercase tracking-widest">Ana Kategori</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
