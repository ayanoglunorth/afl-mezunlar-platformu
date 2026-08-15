// HTML email templates for mentorship notifications.
// Visual language matches the registration confirmation email:
// Inter font, #1c6033 brand green, 520px card, consistent spacing.

const LOGO_URL = 'https://aflmezunlar.org/afl-logo.svg';

function escapeHtml(text: string): string {
  return text.replace(/[<>&"']/g, (ch) => {
    const map: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' };
    return map[ch] || ch;
  });
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + '…';
}

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #f4f4f5;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      padding: 40px 20px;
    }
    .container {
      max-width: 520px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 16px;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
      border: 1px solid #e4e4e7;
      overflow: hidden;
    }
    .header {
      padding: 40px 40px 20px 40px;
      text-align: center;
    }
    .header img {
      height: 48px;
      width: auto;
    }
    .content {
      padding: 0 40px 40px 40px;
      text-align: center;
    }
    h1 {
      font-size: 22px;
      font-weight: 700;
      color: #18181b;
      margin: 0 0 16px 0;
      letter-spacing: -0.02em;
    }
    p {
      font-size: 15px;
      line-height: 1.6;
      color: #52525b;
      margin: 0 0 16px 0;
    }
    .button-container {
      margin: 32px 0;
    }
    .button {
      display: inline-block;
      background-color: #1c6033;
      color: #ffffff !important;
      font-weight: 600;
      text-decoration: none;
      padding: 14px 32px;
      border-radius: 8px;
      font-size: 15px;
      box-shadow: 0 2px 4px rgba(28, 96, 51, 0.2);
    }
    .quote-box {
      background-color: #f4f4f5;
      border: 1px solid #e4e4e7;
      border-radius: 12px;
      padding: 20px;
      margin: 24px 0;
      text-align: left;
    }
    .quote-box .label {
      font-size: 12px;
      font-weight: 600;
      color: #a1a1aa;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0 0 8px 0;
    }
    .quote-box .text {
      font-size: 14px;
      line-height: 1.6;
      color: #3f3f46;
      margin: 0;
      white-space: pre-wrap;
    }
    .divider {
      height: 1px;
      background-color: #e4e4e7;
      margin: 32px 0;
    }
    .footer {
      text-align: center;
      font-size: 13px;
      color: #a1a1aa;
      line-height: 1.5;
    }
    .footer a {
      color: #1c6033;
      text-decoration: none;
    }
    .footer p {
      font-size: 13px;
      color: #a1a1aa;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <table class="container" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td class="header">
          <img src="${LOGO_URL}" alt="AFL Mezunlar Platformu">
        </td>
      </tr>
      <tr>
        <td class="content">
          ${body}
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;
}

/**
 * Mail sent to the mentor when a student sends a matching request.
 */
export function mentorshipRequestReceivedHtml(
  mentorName: string,
  studentName: string,
  requestMessage: string,
  dashboardUrl: string,
): string {
  const body = `
          <h1>Yeni Mentorluk İsteği</h1>
          <p>Merhaba <strong>${escapeHtml(mentorName)}</strong>,</p>
          <p><strong>${escapeHtml(studentName)}</strong> sana bir tercih mentorluğu isteği gönderdi. İstek mesajını aşağıda görebilirsin.</p>

          <div class="quote-box">
            <p class="label">İstek mesajı</p>
            <p class="text">${escapeHtml(truncate(requestMessage, 500))}</p>
          </div>

          <div class="button-container">
            <a href="${escapeHtml(dashboardUrl)}" class="button">İstekleri Görüntüle</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>İsteği platforma giriş yaparak kabul edebilir ya da reddedebilirsin.<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('Yeni Mentorluk İsteği', body);
}

/**
 * Mail sent to the student when the mentor accepts the matching request.
 */
export function mentorshipRequestAcceptedHtml(
  studentName: string,
  mentorName: string,
  chatUrl: string,
): string {
  const body = `
          <h1>İsteğin Kabul Edildi!</h1>
          <p>Merhaba <strong>${escapeHtml(studentName)}</strong>,</p>
          <p><strong>${escapeHtml(mentorName)}</strong> mentorluk isteğini kabul etti. Artık sohbet penceresinden doğrudan iletişime geçebilirsin.</p>

          <div class="button-container">
            <a href="${escapeHtml(chatUrl)}" class="button">Sohbete Git</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>Tercih döneminde mentorunla iletişimde kal. İyi tercihler!<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('Mentorluk İsteğin Kabul Edildi', body);
}

