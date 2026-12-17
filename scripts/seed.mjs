// Qoşul B2B — Seed (demo) məlumatları
// İşə salma: node scripts/seed.mjs
// Giriş hesabları (demo):
//   Super Admin:   super@qosul.app   / QosulSuper2026!
//   Tur partnyoru: info@xezertravel.az / XezerTravel2026!
//   Məkan partnyoru: info@nurgul.az   / NurgulLounge2026!
// Həmçinin 2 ədəd PENDING müraciət yaradılır ki, Super Admin təsdiq axını canlı test edilsin.

import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync, randomUUID } from "crypto";

const prisma = new PrismaClient();

function hashPassword(plain) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function qrToken() {
  return randomUUID().replace(/-/g, "");
}
function daysFromNow(d) {
  return new Date(Date.now() + d * 86400000);
}

// SVG qapaq üzləri (offline-safe)
function cover(category, title, c1, c2, icon) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><g opacity="0.25" fill="#fff"><circle cx="560" cy="60" r="90"/><circle cx="80" cy="350" r="120"/></g><text x="320" y="180" text-anchor="middle" font-size="120" fill="#fff" opacity="0.95">${icon}</text><text x="320" y="290" text-anchor="middle" font-family="Arial" font-size="34" font-weight="bold" fill="#fff" opacity="0.95">${title.slice(0, 26)}</text><text x="320" y="330" text-anchor="middle" font-family="Arial" font-size="18" fill="#fff" opacity="0.7">${category} • Qoşul</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

