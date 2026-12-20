# Qoshul — B2B Veb Platforması

**Tur şirkətləri və məkanlar üçün vahid B2B idarəetmə mərkəzi.**
Veb — bizneslər üçün idarəetmə paneli, mobil tətbiq — istifadəçilər üçün qoşulma yeri. Hər ikisi **eyni mərkəzli bazaya** (Single Source of Truth) qoşulur.

> QƏTİ QAYDA: Platformanın adı hər yerdə yalnız **«Qoshul»** yazılır. Bu platforma **100% B2B**-dir — vebdə adi istifadəçi (B2C) qeydiyyatı, səbət, bilet alma və ya rezervasiya **yoxdur**. Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi üzərindən həyata keçirilir.

## Texnologiya (Ən yaxşı seçim)

| Qat | Texnologiya | Səbəb |
| --- | --- | --- |
| Frontend | **Next.js 16 (App Router) + React 19 + TypeScript** | SSR/SEO, server-side RBAC route guard-lar, vahid Veb+API lay |
| Stil | **Tailwind CSS 4** | Default palitra dəqiq brend rənglərinə uyğundur (green-700 = #15803D və s.) |
| Backend | **Rust (axum) — media, QR check-in və əlaqə** + Next.js Route Handlers (auth/panel idarəetmə) | Yeni media/check-in/contact endpoint-ləri 100% Rust; Node.js yalnız frontend + köhnə panel API-ləri |
| Baza | **Prisma ORM + SQLite** (produksiyada PostgreSQL/Supabase-ə bir sətirlə keçid) | Bölmə 10-dakı 11 əsas cədvəl, UNIQUE constraint-lər |
| Auth | **jose JWT (httpOnly cookie) + scrypt şifrə hash** | Rol əsaslı icazə (RBAC), kodla giriş axını |
| Xəritə | **Leaflet + OpenStreetMap** | 'Mərkəzə pin qoy' — lat/lng dəqiq |
| QR | **Rust `qrcode` (check-in QR SVG) + `qrcode` npm (app deep link)** | Sabit partnyor QR-u Rust-da yaradılır; tətbiq QR-ları üçün SVG generator |
| İxrac | **SheetJS (xlsx)** | Sərnişin siyahısı Excel-də |
| İkonlar | **lucide-react** | Vahid dairəviləşdirilmiş ikon paketi — emoji və süni SVG yoxdur |

## Səhifə xəritəsi

| URL | Giriş | Məqsəd |
| --- | --- | --- |
| `/` | İctimai | Foto-fonlu Liquid Glass hero + oturacaq önizləməsi, KPI, partnyor profilləri, Necə işləyir, Qiymətlər, AI xidmətləri, FAQ |
| `/partnyorlar` | İctimai | Bütün partnyorların ÜMUMİ profilləri (kateqoriya, ünvan, tutum, şəkillər) — tab + filtr + axtarış |
| `/turlar` | İctimai | Canlı turlar vitrini (filtr + «Qoshul tətbiqində aç» QR modal) |
| `/mekanlar` | İctimai | Canlı məkanlar vitrini (read-only) |
| `/qiymetler` | İctimai | Vahid Rust `pricing_plans`: məkan 0/25/50 AZN + 20/30/50 qəpik; tur 0/25/50 AZN + 20/40/60 qəpik |
| `/haqqimizda` | İctimai | B2B + B2C «WAU» səhifəsi: fəlsəfə, istifadəçilər və bizneslər üçün 2 geniş Liquid Glass blok, üç addalı ekosistem, dəyərlər, **Komandamız** — rəsmi 3 üzv (Amin Nuriyev / CFO, Muhəmməd Abdullayev / Full-Stack Developer, Ədalət Nəzirli / CTO) |
| `/faq` | İctimai | **FAQ & Əlaqə** — 13 sual-cavab (qiymət/komissiya + manual ödəniş) + əlaqə forması (100% Rust backend) |
| `/elaqe` | Köhnə link | Avtomatik `/faq`-a yönləndirir (308 permanent redirect) |
| `/qaydalar` | İctimai | İstifadə Şərtləri və Platforma Qaydaları — B2B təyinatı, QSL kod qaydası, partnyor öhdəlikləri, Suspend mexanizmi |
| `/mexfilik` | İctimai | Məxfilik Siyasəti — toplanan məlumatlar, istifadə məqsədi, təhlükəsizlik tədbirləri, partnyor hüquqları |
| `/muqavile` | İctimai | Partnyorluq və Abunəlik Şərtləri — 30 günlük abunə, manual ödəniş (kart → çek → təsdiq), qəpik hesablama |
| `/qeydiyyat` | İctimai | Məkan (14 sahə + 16 teq) / Tur şirkəti qeydiyyat formaları |
| `/giris` | İctimai | Kodla giriş (QSL-XXXX-XX) + Partnyor girişi |
| `/panel` | Partnyor | Dashboard: KPI, abunə xəbərdarlığı, canlı fəaliyyət lenti |
| `/panel/turlar` | Partnyor | Tur yaratma + **Avtobus oturacaq xəritəsi** + marşrut xətti + boş/dolu yer xülasəsi + bütün aktiv avtobusların vahid siyahısı |
| `/panel/mekan` | Partnyor | Canlı boş masa sayı, zonalar, kampaniyalar |
| `/panel/rezervasiyalar` | Partnyor | Cədvəl + filtrlər + Excel ixracı (köhnə kamera/QR oxuyucu ləğv edilib) |
| `/panel/qr` | Partnyor | **Sabit, unikal QR Check-in lövhəsi**: böyük QR, çap/PDF, PNG kart, canlı «QR ilə gəldi» siyahısı |
| `/panel/profil` | Partnyor | **Profil və Media** (Instagram tipli): avatar, qalereya, Reels, tədbirlər — həm məkan, həm tur demo hesabında |
| `/panel/abunelik` | Partnyor | 30 günlük abunə, manual ödəniş (Ödəniş məlumatı al → çek → Super Admin təsdiqi), tarixçə, limitlər |
| `/panel/isciler` | Partnyor | **İşçilər** (Users) — komanda/işçi əlavə etmə, rol və icazələr |
| `/panel/ayarlar` | Partnyor | **Ayarlar** (Settings) — məkan məlumatlarının redaktəsi (masa sayı, tutum, sahə, xüsusiyyətlər, iş saatları), depozit standartları, şifrə |
| `/panel/tenzimlemeler` | Köhnə link | `/panel/ayarlar`-a yönləndirir |
| `/super-admin` | Qoshul komandası | Müraciət növbəsi, QSL kod, partnyorlar, paketlər, audit, outbox |

## Giriş axını (Approval-Code Gating)

```
Müraciət (/qeydiyyat)  →  status: PENDING  →  APP-2026-XXXX nömrəsi
Super Admin yoxlayır   →  Təsdiqlə  →  QSL-XXXX-XX kodu (SHA-256 hash, 72 saat)
Partnyor (/giris)      →  kod + e-poçt  →  şifrə təyin edir  →  kod bağlanır  →  /panel
Rədd                    →  nəzakətli imtina e-poçtu → panelə giriş yoxdur
```

Təhlükəsizlik: kodlar bazada yalnız **SHA-256 hash** şəklində saxlanılır, tək istifadəlikdir, e-poçta bağlıdır; **5 səhv cəhd → 15 dəqiqəlik blok** (rate limiting); RBAC server-side sərtləşir.

## Race Condition qoruması (Bölmə 9.2)

Oturacaq rezervasiyası **şərtli atomik UPDATE** ilə yazılır:
yalnız `status = AVAILABLE` olan oturacaq dəyişə bilər — eyni saniyədə 10 paralel sorğudan **yalnız 1-i** uğurlu olur, digərləri 409 alır. `UNIQUE(tour_id, seat_number)` baza səviyyəsində qorunur. 5 dəqiqəlik HOLD mexanizmi vaxtı bitəndə avtomatik boşaldılır (lazy sweep).

## İşə salma

```bash
npm install
cp .env.example .env          # QOSUL_DB_URL, AUTH_SECRET təyin edin
npm run db:push               # sxemi bazaya yaz
npm run db:seed               # demo məlumatları (idempotent)
npm run dev                   # http://localhost:3000
```

### Testlər

```bash
npm run test:smoke             # 74 yoxlama: qiymət sinxronu, manual ödəniş, +30 gün, blok/aç, RBAC, QR, export
npm run test:race              # 10 paralel eyni-oturacaq sorğu → 1 uğur / 9 rədd
```

### Demo hesabları (seed-dən)

| Rol | E-poçt | Şifrə |
| --- | --- | --- |
| Super Admin | `super@qosul.app` | `QosulSuper2026!` |
| Tur partnyoru (Xəzər Travel) | `info@xezertravel.az` | `XezerTravel2026!` |
| Məkan partnyoru (Nurgül Lounge) | `info@nurgul.az` | `NurgulLounge2026!` |

Seed həmçinin 2 ədəd **PENDING** müraciət yaradır (Şuşa Travel, Cafe Nəsimi) — Super Admin panelindən təsdiq/rədd axınunu canlı test etmək üçün.

### Demo giriş düymələri (`/giris`)

Giriş səhifəsində aşağıda **«Demo giriş — paneli sınaq üçün»** kartı var: iki düymə ilə bir kliklə partnyor panelinə daxil olunursunuz (şifrə yazmağa ehtiyac yoxdur):

- **Nurgül Lounge** — Məkan partnyoru paneli (`/panel/mekan`)
- **Xəzər Travel** — Tur partnyoru paneli (`/panel/turlar`)

Düymələr yuxarıdakı seed hesabları ilə `/api/auth/login` endpointinə sorğu göndərir və sessiya cooki-e yazır.

> Sandbox mühitində SMTP olmadığından bütün e-poçtlar `email_outbox` cədvəlinə yazılır və Super Admin panelində «E-poçt outbox» tabında görünür. Produksiyada SMTP adapteri `src/lib/email.ts`-dəki `send()` funksiyasına qoşulur.

## Google loqosu (favicon / SEO)

`public/` qovluğunda orijinal Qoshul loqosundan (heç bir yeni SVG/cizgi yoxdur) yaradılmış fayllar:

| Fayl | Ölçü | Məqsəd |
| --- | --- | --- |
| `favicon.ico` | 16+32+48 (multi-size) | brauzer tab / Google axtarış ikonu |
| `favicon-48x48.png` | 48×48 | Google Search minimum kvadrat ikon |
| `favicon-192x192.png` / `favicon-512x512.png` | 192 / 512 | PWA + JSON-LD loqo |
| `apple-touch-icon.png` | 180×180 | iOS ana ekran ikonu |
| `site.webmanifest` | — | name "Qoshul", theme_color `#15803D`, icons 192/512 |
| `og-image.png` | 1200×630 | Open Graph / Twitter önizləmə (loqo + brend adı) |

Head teqləri `src/app/layout.tsx`-də metadata API vasitəsilə qurulub: `title`,
`og:title/og:description/og:image`, `twitter:card = summary_large_image`, ikon linkləri
və **JSON-LD `Organization`** şeması (`name: "Qoshul"`, `logo: favicon-192x192.png`).

## Qiymətlər — vahid Rust `pricing_plans`

Bütün qiymətlər yalnız **Rust backend** `GET /api/media/pricing` (qosul-media) konfiqurasiyasından oxunur.
Next.js `/api/public/pricing` yalnız proxy-dir; `/qiymetler`, `/panel/abunelik`, `/muqavile`, FAQ və
Super Admin eyni JSON-dan istifadə edir. Köhnə 49/99/199 AZN qiymətlər tamamilə silinib.

| Növ | Paket | Ay | Komissiya |
| --- | --- | --- | --- |
| Məkan | Standart | 0 AZN | 20 qəpik / müştəri |
| Məkan | Plus | 25 AZN | 30 qəpik / müştəri |
| Məkan | Pro / VIP Premium | 50 AZN | 50 qəpik / müştəri |
| Tur | Standart (Pulsuz) | 0 AZN | 20 qəpik / müştəri |
| Tur | Pro | 25 AZN | 40 qəpik / müştəri |
| Tur | VIP / Premium | 50 AZN | 60 qəpik / müştəri |

## Manual ödəniş (Stripe/kart ödənişi YOXDUR)

`/panel/abunelik` tam manual axınla işləyir:

1. Partnyor paketi seçir → **«Ödəniş məlumatı al»** → `PENDING` sorğu yaranır.
2. Qoshul komandası bank kartı məlumatlarını rəsmi e-poçtla göndərir.
3. Partnyor köçürmə edir, çeki e-poçtla cavab və ya **«Çek göndərdim»** formu ilə göndərir.
4. Status **«Çek yoxlanılır (Təsdiq gözləyir)»** qalır.
5. Super Admin **«+30 gün / Çeki təsdiqlə»** basır → `active_until = təsdiq tarixi + 30 gün`, status `ACTIVE`.

`/super-admin` → Partnyorlar tabında hər partnyor üçün:
**«+30 gün / Çeki təsdiqlə»**, **«Yeniləmə e-poçtu»**, **«Paneli dayandır (Blokla)» / «Yenidən aç»**.
Blok edilmiş partnyor yalnız `/panel/abunelik` ekranını görür. Bütün əməliyyatlar `audit_logs`-a yazılır.

Xatırlatma: bitməyə **5 gün** qalan və **30 gün** tamam olanda avtomatik e-poçt
(`runDueReminders`; panellər açılarkən və `POST /api/cron/reminders` ilə). Manual düymə:
**«Yeniləmə e-poçtu»**.

## Profil və Media (`/panel/profil`) — Instagram tipli idarəetmə

Panelə «Profil və Media» bölməsi əlavə edilib (həm məkan, həm tur partnyorları üçün):

- **A) Canlı profil başlığı** — dairəvi profil fotosu (kliklə yüklə/sil, kvadrat kəsim),
  ad + təsdiq nişanı + kateqoriya/paket etiketləri, redaktə edilə bilən bio, ünvan,
  statistika zolağı (Paylaşımlar / Reels / Baxış / Yönləndirilən müştərilər).