/**
 * Mail sent when the first message is sent in a mentorship conversation.
 */
export function mentorshipFirstMessageHtml(
  recipientName: string,
  senderName: string,
  messagePreview: string,
  chatUrl: string,
): string {
  const body = `
          <h1>Yeni Mesajın Var</h1>
          <p>Merhaba <strong>${escapeHtml(recipientName)}</strong>,</p>
          <p><strong>${escapeHtml(senderName)}</strong> mentorluk sohbetinde sana bir mesaj gönderdi.</p>

          <div class="quote-box">
            <p class="label">Mesaj</p>
            <p class="text">${escapeHtml(truncate(messagePreview, 300))}</p>
          </div>

          <div class="button-container">
            <a href="${escapeHtml(chatUrl)}" class="button">Mesajı Yanıtla</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>Bu mesaj AFL Mezunlar Platformu üzerinden gönderildi.<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('Mentorluk Sohbetinde Yeni Mesaj', body);
}

/**
 * Reminder mail when messages remain unread for 5 minutes.
 */
export function mentorshipUnreadReminderHtml(
  recipientName: string,
  unreadCount: number,
  messagePreview: string,
  chatUrl: string,
): string {
  const countText = unreadCount > 1 ? `${unreadCount} okunmamış mesajın` : 'Okunmamış bir mesajın';

  const body = `
          <h1>Okunmamış Mesajın Var</h1>
          <p>Merhaba <strong>${escapeHtml(recipientName)}</strong>,</p>
          <p>${countText} var. En son mesajın bir önizlemesini aşağıda görebilirsin.</p>

          <div class="quote-box">
            <p class="label">Son mesaj</p>
            <p class="text">${escapeHtml(truncate(messagePreview, 300))}</p>
          </div>

          <div class="button-container">
            <a href="${escapeHtml(chatUrl)}" class="button">Sohbete Git</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>Bu hatırlatma okunmamış mesajların olduğu için gönderildi.<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('Okunmamış Mesajların Var', body);
}

export function forumMentionHtml(
  recipientName: string,
  actorName: string,
  threadTitle: string,
  forumUrl: string,
): string {
  const body = `
          <h1>Toplulukta etiketlendin</h1>
          <p>Merhaba <strong>${escapeHtml(recipientName)}</strong>,</p>
          <p><strong>${escapeHtml(actorName)}</strong> seni bir topluluk konusunda etiketledi.</p>
          <div class="quote-box">
            <p class="label">Konu</p>
            <p class="text">${escapeHtml(truncate(threadTitle, 300))}</p>
          </div>
          <div class="button-container">
            <a href="${escapeHtml(forumUrl)}" class="button">Konuyu görüntüle</a>
          </div>
          <div class="divider"></div>
          <div class="footer"><p>Bu bildirim AFL Mezun Platformu üzerinden gönderildi.<br>&copy; 2026 AFL Mezun Platformu.</p></div>`;
  return layout('Toplulukta etiketlendin', body);
}

/**
 * Mail sent to students to encourage them to send mentorship requests
 */
