// Qoshul B2B — Tam Smoke Test (Bölmə 13: QA və Qəbul Meyarları)
// İşə salma: node scripts/smoke-test.mjs [baseUrl]
// Axını: qeydiyyat → super admin təsdiqi → QSL kod → kodla giriş → şifrə → panel →
// tur yaratma → oturacaq oflayn → app rezervasiya → RACE CONDITION → QR check-in → RBAC → export.

const BASE = process.argv[2] || "http://localhost:3000";
const results = [];

function check(id, name, ok, extra = "") {
  results.push({ id, name, ok, extra });
  console.log(`${ok ? "✅" : "❌"} [#${id}] ${name}${extra ? " — " + extra : ""}`);
}

function jar() {
  const store = new Map();
  return {
    header: () => [...store.entries()].map(([k, v]) => `${k}=${v}`).join("; "),
    absorb: (res) => {
      const setCookies = res.headers.getSetCookie?.() ?? [];
      for (const c of setCookies) {
        const [pair] = c.split(";");
        const idx = pair.indexOf("=");
        store.set(pair.slice(0, idx), pair.slice(idx + 1));
      }
    },
  };
}

async function api(j, path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(j ? { Cookie: j.header() } : {}), ...(opts.headers ?? {}) },
  });
  if (j) j.absorb(res);
  let body = null;
  try { body = await res.json(); } catch { /* non-json */ }
  return { res, body };
}