- **B) 3 tablı məzmun grid-i** — Şəkillər (qeydiyyat şəkilləri avtomatik köçürülür +
  drag&drop yükləmə, təsvir, sıralama, silmə), Reels (9:16 MP4/WEBM ≤32 MB, qapaq
  şəkli, caption, əlaqəli keçid, baxış sayı, şaquli pleyer modal, paylaş/redaktə/sil),
  Tədbirlər (aktiv turlar / elanlar / kampaniyaların önizləməsi).
- **C) Paket məntiqi** — limitlər Rust servisindən gəlir: VENUE_PRO / TOUR_PRO / TOUR_VIP = tam (60 şəkil + Reels);
  VENUE_PLUS = 30 şəkil, Reels bağlı; STANDART = 6 şəkil, Reels bağlı. Demo hesablar PRO-dur → hamısı açıqdır.

### QR Check-in — partnyorun öz sabit QR kodu (`/panel/qr`)

Köhnü **kamera/QR oxuyucu** Admin Paneldən tamamilə ləğv edilib. Yeni model **free-rider qoruması**dır:

- Hər partnyor üçün Rust servisində unikal, sabit `checkin_qr_token` yaradılır:
  `HMAC-SHA256(partnerId, QOSUL_CHECKIN_SECRET)` → 32 heks simvol. Deterministik olduğu üçün
  instance restart/deploy zamanı çap edilmiş QR kod pozulmur.
