import Link from 'next/link';
import { ArrowRight, CalendarClock, Gift, Package, Sparkles, Truck } from 'lucide-react';
import ImageGallery from '@/components/ImageGallery';
import { formatPromoDate, promotionPerks } from '@/lib/promotions';

// Banner de la campaña vigente (portada y página de promociones).
export default function PromoBanner({ promotion, showCta = true, as: Heading = 'h2' }) {
  if (!promotion) return null;
  const perks = promotionPerks(promotion);
  const images = [promotion.image_url, ...(promotion.gallery ?? [])].filter(Boolean);
  const hasImages = images.length > 0;
  const cta = showCta && (
    <Link
      href="/promociones"
      className="inline-flex items-center gap-2 bg-white hover:bg-pochi-cream font-semibold px-6 py-3.5 rounded-full text-sm shadow-lg transition-transform hover:-translate-y-0.5"
      style={{ color: promotion.accent_color }}
    >
      Ver promociones
      <ArrowRight className="w-4 h-4" />
    </Link>
  );

  return (
    <section
      className="relative overflow-hidden text-white"
      style={{ backgroundColor: promotion.accent_color }}
      aria-label={`Promoción ${promotion.name}`}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-black/10 to-transparent" aria-hidden="true" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className={`${hasImages ? 'lg:col-span-7' : 'lg:col-span-8'} space-y-4`}>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/30 px-3 py-1 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            {promotion.badge_label || promotion.name}
          </span>
          <Heading className="text-3xl md:text-4xl font-serif font-bold leading-tight">
            {promotion.headline || promotion.name}
          </Heading>
          {promotion.description && <p className="text-white/90 max-w-2xl">{promotion.description}</p>}

          <ul className="flex flex-wrap gap-2 pt-1 text-sm">
            {perks.map((perk, i) => (
              <li key={perk} className="inline-flex items-center gap-2 rounded-xl bg-white text-pochi-dark px-3 py-2 font-semibold">
                {i === 0 && promotion.discount_percent ? (
                  <Gift className="w-4 h-4" style={{ color: promotion.accent_color }} />
                ) : (
                  <Truck className="w-4 h-4" style={{ color: promotion.accent_color }} />
                )}
                {perk}
              </li>
            ))}
            <li className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/30 px-3 py-2">
              <CalendarClock className="w-4 h-4" />
              Hasta el {formatPromoDate(promotion.ends_at)}
            </li>
          </ul>
          {promotion.shipping_notice && (
            <p className="flex items-center gap-2 text-sm text-white/90 font-medium">
              <Package className="w-4 h-4 shrink-0" />
              {promotion.shipping_notice}
            </p>
          )}
          {hasImages && cta && <div className="pt-2">{cta}</div>}
        </div>

        {hasImages ? (
          <ImageGallery
            images={images}
            alt={promotion.headline || promotion.name}
            aspect="aspect-4/3"
            className="lg:col-span-5"
            autoPlay={4500}
            thumbnails={false}
            dark
          />
        ) : (
          cta && <div className="lg:col-span-4 lg:text-right">{cta}</div>
        )}
      </div>
    </section>
  );
}
