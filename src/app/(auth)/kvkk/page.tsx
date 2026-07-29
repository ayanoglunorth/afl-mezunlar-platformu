/* eslint-disable react/no-unescaped-entities */
import Link from 'next/link';

export const metadata = {
  title: 'KVKK Aydınlatma Metni | AFL Mezunlar Platformu',
  description: 'Macide-Ramiz Taşkınlar Fen Lisesi (AFL) Mezunlar Platformu Kişisel Verilerin Korunması Kanunu (KVKK) aydınlatma metni.',
};

export default function KvkkPage() {
  return (
    <div className="min-h-[100dvh] bg-surface-50 py-12 md:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="space-y-6">
          <Link 
            href="/kayit" 
            className="inline-flex items-center gap-2 text-sm font-medium text-surface-500 hover:text-brand-600 transition-colors bg-white/50 px-4 py-2 rounded-full border border-surface-200 backdrop-blur-sm w-fit shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Kayıt Sayfasına Dön
          </Link>
          
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-surface-900">
              KVKK Aydınlatma Metni
            </h1>
            <p className="mt-4 text-lg text-surface-500">
              Son güncelleme tarihi: {new Date().toLocaleDateString('tr-TR')}
            </p>
          </div>
        </div>

        {/* Content Container */}
        <div className="bg-white rounded-3xl shadow-xl shadow-brand-900/5 border border-surface-200 overflow-hidden">
          <div className="p-8 md:p-12 space-y-12">
            
            <div className="bg-brand-50 border border-brand-100 rounded-2xl p-6 text-brand-800 text-sm md:text-base leading-relaxed shadow-sm">
              <p>
                <strong>Macide-Ramiz Taşkınlar Fen Lisesi (AFL) Mezunlar Platformu</strong> olarak, kişisel verilerinizin güvenliği hususuna azami hassasiyet göstermekteyiz. Bu bilinçle, platformumuzu kullanan kişilere ait her türlü kişisel verinin 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK")'na uygun olarak işlenerek muhafaza edilmesine büyük önem veriyoruz.
              </p>
            </div>

            {/* Section 1 */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-surface-900 flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-surface-100 text-surface-700 text-sm font-bold shrink-0">1</span>
                Veri Sorumlusu
              </h2>
              <div className="prose prose-surface max-w-none text-surface-600 space-y-4 leading-relaxed">
                <p>
                  KVKK uyarınca, Macide-Ramiz Taşkınlar Fen Lisesi Mezunlar Platformu ("Platform"), kişisel verilerinizi aşağıda açıklanan amaçlar kapsamında ve mevzuatta öngörülen sınırlar çerçevesinde "Veri Sorumlusu" sıfatıyla işlemektedir.
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-surface-900 flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-surface-100 text-surface-700 text-sm font-bold shrink-0">2</span>
                İşlenen Kişisel Verileriniz
              </h2>
              <div className="prose prose-surface max-w-none text-surface-600 space-y-4 leading-relaxed">
                <p>Platforma kayıt olurken ve kullanımınız sırasında aşağıdaki veri kategorilerindeki kişisel verileriniz işlenmektedir:</p>
                <div className="grid sm:grid-cols-2 gap-4 mt-6">
                  <div className="bg-surface-50 p-5 rounded-2xl border border-surface-100">
                    <h3 className="font-semibold text-surface-900 mb-3 flex items-center gap-2">
                      <svg className="w-5 h-5 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      Kimlik & İletişim
                    </h3>
                    <ul className="text-sm space-y-2 list-disc pl-5 text-surface-600">
                      <li>Ad ve Soyad</li>
                      <li>E-posta adresi</li>
                      <li>SMS ile doğrulanmış telefon numarası (yalnızca yetkili yöneticiler tarafından erişilebilir)</li>
                    </ul>
                  </div>
                  <div className="bg-surface-50 p-5 rounded-2xl border border-surface-100">
                    <h3 className="font-semibold text-surface-900 mb-3 flex items-center gap-2">
                      <svg className="w-5 h-5 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      Eğitim & Kariyer
                    </h3>
                    <ul className="text-sm space-y-2 list-disc pl-5 text-surface-600">
                      <li>Mezuniyet yılı</li>
                      <li>Üniversite ve bölüm bilgileri</li>
                      <li>Çalışılan kurum ve unvan</li>
                    </ul>
                  </div>
                  <div className="bg-surface-50 p-5 rounded-2xl border border-surface-100 sm:col-span-2">
                    <h3 className="font-semibold text-surface-900 mb-3 flex items-center gap-2">
                      <svg className="w-5 h-5 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      Sistem & İşlem Güvenliği
                    </h3>
                    <ul className="text-sm space-y-2 list-disc pl-5 text-surface-600">
                      <li>Platform içi etkileşimleriniz (sadece güvenlik amaçlı ve gerektiğinde loglanarak)</li>
                      <li>IP adresi, cihaz bilgileri ve bağlantı log kayıtları (yasal zorunluluklar gereği 5651 sayılı kanun kapsamında)</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-surface-900 flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-surface-100 text-surface-700 text-sm font-bold shrink-0">3</span>
                Kişisel Verilerin İşlenme Amacı
              </h2>
              <div className="prose prose-surface max-w-none text-surface-600 space-y-4 leading-relaxed">
                <ul className="list-disc pl-5 space-y-2">
                  <li><strong>Kayıt ve Doğrulama:</strong> Platforma sadece gerçek Macide-Ramiz Taşkınlar Fen Lisesi mensuplarının katılmasını sağlamak amacıyla kimlik ve eğitim bilgilerinin doğrulanması.</li>
                  <li><strong>Hesap Güvenliği ve Suistimal İncelemesi:</strong> SMS doğrulamasıyla sahte veya başkası adına açılan hesapların önlenmesi; gerekli hâllerde yalnızca yetkili yöneticilerce olay incelemesi yapılması.</li>
                  <li><strong>Hizmetlerin Yürütülmesi:</strong> Mezun ağı iletişimi, mentorluk eşleştirmeleri ve kariyer fırsatlarının paylaşılabilmesi için gerekli altyapının sağlanması.</li>
                  <li><strong>İletişim:</strong> Platform ile ilgili güncellemeler, duyurular ve bilgilendirmelerin yapılabilmesi.</li>
                  <li><strong>Güvenlik ve Yasal Yükümlülükler:</strong> Bilişim sistemleri güvenliğinin sağlanması, yetkili kamu kurum ve kuruluşlarına mevzuattan kaynaklı bilgi verilmesi ve muhtemel hukuki uyuşmazlıklarda delil olarak kullanılması.</li>
                </ul>
              </div>
            </section>

            {/* Section 4 */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-surface-900 flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-surface-100 text-surface-700 text-sm font-bold shrink-0">4</span>
                Kişisel Verilerin Aktarımı ve Paylaşımı
              </h2>
              <div className="prose prose-surface max-w-none text-surface-600 space-y-4 leading-relaxed">
                <p>
                  Kişisel verileriniz, <strong>kesinlikle ticari amaçlarla veya pazarlama faaliyetleri için üçüncü şahıslara satılmaz, kiralanmaz veya devredilmez</strong>.
                </p>
                <p>
                  Verileriniz yalnızca:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Yasal zorunluluklar çerçevesinde yetkili kamu kurumlarıyla,</li>
                  <li>Olası hukuki uyuşmazlıklarda hukuki danışmanlarımız ve mahkemelerle,</li>
                  <li>Platformun kesintisiz ve güvenli çalışabilmesi için teknik altyapı hizmeti aldığımız güvenilir teknoloji iş ortaklarıyla (sunucu, veri tabanı, bulut hizmet sağlayıcıları) gizlilik sözleşmeleri çerçevesinde</li>
                  <li>Telefon doğrulama SMS'inin gönderilebilmesi için, yalnızca bu işlemle sınırlı olarak SMS doğrulama hizmet sağlayıcısıyla</li>
                </ul>
                <p>paylaşılabilir. Verileriniz yurtiçi sunucularda muhafaza edilmektedir.</p>
              </div>
            </section>

            {/* Section 5 */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-surface-900 flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-surface-100 text-surface-700 text-sm font-bold shrink-0">5</span>
                Kişisel Verilerin Toplanma Yöntemi ve Hukuki Sebebi
              </h2>
              <div className="prose prose-surface max-w-none text-surface-600 space-y-4 leading-relaxed">
                <p>
                  Kişisel verileriniz, platforma üyelik işlemleri sırasında elektronik ortamda form doldurmanız, platformu kullanımınız ve sistem logları vasıtasıyla tamamen veya kısmen otomatik yollarla toplanmaktadır.
                </p>
                <p>
                  Bu veriler, KVKK'nın 5. maddesinde belirtilen:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>"Bir sözleşmenin kurulması veya ifasıyla doğrudan doğruya ilgili olması kaydıyla, sözleşmenin taraflarına ait kişisel verilerin işlenmesinin gerekli olması," (Üyelik Sözleşmesi)</li>
                  <li>"Veri sorumlusunun hukuki yükümlülüğünü yerine getirebilmesi için zorunlu olması," (Log kayıtları vb.)</li>
                  <li>"İlgili kişinin temel hak ve özgürlüklerine zarar vermemek kaydıyla, veri sorumlusunun meşru menfaatleri için veri işlenmesinin zorunlu olması" (Platformun geliştirilmesi ve güvenliği)</li>
                </ul>
                <p>hukuki sebeplerine dayanılarak işlenmektedir.</p>
              </div>
            </section>

            {/* Section 6 */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-surface-900 flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-surface-100 text-surface-700 text-sm font-bold shrink-0">6</span>
                İlgili Kişinin Hakları
              </h2>
              <div className="prose prose-surface max-w-none text-surface-600 space-y-4 leading-relaxed">
                <p>
                  KVKK'nın 11. maddesi uyarınca veri sahipleri olarak;
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme,</li>
                  <li>İşlenmişse buna ilişkin bilgi talep etme,</li>
                  <li>İşlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
                  <li>Yurt içinde veya yurt dışında kişisel verilerin aktarıldığı üçüncü kişileri bilme,</li>
                  <li>Eksik veya yanlış işlenmiş olması hâlinde bunların düzeltilmesini isteme,</li>
                  <li>İşlenmesini gerektiren sebeplerin ortadan kalkması hâlinde silinmesini veya yok edilmesini isteme</li>
                </ul>
                <p>haklarına sahipsiniz. Haklarınıza ilişkin taleplerinizi Platform yönetimine e-posta yoluyla iletebilirsiniz.</p>
              </div>
            </section>

          </div>
          
          <div className="bg-surface-50 p-8 border-t border-surface-200 flex flex-col items-center justify-center gap-4">
            <div className="bg-white p-3 rounded-full shadow-sm border border-surface-200">
              <svg className="w-8 h-8 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <p className="text-surface-600 text-sm text-center max-w-lg font-medium leading-relaxed">
              Kişisel verileriniz güncel veri güvenliği standartlarında, şifrelenerek ve güvenli sunucularda saklanmaktadır. Platform, verilerinizi korumak için gerekli tüm idari ve teknik tedbirleri almaktadır.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