- `/panel/qr` bölməsində böyük QR kod + **«Çap et / PDF»**, **«Kartı yüklə (PNG)»**, linki kopyalama
  və «Telefonda sına» düymələri var.
- Müştəri telefonla QR-i oxuyur, `/checkin/{token}` səhifəsində adını yazıb gəlişi təsdiqləyir.
- Panel **«QR ilə gəldi»** siyahısını və sayını hər 3 saniyədə yeniləyir (real vaxt).
- QR kodu yalnız həmin partnyora aiddir; token təsadüfi, public confirm endpoint-i rate-limit-lidir.

### Tur marşrutu və avtobus xülasəsi (`/panel/turlar`)

- Hər tur üçün **istiqamət və marşrut xətti**: çıxış nöqtəsi → ara dayanacaqlar → təyinat yeri → dönüş.
- **Avtobus üzrə boş/dolu yer xülasəsi**: «20 yerlik Mercedes Sprinter — 2 dolu, 17 boş, 1 bağlı».
- **Bütün aktiv avtobusların vahid siyahısı**: hər avtobusun marşrutu, tarixi, doluluq xətti və statusu bir yerdə.
- İnteraktiv avtobus oturacaq xəritəsi (dolu/boş) qorunub saxlanılıb.

### Media backend — 100% Rust (qosul-media)

