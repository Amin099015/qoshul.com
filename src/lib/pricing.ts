// Vahid qiymət mənbəyi — Rust qosul-media `GET /api/media/pricing`.
// Bütün server komponentləri və API-lər qiymətləri yalnız buradan oxuyur.
export interface PricingPlan {
  code: string;
  name: string;
  monthlyPrice: number;
  perLeadQapik: number;
  popular: boolean;
  tag: string | null;
  features: string[];
}

export interface PricingData {
  currency: string;
  periodDays: number;
  venue: PricingPlan[];
  tour: PricingPlan[];
}

const MEDIA_ORIGIN = process.env.MEDIA_PROXY_ORIGIN ?? "http://127.0.0.1:4000";

/**
 * Rust `pricing_plans` konfiqurasiyasını oxuyur. Rust servisində xəta olsa
 * eyni dəyərləri daşıyan fallback qaytarır — qiymətlər heç vaxt 49/99/199-a qayıtmır.
 */
export async function getPricing(): Promise<PricingData> {
  try {
    const res = await fetch(`${MEDIA_ORIGIN}/api/media/pricing`, { cache: "no-store" });
    if (!res.ok) throw new Error(`pricing HTTP ${res.status}`);
    return (await res.json()) as PricingData;
  } catch (e) {
    console.error("[pricing] Rust servisindən oxuna bilmədi:", e);
    return FALLBACK_PRICING;
  }
}

export const FALLBACK_PRICING: PricingData = {
  currency: "AZN",
  periodDays: 30,
  venue: [
    {
      code: "VENUE_STANDART",
      name: "Standart",
      monthlyPrice: 0,
      perLeadQapik: 50,
      popular: false,
      tag: null,
      features: ["Platformada baza görünüş", "Şəkil qalereyası və əlavə paylaşım yoxdur", "50 qəpik / yönləndirilən müştəri"],
    },
    {
      code: "VENUE_PLUS",
      name: "Plus",
      monthlyPrice: 25,
      perLeadQapik: 40,
      popular: true,
      tag: "Ən populyar",
      features: ["Məkan şəkilləri və qalereya", "Reels videolar və geniş məkan məlumatları", "40 qəpik / yönləndirilən müştəri"],
    },
    {
      code: "VENUE_PRO",
      name: "Pro / VIP Premium",
      monthlyPrice: 50,
      perLeadQapik: 50,
      popular: true,
      tag: "VIP Premium",
      features: ["VIP önə çıxarma", "Öz tədbir/elanlarını yaratma", "Reels və geniş profil", "50 qəpik / yönləndirilən müştəri"],
    },
  ],
  tour: [
    {
      code: "TOUR_STANDART",
      name: "Standart",
      monthlyPrice: 0,
      perLeadQapik: 50,
      popular: false,
      tag: null,
      features: ["Başlanğıc üçün pulsuz paket", "Baza tur/elan görünüşü", "50 qəpik / yönləndirilən müştəri"],
    },
    {
      code: "TOUR_PRO",
      name: "Plus",
      monthlyPrice: 25,
      perLeadQapik: 40,
      popular: true,
      tag: "Ən populyar",
      features: ["Turlar və avtobus oturacaq xəritəsi", "Reels videolar, istiqamətlər və geniş paylaşım", "40 qəpik / yönləndirilən müştəri"],
    },
    {
      code: "TOUR_VIP",
      name: "Pro / VIP Premium",
      monthlyPrice: 50,
      perLeadQapik: 50,
      popular: false,
      tag: "VIP",
      features: ["Bütün Plus imkanları", "Platformada prioritet VIP görünüş", "Maksimum görünürlük", "50 qəpik / yönləndirilən müştəri"],
    },
  ],
};

export function plansForType(pricing: PricingData, type: string): PricingPlan[] {
  return type === "TOUR" ? pricing.tour : pricing.venue;
}
