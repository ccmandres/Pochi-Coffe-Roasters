import { Gift, Percent } from 'lucide-react';
import { formatCLP } from '@/lib/format';

// Etiqueta de campaña sobre la imagen del producto: "Navidad −10%" o "Navidad" (packs).
export default function CampaignBadge({ product, className = 'absolute top-3 right-3' }) {
  if (!product.campaign) return null;
  const Icon = product.discount ? Percent : Gift;
  return (
    <span
      className={`${className} inline-flex items-center gap-1 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md shadow-sm`}
      style={{ backgroundColor: product.campaign.color }}
    >
      <Icon className="w-3 h-3" />
      {product.campaign.label}
      {product.discount ? ` −${product.discount.percent}%` : ''}
    </span>
  );
}

// "Desde $10.800 $12.000": precio más bajo, con el precio normal tachado si hay descuento.
export function FromPrice({ variants = [], priceClassName = 'text-lg font-bold text-pochi-dark' }) {
  if (!variants.length) return null;
  const cheapest = variants.reduce((min, v) => (v.price < min.price ? v : min), variants[0]);
  const discounted = cheapest.list_price != null && cheapest.list_price > cheapest.price;
  return (
    <div className="flex items-baseline flex-wrap gap-x-1.5">
      {variants.length > 1 && <span className="text-xs text-pochi-gray">Desde</span>}
      <span className={priceClassName}>{formatCLP(cheapest.price)}</span>
      {discounted && <span className="text-xs text-pochi-gray line-through">{formatCLP(cheapest.list_price)}</span>}
    </div>
  );
}
