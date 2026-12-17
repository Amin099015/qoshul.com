// E-poçt servisi — Bölmə 6.3 Azərbaycan dilində rəsmi şablonlar.
// Sandbox mühitində SMTP yoxdur: e-poçtlar email_outbox cədvəlinə yazılır
// və Super Admin panelində görünür. Produksiyada SMTP adapteri bura qoşulur.
import { prisma } from "./prisma";
import { BRAND } from "./constants";

type EmailKind = "APPROVED" | "REJECTED" | "INFO" | "NEW_APPLICATION";

async function send(to: string, subject: string, bodyText: string, kind: EmailKind) {
  await prisma.emailOutbox.create({ data: { toEmail: to, subject, bodyText, kind } });
  // Produksiya qeydi: burada real SMTP/API adapteri (məs. Resend, SES) çağırılacaq.
  console.log(`[Qoşul e-poçt] → ${to} | Mövzu: ${subject}`);
}

/** TƏSDİQ E-POÇTU ŞABLONU (APPROVED) — Bölmə 6.3-dən birbaşa */
export function sendApprovalEmail(opts: { businessName: string; email: string; code: string; loginUrl: string }) {
  const subject = `Təbriklər! ${opts.businessName} Qoşul partnyoru kimi təsdiqləndi`;
  const body = `Salam, ${opts.businessName} komandası!

Qoşul platformasına etdiyiniz müraciət yoxlanıldı və uğurla təsdiqləndi.
Admin panelinizə ilk giriş etmək və şifrənizi təyin etmək üçün aşağıdakı
tək istifadəlik təsdiq kodundan istifadə edin:

Təsdiq kodunuz: ${opts.code}
Giriş linki: ${opts.loginUrl}

Qeyd: Bu kod yalnız ${opts.email} ünvanı üçün keçərlidir və 72 saat ərzində aktivdir.

Hörmətlə,
Qoşul Komandası`;
  return send(opts.email, subject, body, "APPROVED");
}

/** RƏDD / İMTİNA E-POÇTU ŞABLONU (REJECTED) — Bölmə 6.3-dən birbaşa */
export function sendRejectionEmail(opts: { businessName: string; email: string; reason?: string }) {
  const subject = "Qoşul partnyor müraciətiniz barədə yenilik";
  const reasonLine = opts.reason ? `\nSəbəb qeydi: ${opts.reason}\n` : "\n";
  const body = `Salam, ${opts.businessName} komandası!

Qoşul platformasına göstərdiyiniz marağa görə təşəkkür edirik. Hazırda müraciətiniz
daxili seçim və keyfiyyət meyarlarımıza uyğun gəlmədiyi üçün təsdiqlənmədi.${reasonLine}
Əlavə sualınız olarsa və ya məlumatlarınızı yeniləyib yenidən müraciət etmək istəsənz,
bu e-poçta cavab yaza bilərsiniz.

Hörmətlə,
Qoşul Komandası`;
  return send(opts.email, subject, body, "REJECTED");
}

/** Yeni müraciət Qoşul komandasına bildiriş */
export function notifyTeamOfApplication(opts: { appNumber: string; businessName: string; type: string }) {
  const subject = `Yeni partnyor müraciəti: ${opts.businessName} (${opts.appNumber})`;
  const body = `Yeni ${opts.type === "VENUE" ? "məkan" : "tur şirkəti"} müraciəti daxil oldu.

Müraciət nömrəsi: ${opts.appNumber}
Biznes: ${opts.businessName}

Super Admin panelindən yoxlayın: /super-admin`;
  return send("komanda@qosul.app", subject, body, "NEW_APPLICATION");
}

/** Abunəlik təsdiqi (ödəniş qəbzi e-poçtu) */
export function sendSubscriptionEmail(opts: { email: string; planName: string; amountAzn: number; receiptNo: string; endAt: Date }) {
  const subject = `Qoşul abunəliyi aktivdir: ${opts.planName} paketi`;
  const body = `Salam!

"${opts.planName}" paketi üzrə ödənişiniz qəbul edildi.

Məbləğ: ${opts.amountAzn.toFixed(2)} AZN
Qəbz nömrəsi: ${opts.receiptNo}
Bitmə tarixi: ${opts.endAt.toLocaleDateString("az")}

Hörmətlə,
${BRAND.name} Komandası`;
  return send(opts.email, subject, body, "INFO");
}