async function main() {
  console.log(`\n🧪 Qoshul B2B — Smoke Test (${BASE})\n`);

  // ---- 1. Brend & ictimai səhifələr (QA 1, 2, 16) ----
  for (const [path, mustContain] of [
    ["/", "boş yerlərini canlı doldur"],
    ["/partnyorlar", "ümumi profilləri"],
    ["/turlar", "Canlı turlar"],
    ["/mekanlar", "Canlı məkanlar"],
    ["/qiymetler", "yönləndirilən müştəri"],
    ["/qeydiyyat", "Partnyor qeydiyyatı"],
    ["/giris", "Kodla giriş"],
  ]) {
    const res = await fetch(BASE + path);
    const html = await res.text();
    check(`page${path}`, `Səhifə ${path} açılır`, res.status === 200, `HTTP ${res.status}`);
    check(`cont${path}`, `${path} — gözlənilən məzmun var`, html.includes(mustContain));
    check(`brand${path}`, `${path} — brend adı yalnız «Qoshul» (meta keywords xaric)`, !/Qoshul\.az/i.test(html.split(/<meta[^>]+name="keywords"[^>]*>/)[0] + (html.split(/<meta[^>]+name="keywords"[^>]*>/)[2] ?? "")));
    check(`b2c${path}`, `${path} — B2C elementlər yoxdur (QA #2)`, !/Səbət|Şəxsi kabinet|İndi al/i.test(html));
  }

  // ---- 2. QR API ----
  {
    const res = await fetch(`${BASE}/api/qr?data=qoshul://item/test`);
    const svg = await res.text();
    check("qr", "QR generator SVG qaytarır", res.status === 200 && svg.includes("<svg"));
  }

  // ---- 3. Müraciət formu (QA 5, 6) ----
  const email = "testvenue@demo.az";
  const { res: appRes, body: appBody } = await api(null, "/api/public/applications", {
    method: "POST",
    body: JSON.stringify({
      type: "VENUE",
      businessName: "Test Lounge",
      phone: "+994 50 999 88 77",
      email,
      category: "Lounge",
      subcategory: "Music lounge",
      locationType: "BOTH",
      tableCount: 20,
      lat: 40.4093,
      lng: 49.8671,
      addressText: "Bakı, Test küç. 1",
      capacity: 80,
      areaSqm: 150,
      openTime: "10:00",
      closeTime: "23:00",
      amenities: ["Wi-Fi", "Parkinq", "VIP otaq"],
      photos: [],
    }),
  });
  check("app-submit", "Məkan müraciəti göndərildi (QA #5)", appRes.status === 201, `HTTP ${appRes.status} ${JSON.stringify(appBody)}`);
  check("app-number", "Müraciət nömrəsi qaytarıldı", /^APP-\d{4}-\d{4}$/.test(appBody?.appNumber ?? ""), appBody?.appNumber);

  // Validation test
  const { res: badRes } = await api(null, "/api/public/applications", {
    method: "POST",
    body: JSON.stringify({ type: "VENUE", businessName: "x", phone: "123", email: "yanlış", lat: 1, lng: 1, addressText: "a", capacity: -5, areaSqm: -1, openTime: "9", closeTime: "25:00" }),
  });
  check("app-validation", "Form doğrulaması səhv girişi qaytarır", badRes.status === 400, `HTTP ${badRes.status}`);

  // ---- 4. Super Admin girişi ----
  const sa = jar();
  const { res: saLogin, body: saBody } = await api(sa, "/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "super@qoshul.com", password: "QoshulSuper2026!" }),
  });
  check("sa-login", "Super Admin girişi", saLogin.status === 200, `HTTP ${saLogin.status}`);

  // ---- 5. Müraciət növbəsində görünür ----
  const { body: appsList } = await api(sa, "/api/super/applications?status=PENDING");
  const myApp = (appsList ?? []).find((a) => a.appNumber === appBody.appNumber);
  check("sa-queue", "Müraciət növbədə görünür (QA #10 axını)", !!myApp);
  check("sa-detail", "Detallar: 16 teqə qədər amenities gəlir", Array.isArray(myApp?.amenities) && myApp.amenities.length === 3);

  // ---- 6. Təsdiq + QSL kod (QA 8) ----
  const { res: apprRes, body: apprBody } = await api(sa, `/api/super/applications/${myApp.id}/approve`, { method: "POST" });
  check("sa-approve", "Təsdiq + kod yaradıldı", apprRes.status === 200, `HTTP ${apprRes.status}`);
  check("qsl-format", "QSL-XXXX-XX formatı", /^QSL-[A-Z0-9]{4}-[A-Z0-9]{2}$/.test(apprBody?.code ?? ""), apprBody?.code);

  // Outbox-da təsdiq e-poçtu
  const { body: outbox } = await api(sa, "/api/super/outbox");
  const apprMail = (outbox ?? []).find((o) => o.to === email && o.kind === "APPROVED");
  check("outbox-approved", "Təsdiq e-poçtu outbox-da (Bölmə 6.3 şablonu)", !!apprMail && apprMail.body.includes(apprBody.code));
  check("outbox-72h", "E-poçtda 72 saat qeydi var", !!apprMail && apprMail.body.includes("72 saat"));

  // ---- 7. Kodla giriş → şifrə (QA 8) ----
  const partner = jar();
  const { res: vRes, body: vBody } = await api(partner, "/api/auth/verify-code", {
    method: "POST",
    body: JSON.stringify({ email, code: apprBody.code }),
  });
  check("verify-code", "Kod + e-poçt uyğunluğu → şifrə addımı", vRes.status === 200, `HTTP ${vRes.status}`);

  const { res: spRes, body: spBody } = await api(partner, "/api/auth/set-password", {
    method: "POST",
    body: JSON.stringify({ password: "TestVenue2026!", confirmPassword: "TestVenue2026!", fullName: "Test Sahibi", phone: "+994 50 000 00 00" }),
  });
  check("set-password", "Daimi şifrə yaradıldı + kod bağlandı", spRes.status === 200, `HTTP ${spRes.status}`);

  // Kod ikinci dəfə işlənməməli (tək istifadəliklik)
  const reverify = await api(jar(), "/api/auth/verify-code", {
    method: "POST",
    body: JSON.stringify({ email, code: apprBody.code }),
  });
  check("code-single-use", "Kod təkrar istifadə olunmur (QA #8)", reverify.res.status === 401, `HTTP ${reverify.res.status}`);

  // ---- 8. Panelə giriş ----
  const { res: dashRes, body: dashBody } = await api(partner, "/api/partner/dashboard");
  check("partner-dashboard", "Partnyor dashboard açılır", dashRes.status === 200, `HTTP ${dashRes.status}`);
  check("partner-venue-created", "Təsdiq zamanı Venue qeydi yaradıldı", dashBody?.partner?.type === "VENUE");

  // ---- 9. RBAC (QA 14) ----
  const { res: rbacRes } = await api(partner, "/api/super/applications");
  check("rbac-partner", "Partnyor Super Admin API-yə buraxılmır (403)", rbacRes.status === 403, `HTTP ${rbacRes.status}`);
  const rbacPage = await fetch(BASE + "/super-admin", { headers: { Cookie: partner.header() }, redirect: "manual" });
  check("rbac-page", "Partnyor /super-admin yazanda yönləndirilir", rbacPage.status === 307 || rbacPage.status === 302, `HTTP ${rbacPage.status}`);

  const anon = jar();
  const { res: anonRes } = await api(anon, "/api/partner/tours");
  check("rbac-anon", "Anonim partnyor API-yə buraxılmır (401)", anonRes.status === 401, `HTTP ${anonRes.status}`);

  // ---- 10. Rate Limit (QA 9) ----
  const rlJar = jar();
  let lastStatus = 0;
  for (let i = 0; i < 6; i++) {
    const { res: r } = await api(rlJar, "/api/auth/verify-code", {
      method: "POST",
      body: JSON.stringify({ email: "ratelimit@demo.az", code: "QSL-WRONG-99" }),
    });
    lastStatus = r.status;
  }
  check("rate-limit", "5 səhv cəhddən sonra 429 blok (QA #9)", lastStatus === 429, `son HTTP ${lastStatus}`);

  // ---- 11. Tur partnyoru kimi testlər (seed hesabı) ----
  const tour = jar();
  const { res: tl } = await api(tour, "/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "info@xezertravel.az", password: "XezerTravel2026!" }),
  });
  check("tour-login", "Tur partnyoru girişi", tl.status === 200);

  const { body: layoutsBody } = await api(tour, "/api/partner/tours");
  const layout = (layoutsBody?.busLayouts ?? [])[0];

  // Yeni tur yarat (QA 11)
  const start = new Date(Date.now() + 5 * 86400000);
  const { res: ctRes, body: ctBody } = await api(tour, "/api/partner/tours", {
    method: "POST",
    body: JSON.stringify({
      title: "Test — Xınalıq kəndi turu",
      category: "Ekoturizm",
      city: "Bakı",
      priceAzn: 40,
      startDatetime: start.toISOString(),
      endDatetime: new Date(start.getTime() + 10 * 3600000).toISOString(),
      startAddress: "Bakı,Test meydanı",
      timeline: [{ title: "Toplanış", time: "08:00" }, { title: "Aktivlik", time: "12:00" }],
      busLayoutId: layout?.id,
      publish: true,
    }),
  });
  check("tour-create", "Tur yaradıldı (PUBLISHED → App event lenti)", ctRes.status === 201, `HTTP ${ctRes.status}`);

  const newTourId = ctBody?.tourId;

  // Oturacaq xəritəsi (QA 11)
  const { body: seatsBody } = await api(tour, `/api/partner/tours/${newTourId}/seats`);
  const seatCount = seatsBody?.seats?.length ?? 0;
  check("seats-init", `Oturacaq ehtiyatı yaradıldı (${layout?.totalSeats} yer)`, seatCount === layout?.totalSeats, `${seatCount} oturacaq`);

  // Oflayn bağlama → dərhal bazaya yazılır (QA 11)
  const { res: offRes, body: offBody } = await api(tour, `/api/partner/tours/${newTourId}/seats`, {
    method: "PATCH",
    body: JSON.stringify({ seatNumber: 1 }),
  });
  check("seat-offline", "Oturacaq oflayn bağlandı", offRes.status === 200 && offBody.status === "BLOCKED_OFFLINE");

  // App rezervasiyası (vahid baza)
  const { res: r1, body: b1 } = await api(null, "/api/app/reserve", {
    method: "POST",
    body: JSON.stringify({ tourId: newTourId, seatNumber: 2, customerName: "App İstifadəçi", customerPhone: "+994 55 000 00 01", confirm: true }),
  });
  check("app-reserve", "App simulyasiya rezervasiyası (Veb ↔ App)", r1.status === 201, `HTTP ${r1.status}`);

  // ---- 12. RACE CONDITION (QA 12) ----
  const raceSeat = 3;
  const promises = [5, 6, 7].map((n) =>
    api(null, "/api/app/reserve", {
      method: "POST",
      body: JSON.stringify({ tourId: newTourId, seatNumber: raceSeat, customerName: `Yarış ${n}`, confirm: true }),
    })
  );
  const raceResults = await Promise.all(promises);
  const successes = raceResults.filter((r) => r.res.status === 201).length;
  const conflicts = raceResults.filter((r) => r.res.status === 409).length;
  check("race-condition", "3 eyni vaxtlı sorğu — yalnız 1-i uğurlu (QA #12)", successes === 1 && conflicts === 2, `uğurlu: ${successes}, rədd: ${conflicts}`);

  // ---- 13. QR Check-in (QA 13) ----
  const qrToken = b1?.reservation?.qrToken;
  const { res: ciRes, body: ciBody } = await api(tour, "/api/partner/checkin", {
    method: "POST",
    body: JSON.stringify({ qrToken }),
  });
  check("qr-checkin", "QR check-in → status «Gəldi» (QA #13)", ciRes.status === 200 && ciBody?.reservation?.status === "CHECKED_IN");

  const { res: ciAgain, body: ciAgainBody } = await api(tour, "/api/partner/checkin", { method: "POST", body: JSON.stringify({ qrToken }) });
  check("qr-checkin-idempotent", "Təkrar skan «artıq oxudulub» qaytarır", ciAgain.status === 200 && ciAgainBody?.already === true);

  // ---- 14. Rezervasiya siyahısı + Excel ixracı ----
  const { body: resList } = await api(tour, "/api/partner/reservations?status=CHECKED_IN");
  check("reservations", "Rezervasiya siyahısı gəlir", Array.isArray(resList) && resList.some((r) => r.qrToken === qrToken));

  const xres = await fetch(`${BASE}/api/partner/reservations/export?format=xlsx`, { headers: { Cookie: tour.header() } });
  const ctype = xres.headers.get("content-type") ?? "";
  check("export-xlsx", "Excel (.xlsx) ixracı", xres.status === 200 && ctype.includes("spreadsheet"), ctype.slice(0, 60));

  // ---- 15. Məkan mövcudluğu — canlı yansıma ----
  const venue = jar();
  const { res: vl } = await api(venue, "/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "info@nurgul.az", password: "NurgulLounge2026!" }),
  });
  check("venue-login", "Məkan partnyoru girişi", vl.status === 200);

  const { body: venuesBody } = await api(venue, "/api/partner/venue");
  const v0 = (venuesBody ?? [])[0];
  const { res: availRes } = await api(venue, "/api/partner/venue", {
    method: "PATCH",
    body: JSON.stringify({ venueId: v0.id, currentAvailableSeats: 9 }),
  });
  check("venue-avail", "Boş masa sayı yeniləndi (slider/PATCH)", availRes.status === 200, `HTTP ${availRes.status}`);

  const { body: showBody } = await api(null, "/api/public/showcase?type=venue&limit=5");
  const shownVenue = (showBody?.venues ?? []).find((v) => v.name === v0.name);
  check("venue-live", "Dəyişiklik ictimai vitrində dərhal görünür", shownVenue?.availableSeats === 9, `${shownVenue?.availableSeats} boş yer`);

  // ---- 16. Kampaniya yaratma ----
  const { res: campRes } = await api(venue, "/api/partner/venue", {
    method: "POST",
    body: JSON.stringify({ venueId: v0.id, title: "Test — 2 al 1 ödə", kind: "CAMPAIGN" }),
  });
  check("campaign", "Kampaniya elanı tətbiq event lentinə düşdü", campRes.status === 201, `HTTP ${campRes.status}`);

  // ---- 17. Manual abunəlik axını (Stripe yoxdur) ----
  const { body: subBody } = await api(venue, "/api/partner/subscription");
  check("subscription", "Abunəlik + tarixçə + pending gəlir", !!subBody?.subscription && Array.isArray(subBody?.payments) && Array.isArray(subBody?.plans));

  const { res: reqRes, body: reqBody } = await api(venue, "/api/partner/subscription/request", {
    method: "POST",
    body: JSON.stringify({ planCode: "VENUE_PRO" }),
  });
  check("payment-request", "Manual ödəniş sorğusu PENDING yarandı", reqRes.status === 200 && !!reqBody?.request?.receiptNo, reqBody?.request?.receiptNo);

  const { res: recRes } = await api(venue, "/api/partner/subscription/receipt", {
    method: "POST",
    body: JSON.stringify({ note: "Test çek — köçürmə edildi" }),
  });
  check("payment-receipt", "«Çek göndərdim» qeydi göndərildi", recRes.status === 200, `HTTP ${recRes.status}`);

  // ---- 18. Qiymətlər və Super Admin manual +30 gün ----
  const { body: pricingBody } = await api(sa, "/api/public/pricing");
  const venuePrices = (pricingBody?.venue ?? []).map((p) => p.monthlyPrice);
  const venueLeads = (pricingBody?.venue ?? []).map((p) => p.perLeadQapik);
  const tourPrices = (pricingBody?.tour ?? []).map((p) => p.monthlyPrice);
  const tourLeads = (pricingBody?.tour ?? []).map((p) => p.perLeadQapik);
  check(
    "pricing-sync",
    "Qiymətlər vahiddir: məkan 0/25/50 + 20/30/50, tur 0/25/50 + 20/40/60",
    JSON.stringify(venuePrices) === "[0,25,50]" && JSON.stringify(venueLeads) === "[20,30,50]" && JSON.stringify(tourPrices) === "[0,25,50]" && JSON.stringify(tourLeads) === "[20,40,60]",
    JSON.stringify({ venuePrices, venueLeads, tourPrices, tourLeads })
  );

  const { body: partnersBody } = await api(sa, "/api/super/partners");
  const testPartner = (partnersBody ?? []).find((p) => p.name === "Test Lounge");
  // Pending çeki olan partnyor (venue cookie Nurgül Lounge ola bilər)
  const paymentPartner = (partnersBody ?? []).find((p) => p.pendingPlan) ?? testPartner;
  const { res: confRes, body: confBody } = await api(sa, `/api/super/partners/${paymentPartner.id}/action`, {
    method: "POST",
    body: JSON.stringify({ action: "confirm" }),
  });
  const thirty = confBody?.endAt ? Math.round((new Date(confBody.endAt).getTime() - Date.now()) / 86400000) : 0;
  check("payment-confirm", "Super Admin çeki təsdiqlədi → 30 gün ACTIVE", confRes.status === 200 && thirty >= 29 && thirty <= 31, `HTTP ${confRes.status}, ${thirty} gün`);

  const { res: remRes } = await api(sa, `/api/super/partners/${paymentPartner.id}/action`, {
    method: "POST",
    body: JSON.stringify({ action: "reminder" }),
  });
  check("renewal-reminder", "Yeniləmə e-poçtu göndərildi", remRes.status === 200, `HTTP ${remRes.status}`);

  // ---- 19. Audit jurnalı ----
  const { body: auditBody } = await api(sa, "/api/super/audit");
  const actions = (auditBody ?? []).map((l) => l.action);
  check(
    "audit",
    "Audit: ödəniş sorğusu, çek, təsdiq, xatırlatma",
    ["PAYMENT_REQUESTED", "PAYMENT_RECEIPT_SUBMITTED", "PAYMENT_CONFIRMED", "REMINDER_SENT"].every((a) => actions.includes(a))
  );

  // ---- 20. Manual BLOK / AÇ (QA 10 dolan axın) ----
  const { res: blockRes, body: blockBody } = await api(sa, `/api/super/partners/${testPartner.id}/action`, {
    method: "POST",
    body: JSON.stringify({ action: "block" }),
  });
  check("manual-block", "Paneli dayandır (Blokla) → SUSPENDED", blockRes.status === 200 && blockBody?.status === "SUSPENDED", `HTTP ${blockRes.status}`);

  const { res: suspTourRes } = await api(partner, "/api/partner/tours", {
    method: "POST",
    body: JSON.stringify({ title: "Qadağan olmalı tur", category: "Ekoturizm", city: "Bakı", priceAzn: 10, startDatetime: new Date().toISOString(), endDatetime: new Date(Date.now() + 3600000).toISOString(), startAddress: "test addr" }),
  });
  check("suspend-block", "Dayandırılmış partnyor tur yarada bilmir (403)", suspTourRes.status === 403, `HTTP ${suspTourRes.status}`);

  const { res: unblockRes, body: unblockBody } = await api(sa, `/api/super/partners/${testPartner.id}/action`, {
    method: "POST",
    body: JSON.stringify({ action: "unblock" }),
  });
  check("manual-unblock", "Yenidən aç → ACTIVE", unblockRes.status === 200 && unblockBody?.status === "ACTIVE", `HTTP ${unblockRes.status}`);

  // ---- 21. Rədd axını (QA 10) ----
  const { body: rejApp } = await api(null, "/api/public/applications", {
    method: "POST",
    body: JSON.stringify({ type: "TOUR", businessName: "Rədd Tur Co", phone: "+994 50 111 22 33", email: "reject@demo.az", category: "Dağçılıq", lat: 40.4, lng: 49.8, addressText: "test", fleetDescription: "1 minibus" }),
  });
  const { body: rejList } = await api(sa, "/api/super/applications?status=PENDING");
  const rejAppRow = (rejList ?? []).find((a) => a.appNumber === rejApp.appNumber);
  const { res: rejRes } = await api(sa, `/api/super/applications/${rejAppRow.id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason: "Test səbəbi" }),
  });
  check("reject", "Müraciət rədd edildi + imtina e-poçtu", rejRes.status === 200);
  const { body: rejOutbox } = await api(sa, "/api/super/outbox");
  check("reject-email", "İmtina e-poçtu outbox-da (Bölmə 6.3)", (rejOutbox ?? []).some((o) => o.to === "reject@demo.az" && o.kind === "REJECTED"));

  // ---- Yekun ----
  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n📊 Nəticə: ${passed} uğurlu / ${failed} uğursuz — cəmi ${results.length} yoxlama\n`);
  if (failed > 0) {
    console.log("Uğursuz yoxlamalar:");
    results.filter((r) => !r.ok).forEach((r) => console.log(`  ❌ [#${r.id}] ${r.name} ${r.extra}`));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error("Smoke test xətası:", e);
  process.exit(1);
});
