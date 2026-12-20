// Qiymətlər — server tərəfdən Rust `pricing_plans` konfiqurasiyası oxunur.
// Komponent layout-u eyni qalır; qiymətlər yalnız vahid mənbədən gəlir.
import { getPricing } from "@/lib/pricing";
import { PricingTabs } from "@/components/public/PricingTabs";

export async function PricingSection() {
  const pricing = await getPricing();
  return <PricingTabs pricing={pricing} />;
}
