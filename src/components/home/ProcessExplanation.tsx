'use client';

import { useState } from 'react';
import { Student, GraduationCap, Target, UsersThree, ChatTeardropText, ArrowRight, Briefcase, Handshake } from '@phosphor-icons/react';

export function ProcessExplanation() {
  const [activeTab, setActiveTab] = useState<'student' | 'alumni'>('student');

  return (
    <div className="bg-white border border-surface-200 shadow-xl shadow-surface-900/5 rounded-3xl overflow-hidden flex flex-col relative z-10 w-full min-h-[440px]">

      {/* Tabs Header */}
      <div className="flex border-b border-surface-100 bg-surface-50/50 p-2 gap-2 relative">
        <button
          onClick={() => setActiveTab('student')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 relative z-10 ${activeTab === 'student'
              ? 'bg-white text-brand-700 shadow-sm border border-surface-200/60'
              : 'text-surface-500 hover:text-surface-700 hover:bg-surface-100/50'
            }`}
        >
          <Student weight={activeTab === 'student' ? 'fill' : 'regular'} className="w-5 h-5" />
          AFL Öğrencisiyim
        </button>
        <button
          onClick={() => setActiveTab('alumni')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 relative z-10 ${activeTab === 'alumni'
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
                <h4 className="text-base font-bold text-surface-900 mb-1">1. Hedeflerini Belirle</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Sınıfını, hayalindeki üniversiteleri ve bölümleri profiline ekle. Mentörlükten beklentilerini (ör. sınav stresi, çalışma düzeni) seç.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center border border-purple-100 mt-1">
                <UsersThree weight="duotone" className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">2. Doğru Mezunu Bul</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Yapay zeka altyapımız, hedeflerine ve beklentilerine en uygun AFL mezunlarını karşına çıkarsın. Tek tıkla eşleşme isteği gönder.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center border border-brand-100 mt-1">
                <ChatTeardropText weight="duotone" className="w-6 h-6 text-brand-600" />
              </div>
              <div>
                <h4 className="text-base font-bold text-surface-900 mb-1">3. Sorularını Sor & İlham Al</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Mezunlarla 14 günlük odaklı sohbet oturumlarında buluş. Birinci elden deneyim dinle, hatalardan ders çıkar ve net bir vizyon kazan.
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
                <h4 className="text-base font-bold text-surface-900 mb-1">1. Tecrübeni Yeni Nesle Aktar</h4>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Okuduğun bölümü ve çalıştığın sektörü profiline ekle. Senin geçtiğin yollardan geçen AFL'li gençlere rehberlik et, vizyonlarını aç.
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
                  Öğrenme hiç bitmez. 1. sınıf öğrencisiysen 4. sınıflardan; yeni mezunsan sektördeki kıdemli AFL mezunlarından (Senior/Yönetici) kariyer tavsiyeleri al.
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
                  Farklı sektörlere yayılmış, aynı okulun kültürünü almış binlerce AFL mezunuyla bağlantıda kal. Staj, iş imkanları ve projeler için ağı kullan.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