Bütün yeni media endpoint-ləri `rust-media/` layihəsində **Rust** (axum + tokio + serde)
üzərində qurulub — musl statik linux x86-64 binariyası. Frontend Node.js-də qalır və
`/api/media/*` sorğularını Next.js rewrites (proxy) ilə Rust-a yönləndirir.

| Endpoint | İstiqamət |
| --- | --- |
| `GET /api/media/pricing` | vahid qiymət konfiqurasiyası (məkan/tur, 0/25/50 AZN + komissiya) |
| `GET /api/media/state` | profil fotosu, bio, qalereya, reels, limitlər (vahid cavab) |
| `POST/DELETE /api/media/profile-photo` | profil fotosu yüklə/sil (≤4 MB) |
| `PUT /api/media/profile` | bio redaktəsi (≤500 simvol) |
| `POST /api/media/gallery` (+`/import`, `/{id}`, `/reorder`) | qalereya idarəsi (≤8 MB/şəkil) |
| `POST /api/media/reels` (+`/{id}`, `/{id}/thumbnail`, `/{id}/view`) | Reels idarəsi (≤32 MB video) |
| `GET /api/media/checkin` (+`/qr.svg`, `/resolve`, `/confirm`) | Sabit QR token, Rust SVG, canlı gəlişlər |
| `POST /api/media/contact` | `/faq` əlaqə forması (100% Rust store, IP rate-limit) |
| `GET /api/media/file/{fileId}` | fayl təqdimatı (uuid, Range/206 dəstəyi) |

