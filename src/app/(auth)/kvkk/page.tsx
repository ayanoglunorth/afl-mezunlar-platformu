import Link from 'next/link';

export const metadata = {
  title: 'KVKK Aydınlatma Metni | AFL Mezunlar Platformu',
  description: 'AFL Mezunlar Platformu Kişisel Verilerin Korunması Kanunu (KVKK) aydınlatma metni.',
};

export default function KvkkPage() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-3xl space-y-8 fade-in bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-surface-200">
        <div className="text-center border-b border-surface-200 pb-8">
          <Link href="/kayit" className="inline-flex items-center gap-2 text-surface-500 hover:text-brand-500 transition-colors mb-6">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Kayıt sayfasına dön
          </Link>
          <h1 className="text-3xl font-bold text-surface-900">KVKK Aydınlatma Metni</h1>
          <p className="text-surface-500 mt-2">Son güncelleme tarihi: {new Date().toLocaleDateString('tr-TR')}</p>
        </div>

        <div className="prose prose-surface prose-brand max-w-none">
          <h3>1. Veri Sorumlusu</h3>
          <p>
            Ankara Fen Lisesi (AFL) Mezunlar Platformu ("Platform"), 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, 
            kişisel verilerinizin işlenmesinde veri sorumlusu sıfatını taşımaktadır.
          </p>

          <h3>2. İşlenen Kişisel Verileriniz</h3>
          <p>Platforma kayıt olurken ve kullanım sırasında aşağıdaki verileriniz işlenmektedir:</p>
          <ul>
            <li><strong>Kimlik Bilgileri:</strong> Ad, soyad, öğrenci numarası.</li>
            <li><strong>İletişim Bilgileri:</strong> E-posta adresi.</li>
            <li><strong>Eğitim ve Meslek Bilgileri:</strong> Mezuniyet yılı, okunan bölüm, üniversite, çalışılan kurum ve ünvan bilgileri.</li>
            <li><strong>Kullanım Verileri:</strong> Platform içindeki etkileşimleriniz, arama ve filtreleme tercihleriniz.</li>
          </ul>

          <h3>3. Kişisel Verilerin İşlenme Amacı</h3>
          <p>Kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:</p>
          <ul>
            <li>Öğrenci ve mezun doğrulama süreçlerinin yürütülmesi.</li>
            <li>Mentorluk ve bilgi paylaşımı süreçlerinin kolaylaştırılması.</li>
            <li>Mezun ağının yönetilmesi ve iletişimin sağlanması.</li>
            <li>Kullanıcı deneyiminin iyileştirilmesi ve teknik sorunların çözümlenmesi.</li>
          </ul>

          <h3>4. Kişisel Verilerin Aktarımı</h3>
          <p>
            Kişisel verileriniz, yalnızca yasal zorunluluklar çerçevesinde yetkili kamu kurumlarıyla ve platform altyapısını sağlayan 
            teknoloji iş ortaklarımızla (sunucu barındırma, veri tabanı hizmetleri) paylaşılabilir. Bunlar dışında üçüncü şahıslarla ticari amaçla paylaşılmaz.
          </p>

          <h3>5. Kişisel Verilerin Toplanma Yöntemi ve Hukuki Sebebi</h3>
          <p>
            Kişisel verileriniz, platforma üyelik başvurusu yaparken elektronik ortamda otomatik olarak toplanır. 
            Bu veriler, KVKK'nın 5. maddesinde belirtilen "ilgili kişinin temel hak ve özgürlüklerine zarar vermemek kaydıyla, 
            veri sorumlusunun meşru menfaatleri için veri işlenmesinin zorunlu olması" ve "bir sözleşmenin kurulması veya ifasıyla 
            doğrudan doğruya ilgili olması" hukuki sebeplerine dayanılarak işlenmektedir.
          </p>

          <h3>6. İlgili Kişinin Hakları</h3>
          <p>
            KVKK'nın 11. maddesi uyarınca; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, 
            işlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı 
            üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini isteme haklarına sahipsiniz.
          </p>
        </div>
      </div>
    </div>
  );
}
