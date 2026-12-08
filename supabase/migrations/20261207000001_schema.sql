-- =============================================================
-- Pochi Coffee Roasters — Esquema base de la tienda
-- =============================================================

-- ---------- Tipos ----------
create type public.product_type as enum ('cafe', 'drip_bag');
create type public.order_status as enum (
  'pendiente_pago', 'pagado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'
);
create type public.delivery_method as enum ('despacho', 'retiro');

-- ---------- Admins ----------
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- ---------- Productos ----------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  type public.product_type not null,
  name text not null,
  origin text,
  tasting_notes text,
  process text,
  variety text,
  description text,
  image_url text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  label text not null,
  price int not null check (price >= 0),
  unit_cost int check (unit_cost is null or unit_cost >= 0),
  stock int not null default 0 check (stock >= 0),
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index product_variants_product_id_idx on public.product_variants (product_id);

-- ---------- Configuración de la tienda (fila única) ----------
create table public.store_settings (
  id int primary key default 1 check (id = 1),
  whatsapp_number text not null default '56912345678',
  bank_name text not null default '',
  account_type text not null default '',
  account_number text not null default '',
  rut text not null default '',
  holder text not null default '',
  transfer_email text not null default '',
  shipping_cost int not null default 0 check (shipping_cost >= 0),
  pickup_address text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------- Órdenes ----------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint not null unique default nextval('public.order_number_seq'),
  status public.order_status not null default 'pendiente_pago',
  customer_name text not null,
  email text not null,
  phone text not null,
  delivery_method public.delivery_method not null,
  address text,
  comuna text,
  notes text,
  subtotal int not null,
  shipping_cost int not null default 0,
  total int not null,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);
alter sequence public.order_number_seq owned by public.orders.order_number;
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  product_type public.product_type not null,
  variant_label text not null,
  grind text,
  unit_price int not null,
  unit_cost int,
  quantity int not null check (quantity > 0),
  line_total int not null
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_variant_id_idx on public.order_items (variant_id);

-- ---------- updated_at ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();

-- ---------- Cambios de estado de órdenes ----------
-- pagado → registra paid_at; cancelado → devuelve stock; des-cancelar → vuelve a descontar.
create or replace function public.handle_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();

  if new.status is distinct from old.status then
    if new.status = 'pagado' and new.paid_at is null then
      new.paid_at = now();
    end if;

    if new.status = 'cancelado' and old.status <> 'cancelado' then
      update public.product_variants v
         set stock = v.stock + oi.quantity
        from public.order_items oi
       where oi.order_id = new.id and oi.variant_id = v.id;
    elsif old.status = 'cancelado' and new.status <> 'cancelado' then
      if exists (
        select 1
          from public.order_items oi
          join public.product_variants v on v.id = oi.variant_id
         where oi.order_id = new.id and v.stock < oi.quantity
      ) then
        raise exception 'No hay stock suficiente para reactivar este pedido';
      end if;
      update public.product_variants v
         set stock = v.stock - oi.quantity
        from public.order_items oi
       where oi.order_id = new.id and oi.variant_id = v.id;
    end if;
  end if;

  return new;
end;
$$;

create trigger orders_status_change before update on public.orders
  for each row execute function public.handle_order_status_change();

-- =============================================================
-- RLS
-- =============================================================
alter table public.admins enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- admins: cada usuario puede ver si es admin; gestión solo desde el dashboard
create policy "admins: ver propio registro" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- products
create policy "products: lectura pública de activos" on public.products
  for select to anon, authenticated using (active or (select public.is_admin()));
create policy "products: admin inserta" on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy "products: admin actualiza" on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "products: admin elimina" on public.products
  for delete to authenticated using ((select public.is_admin()));

-- product_variants
create policy "variants: lectura pública de activos" on public.product_variants
  for select to anon, authenticated using (active or (select public.is_admin()));
create policy "variants: admin inserta" on public.product_variants
  for insert to authenticated with check ((select public.is_admin()));
create policy "variants: admin actualiza" on public.product_variants
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "variants: admin elimina" on public.product_variants
  for delete to authenticated using ((select public.is_admin()));

