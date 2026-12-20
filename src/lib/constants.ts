// Qoshul — brend sabitləri, kateqoriyalar, teqlər və etiketlər
// QƏTİ QAYDA: Platformanın adı hər yerdə YALNIZ "Qoshul" yazılır.
export const BRAND = {
  name: "Qoshul",
  tagline: "Biznesini Qoshul ilə idarə et, boş yerlərini canlı doldur",
  // Deep link sxemi (mobil tətbiq)
  deepLinkScheme: "qoshul",
  appStoreUrl: "https://apps.apple.com/app/qoshul",
  playStoreUrl: "https://play.google.com/store/apps/details?id=az.qoshul.app",
} as const;

// Bölmə 2.2 — Rəsmi Rəng Palitrası (CSS tokenləri)
export const COLORS = {
  green: "#15803D",
  greenHover: "#166534",
  greenSoft: "#DCFCE7",
  orange: "#F97316",
  orangeHover: "#EA580C",
  orangeSoft: "#FFEDD5",
  pinBlue: "#2563EB",
  surface: "#F8FAFC",
  card: "#FFFFFF",
  border: "#E2E8F0",
  heading: "#0F172A",
  body: "#334155",
  muted: "#64748B",
  danger: "#DC2626",
  offline: "#94A3B8",
} as const;

// Şəhərlər (filtr üçün)
export const CITIES = [
  "Bakı",
  "Xankəndi",
  "Gəncə",
  "Bərdə",
  "Mingəçevir",
  "Şuşa",
  "Qəbələ",
  "Şəki",
  "Lənkəran",
  "Naftalan",
  "Quba",
  "Zaqatala",
] as const;

// Məkan kateqoriyaları + alt-kateqoriyaları (dinamik yüklənmə)
export const VENUE_CATEGORIES: Record<string, string[]> = {
  Restoran: ["Milli mətbəx", "Avropa mətbəxi", "Grill / Barbekü", "Sushi / Asiya", "Fast food", "Ailə restoranı"],
  Kafe: ["Kofe evi", "Konditer", "Çay evi", "Dessert bar", "Bistro"],
  Lounge: ["Cigar lounge", "Music lounge", "Roof lounge", "Sport lounge"],
  Pub: ["İr pub", "Sport pub", "Craft beer"],
  "Əyləncə mərkəzi": ["Bowling", "Bilyard", "Kino", "Oyun zonası", "Karaoki klub"],
  "Digər": ["Konfrans zalı", "Tədbir meydanı"],
};

// Tur kateqoriyaları + alt-kateqoriyaları
export const TOUR_CATEGORIES: Record<string, string[]> = {
  "Daxili turlar": ["Şəhər turu", "Region turu", "Həftəsonu turu", "Tarixi yerlər"],
  Ekoturizm: ["Dağ turu", "Gözlər turu", "Meşə yürüyüşü", "Milli parklar"],
  Dağçılıq: ["Trekking", "Yaylaq turu", "Alpinizm", "Kanyon-ing"],
  "Xarici turlar": ["Türkiyə", "Gürcüstan", "BƏƏ / Dubay", "Avropa"],
  "Aktiv turlar": ["Rafting", "At minmə", "Balon səfəri", "Velosiped"],
  "Mədəni turlar": ["Muzeylər", "Qala-səngərlər", "Sənət turu"],
};

// Bölmə 5.1 — MƏKAN XÜSUSİYYƏTLƏRİ (genişləndirilmiş siyahı: 16 köhnə + yeni situasiyalar)
export const AMENITIES = [
  // Əvvəlki 16 teq qorunur
  "Wi-Fi",
  "Açıq hava",
  "Parkinq",
  "Canlı musiqi",
  "Tüstüsüz zona",
  "VIP otaq",
  "Uşaq zonası",
  "Təkərli giriş",
  "Kredit kartı ilə ödəniş",
  "Karaoke",
  "Terassa / Bağ",
  "Nərgilə / Hookah",
  "Canlı proqram / Səhnə",
  "Yemək çatdırılması",
  "Sərf suyu / Şirniyyat",
  "24 saat açıq",
  // Yəni əlavə teqlər
  "Qapalı zal",
  "Qış bağı / İstilik sistemi",
  "Kondisioner",
  "Valet parkinq",
  "Özəl tədbir / Banket zalı",
  "DJ / Akustika",
  "Ev heyvanı ilə giriş (Pet-friendly)",
  "Səhər yeməyi / Brunch",
  "Özü ilə apar (Takeaway)",
  "Şarj nöqtəsi",
  "Dua/ibadət otağı",
] as const;

// Məkanın yerləşmə növü
export const VENUE_LOCATION_TYPES = [
  { value: "INDOOR", label: "Qapalı məkan" },
  { value: "OUTDOOR", label: "Açıq hava" },
  { value: "BOTH", label: "Hər ikisi" },
  { value: "SEASONAL", label: "Mövsümi" },
] as const;

// Abunə paketləri artıq Rust `pricing_plans` konfiqurasiyasında saxlanılır
// (src/lib/pricing.ts və GET /api/media/pricing). Köhnə DEFAULT_PLANS silinib.

// Nəqliyyat növləri (avtobus oturacaq xəritəsi avtomatik yaranır)
export const BUS_TYPES = [
  { code: "SPRINTER_20", name: "20 yerlik Mercedes Sprinter", totalSeats: 20, rows: 5, cols: 4, aisleAfterCol: 2 },
  { code: "MIDIBUS_28", name: "28 yerlik midibus", totalSeats: 28, rows: 7, cols: 4, aisleAfterCol: 2 },
  { code: "MINIBUS_32", name: "32 yerlik midibus", totalSeats: 32, rows: 8, cols: 4, aisleAfterCol: 2 },
  { code: "AUTOBUS_45", name: "45–50 yerlik avtobus", totalSeats: 45, rows: 11, cols: 4, aisleAfterCol: 2 },
] as const;

// Oturacaq statusları və rəngləri
export const SEAT_STATUS = {
  AVAILABLE: { label: "Boş", color: "#DCFCE7", border: "#15803D", text: "#14532D" },
  HOLD: { label: "Müvəqqəti saxlanılıb", color: "#FEF3C7", border: "#D97706", text: "#92400E" },
  BOOKED: { label: "Rezerv edilib (App)", color: "#F97316", border: "#EA580C", text: "#FFFFFF" },
  BLOCKED_OFFLINE: { label: "Oflayn bağlanıb (Admin)", color: "#94A3B8", border: "#64748B", text: "#FFFFFF" },
} as const;

// Rezervasiya mənbələri
export const RESERVATION_SOURCES = {
  APP: "Qoshul App",
  OFFLINE: "Oflayn",
} as const;

// Status etiketləri (az)
export const STATUS_LABELS: Record<string, string> = {
  PENDING: "Təsdiq gözləyir",
  APPROVED: "Təsdiqləndi",
  REJECTED: "Rədd edildi",
  ACTIVE: "Aktiv",
  SUSPENDED: "Dayandırılıb",
  EXPIRED: "Bitib",
  PAST_DUE: "Ödəniş gözləyir",
  DRAFT: "Qaralama",
  PUBLISHED: "Dərc edilib",
  CANCELLED: "Ləğv edilib",
  CONFIRMED: "Təsdiqləndi",
  CHECKED_IN: "İştirak etdi / Gəldi",
  VENUE: "Məkan",
  TOUR: "Tur",
};
