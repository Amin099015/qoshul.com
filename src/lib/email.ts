// E-poçt servisi — Bölmə 6.3 Azərbaycan dilində rəsmi şablonlar.
// Sandbox mühitində SMTP yoxdur: e-poçtlar email_outbox cədvəlinə yazılır
// və Super Admin panelində görünür. Produksiyada SMTP adapteri bura qoşulur.
import { prisma } from "./prisma";
import { BRAND } from "./constants";

type EmailKind = "APPROVED" | "REJECTED" | "INFO" | "NEW_APPLICATION" | "PAYMENT";

async function send(to: string, subject: string, bodyText: string, kind: EmailKind) {
  await prisma.emailOutbox.create({ data: { toEmail: to, subject, bodyText, kind } });
  // Produksiya qeydi: burada real SMTP/API adapteri (məs. Resend, SES) çağırılacaq.
  console.log(`[Qoshul e-poçt] → ${to} | Mövzu: ${subject}`);
}

/** TƏSDİQ E-POÇTU ŞABLONU (APPROVED) — Bölmə 6.3-dən birbaşa */
export function sendApprovalEmail(opts: { businessName: string; email: string; code: string; loginUrl: string }) {
  const subject = `Təbriklər! ${opts.businessName} Qoshul partnyoru kimi təsdiqləndi`;
  const body = `Salam, ${opts.businessName} komandası!

Qoshul platformasına etdiyiniz müraciət yoxlanıldı və uğurla təsdiqləndi.
Admin panelinizə ilk giriş etmək və şifrənizi təyin etmək üçün aşağıdakı
tək istifadəlik təsdiq kodundan istifadə edin:

Təsdiq kodunuz: ${opts.code}
Giriş linki: ${opts.loginUrl}

Qeyd: Bu kod yalnız ${opts.email} ünvanı üçün keçərlidir və 72 saat ərzində aktivdir.

Hörmətlə,
Qoshul Komandası`;
  return send(opts.email, subject, body, "APPROVED");
}

/** RƏDD / İMTİNA E-POÇTU ŞABLONU (REJECTED) — Bölmə 6.3-dən birbaşa */
export function sendRejectionEmail(opts: { businessName: string; email: string; reason?: string }) {
  const subject = "Qoshul partnyor müraciətiniz barədə yenilik";
  const reasonLine = opts.reason ? `\nSəbəb qeydi: ${opts.reason}\n` : "\n";
  const body = `Salam, ${opts.businessName} komandası!

Qoshul platformasına göstərdiyiniz marağa görə təşəkkür edirik. Hazırda müraciətiniz
daxili seçim və keyfiyyət meyarlarımıza uyğun gəlmədiyi üçün təsdiqlənmədi.${reasonLine}
Əlavə sualınız olarsa və ya məlumatlarınızı yeniləyib yenidən müraciət etmək istəsənz,
bu e-poçta cavab yaza bilərsiniz.

Hörmətlə,
Qoshul Komandası`;
  return send(opts.email, subject, body, "REJECTED");
}

/** Yeni müraciət Qoshul komandasına bildiriş */
export function notifyTeamOfApplication(opts: { appNumber: string; businessName: string; type: string }) {
  const subject = `Yeni partnyor müraciəti: ${opts.businessName} (${opts.appNumber})`;
  const body = `Yeni ${opts.type === "VENUE" ? "məkan" : "tur şirkəti"} müraciəti daxil oldu.

Müraciət nömrəsi: ${opts.appNumber}
Biznes: ${opts.businessName}

Super Admin panelindən yoxlayın: /super-admin`;
  return send("komanda@qoshul.com", subject, body, "NEW_APPLICATION");
}

/** Abunəlik təsdiqi (ödəniş qəbzi e-poçtu) */
export function sendSubscriptionEmail(opts: { email: string; planName: string; amountAzn: number; receiptNo: string; endAt: Date }) {
  const subject = `Qoshul abunəliyi aktivdir: ${opts.planName} paketi`;
  const body = `Salam!

"${opts.planName}" paketi üzrə ödənişiniz qəbul edildi.

Məbləğ: ${opts.amountAzn.toFixed(2)} AZN
Qəbz nömrəsi: ${opts.receiptNo}
Bitmə tarixi: ${opts.endAt.toLocaleDateString("az")}

Hörmətlə,
${BRAND.name} Komandası`;
  return send(opts.email, subject, body, "INFO");
}


