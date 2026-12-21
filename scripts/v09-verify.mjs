// v0.9 — end-to-end verification: spaces CRUD, per-space deposit, public profile
// pages (/mekan/:id, /tur/:id), map chooser links, deposit move (Ayarlar→Məkan/Turlar),
// unified pricing 50/40/50, and public deposit API.
const BASE = "http://127.0.0.1:3000";
const MEDIA = "http://127.0.0.1:4000";
const jar = {};
let pass = 0, fail = 0;

function check(name, ok, detail = "") {
  if (ok) { pass++; console.log("✓", name); }
  else { fail++; console.log("✗", name, detail); }
}

async function login(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const cookie = res.headers.get("set-cookie") ?? "";
  jar[email] = cookie;
  return res.ok;
}

async function api(method, path, body, who) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(who ? { cookie: jar[who] } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, body: data, text: undefined };
}

(async () => {
  // 1. Logins
  check("login venue partner", await login("info@nurgul.az", "NurgulLounge2026!"));
  check("login tour partner", await login("info@xezertravel.az", "XezerTravel2026!"));

  // 2. Pricing (via Next proxy → Rust)
  const pr = await api("GET", "/api/media/pricing");
  check("pricing unified 50/40/50",
    JSON.stringify((pr.body?.venue ?? []).map(p => p.perLeadQapik)) === "[50,40,50]" &&
    JSON.stringify((pr.body?.tour ?? []).map(p => p.perLeadQapik)) === "[50,40,50]" &&
    JSON.stringify((pr.body?.venue ?? []).map(p => p.monthlyPrice)) === "[0,25,50]");

  // 3. Spaces — demo auto-seed on first GET
  const sp = await api("GET", "/api/media/spaces", undefined, "info@nurgul.az");
  const spaces = sp.body?.spaces ?? [];
  console.log("   spaces:", spaces.length, "cabinets:", spaces.filter(s => s.kind === "CABINET").map(s => `${s.label}/${s.depositEnabled ? s.depositAmount : 0}`).join(","));
  check("spaces demo auto-seed (18 yer)", spaces.length === 18, `got ${spaces.length}`);
  check("demo includes VIP kabinets with deposits",
    spaces.filter(s => s.kind === "CABINET").length === 2 &&
    spaces.some(s => s.label === "VIP Kabinet #1" && s.depositEnabled && Number(s.depositAmount) === 50));

  // 4. Space CRUD
  const created = await api("POST", "/api/media/spaces", {
    kind: "TABLE", label: "Masa #4", zone: "Terrassa", row: 2, col: 3, seats: 6,
    status: "FREE", depositEnabled: false, depositAmount: 0, depositNote: "",
  }, "info@nurgul.az");
  const newId = created.body?.id;
  check("space create", created.status === 201, JSON.stringify(created.body));
  const patched = await api("PATCH", `/api/media/spaces/${newId}`, {
    kind: "TABLE", label: "Masa #4 — VIP", zone: "Terrassa", row: 2, col: 3, seats: 6,
    status: "RESERVED", depositEnabled: true, depositAmount: 25, depositNote: "Şərt qeydi",
  }, "info@nurgul.az");
  check("space update (status + deposit)", patched.status === 200, JSON.stringify(patched.body));
  const del = await api("DELETE", `/api/media/spaces/${newId}`, undefined, "info@nurgul.az");
  check("space delete", del.status === 200);

  // 5. Public profile (Rust) — spaces + deposit visible publicly
  const venueList = await fetch(`${BASE}/api/public/showcase?type=venue`).then(r => r.json());
  const venueId = venueList.venues?.[0]?.id;
  const tourList = await fetch(`${BASE}/api/public/showcase?type=tour`).then(r => r.json());
  const tourId = tourList.tours?.[0]?.id;
  check("showcase venue has lat/lng", venueList.venues?.[0]?.lat != null && venueList.venues?.[0]?.lng != null);
  check("showcase tour has lat/lng", tourList.tours?.[0]?.lat != null);

  const dep = await api("GET", `/api/public/deposit?targetId=${venueId}`);
  check("public deposit: per-space list", (dep.body?.spaces ?? []).length === 18 && dep.body?.spaces?.some(s => s.depositEnabled));
  check("public deposit: no global for venue", dep.body?.deposit === null || dep.body?.deposit?.enabled === false);

  // 6. Tour partner global deposit (moved to /panel/turlar)
  const ds = await api("PUT", "/api/media/deposit/settings", {
    enabled: true, amount: 20, per: "PERSON", note: "Tura qoşulmazdan öncə ödənilir",
  }, "info@xezertravel.az");
  check("tour deposit PUT (via panel/turlar flow)", ds.status === 200, JSON.stringify(ds.body));
  const depTour = await api("GET", `/api/public/deposit?targetId=${tourId}`);
  check("public deposit: global for tour", depTour.body?.deposit?.enabled === true && depTour.body?.deposit?.amount === 20);

  // 7. Public profile pages render
  const mekanHTML = await fetch(`${BASE}/mekan/${venueId}`).then(r => r.text());
  check("/mekan/:id renders", mekanHTML.includes("Nurg") && /depozit/i.test(mekanHTML) && mekanHTML.includes("VIP Kabinet"));
  const turHTML = await fetch(`${BASE}/tur/${tourId}`).then(r => r.text());
  check("/tur/:id (tour) renders", turHTML.includes("Qəbələ") && turHTML.includes("Marşrut"));
  // company profile: partner id
  const partners = await api("GET", "/api/public/partners");
  const tourPartnerId = (partners.body?.partners ?? []).find(p => p.type === "TOUR")?.id;
  const companyHTML = await fetch(`${BASE}/tur/${tourPartnerId}`).then(r => r.text());
  check("/tur/:id (company) renders", companyHTML.includes("Xəzər Travel") && companyHTML.includes("Aktiv turlar"));

  // 8. Home page: profile links + map chooser present
  const homeHTML = await fetch(`${BASE}/`).then(r => r.text());
  check("home has Profili tam bax link (/mekan/)", homeHTML.includes("/mekan/") && homeHTML.includes("Profili tam bax"));
  check("home has 3-way map chooser", homeHTML.includes("Google Maps") && homeHTML.includes("Apple Maps") && homeHTML.includes("OpenStreetMap"));

  // 9. Rust public profile endpoint (used by profile pages)
  const pp = await fetch(`${MEDIA}/api/media/public/profile?partnerId=${tourPartnerId}`).then(r => r.json());
  check("Rust public profile endpoint", pp.ok === true && Array.isArray(pp.spaces) && pp.deposit?.enabled === true);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail > 0 ? 1 : 0);
})();
