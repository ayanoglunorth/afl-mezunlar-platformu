<div align="center">
  <img src="public/afl-logo.svg" alt="AFL Mezunlar Platformu Logo" width="120" />

  # AFL Mezunlar Platformu
  
  **Akhisar Fen Lisesi mezunlarını ve öğrencilerini bir araya getiren resmi dijital platform.**

  [![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat&logo=next.js)](https://nextjs.org/)
  [![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=flat&logo=supabase)](https://supabase.com/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
  [![Cloudflare Pages](https://img.shields.io/badge/Deployed_on-Cloudflare-F38020?style=flat&logo=cloudflare)](https://pages.cloudflare.com/)

</div>

---

## 🌟 Proje Hakkında

AFL Mezunlar Platformu, Akhisar Fen Lisesi ekosistemindeki iletişimi güçlendirmek, mezunlar arası ağı canlandırmak ve özellikle öğrencilere yönelik YKS mentorluk süreçlerini dijitalleştirmek amacıyla geliştirilmiş modern bir web uygulamasıdır.

### Temel Özellikler
- 🎓 **Mezun Doğrulama Sistemi:** Sadece gerçek mezunların erişebildiği güvenli ağ.
- 🤝 **YKS Mentorluk Programı:** Üniversite öğrencisi veya mezunlarla lise öğrencilerini eşleştiren, anlık mesajlaşma destekli mentorluk modülü.
- 💬 **Gerçek Zamanlı Sohbet & Forum:** Mezunların anlık iletişim kurabileceği ve sektörel deneyimlerini paylaşabileceği sosyal alanlar.
- 🔔 **Akıllı Bildirim Sistemi:** AWS SES altyapısı ve Cloudflare Cron görevleri ile çalışan gecikmesiz e-posta bildirimleri.

## 💻 Teknolojiler

Platform, en modern web standartları ve güçlü bir teknoloji yığını ile inşa edilmiştir:

- **Frontend:** Next.js (App Router), React, Tailwind CSS
- **Backend/Veritabanı:** Supabase (PostgreSQL, Edge Functions, Row Level Security)
- **Deployment:** Cloudflare Pages (OpenNext adaptörü ile)
- **Bildirimler:** AWS SES (Simple Email Service)

## 🚀 Kurulum & Geliştirme

Projeyi kendi bilgisayarınızda çalıştırmak için aşağıdaki adımları izleyebilirsiniz.

### 1. Gereksinimler
- Node.js (v20+)
- npm veya pnpm
- Supabase hesabı ve projesi (veritabanı için)

### 2. Kurulum Adımları

Depoyu klonlayın ve bağımlılıkları yükleyin:
```bash
git clone https://github.com/kuzeysinay/afl-mezunlar-platformu.git
cd afl-mezunlar-platformu
npm install
```

Çevre değişkenlerini ayarlayın:
```bash
cp .env.example .env.local
```
`.env.local` dosyasının içindeki Supabase URL ve Key değerlerini kendi projenize göre doldurun.

Geliştirme sunucusunu başlatın:
```bash
npm run dev
```

Uygulama artık `http://localhost:3000` adresinde çalışıyor olacaktır.

## 📝 Katkıda Bulunma

Proje şu anda aktif geliştirme aşamasındadır. PR'lar (Pull Request) memnuniyetle kabul edilir. Lütfen büyük değişiklikler yapmadan önce bir Issue açarak konuyu tartışmaya sunun.

---
<div align="center">
  <i>AFL ruhunu dijitalde yaşatmak için ❤️ ile geliştirildi.</i>
</div>