/** Manual ödəniş sorğusu — partnyora bank kartı məlumatı göndəriləcəyi barədə */
export function sendPaymentRequestEmail(opts: { email: string; partnerName: string; planName: string; amountAzn: number; receiptNo: string }) {
  const subject = `Qoshul: "${opts.planName}" paketi üçün ödəniş məlumatı`;
  const body = `Salam, ${opts.partnerName} komandası!

"${opts.planName}" paketi üçün ödəniş sorğunuz qeydə alındı.

Məbləğ: ${opts.amountAzn.toFixed(2)} AZN (30 gün)
Sorğu nömrəsi: ${opts.receiptNo}

Qoshul komandası bank kartı məlumatlarını rəsmi e-poçtla göndərəcək.
Köçürməni etdikdən sonra çekinizi bu e-poçta cavab olaraq göndərin və ya
panelinizdəki "Çek göndərdim" formasından istifadə edin.

Ödəniş təsdiqlənənə qədər status "Çek yoxlanılır (Təsdiq gözləyir)" görünür.
Təsdiqdən sonra admin paneliniz 30 gün ərzində tam aktiv olur.

Hörmətlə,
${BRAND.name} Komandası`;
  return send(opts.email, subject, body, "PAYMENT");
}

/** Çek təsdiqi — 30 günlük aktivlik */
export function sendPaymentConfirmedEmail(opts: { email: string; planName: string; amountAzn: number; receiptNo: string; endAt: Date }) {
  return sendSubscriptionEmail(opts);
}

/** Yeniləmə xatırlatması — bitməyə 5 gün qalan və ya bitmə günü */
export function sendRenewalReminderEmail(opts: { email: string; planName: string; amountAzn: number; daysLeft: number; endAt: Date }) {
  const subject = opts.daysLeft <= 0 ? "Qoshul: abunəlik müddəti bitdi" : "Qoshul: abunəliyi yeniləyin";
  const body = `Salam!

"${opts.planName}" paketinizin müddəti${opts.daysLeft <= 0 ? " bitib" : ` bitməyinə ${opts.daysLeft} gün qalıb`}.
Bitmə tarixi: ${opts.endAt.toLocaleDateString("az")}

Kəsintisiz xidmət üçün panelinizdəki "Abunəlik və Ödənişlər" bölməsindən
yeni ödəniş sorğusu göndərin. Ödəniş rəsmi e-poçt üzərindən bank kartı
köçürməsi və çek təsdiqi ilə həyata keçirilir.

Hörmətlə,
${BRAND.name} Komandası`;
  return send(opts.email, subject, body, "PAYMENT");
}

/** Müddət bitdi xatırlatması */
export function sendSubscriptionExpiredEmail(opts: { email: string; planName: string; endAt: Date }) {
  const subject = "Qoshul: 30 günlük abunəlik müddəti bitdi";
  const body = `Salam!

"${opts.planName}" paketinizin 30 günlük müddəti ${opts.endAt.toLocaleDateString("az")} tarixində bitdi.
Panelinizə giriş açıq qalır, lakin yeni ödəniş təsdiqlənənə qədər
bəzi məhdudiyyətlər tətbiq oluna bilər.

Yeniləmək üçün "Abunəlik və Ödənişlər" bölməsindən yeni sorğu göndərin.

Hörmətlə,
${BRAND.name} Komandası`;
  return send(opts.email, subject, body, "PAYMENT");
}

/** Super Admin komandasına: çek göndərildi */
export function sendReceiptSubmittedEmail(opts: { partnerName: string; planName: string; amountAzn: number; note?: string | null }) {
  const subject = `Çek göndərildi: ${opts.partnerName} — ${opts.planName}`;
  const body = `Partnyor çekini göndərib.

Partnyor: ${opts.partnerName}
Paket: ${opts.planName}
Məbləğ: ${opts.amountAzn.toFixed(2)} AZN
Qeyd: ${opts.note || "—"}

Super Admin panelində "Partnyorlar" tabında çekini yoxlayıb
"+30 gün aktivləşdir / Çeki təsdiqlə" düyməsini basın.

Hörmətlə,
${BRAND.name} Komandası`;
  return send("super@qoshul.com", subject, body, "PAYMENT");
}

/** Super Admin komandasına: yeni ödəniş sorğusu */
export function notifyTeamOfPaymentRequest(opts: { partnerName: string; planName: string; amountAzn: number }) {
  const subject = `Yeni ödəniş sorğusu: ${opts.partnerName} — ${opts.planName}`;
  const body = `Partnyor yeni ödəniş sorğusu göndərdi.

Partnyor: ${opts.partnerName}
Paket: ${opts.planName}
Məbləğ: ${opts.amountAzn.toFixed(2)} AZN (30 gün)

Bank kartı məlumatlarını rəsmi e-poçtla göndərin və çeki gözləyin.
Təsdiq üçün Super Admin panelində "Partnyorlar" tabında
"+30 gün aktivləşdir / Çeki təsdiqlə" düyməsini istifadə edin.`;
  return send("super@qoshul.com", subject, body, "PAYMENT");
}
