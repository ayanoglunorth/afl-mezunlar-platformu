import Link from 'next/link';

export const metadata = {
  title: 'Kullanıcı Sözleşmesi | AFL Mezunlar Platformu',
  description: 'AFL Mezunlar Platformu kullanıcı sözleşmesi ve kullanım koşulları.',
};

export default function UserAgreementPage() {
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
          <h1 className="text-3xl font-bold text-surface-900">Kullanıcı Sözleşmesi</h1>
          <p className="text-surface-500 mt-2">Son güncelleme tarihi: {new Date().toLocaleDateString('tr-TR')}</p>
        </div>

        <div className="prose prose-surface prose-brand max-w-none">
          <h3>1. Taraflar ve Konu</h3>
          <p>
            Bu Kullanıcı Sözleşmesi ("Sözleşme"), Ankara Fen Lisesi (AFL) Mezunlar Platformu'na ("Platform") 
            kayıt olan tüm kullanıcılar ("Kullanıcı") arasında geçerlidir. Platformun amacı, AFL mezunları 
            ile mevcut öğrencileri arasında iletişim kurmak ve mentorluk süreçlerini yönetmektir.
          </p>

          <h3>2. Kayıt ve Kullanıcı Yükümlülükleri</h3>
          <ul>
            <li>Kullanıcılar kayıt olurken gerçek, doğru ve güncel bilgilerini vermekle yükümlüdür.</li>
            <li>Platforma yalnızca Ankara Fen Lisesi öğrencileri ve mezunları kayıt olabilir.</li>
            <li>Kullanıcılar, Platform üzerinde gerçekleştirdikleri tüm işlemlerden bizzat sorumludur.</li>
            <li>Hesap bilgileri ve şifre güvenliği kullanıcının kendi sorumluluğundadır.</li>
          </ul>

          <h3>3. Gizlilik ve Veri Kullanımı</h3>
          <p>
            Platform, kullanıcıların sağladığı kişisel verileri (ad-soyad, e-posta, eğitim bilgileri, vb.) 
            yalnızca platformun işleyişi, mentorluk eşleştirmeleri ve mezun ağı iletişimi amacıyla kullanır. 
            Kişisel verileriniz 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında işlenmekte ve korunmaktadır.
          </p>

          <h3>4. Mentorluk ve İletişim Kuralları</h3>
          <ul>
            <li>Platform üzerinden yapılan iletişimlerde saygı, dürüstlük ve profesyonellik esastır.</li>
            <li>Rahatsız edici, aşağılayıcı veya hukuka aykırı herhangi bir içerik paylaşımı kesinlikle yasaktır.</li>
            <li>AFL Mezunlar Platformu, kullanıcılar arasındaki iletişimin içeriğinden sorumlu tutulamaz.</li>
          </ul>

          <h3>5. Hesap Kapatma ve İptal</h3>
          <p>
            Platform yönetimi, bu sözleşmeye veya genel ahlak kurallarına uymayan kullanıcıların hesaplarını 
            önceden haber vermeksizin askıya alma veya kalıcı olarak silme hakkını saklı tutar. 
            Kullanıcılar da diledikleri zaman hesaplarının silinmesini talep edebilirler.
          </p>

          <h3>6. Sözleşme Değişiklikleri</h3>
          <p>
            Platform yönetimi, gerekli gördüğü durumlarda bu sözleşme üzerinde değişiklik yapma hakkını saklı tutar. 
            Değişiklikler platform üzerinden duyurulduğu andan itibaren geçerli sayılır.
          </p>
        </div>
      </div>
    </div>
  );
}
