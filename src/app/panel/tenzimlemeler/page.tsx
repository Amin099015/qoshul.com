// /panel/tenzimlemeler — köhnə ünvan: ayarlar + işçilər səhifələrinə yönləndirir
import { redirect } from "next/navigation";

export default function PanelTenzimlemelerPage() {
  redirect("/panel/ayarlar");
}