Sessiya yoxlaması: `qosul_session` JWT (HS256) Rust-da əl ilə yoxlanılır (jose ilə eyni sirr).
Paket qapısı: Rust daxili `/api/partner/subscription` cavabından `planCode` oxuyur (60 s cache).
Yüklənən fayllar `$QOSUL_MEDIA_DIR`-də saxlanılır, metadata `store.json`-da.

## Produksiya yayımı (ZCode Sites)

Sayt **Next.js standalone + Rust qosul-media servisi** ilə ZCode Sites buluduna yayımlanır:

```bash
bash scripts/stage.sh          # next build + .zcode-site/stage hazırlanır
# (deploy zcode-site CLI ilə aparılır)
```

Arxitektura: `output: "standalone"` (`next.config.ts`) + Prisma mühərriki üçün `outputFileTracingIncludes`;
`deploy/start.sh` — bulud instansiyasında: SQLite bazası demo seed-dən `$DATA_DIR`-ə kopyalanır,
`AUTH_SECRET` instansiya üçün yaradılır (paketə sirr daxil edilmir), server `0.0.0.0:$PORT`-da işləyir;
**Rust `bin/qosul-media` servisi** fon rejimində `127.0.0.1:4000`-da işə salınır və media faylları
`$DATA_DIR/media`-da saxlanılır (Next.js `/api/media/*` rewrites ilə yönləndirir). QR check-in linkləri
üçün `QOSUL_PUBLIC_URL` istifadə olunur (default: canlı sayt ünvanı).

**Live URL:** `https://qosul-t71r.zai-ai.site`

Qeydlər:
- Bulud instansiyasının `$DATA_DIR`-i müvəqqətidir — instance recycle olduqda yazılışlar (yeni rezervasiyalar, hesab dəyişiklikləri) demo seed vəziyyətinə qayıdır. Davamlı produksiya üçün PostgreSQL-ə keçid (`prisma/schema.prisma` → `provider = "postgresql"`) tövsiyə olunur.
- `AUTH_SECRET` instansiya başına generasiya olunur — instance yenidən başladıqda aktiv sessiyalar açılır (demo hesablarla yenidən giriş kifayətdir).

## GitHub repozitoriyası

Kod tam tarixçə ilə burda yayımlanır: **https://github.com/Amin099015/qoshul.com**

```bash
git clone https://github.com/Amin099015/qoshul.com.git
cd qoshul.com
npm install && cp .env.example .env && npm run db:push && npm run db:seed
```

## Qovluq strukturu

```
qosul/
├── prisma/schema.prisma        # 11 əsas cədvəl + dəstəkçi cədvəllər
├── scripts/
│   ├── seed.mjs                 # demo məlumatları
│   ├── smoke-test.mjs           # 66 yoxlamalı QA suite (Bölmə 13)
│   └── race-test.mjs            # race-condition dərin testi
└── src/
    ├── app/                     # səhifələr + API marşrutları
    ├── components/              # public / registration / panel / superadmin / ui
    └── lib/                     # prisma, auth (JWT/RBAC), codes (QSL), seats (race-safe), email, audit
```

## QA və Qəbul Meyarları (Bölmə 13)

Smoke test bu bəndləri avtomatik əhatə edir: brend qaydası (heç bir yerdə «Qoshul.az» yoxdur), B2C elementlərinin olmaması, QR modal, 14 sahə + 16 teq doğrulaması, QSL formatı və tək-istifadəliklik, rate limit (5→429), imtina axını, avtobus rəngləri, race condition (10 paralel → 1 uğur), QR check-in, RBAC (403/307), Excel ixracı, canlı mövcudluq sinxronu, audit jurnalı.
