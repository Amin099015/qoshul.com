// Qoshul — Race Condition dərin testi (Bölmə 9.2 / QA #12)
// Eyni oturacağa eyni saniyədə N paralel sorğu → yalnız 1-i uğurlu olmalıdır.
// İşə salma: node scripts/race-test.mjs [baseUrl] [parallelCount]
const BASE = process.argv[2] || "http://localhost:3000";
const N = parseInt(process.argv[3] || "10", 10);

async function main() {
  console.log(`\n🏁 Race Condition testi: ${N} paralel sorğu, eyni oturacaq\n`);

  // Tur partnyoru kimi gir, tur yarat
  const login = await fetch(BASE + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "info@xezertravel.az", password: "XezerTravel2026!" }),
  });
  const cookie = login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  if (!login.ok) throw new Error("Tur partnyoru girişi alınmadı");

  const toursRes = await fetch(BASE + "/api/partner/tours", { headers: { Cookie: cookie } });
  const { tours, busLayouts } = await toursRes.json();
  const layout = busLayouts[0];

  const start = new Date(Date.now() + 86400000);
  const create = await fetch(BASE + "/api/partner/tours", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      title: `Race Test Turu ${Date.now()}`,
      category: "Ekoturizm",
      city: "Bakı",
      priceAzn: 30,
      startDatetime: start.toISOString(),
      endDatetime: new Date(start.getTime() + 8 * 3600000).toISOString(),
      startAddress: "Bakı, test",
      busLayoutId: layout.id,
      publish: true,
    }),
  });
  const { tourId } = await create.json();
  console.log(`Tur yaradıldı: ${tourId} (${layout.totalSeats} yer)\n`);

  // EYNİ oturacağa N paralel sorğu
  const seat = 5;
  const results = await Promise.all(
    Array.from({ length: N }, (_, i) =>
      fetch(BASE + "/api/app/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tourId, seatNumber: seat, customerName: `Yarışçı ${i + 1}`, confirm: true }),
      })
        .then((r) => r.status)
        .catch(() => "ERR")
    )
  );

  const wins = results.filter((s) => s === 201).length;
  const rejected = results.filter((s) => s === 409).length;
  console.log(`Nəticə: ${wins} uğurlu / ${rejected} rədd / ${N - wins - rejected} xəta`);

  // Oturacağın yekun statusu BOOKED olmalıdır
  const seatRes = await fetch(BASE + `/api/partner/tours/${tourId}/seats`, { headers: { Cookie: cookie } });
  const { seats } = await seatRes.json();
  const final = seats.find((s) => s.seatNumber === seat);

  const pass = wins === 1 && rejected === N - 1 && final?.status === "BOOKED";
  console.log(`Yekun status: oturacaq #${seat} = ${final?.status}`);
  console.log(pass ? "\n✅ RACE CONDITION QORUMASI İŞLƏYİR — yalnız 1 rezervasiya keçdi" : "\n❌ XƏTA: birdən çox rezervasiya keçdi!");

  // Idempotency yoxlaması: eyni sorğunu təkrar göndər
  const dup = await fetch(BASE + "/api/app/reserve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tourId, seatNumber: seat, customerName: "Yarışçı 1", confirm: true, idempotencyKey: "same-key" }),
  });
  console.log(`Idempotency (təkrar sorğu): HTTP ${dup.status} ${dup.status === 409 ? "— ikinci dəfə keçmədi ✅" : ""}`);

  process.exit(pass ? 0 : 1);
}

main().catch((e) => {
  console.error("Race test xətası:", e);
  process.exit(1);
});
