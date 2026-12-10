-- =============================================================
-- Promociones de temporada (Navidad, San Valentín, Halloween…)
--  * Campañas con fechas: se activan y desactivan solas.
--  * Descuento % sobre todo el catálogo o productos seleccionados.
--  * Packs exclusivos de una campaña (products.promotion_id).
--  * Despacho gratis desde un monto.
--  * Pedidos "para regalo" con mensaje.
-- Los precios con descuento se calculan en create_order (nunca en el navegador).
-- =============================================================

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  badge_label text,
  headline text,
  description text,
  image_url text,
  accent_color text not null default '#B91C1C' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  discount_percent int check (discount_percent is null or discount_percent between 1 and 90),
  discount_scope text not null default 'none' check (discount_scope in ('none', 'all', 'selected')),
  free_shipping_min int check (free_shipping_min is null or free_shipping_min >= 0),
  shipping_notice text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create trigger promotions_updated_at before update on public.promotions
  for each row execute function public.set_updated_at();

-- Productos con descuento cuando discount_scope = 'selected'
create table public.promotion_products (
  promotion_id uuid not null references public.promotions (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  primary key (promotion_id, product_id)
);
create index promotion_products_product_id_idx on public.promotion_products (product_id);

-- Producto exclusivo de una campaña (ej. Pack Navidad): solo visible y comprable mientras está vigente.
alter table public.products
  add column promotion_id uuid references public.promotions (id) on delete set null;
create index products_promotion_id_idx on public.products (promotion_id);

-- Pedidos: descuentos, despacho gratis, campañas y regalo
alter table public.orders
  add column discount_total int not null default 0,
  add column shipping_discount int not null default 0,
  add column promotion_names text[] not null default '{}',
  add column is_gift boolean not null default false,
  add column gift_message text;

alter table public.order_items
  add column list_price int,
  add column discount_percent int not null default 0,
  add column promotion_id uuid references public.promotions (id) on delete set null,
  add column promotion_name text;
create index order_items_promotion_id_idx on public.order_items (promotion_id);

-- ¿La campaña está vigente ahora?
create or replace function public.promotion_is_current(p_promotion_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.promotions pr
     where pr.id = p_promotion_id and pr.active and now() between pr.starts_at and pr.ends_at
  );
$$;

-- ---------- RLS ----------
alter table public.promotions enable row level security;
alter table public.promotion_products enable row level security;

create policy "promotions: lectura pública de vigentes" on public.promotions
  for select to anon, authenticated
  using ((active and now() between starts_at and ends_at) or (select public.is_admin()));
create policy "promotions: admin inserta" on public.promotions
  for insert to authenticated with check ((select public.is_admin()));
create policy "promotions: admin actualiza" on public.promotions
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "promotions: admin elimina" on public.promotions
  for delete to authenticated using ((select public.is_admin()));

create policy "promotion_products: lectura pública" on public.promotion_products
  for select to anon, authenticated using (true);
create policy "promotion_products: admin inserta" on public.promotion_products
  for insert to authenticated with check ((select public.is_admin()));
create policy "promotion_products: admin elimina" on public.promotion_products
  for delete to authenticated using ((select public.is_admin()));

-- Los productos exclusivos de campaña se ocultan cuando la campaña no está vigente.
drop policy "products: lectura pública de activos" on public.products;
create policy "products: lectura pública de activos" on public.products
  for select to anon, authenticated
  using (
    (active and (promotion_id is null or public.promotion_is_current(promotion_id)))
    or (select public.is_admin())
  );

grant select on public.promotions, public.promotion_products to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;
grant insert, delete on public.promotion_products to authenticated;

revoke all on function public.promotion_is_current(uuid) from public;
grant execute on function public.promotion_is_current(uuid) to anon, authenticated;

-- =============================================================
-- RPC create_order con promociones
-- payload = {
--   customer_name, email, phone, delivery_method, address, comuna, notes,
--   is_gift, gift_message,
--   items: [{ variant_id, grind, quantity }]
-- }
-- =============================================================
create or replace function public.create_order(payload jsonb)
returns table (id uuid, order_number bigint)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_item jsonb;
  v_variant record;
  v_promo record;
  v_qty int;
  v_grind text;
  v_price int;
  v_pct int;
  v_promo_id uuid;
  v_promo_name text;
  v_subtotal int := 0;
  v_discount int := 0;
  v_shipping int := 0;
  v_shipping_discount int := 0;
  v_free_min int;
  v_free_name text;
  v_promo_names text[] := '{}';
  v_delivery public.delivery_method;
  v_order_id uuid;
  v_order_number bigint;
  v_name text := btrim(coalesce(payload->>'customer_name', ''));
  v_email text := btrim(coalesce(payload->>'email', ''));
  v_phone text := btrim(coalesce(payload->>'phone', ''));
  v_address text := nullif(btrim(coalesce(payload->>'address', '')), '');
  v_comuna text := nullif(btrim(coalesce(payload->>'comuna', '')), '');
  v_is_gift boolean := coalesce((payload->>'is_gift')::boolean, false);
  v_gift_message text := nullif(left(btrim(coalesce(payload->>'gift_message', '')), 300), '');
  v_allowed_grinds text[] := array['grano', 'v60', 'prensa', 'italiana', 'espresso'];
begin
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Ingresa tu nombre';
  end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 200 then
    raise exception 'Ingresa un correo válido';
  end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 8 or length(v_phone) > 30 then
    raise exception 'Ingresa un teléfono válido';
  end if;

  begin
    v_delivery := (payload->>'delivery_method')::public.delivery_method;
  exception when others then
    raise exception 'Selecciona un método de entrega';
  end;
  if v_delivery is null then
    raise exception 'Selecciona un método de entrega';
  end if;

  if v_delivery = 'despacho' then
    if v_address is null or v_comuna is null then
      raise exception 'Ingresa dirección y comuna para el despacho';
    end if;
    select s.shipping_cost into v_shipping from public.store_settings s where s.id = 1;
    v_shipping := coalesce(v_shipping, 0);
  else
    v_address := null;
    v_comuna := null;
  end if;

  if not v_is_gift then
    v_gift_message := null;
  end if;

  if jsonb_typeof(payload->'items') <> 'array' or jsonb_array_length(payload->'items') = 0 then
    raise exception 'El carrito está vacío';
  end if;
  if jsonb_array_length(payload->'items') > 50 then
    raise exception 'Demasiados productos en el carrito';
  end if;

  insert into public.orders (
    customer_name, email, phone, delivery_method, address, comuna, notes,
    subtotal, shipping_cost, total, is_gift, gift_message
  ) values (
    v_name, lower(v_email), v_phone, v_delivery, v_address, v_comuna,
    nullif(left(btrim(coalesce(payload->>'notes', '')), 1000), ''),
    0, v_shipping, 0, v_is_gift, v_gift_message
  )
  returning orders.id, orders.order_number into v_order_id, v_order_number;

  for v_item in select * from jsonb_array_elements(payload->'items') loop
    v_qty := coalesce((v_item->>'quantity')::int, 0);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'Cantidad inválida';
    end if;

    select v.id, v.label, v.price, v.unit_cost, v.stock,
           p.id as product_id, p.name, p.type, p.promotion_id
      into v_variant
      from public.product_variants v
      join public.products p on p.id = v.product_id
     where v.id = (v_item->>'variant_id')::uuid
       and v.active and p.active
     for update of v;

    if not found then
      raise exception 'Uno de los productos ya no está disponible';
    end if;
    -- Producto exclusivo de una campaña que ya terminó (o aún no empieza)
    if v_variant.promotion_id is not null and not public.promotion_is_current(v_variant.promotion_id) then
      raise exception '% ya no está disponible: la promoción terminó', v_variant.name;
    end if;
    if v_variant.stock < v_qty then
      raise exception 'Stock insuficiente para % (%). Disponibles: %',
        v_variant.name, v_variant.label, v_variant.stock;
    end if;

    if v_variant.type = 'cafe' then
      v_grind := coalesce(v_item->>'grind', 'grano');
      if not (v_grind = any (v_allowed_grinds)) then
        raise exception 'Molienda inválida';
      end if;
    else
      v_grind := null;
    end if;

    -- Mejor descuento vigente para este producto (los packs no reciben el descuento general)
    v_pct := 0;
    v_promo_id := null;
    v_promo_name := null;
    select pr.id, pr.name, pr.discount_percent
      into v_promo
      from public.promotions pr
     where pr.active and now() between pr.starts_at and pr.ends_at
       and pr.discount_percent is not null
       and (
         (pr.discount_scope = 'all' and v_variant.type <> 'pack')
         or (pr.discount_scope = 'selected' and exists (
               select 1 from public.promotion_products pp
                where pp.promotion_id = pr.id and pp.product_id = v_variant.product_id))
       )
     order by pr.discount_percent desc
     limit 1;
    if found then
      v_pct := v_promo.discount_percent;
      v_promo_id := v_promo.id;
      v_promo_name := v_promo.name;
    elsif v_variant.promotion_id is not null then
      select pr.id, pr.name into v_promo_id, v_promo_name
        from public.promotions pr where pr.id = v_variant.promotion_id;
    end if;

    -- Precio con descuento redondeado a la decena (misma fórmula que src/lib/promotions.js)
    v_price := case
      when v_pct > 0 then (round(v_variant.price * (100 - v_pct) / 1000.0) * 10)::int
      else v_variant.price
    end;

    update public.product_variants set stock = stock - v_qty where product_variants.id = v_variant.id;

    insert into public.order_items (
      order_id, variant_id, product_name, product_type, variant_label, grind,
      list_price, discount_percent, promotion_id, promotion_name,
      unit_price, unit_cost, quantity, line_total
    ) values (
      v_order_id, v_variant.id, v_variant.name, v_variant.type, v_variant.label, v_grind,
      v_variant.price, v_pct, v_promo_id, v_promo_name,
      v_price, v_variant.unit_cost, v_qty, v_price * v_qty
    );

    v_subtotal := v_subtotal + v_price * v_qty;
    v_discount := v_discount + (v_variant.price - v_price) * v_qty;
    if v_promo_name is not null and not (v_promo_name = any (v_promo_names)) then
      v_promo_names := v_promo_names || v_promo_name;
    end if;
  end loop;

  -- Despacho gratis desde un monto (la campaña vigente con el mínimo más bajo)
  if v_delivery = 'despacho' and v_shipping > 0 then
    select pr.free_shipping_min, pr.name into v_free_min, v_free_name
      from public.promotions pr
     where pr.active and now() between pr.starts_at and pr.ends_at
       and pr.free_shipping_min is not null
     order by pr.free_shipping_min asc
     limit 1;
    if found and v_subtotal >= v_free_min then
      v_shipping_discount := v_shipping;
      v_shipping := 0;
      if not (v_free_name = any (v_promo_names)) then
        v_promo_names := v_promo_names || v_free_name;
      end if;
    end if;
  end if;

  update public.orders
     set subtotal = v_subtotal,
         shipping_cost = v_shipping,
         shipping_discount = v_shipping_discount,
         discount_total = v_discount,
         promotion_names = v_promo_names,
         total = v_subtotal + v_shipping
   where orders.id = v_order_id;

  return query select v_order_id, v_order_number;
end;
$$;

-- Orden pública con descuentos y regalo
create or replace function public.get_order_public(p_order_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'order_number', o.order_number,
    'status', o.status,
    'customer_name', o.customer_name,
    'delivery_method', o.delivery_method,
    'comuna', o.comuna,
    'subtotal', o.subtotal,
    'shipping_cost', o.shipping_cost,
    'shipping_discount', o.shipping_discount,
    'discount_total', o.discount_total,
    'promotion_names', o.promotion_names,
    'is_gift', o.is_gift,
    'gift_message', o.gift_message,
    'total', o.total,
    'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', oi.product_name,
        'variant_label', oi.variant_label,
        'grind', oi.grind,
        'list_price', oi.list_price,
        'discount_percent', oi.discount_percent,
        'promotion_name', oi.promotion_name,
        'unit_price', oi.unit_price,
        'quantity', oi.quantity,
        'line_total', oi.line_total
      ) order by oi.product_name)
      from public.order_items oi where oi.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.id = p_order_id;
