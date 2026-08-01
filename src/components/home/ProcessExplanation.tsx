'use client';

import { useState, useTransition } from 'react';
import { Student, GraduationCap, Target, UsersThree, ChatTeardropText, Briefcase, Handshake } from '@phosphor-icons/react';

export function ProcessExplanation() {
  const [activeTab, setActiveTab] = useState<'student' | 'alumni'>('student');
  const [, startTransition] = useTransition();

  return (
    <div className="relative z-10 flex h-full min-h-[440px] w-full flex-col overflow-hidden rounded-3xl border border-surface-200 bg-white shadow-xl shadow-surface-900/5">
      <div className="grid grid-cols-2 gap-2 border-b border-surface-100 bg-surface-50/50 p-2">
        <button
          onClick={() => startTransition(() => setActiveTab('student'))}
          className={`relative z-10 flex min-h-16 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-4 text-center text-sm font-semibold transition-all duration-300 ${
            activeTab === 'student'
              ? 'border border-surface-200/80 bg-white text-brand-700 shadow-sm shadow-surface-900/5'
              : 'border border-transparent text-surface-500 hover:bg-surface-100/60 hover:text-surface-700'
          }`}
        >
          <Student weight={activeTab === 'student' ? 'fill' : 'regular'} className="h-5 w-5 flex-shrink-0" />
          <span className="leading-none">AFL Öğrencisiyim</span>
        </button>
        <button
          onClick={() => startTransition(() => setActiveTab('alumni'))}
          className={`relative z-10 flex min-h-16 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-4 text-center text-sm font-semibold transition-all duration-300 ${
            activeTab === 'alumni'
              ? 'border border-surface-200/80 bg-white text-brand-700 shadow-sm shadow-surface-900/5'
              : 'border border-transparent text-surface-500 hover:bg-surface-100/60 hover:text-surface-700'
          }`}
        >
          <GraduationCap weight={activeTab === 'alumni' ? 'fill' : 'regular'} className="h-5 w-5 flex-shrink-0" />
          <span className="leading-none">AFL Mezunuyum</span>
        </button>
      </div>

      <div className="relative flex-1 p-6 flex flex-col justify-between h-full">
        {activeTab === 'student' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 flex-1 flex flex-col justify-center space-y-8 duration-500">
            <div className="flex items-start gap-4">
              <div className="mt-1 flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50">
                <Target weight="duotone" className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h4 className="mb-1 text-base font-bold text-surface-900">1. Hedefini Belirle</h4>
                <p className="text-sm leading-relaxed text-surface-600">
                  Profilini oluştur. Özellikle <strong className="font-semibold text-surface-900">tercih dönemindeysen</strong> ilgilendiğin üniversite ve bölümleri mutlaka ekle.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="mt-1 flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border border-purple-100 bg-purple-50">
                <UsersThree weight="duotone" className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h4 className="mb-1 text-base font-bold text-surface-900">2. Doğru Mezunla Eşleş</h4>
                <p className="text-sm leading-relaxed text-surface-600">
                  Sistemin seni, hedeflerine en uygun AFL mezunlarıyla eşleştirmesine izin ver. Tek tıkla mentorluk isteği gönder.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="mt-1 flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50">
                <ChatTeardropText weight="duotone" className="h-6 w-6 text-brand-600" />
              </div>
              <div>
                <h4 className="mb-1 text-base font-bold text-surface-900">3. Tercihlerini Şansa Bırakma</h4>
                <p className="text-sm leading-relaxed text-surface-600">
                  Şu anki <strong className="rounded bg-brand-50 px-1 font-semibold text-brand-700">tercih döneminde</strong> aklındaki tüm soruları doğrudan o üniversitede okuyan mezunlarımıza sor, geleceğine net bir yön ver.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alumni' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 flex-1 flex flex-col justify-center space-y-8 duration-500">
            <div className="flex items-start gap-4">
              <div className="mt-1 flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50">
                <GraduationCap weight="duotone" className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <h4 className="mb-1 text-base font-bold text-surface-900">1. Tecrübeni Aktar</h4>
                <p className="text-sm leading-relaxed text-surface-600">
                  Eğitim ve iş bilgilerini ekle. Özellikle <strong className="font-semibold text-surface-900">tercih dönemindeki</strong> AFL&apos;li gençlerin doğru karar vermesine yardımcı ol.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="mt-1 flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50">
                <Briefcase weight="duotone" className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <h4 className="mb-1 text-base font-bold text-surface-900">2. Sadece Mentor Olma, <span className="text-brand-700">Mentee Ol!</span></h4>
                <p className="text-sm leading-relaxed text-surface-600">
                  Üniversitedeysen üst sınıflardan, yeni mezunsan sektördeki tecrübeli (Senior) AFL mezunlarından kariyer tavsiyeleri al.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="mt-1 flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50">
                <Handshake weight="duotone" className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h4 className="mb-1 text-base font-bold text-surface-900">3. Güçlü Bir Network Kur</h4>
                <p className="text-sm leading-relaxed text-surface-600">
                  Farklı sektörlerdeki AFL mezunlarıyla bağlantıda kal. Staj, iş imkanları ve yeni projeler için okulunun gücünü kullan.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