export function studentEncouragementHtml(
  studentName: string,
  platformUrl: string,
): string {
  const body = `
          <div style="background-color: #f0fdf4; border: 2px dashed #bbf7d0; border-radius: 16px; padding: 24px; margin-bottom: 32px;">
            <h1 style="color: #166534; font-size: 22px; margin: 0 0 8px 0; font-weight: 800; letter-spacing: -0.02em;">🌟 YKS Tercihleri İçin Harekete Geç!</h1>
            <p style="color: #15803d; font-size: 15px; margin: 0; line-height: 1.5; font-weight: 500;">Bölümleri ve üniversiteleri, bizzat orada okuyan AFL mezunlarından dinlemek için en doğru zaman.</p>
          </div>

          <p style="font-size: 16px; color: #3f3f46; text-align: left;">Merhaba <strong>${escapeHtml(studentName)}</strong>,</p>
          <p style="font-size: 16px; color: #3f3f46; text-align: left; line-height: 1.6;">Zorlu bir YKS maratonunu geride bıraktın, geçmiş olsun! Şimdi önünde belki de en kritik aşama var: <strong>Tercih Dönemi</strong>.</p>
          <p style="font-size: 16px; color: #3f3f46; text-align: left; line-height: 1.6;">Yazmayı düşündüğün o üniversite ortamı gerçekten hayallerindeki gibi mi? Bölümün zorlukları veya fırsatları neler? Tercih listene eklemeyi düşündüğün o yerler hakkında en şeffaf, en samimi cevaplar şu an o yollardan geçmiş olan mezunlarımızda saklı.</p>

          <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0;">
            <tr>
              <td width="36" valign="top" style="font-size: 22px; padding-bottom: 20px;">🎓</td>
              <td valign="top" style="padding-bottom: 20px; text-align: left;">
                <strong style="color: #18181b; display: block; font-size: 16px; margin-bottom: 4px;">Öğrencisinden Dinle</strong>
                <span style="color: #52525b; font-size: 14px; line-height: 1.5;">Katalog bilgileriyle yetinme; kampüsün atmosferini hedeflediğin bölümde okuyanlardan öğren.</span>
              </td>
            </tr>
            <tr>
              <td width="36" valign="top" style="font-size: 22px; padding-bottom: 20px;">💡</td>
              <td valign="top" style="padding-bottom: 20px; text-align: left;">
                <strong style="color: #18181b; display: block; font-size: 16px; margin-bottom: 4px;">Soru İşaretlerini Sil</strong>
                <span style="color: #52525b; font-size: 14px; line-height: 1.5;">"Acaba bu bölüm bana göre mi?" diyorsan, seninle aynı sıralardan geçmiş AFL'lilerle sohbet et.</span>
              </td>
            </tr>
            <tr>
              <td width="36" valign="top" style="font-size: 22px;">🚀</td>
              <td valign="top" style="text-align: left;">
                <strong style="color: #18181b; display: block; font-size: 16px; margin-bottom: 4px;">Emin Adımlarla Tercih Yap</strong>
                <span style="color: #52525b; font-size: 14px; line-height: 1.5;">Aklındaki tüm senaryoları mezunlarımızla değerlendir, listeni oluştururken sürprizlere yer bırakma.</span>
              </td>
            </tr>
          </table>

          <p style="font-size: 16px; font-weight: 600; color: #18181b; margin-top: 32px; line-height: 1.5;">Tercih süresi daralıyor! Platforma gir, aklındaki üniversite veya bölümde okuyan mezunumuzu bul ve hemen eşleşme isteği yolla.</p>
          <p style="font-size: 15px; color: #3f3f46; text-align: left; line-height: 1.6; margin-top: 12px; padding: 16px; background-color: #f4f4f5; border-radius: 12px; border-left: 4px solid #1c6033;"><em>"Acaba rahatsız eder miyim?"</em> diye hiç çekinme; biz de tam olarak senin geçtiğin o sıralardan geçtik ve aklındaki o karmaşayı çok iyi biliyoruz. Bütün mezunlarımız sana seve seve yardımcı olmaya hazır! 😊</p>

          <div class="button-container">
            <a href="${escapeHtml(platformUrl)}" class="button" style="padding: 16px 32px; font-size: 16px; border-radius: 12px; display: inline-block;">👉 Mezunları İncele ve Soru Sor</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>AFL Mezunlar Platformu her zaman yanında.<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('Harekete Geç: Mentorunu Bul!', body);
}

/**
 * 2026 mezunlarına özel 5 gün kala hatırlatma maili
 */
export function yksCountdownHtml(name: string, platformUrl: string): string {
  const body = `
          <h2 style="margin: 0 0 24px; font-size: 24px; font-weight: 700; color: #18181b; letter-spacing: -0.02em;">⏳ Son 5 Gün!</h2>
          
          <p style="font-size: 16px; color: #3f3f46; margin-bottom: 24px; line-height: 1.6;">Selam <strong>${escapeHtml(name)}</strong>,</p>
          
          <p style="font-size: 16px; color: #3f3f46; margin-bottom: 24px; line-height: 1.6;">Tercih maratonunun son düzlüğüne girdik :) Aklında hâlâ <em>"Acaba o kampüs nasıl?", "Bu bölüm gerçekten bana göre mi?"</em> gibi sorular varsa veya listeni bitirmeden önce ufak bir teyit almak istiyorsan, şimdi tam zamanı.</p>

          <p style="font-size: 16px; color: #3f3f46; margin-bottom: 24px; line-height: 1.6;">Geleceğini şekillendirecek bu adımı atarken, cevapları Google'da arama. Şu an aklındaki o okulda okuyan AFL mezunlarına sor!</p>

          <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 16px; padding: 24px; margin: 32px 0 16px; text-align: center;">
            <h3 style="margin: 0 0 12px; font-size: 20px; font-weight: 800; color: #166534; letter-spacing: -0.01em;">💬 "Mesaj Atsam Rahatsız Eder miyim?" Deme!</h3>
            <p style="margin: 0; font-size: 16px; color: #15803d; line-height: 1.6; font-weight: 500;">
              Biz de tam senin olduğun yerdeydik. Buradaki herkes sırf <strong>sana yardım edebilmek için</strong> bekliyor. Hiç çekinmeden ilk mesajını at!
            </p>
          </div>

          <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 16px; padding: 20px; margin: 0 0 32px; text-align: center;">
            <h3 style="margin: 0 0 8px; font-size: 18px; font-weight: 700; color: #6b21a8; letter-spacing: -0.01em;">👻 Ghostlanma Yok!</h3>
            <p style="margin: 0; font-size: 15px; color: #7e22ce; line-height: 1.5; font-weight: 500;">
              Eşleşme isteği yolladığın an mezunumuza anında e-posta bildirimi gidiyor. "Acaba mesajım görülmez mi?" diye endişe etmene gerek yok!
            </p>
          </div>

          <div class="button-container" style="text-align: center;">
            <a href="${escapeHtml(platformUrl)}" class="button" style="padding: 16px 32px; font-size: 16px; border-radius: 12px; display: inline-block;">👉 Mezunlara Soru Sor</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>Sürecin çok güzel geçmesi dileğiyle!<br>
            AFL Mezunlar Platformu Ekibi<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('Tercihlerin Bitmesine Son 5 Gün Kaldı!', body);
}