-- store_settings (datos de transferencia son públicos por diseño)
create policy "settings: lectura pública" on public.store_settings
  for select to anon, authenticated using (true);
create policy "settings: admin actualiza" on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- orders / order_items: solo admin. Los clientes crean y leen vía RPC.
create policy "orders: admin lee" on public.orders
  for select to authenticated using ((select public.is_admin()));
create policy "orders: admin actualiza" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "order_items: admin lee" on public.order_items
  for select to authenticated using ((select public.is_admin()));

-- =============================================================
-- RPC: crear orden (precios y stock se validan en la BD)
-- payload = {
--   customer_name, email, phone, delivery_method, address, comuna, notes,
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
  v_qty int;
  v_grind text;
  v_subtotal int := 0;
  v_shipping int := 0;
  v_delivery public.delivery_method;
  v_order_id uuid;
  v_order_number bigint;
  v_name text := btrim(coalesce(payload->>'customer_name', ''));
  v_email text := btrim(coalesce(payload->>'email', ''));
  v_phone text := btrim(coalesce(payload->>'phone', ''));
  v_address text := nullif(btrim(coalesce(payload->>'address', '')), '');
  v_comuna text := nullif(btrim(coalesce(payload->>'comuna', '')), '');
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

  if jsonb_typeof(payload->'items') <> 'array' or jsonb_array_length(payload->'items') = 0 then
    raise exception 'El carrito está vacío';
  end if;
  if jsonb_array_length(payload->'items') > 50 then
    raise exception 'Demasiados productos en el carrito';
  end if;

  insert into public.orders (
    customer_name, email, phone, delivery_method, address, comuna, notes,
    subtotal, shipping_cost, total
  ) values (
    v_name, lower(v_email), v_phone, v_delivery, v_address, v_comuna,
    nullif(left(btrim(coalesce(payload->>'notes', '')), 1000), ''),
    0, v_shipping, 0
  )
  returning orders.id, orders.order_number into v_order_id, v_order_number;

  for v_item in select * from jsonb_array_elements(payload->'items') loop
    v_qty := coalesce((v_item->>'quantity')::int, 0);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'Cantidad inválida';
    end if;

    select v.id, v.label, v.price, v.unit_cost, v.stock, p.name, p.type
      into v_variant
      from public.product_variants v
      join public.products p on p.id = v.product_id
     where v.id = (v_item->>'variant_id')::uuid
       and v.active and p.active
     for update of v;

    if not found then
      raise exception 'Uno de los productos ya no está disponible';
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

    update public.product_variants set stock = stock - v_qty where product_variants.id = v_variant.id;

    insert into public.order_items (
      order_id, variant_id, product_name, product_type, variant_label, grind,
      unit_price, unit_cost, quantity, line_total
    ) values (
      v_order_id, v_variant.id, v_variant.name, v_variant.type, v_variant.label, v_grind,
      v_variant.price, v_variant.unit_cost, v_qty, v_variant.price * v_qty
    );

    v_subtotal := v_subtotal + v_variant.price * v_qty;
  end loop;

  update public.orders
     set subtotal = v_subtotal, total = v_subtotal + v_shipping
   where orders.id = v_order_id;

  return query select v_order_id, v_order_number;
end;
$$;

-- =============================================================
-- RPC: ver orden pública (el uuid actúa como token no adivinable)
-- =============================================================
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
    'total', o.total,
    'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', oi.product_name,
        'variant_label', oi.variant_label,
        'grind', oi.grind,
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

-- Permisos de tablas (RLS sigue filtrando filas)
grant usage on schema public to anon, authenticated;
grant select on public.products, public.product_variants, public.store_settings to anon, authenticated;
grant insert, update, delete on public.products, public.product_variants to authenticated;
grant update on public.store_settings to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items, public.admins to authenticated;

-- Permisos de ejecución
revoke all on function public.create_order(jsonb) from public;
revoke all on function public.get_order_public(uuid) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;
grant execute on function public.get_order_public(uuid) to anon, authenticated;

revoke all on function public.handle_order_status_change() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