// Partnyor loqotipi — monogram kvadrat (offline-safe SVG)
function logo(initials, c1, c2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#g)"/><circle cx="104" cy="24" r="34" fill="#fff" opacity="0.12"/><circle cx="18" cy="112" r="40" fill="#fff" opacity="0.08"/><text x="64" y="82" text-anchor="middle" font-family="Arial" font-size="52" font-weight="bold" fill="#ffffff">${initials}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

async function main() {
  console.log("🌱 Qoşul seed başlayır...");

  // Köhnə məlumatları təmizlə (idempotent seed)
  await prisma.$transaction([
    prisma.payment.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.reservation.deleteMany(),
    prisma.seatInventory.deleteMany(),
    prisma.tour.deleteMany(),
    prisma.venueEvent.deleteMany(),
    prisma.zone.deleteMany(),
    prisma.venue.deleteMany(),
    prisma.partnerStaff.deleteMany(),
    prisma.partner.deleteMany(),
    prisma.approvalCode.deleteMany(),
    prisma.partnerApplication.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.emailOutbox.deleteMany(),
    prisma.loginActivity.deleteMany(),
    prisma.user.deleteMany(),
    prisma.plan.deleteMany(),
    prisma.busLayout.deleteMany(),
  ]);

  // ---- 1. Paketlər (Bölmə 4.4) ----
  const plans = await Promise.all([
    prisma.plan.create({ data: { code: "STARTER", name: "Başlanğıc", audience: "Kiçik kafe və yeni tur qrupları", monthlyPrice: 49, yearlyPrice: 490, popular: false, sortOrder: 1, featuresJson: JSON.stringify({ maxActiveListings: 5, maxStaff: 1, features: ["Ayda 5 aktiv elan/tur", "Əsas vitrin görünüşü", "E-poçt dəstəyi", "QR Check-in"] }) } }),
    prisma.plan.create({ data: { code: "PRO", name: "Biznes Pro", audience: "Restoran, lounge və aktiv tur şirkətləri", monthlyPrice: 99, yearlyPrice: 990, popular: true, sortOrder: 2, featuresJson: JSON.stringify({ maxActiveListings: 999999, maxStaff: 3, features: ["Limitsiz elan/tur", "Avtobus oturacaq & masa xəritəsi", "Prioritet vitrin", "Geniş analitika", "3 işçi (staff) hesabı"] }) } }),
    prisma.plan.create({ data: { code: "ENTERPRISE", name: "Korporativ", audience: "Şəbəkə restoranlar və böyük turizm agentlikləri", monthlyPrice: 199, yearlyPrice: 1990, popular: false, sortOrder: 3, featuresJson: JSON.stringify({ maxActiveListings: 999999, maxStaff: 999999, features: ["Çoxlu filial idarəetməsi", "Limitsiz işçi hesabı", "Fərdi kampaniya/banner", "Şəxsi menecer", "API inteqrasiyası"] }) } }),
  ]);
  const proPlan = plans[1];

  // ---- 2. Avtobus düzülüşləri (Bölmə 7.2) ----
  const layouts = await Promise.all([
    prisma.busLayout.create({ data: { name: "20 yerlik Mercedes Sprinter", totalSeats: 20, gridConfigJson: JSON.stringify({ rows: 5, cols: 4, aisleAfterCol: 2 }) } }),
    prisma.busLayout.create({ data: { name: "32 yerlik midibus", totalSeats: 32, gridConfigJson: JSON.stringify({ rows: 8, cols: 4, aisleAfterCol: 2 }) } }),
    prisma.busLayout.create({ data: { name: "45–50 yerlik avtobus", totalSeats: 45, gridConfigJson: JSON.stringify({ rows: 11, cols: 4, aisleAfterCol: 2 }) } }),
  ]);

  // ---- 3. Super Admin ----
  const superAdmin = await prisma.user.create({
    data: { email: "super@qosul.app", passwordHash: hashPassword("QosulSuper2026!"), role: "SUPER_ADMIN", fullName: "Qoşul Komandası", phone: "+994 50 111 22 33" },
  });

  // ---- 4. Tur partnyoru: Xəzər Travel ----
  const tourUser = await prisma.user.create({
    data: { email: "info@xezertravel.az", passwordHash: hashPassword("XezerTravel2026!"), role: "PARTNER_ADMIN", fullName: "Elnur Xəlilov", phone: "+994 50 200 10 10" },
  });
  const tourApp = await prisma.partnerApplication.create({
    data: { appNumber: "APP-2026-0401", type: "TOUR", businessName: "Xəzər Travel", phone: "+994 50 200 10 10", email: "info@xezertravel.az", category: "Daxili turlar", subcategory: "Region turu", lat: 40.4093, lng: 49.8671, addressText: "Bakı, İçərişəhər, Qız Qalası yanı", fleetDescription: "3 minibus və 1 avtobus", photosJson: JSON.stringify([cover("Xəzər Travel", "Xəzər Travel", "#15803D", "#22c55e", "🚌")]), status: "APPROVED", reviewedBy: "super@qosul.app", reviewedAt: new Date(Date.now() - 40 * 86400000) },
  });
  const tourPartner = await prisma.partner.create({
    data: { applicationId: tourApp.id, ownerUserId: tourUser.id, type: "TOUR", name: "Xəzər Travel", logoUrl: logo("XT", "#15803D", "#22c55e"), verifiedBadge: true, status: "ACTIVE" },
  });

  // Xəzər Travel komandası — ictimai vitrində görünən işçi profilləri
  await prisma.partnerStaff.createMany({
    data: [
      { partnerId: tourPartner.id, email: "elnur@xezertravel.az", userId: tourUser.id, role: "MANAGER", fullName: "Elnur Xəlilov", position: "Kuruluş Direktoru", photoUrl: "/avatars/elnur.png", bio: "15 il turizm sektorunda — Qafqaz və İpək Yolu marşrutlarının uzmanı. Xəzər Travel-i 2011-ci ildə qurub.", isActive: true },
      { partnerId: tourPartner.id, email: "tural@xezertravel.az", role: "MANAGER", fullName: "Tural Əhmədov", position: "Tur Meneceri", photoUrl: "/avatars/tural.png", bio: "Marşrut planlaşdırması və qrup loqistikası. Hər ay 20+ daxili turun təşkilatını idarə edir.", isActive: true },
      { partnerId: tourPartner.id, email: "nermin@xezertravel.az", role: "CHECKIN_STAFF", fullName: "Nərmin Sultanova", position: "Baş Bələdçi", photoUrl: "/avatars/nermin.png", bio: "Sertifikatlı bələdçi — Qəbələ, Şəki və Şuşa tarixi yerlərinin canlı hekayəçisi.", isActive: true },
      { partnerId: tourPartner.id, email: "kenan@xezertravel.az", role: "CHECKIN_STAFF", fullName: "Kənan Qasımov", position: "Sürücü-Bələdçi", photoUrl: "/avatars/kenan.png", bio: "25 il dağ yollarında stajı olan peşəkar sürücü. Sprinter və midibus parkının cavabdehi.", isActive: true },
      { partnerId: tourPartner.id, email: "leyla@xezertravel.az", role: "CHECKIN_STAFF", fullName: "Ləyla İsmayılova", position: "Rezervasiya Əməkdaşı", photoUrl: "/avatars/leyla.png", bio: "Qoşul tətbiqi üzərindən gələn rezervasiyaları qəbul edir, oturacaq düzülüşünü izləyir.", isActive: true },
    ],
  });
  const tourSub = await prisma.subscription.create({
    data: { partnerId: tourPartner.id, planId: proPlan.id, status: "ACTIVE", startAt: new Date(Date.now() - 5 * 86400000), endAt: daysFromNow(25), amountAzn: 99 },
  });
  await prisma.payment.create({ data: { subscriptionId: tourSub.id, amountAzn: 99, method: "CARD", receiptNo: "QSL-RC-A1B2C3" } });

  // ---- 5. Məkan partnyoru: Nurgül Lounge ----
  const venueUser = await prisma.user.create({
    data: { email: "info@nurgul.az", passwordHash: hashPassword("NurgulLounge2026!"), role: "PARTNER_ADMIN", fullName: "Nurgül Əliyeva", phone: "+994 55 300 20 20" },
  });
  const venueApp = await prisma.partnerApplication.create({
    data: { appNumber: "APP-2026-0402", type: "VENUE", businessName: "Nurgül Lounge", phone: "+994 55 300 20 20", email: "info@nurgul.az", category: "Lounge", subcategory: "Music lounge", priceTier: 3, lat: 40.3863, lng: 49.8606, addressText: "Bakı, Nərimanov r-nu, Ə. Haqverdiyev pr. 12", capacity: 120, areaSqm: 240, openTime: "10:00", closeTime: "23:00", amenitiesJson: JSON.stringify(["Wi-Fi", "Parkinq", "Canlı musiqi", "VIP otaq", "Terassa / Bağ", "Kredit kartı ilə ödəniş"]), photosJson: JSON.stringify([cover("Lounge", "Nurgül Lounge", "#F97316", "#fbbf24", "🎵")]), status: "APPROVED", reviewedBy: "super@qosul.app", reviewedAt: new Date(Date.now() - 30 * 86400000) },
  });
  const venuePartner = await prisma.partner.create({
    data: { applicationId: venueApp.id, ownerUserId: venueUser.id, type: "VENUE", name: "Nurgül Lounge", logoUrl: logo("NL", "#EA580C", "#fbbf24"), verifiedBadge: true, status: "ACTIVE" },
  });

  // Nurgül Lounge komandası — ictimai vitrində görünən işçi profilləri
  await prisma.partnerStaff.createMany({
    data: [
      { partnerId: venuePartner.id, email: "nurgul@nurgul.az", userId: venueUser.id, role: "MANAGER", fullName: "Nurgül Əliyeva", position: "Kuruluşçu və Menecer", photoUrl: "/avatars/nurgul.png", bio: "Nurgül Lounge-un sahibi — 12 illik hospitality təcrübəsi, terrassa konseptinin müəllifi.", isActive: true },
      { partnerId: venuePartner.id, email: "shebnem@nurgul.az", role: "MANAGER", fullName: "Şəbnəm Rəhimova", position: "Baş Hostess", photoUrl: "/avatars/shebnem.png", bio: "Zona düzülüşü və masa rezervasiyalarının koordinasiyası. Qonaq qarşılama axınının cavabdehi.", isActive: true },
      { partnerId: venuePartner.id, email: "elvin@nurgul.az", role: "CHECKIN_STAFF", fullName: "Elvin Yusifov", position: "Baş Barista", photoUrl: "/avatars/elvin.png", bio: "Kofe bar meneceri — xüsusi qovurma və mövsümi kokteyl kartının yaradıcısı.", isActive: true },
      { partnerId: venuePartner.id, email: "zaur@nurgul.az", role: "CHECKIN_STAFF", fullName: "Zaur Məmmədli", position: "Check-in Əməkdaşı", photoUrl: "/avatars/zaur.png", bio: "Qoşul QR biletlərini oxuyur, gecə keçidlərini qeydə alır — VIP qonaqların kontakt nöqtəsi.", isActive: true },
    ],
  });
  const venueSub = await prisma.subscription.create({
    data: { partnerId: venuePartner.id, planId: proPlan.id, status: "ACTIVE", startAt: new Date(Date.now() - 2 * 86400000), endAt: daysFromNext(28), amountAzn: 99 },
  });
  await prisma.payment.create({ data: { subscriptionId: venueSub.id, amountAzn: 99, method: "CARD", receiptNo: "QSL-RC-D4E5F6" } });

  const nurgulVenue = await prisma.venue.create({
    data: {
      partnerId: venuePartner.id, name: "Nurgül Lounge", city: "Bakı", address: "Nərimanov r-nu, Ə. Haqverdiyev pr. 12", lat: 40.3863, lng: 49.8606,
      category: "Lounge", subcategory: "Music lounge", priceTier: 3, capacity: 120, areaSqm: 240, openTime: "10:00", closeTime: "23:00",
      currentAvailableSeats: 14, amenitiesJson: JSON.stringify(["Wi-Fi", "Parkinq", "Canlı musiqi", "VIP otaq", "Terassa / Bağ", "Kredit kartı ilə ödəniş"]),
      photosJson: JSON.stringify([cover("Lounge", "Nurgül Lounge", "#F97316", "#fbbf24", "🎵")]), isPublished: true,
      zones: {
        create: [
          { name: "Əsas zal", totalTables: 12, availableTables: 6 },
          { name: "Terrassa", totalTables: 6, availableTables: 3 },
          { name: "VIP otaq", totalTables: 2, availableTables: 1 },
          { name: "Açıq hava", totalTables: 8, availableTables: 4 },
        ],
      },
      events: {
        create: [
          { title: "Cümə axşamı — 2 al 1 ödə", description: "Butun içkilərə 50% endirim (18:00–21:00)", kind: "CAMPAIGN" },
          { title: "Canlı musiqi gecəsi — Nurgül Live", description: "Hər şənbə 20:00-dan etibarən canlı proqram", kind: "EVENT", startAt: daysFromNow(3) },
        ],
      },
    },
  });

  // ---- 6. Turlar + oturacaq ehtiyatı ----
  const timeline = JSON.stringify([
    { title: "Toplanış — Bakı, Gənclik Mall qarşısı", time: "08:00" },
    { title: "Yol — Şamaxı istiqaməti", time: "09:30" },
    { title: "Fasilə — İsmayıllı çay kenarı", time: "11:00" },
    { title: "Düşərgə — Qəbələ mərkəz", time: "13:00" },
    { title: "Aktivlik — Nohur gölu gəzintisi", time: "15:00" },
    { title: "Dönüş — Bakı", time: "19:00" },
  ]);

  const tour1 = await prisma.tour.create({
    data: {
      partnerId: tourPartner.id, title: "Qəbələ — Nohur Gölu və Tufandağ turu", description: "Qəbələnin dağ havasını nəfəs alın: Nohur gölu, Tufandağ teleferiki və Qəbələ tarixi mərkəz.\n\nDaxildir: nəqliyyat, bələdçi, nahar.\nDaxil deyil: teleferik bileti (12 ₼), şəxsi xərclər.",
      category: "Ekoturizm", city: "Bakı", priceAzn: 45,
      startDatetime: daysFromNow(6), endDatetime: daysFromNow(6.4),
      startLat: 40.4135, startLng: 49.8706, startAddress: "Bakı, Gənclik Mall qarşısı",
      timelineJson: timeline, busLayoutId: layouts[0].id,
      coverUrl: cover("Ekoturizm", "Qəbələ — Nohur Gölu", "#15803D", "#22c55e", "🏔️"), status: "PUBLISHED",
    },
  });
  const tour2 = await prisma.tour.create({
    data: {
      partnerId: tourPartner.id, title: "Şəki — Xan Sarayı və tarixi yol", description: "Şəkinin ipək yolu irsi: Xan Sarayı, Qəbizqala, Şəki Pahlavanları evi, Karvansara.",
      category: "Mədəni turlar", city: "Bakı", priceAzn: 55,
      startDatetime: daysFromNext(13), endDatetime: daysFromNext(13.5),
      startLat: 40.4135, startLng: 49.8706, startAddress: "Bakı, 28 May metrosu",
      timelineJson: JSON.stringify([
        { title: "Toplanış — Bakı, 28 May", time: "07:00" },
        { title: "Fasilə — Qəbələ", time: "10:00" },
        { title: "Şəki — Xan Sarayı", time: "12:30" },
        { title: "Nahar — Şəki Karvansara", time: "14:00" },
        { title: "Aktivlik — Qəbizqala", time: "16:00" },
        { title: "Dönüş — Bakı", time: "20:30" },
      ]),
      busLayoutId: layouts[1].id,
      coverUrl: cover("Mədəni turlar", "Şəki — Xan Sarayı", "#2563EB", "#38bdf8", "🕌"), status: "PUBLISHED",
    },
  });

  // Oturacaqlar
  for (const [t, l] of [[tour1, layouts[0]], [tour2, layouts[1]]]) {
    await prisma.seatInventory.createMany({
      data: Array.from({ length: l.totalSeats }, (_, i) => ({ tourId: t.id, seatNumber: i + 1 })),
    });
  }

  // Oturacaq statusları — canlı görünüş üçün
  // Tur 1 (Sprinter 20): 2 BOOKED (App-dən), 1 BLOCKED_OFFLINE, 1 HOLD
  await prisma.seatInventory.updateMany({ where: { tourId: tour1.id, seatNumber: { in: [4, 12] } }, data: { status: "BOOKED" } });
  await prisma.seatInventory.updateMany({ where: { tourId: tour1.id, seatNumber: 15 }, data: { status: "BLOCKED_OFFLINE" } });
  await prisma.seatInventory.updateMany({ where: { tourId: tour1.id, seatNumber: 7 }, data: { status: "HOLD", holdExpiresAt: new Date(Date.now() + 4 * 60000) } });

  // ---- 7. Rezervasiyalar (App-dən gələn — veb paneldə görünür) ----
  await prisma.reservation.createMany({
    data: [
      { targetType: "TOUR", targetId: tour1.id, seatNumber: 4, customerName: "Əli Məmmədov", customerPhone: "+994 50 123 45 67", source: "APP", qrToken: qrToken(), status: "CONFIRMED", createdAt: new Date(Date.now() - 2 * 60000) },
      { targetType: "TOUR", targetId: tour1.id, seatNumber: 12, customerName: "Aysə Kərimova", customerPhone: "+994 55 234 56 78", source: "APP", qrToken: qrToken(), status: "CHECKED_IN", checkedInAt: new Date(Date.now() - 30 * 60000), createdAt: new Date(Date.now() - 26 * 3600000) },
      { targetType: "TOUR", targetId: tour2.id, seatNumber: 20, customerName: "Rəşad Hüseynov", customerPhone: "+994 70 345 67 89", source: "APP", qrToken: qrToken(), status: "CONFIRMED", createdAt: new Date(Date.now() - 50 * 60000) },
      { targetType: "TOUR", targetId: tour2.id, seatNumber: 21, customerName: "Səid Quliyev", customerPhone: "+994 99 456 78 90", source: "APP", qrToken: qrToken(), status: "CONFIRMED", createdAt: new Date(Date.now() - 3 * 3600000) },
    ],
  });
  // Tur 2 üçün oturacaqları BOOKED et
  await prisma.seatInventory.updateMany({ where: { tourId: tour2.id, seatNumber: { in: [20, 21] } }, data: { status: "BOOKED" } });

  // ---- 8. PENDING müraciətlər (təsdiq axını testi üçün) ----
  await prisma.partnerApplication.create({
    data: { appNumber: "APP-2026-0412", type: "TOUR", businessName: "Şuşa Travel", phone: "+994 55 400 30 30", email: "info@sushatravel.az", category: "Daxili turlar", subcategory: "Tarixi yerlər", lat: 39.755, lng: 46.749, addressText: "Şuşa, Qaraqoyunlu küç. 5", fleetDescription: "2 minibus", photosJson: JSON.stringify([cover("Tur", "Şuşa Travel", "#7C3AED", "#a78bfa", "⛰️")]), status: "PENDING" },
  });
  await prisma.partnerApplication.create({
    data: { appNumber: "APP-2026-0413", type: "VENUE", businessName: "Cafe Nəsimi", phone: "+994 50 500 40 40", email: "info@nesimi.az", category: "Kafe", subcategory: "Kofe evi", priceTier: 1, lat: 40.3706, lng: 49.8358, addressText: "Bakı, Nəsimi r-nu, 28 May küç. 3", capacity: 45, areaSqm: 80, openTime: "08:00", closeTime: "22:00", amenitiesJson: JSON.stringify(["Wi-Fi", "Tüstüsüz zona", "Sərf suyu / Şirniyyat", "Kredit kartı ilə ödəniş"]), photosJson: JSON.stringify([cover("Kafe", "Cafe Nəsimi", "#B45309", "#f59e0b", "☕")]), status: "PENDING" },
  });

  // ---- 9. Audit qeydləri ----
  await prisma.auditLog.createMany({
    data: [
      { actorId: superAdmin.id, actorEmail: "super@qosul.app", action: "APPLICATION_APPROVED", entityType: "partner_application", entityId: tourApp.id, metadataJson: JSON.stringify({ appNumber: "APP-2026-0401" }) },
      { actorId: superAdmin.id, actorEmail: "super@qosul.app", action: "APPLICATION_APPROVED", entityType: "partner_application", entityId: venueApp.id, metadataJson: JSON.stringify({ appNumber: "APP-2026-0402" }) },
      { actorId: superAdmin.id, actorEmail: "super@qosul.app", action: "SEED_COMPLETED", entityType: "system", metadataJson: JSON.stringify({ partners: 2, tours: 2, venues: 1 }) },
    ],
  });

  const counts = {
    users: await prisma.user.count(),
    partners: await prisma.partner.count(),
    staff: await prisma.partnerStaff.count(),
    tours: await prisma.tour.count(),
    venues: await prisma.venue.count(),
    reservations: await prisma.reservation.count(),
    pendingApps: await prisma.partnerApplication.count({ where: { status: "PENDING" } }),
    plans: await prisma.plan.count(),
  };
  console.log("✅ Seed tamamlandı:", counts);
}

function daysFromNext(d) {
  return new Date(Date.now() + d * 86400000);
}

main()
  .catch((e) => {
    console.error("Seed xətası:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