export function communityAnnouncementHtml(fullName: string, platformUrl: string) {
  const body = `
          <h2 style="margin-top: 0; color: #18181b; font-size: 24px; font-weight: 800; letter-spacing: -0.02em;">Merhaba ${escapeHtml(fullName)},</h2>
          
          <p style="font-size: 16px; color: #3f3f46; line-height: 1.6;">
            AFL Mezunlar Platformu'nda nihayet beklenen özelliği hayata geçirdik: <strong>Topluluk Sekmesi açıldı!</strong> 🎉
          </p>

          <p style="font-size: 16px; color: #3f3f46; line-height: 1.6;">
            Bugüne kadar sadece birebir eşleşme üzerinden mesajlaşabiliyordunuz. Artık 204 kişilik tüm AFL ağıyla aynı anda konuşabileceğin, fikir alışverişinde bulunabileceğin ortak bir alanımız var.
          </p>

          <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 16px; padding: 24px; margin: 32px 0 16px; text-align: left;">
            <h3 style="margin: 0 0 12px; font-size: 18px; font-weight: 700; color: #1d4ed8; letter-spacing: -0.01em;">Neler Konuşuyoruz?</h3>
            <ul style="margin: 0; font-size: 15px; color: #1e3a8a; line-height: 1.6; font-weight: 500; padding-left: 20px;">
              <li style="margin-bottom: 8px;">🎓 Üniversite tercihleri ve bölüm tavsiyeleri</li>
              <li style="margin-bottom: 8px;">🌍 Yurtdışında eğitim ve yaşam deneyimleri</li>
              <li style="margin-bottom: 8px;">💼 Kariyer fırsatları ve staj ilanları</li>
              <li>💬 AFL'ye dair güncel duyurular ve genel sohbetler</li>
            </ul>
          </div>

          <div style="background-color: #fdf4ff; border: 1px solid #f5d0fe; border-radius: 16px; padding: 20px; margin: 0 0 32px; text-align: left;">
            <h3 style="margin: 0 0 8px; font-size: 18px; font-weight: 700; color: #a21caf; letter-spacing: -0.01em;">🕵️‍♂️ İster Açıkça, İster Anonim Sor!</h3>
            <p style="margin: 0; font-size: 15px; color: #86198f; line-height: 1.5; font-weight: 500;">
              Çekinmene hiç gerek yok. İstediğin konuyu veya soruyu <strong>Anonim Kimlik</strong> özelliğini kullanarak gizlice de açabilirsin. Sadece sana yardımcı olmaya odaklanıyoruz.
            </p>
          </div>

          <p style="font-size: 16px; color: #3f3f46; margin-bottom: 24px; line-height: 1.6; text-align: center; font-weight: 600;">
            Hadi sen de ilk konunu aç veya devam eden tartışmalara katıl!
          </p>

          <div class="button-container" style="text-align: center;">
            <a href="${escapeHtml(platformUrl)}topluluk" class="button" style="padding: 16px 32px; font-size: 16px; border-radius: 12px; display: inline-block;">👉 Topluluğa Katıl</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>Sohbette görüşmek üzere!<br>
            AFL Mezunlar Platformu Ekibi<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('AFL Mezunlar Topluluğu Açıldı! 🎉', body);
}

export function pendingMentorshipReminderHtml(
  mentorName: string,
  studentName: string,
  requestMessage: string,
  platformUrl: string
) {
  const body = `
          <h2 style="margin-top: 0; color: #18181b; font-size: 24px; font-weight: 800; letter-spacing: -0.02em;">Merhaba ${escapeHtml(mentorName)},</h2>
          
          <p style="font-size: 16px; color: #3f3f46; line-height: 1.6;">
            AFL Mezunlar Platformu üzerinden sana ulaşmak isteyen ve tercih sürecinde desteğine ihtiyaç duyan bir öğrencimiz var! 
            <strong>${escapeHtml(studentName)}</strong> sana bir eşleşme isteği gönderdi ancak henüz bir yanıt vermediğini fark ettik.
          </p>

          <div class="quote-box" style="background-color: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 12px; padding: 20px; margin: 24px 0; text-align: left;">
            <p class="label" style="font-size: 12px; font-weight: 600; color: #71717a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 8px 0;">Öğrencimizin Mesajı</p>
            <p class="text" style="font-size: 14px; line-height: 1.6; color: #3f3f46; margin: 0; white-space: pre-wrap;">"${escapeHtml(requestMessage)}"</p>
          </div>

          <p style="font-size: 16px; color: #3f3f46; line-height: 1.6; margin-bottom: 24px;">
            <strong>Tercih döneminin bitmesine sadece 4 gün kaldı!</strong> Zaman daralıyor ve 18 yaşındaki bir öğrencinin hayatını şekillendireceği bu stresli ve belirsiz süreçte, senin tecrübenden duyacağı tek bir cesaretlendirici kelimeye bile şu an tahmin edemeyeceğin kadar çok ihtiyacı var. Lütfen onu bu kritik günlerde cevapsız bırakma.
          </p>

          <p style="font-size: 15px; color: #71717a; line-height: 1.6; margin-bottom: 24px;">
            Eğer gerçekten müsait değilsen bile, isteği "Reddet" diyerek iptal etmen çok önemli; böylece öğrencimiz umutla beklemek yerine hızla başka mezunlarımıza yönelebilir.
          </p>

          <div class="button-container" style="text-align: center;">
            <a href="${escapeHtml(platformUrl)}" class="button" style="padding: 16px 32px; font-size: 16px; border-radius: 12px; display: inline-block;">👉 İsteği Görüntüle ve Yanıtla</a>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>Desteğin için teşekkürler!<br>
            AFL Mezunlar Platformu Ekibi<br>
            &copy; 2026 AFL Mezunlar Platformu.</p>
          </div>`;

  return layout('Bekleyen Bir Eşleşme İsteğin Var!', body);
}

/**
 * Football tournament announcement email for all users.
 * Inclusive for both players, individual players seeking teams, and spectators/visitors.
 */
export function footballTournamentAnnouncementHtml(
  fullName: string,
  eventUrl: string = 'https://aflmezunlar.org/etkinlik',
  communityUrl: string = 'https://aflmezunlar.org/topluluk'
): string {
  const body = `
          <!-- Hero Banner -->
          <div style="background: linear-gradient(135deg, #1c6033 0%, #0f3d1e 100%); border-radius: 14px; padding: 26px 20px; color: #ffffff; text-align: center; margin-bottom: 24px; box-shadow: 0 4px 14px rgba(28, 96, 51, 0.25);">
            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.15); border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 20px; padding: 4px 14px; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 10px;">
              ⚽ AFL ETKİNLİK DUYURUSU
            </div>
            <h1 style="color: #ffffff; font-size: 23px; font-weight: 800; margin: 0 0 8px 0; letter-spacing: -0.02em; line-height: 1.3;">
              AFL Mezunlar Futbol Turnuvası Başlıyor!
            </h1>
            <p style="color: #d1fae5; font-size: 15px; margin: 0; line-height: 1.5; font-weight: 500;">
              İster sahada ter dök, ister tribünde dostlarla buluş!
            </p>
          </div>

          <!-- Personalized Greeting -->
          <p style="font-size: 16px; color: #18181b; text-align: left; margin-bottom: 16px; line-height: 1.6;">
            Merhaba <strong>${escapeHtml(fullName)}</strong>,
          </p>

          <p style="font-size: 15px; color: #3f3f46; text-align: left; line-height: 1.6; margin-bottom: 24px;">
            AFL Mezunlar Topluluğu olarak bağlarımızı güçlendirmek, okulumuzun havasını yeniden solumak ve keyifli bir akşam geçirmek için halısahada buluşuyoruz. Bu etkinlik <strong>oynayan, izleyen ve destekleyen tüm AFL'liler için!</strong>
          </p>

          <!-- 3 Participation Options -->
          <div style="text-align: left; margin-bottom: 24px;">
            <p style="font-size: 13px; font-weight: 700; color: #71717a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 12px 0;">
              Sen Nasıl Katılmak İstersin?
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: separate; border-spacing: 0 10px;">
              <!-- Option 1: Team -->
              <tr>
                <td style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px 16px;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td width="36" valign="top" style="font-size: 22px; line-height: 1; padding-top: 2px;">⚽</td>
                      <td valign="top" style="text-align: left; padding-left: 8px;">
                        <strong style="color: #166534; font-size: 15px; display: block; margin-bottom: 2px;">Takımınla Sahaya Çık</strong>
                        <span style="color: #15803d; font-size: 13px; line-height: 1.5; display: block;">5 kişilik AFL mezun/öğrenci kadronu kur, esnek gün-saat seçenekleriyle turnuvaya katıl.</span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Option 2: Find a Team -->
              <tr>
                <td style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 14px 16px;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td width="36" valign="top" style="font-size: 22px; line-height: 1; padding-top: 2px;">👥</td>
                      <td valign="top" style="text-align: left; padding-left: 8px;">
                        <strong style="color: #1d4ed8; font-size: 15px; display: block; margin-bottom: 2px;">Takım Arkadaşı / Takım Bul</strong>
                        <span style="color: #1e40af; font-size: 13px; line-height: 1.5; display: block;">Takımın henüz tam değilse veya bireysel katılmak istiyorsan Topluluk'ta kolayca takım bulabilirsin.</span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Option 3: Spectator / Cheer -->
              <tr>
                <td style="background-color: #fefce8; border: 1px solid #fef08a; border-radius: 12px; padding: 14px 16px;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td width="36" valign="top" style="font-size: 22px; line-height: 1; padding-top: 2px;">📣</td>
                      <td valign="top" style="text-align: left; padding-left: 8px;">
                        <strong style="color: #854d0e; font-size: 15px; display: block; margin-bottom: 2px;">Tribünde Yerini Al & Sohbet Et</strong>
                        <span style="color: #713f12; font-size: 13px; line-height: 1.5; display: block;">Oynamasan da davetlisin! Okulu ziyaret et, tribünden destek ver, mezunlarla hasret gider.</span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </div>

          <!-- Tournament Details Card -->
          <div style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 12px; padding: 16px 18px; margin-bottom: 28px; text-align: left;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="padding-bottom: 8px; font-size: 14px; color: #3f3f46;">
                  📅 <strong>İlk Maçlar:</strong> 24 – 30 Ağustos Haftası (Akşam Saatleri)
                </td>
              </tr>
              <tr>
                <td style="padding-bottom: 8px; font-size: 14px; color: #3f3f46;">
                  📍 <strong>Konum:</strong> Akhisar Fen Lisesi Halısahası
                </td>
              </tr>
              <tr>
                <td style="font-size: 14px; color: #3f3f46;">
                  🏆 <strong>Ödül:</strong> Şampiyon takıma yeni dönemin ilk haftasındaki <strong>Mezunlar Buluşması & Köfte Günü</strong>'nde kupa ve ödül takdimi!
                </td>
              </tr>
            </table>
          </div>

          <!-- Main CTA Button -->
          <div class="button-container" style="margin: 28px 0 16px 0; text-align: center;">
            <a href="${escapeHtml(eventUrl)}" class="button" style="padding: 16px 36px; font-size: 16px; border-radius: 10px; font-weight: 700; display: inline-block;">
              👉 Turnuva Detayları ve Başvuru
            </a>
          </div>

          <!-- Secondary Link -->
          <p style="font-size: 13px; color: #71717a; text-align: center; margin: 0 0 24px 0;">
            Takım arkadaşı aramak veya turnuvayı tartışmak için 
            <a href="${escapeHtml(communityUrl)}" style="color: #1c6033; font-weight: 600; text-decoration: underline;">
              Topluluk sekmesini ziyaret et →
            </a>
          </p>

          <div class="divider"></div>

          <!-- Footer -->
          <div class="footer">
            <p style="font-size: 13px; color: #71717a; line-height: 1.5; margin: 0;">
              Sahada ve tribünde görüşmek üzere!<br>
              <strong>AFL Mezunlar Platformu Ekibi</strong><br>
              &copy; 2026 AFL Mezunlar Platformu.
            </p>
          </div>`;

  return layout('AFL Mezunlar Futbol Turnuvası Başlıyor! ⚽', body);
}