$$;

-- =============================================================
-- Campaña inicial: Navidad 2026 (valores de ejemplo, editables en /admin/promociones)
-- =============================================================
insert into public.promotions (
  slug, name, badge_label, headline, description, image_url, accent_color,
  starts_at, ends_at, discount_percent, discount_scope, free_shipping_min, shipping_notice, sort_order
) values (
  'navidad-2026', 'Navidad 2026', 'Navidad',
  'Regala café de especialidad esta Navidad',
  'Cafés recién tostados y packs de regalo para compartir en estas fiestas.',
  'https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=1600&auto=format&fit=crop',
  '#B91C1C',
  '2026-12-01 00:00:00 America/Santiago', '2026-12-25 23:59:59 America/Santiago',
  10, 'all', 40000,
  'Pide antes del 20 de diciembre para recibirlo antes de Navidad.',
  1
);

with pack as (
  insert into public.products (slug, type, name, tasting_notes, description, image_url, sort_order, promotion_id)
  select 'pack-navidad', 'pack', 'Pack Navidad',
         '2 cafés de 250g + caja de drip bags x5',
         'Nuestro regalo de temporada: dos cafés de especialidad de 250g y una caja de 5 drip bags. '
           || 'Indica en las notas del pedido qué orígenes y molienda prefieres.',
         'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop',
         0, pr.id
    from public.promotions pr where pr.slug = 'navidad-2026'
  returning id
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select id, 'Caja regalo', 26900, 10, 1 from pack;
