'use client';

import { useState } from 'react';
import { Student, GraduationCap, Target, UsersThree, ChatTeardropText, Briefcase, Handshake } from '@phosphor-icons/react';

export function ProcessExplanation() {
  const [activeTab, setActiveTab] = useState<'student' | 'alumni'>('student');

  return (
    <div className="bg-white border border-surface-200 shadow-xl shadow-surface-900/5 rounded-3xl overflow-hidden flex flex-col relative z-10 w-full min-h-[440px]">

      {/* Tabs Header */}
      <div className="flex border-b border-surface-100 bg-surface-50/50 p-2 gap-2 relative">
        <button
          onClick={() => setActiveTab('student')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 relative z-10 cursor-pointer ${activeTab === 'student'
              ? 'bg-white text-brand-700 shadow-sm border border-surface-200/60'
              : 'text-surface-500 hover:text-surface-700 hover:bg-surface-100/50'
            }`}
        >
          <Student weight={activeTab === 'student' ? 'fill' : 'regular'} className="w-5 h-5" />
          AFL Öğrencisiyim
        </button>
        <button
          onClick={() => setActiveTab('alumni')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 relative z-10 cursor-pointer ${activeTab === 'alumni'
              ? 'bg-white text-brand-700 shadow-sm border border-surface-200/60'
              : 'text-surface-500 hover:text-surface-700 hover:bg-surface-100/50'
            }`}
        >
          <GraduationCap weight={activeTab === 'alumni' ? 'fill' : 'regular'} className="w-5 h-5" />
          AFL Mezunuyum
        </button>
      </div>

      {/* Content Area */}
      <div className="p-6 relative flex-1">
        {activeTab === 'student' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center border border-blue-100 mt-1">
                <Target weight="duotone" className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">1. Hedefini Belirle</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Profilini oluştur. Özellikle <strong className="text-surface-900 font-semibold">tercih dönemindeysen</strong> ilgilendiğin üniversite ve bölümleri mutlaka ekle.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center border border-purple-100 mt-1">
                <UsersThree weight="duotone" className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">2. Doğru Mezunla Eşleş</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Sistemin seni, hedeflerine en uygun AFL mezunlarıyla eşleştirmesine izin ver. Tek tıkla mentörlük isteği gönder.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center border border-brand-100 mt-1">
                <ChatTeardropText weight="duotone" className="w-6 h-6 text-brand-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">3. Tercihlerini Şansa Bırakma</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Şu anki <strong className="text-brand-700 font-semibold bg-brand-50 px-1 rounded">tercih döneminde</strong> aklındaki tüm soruları doğrudan o üniversitede okuyan mezunlarımıza sor, geleceğine net bir yön ver.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alumni' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center border border-emerald-100 mt-1">
                <GraduationCap weight="duotone" className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">1. Tecrübeni Aktar</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Eğitim ve iş bilgilerini ekle. Özellikle <strong className="text-surface-900 font-semibold">tercih dönemindeki</strong> AFL&apos;li gençlerin doğru karar vermesine yardımcı ol.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-gold-50 flex items-center justify-center border border-gold-200 mt-1">
                <Briefcase weight="duotone" className="w-6 h-6 text-gold-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">2. Sadece Mentör Olma, <span className="text-brand-700">Mentee Ol!</span></h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Üniversitedeysen üst sınıflardan, yeni mezunsan sektördeki tecrübeli (Senior) AFL mezunlarından kariyer tavsiyeleri al.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center border border-blue-100 mt-1">
                <Handshake weight="duotone" className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">3. Güçlü Bir Network Kur</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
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
