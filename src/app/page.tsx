import Link from 'next/link';
import { Newsreader } from 'next/font/google';
import { CaretRight, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { Navbar } from "@/components/layout/Navbar";
import { YksTimeline } from "@/components/home/YksTimeline";
import { ProcessExplanation } from '@/components/home/ProcessExplanation';

const heroSerif = Newsreader({
  subsets: ['latin', 'latin-ext'],
  style: ['normal', 'italic'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

export default function HomePage() {
  return (
    <div className="flex flex-col relative selection:bg-brand-200 selection:text-brand-900 bg-surface-0 min-h-[100dvh]">
      <Navbar />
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

            {/* Right — Process Explanation Tabs */}
            <div className="lg:col-span-7 relative z-10 lg:pl-12">
              <ProcessExplanation />
            </div>
          </div>
        </div>
      </main>

      {/* YKS Timeline Section */}
      <div className="bg-surface-0 border-t border-surface-200">
        <YksTimeline />
      </div>
    </div>
  );
}
