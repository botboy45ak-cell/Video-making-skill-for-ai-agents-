import { formatMoney } from "@/lib/site";
export function Money({ paise }: { paise: number }) {
  return <span className="price">{formatMoney(paise)}</span>;
}
