-- Datos iniciales: catálogo actual de la landing.
-- Precios de 500g / 1kg, costos y datos bancarios son PLACEHOLDERS: ajustarlos en /admin.

insert into public.store_settings (
  id, whatsapp_number, bank_name, account_type, account_number, rut, holder,
  transfer_email, shipping_cost, pickup_address
) values (
  1, '56912345678', 'Banco (completar)', 'Cuenta Corriente', '000000000', '11.111.111-1',
  'Pochi Coffee Roasters SpA', 'hola@pochicoffeeroasters.cl', 3500, 'Santiago, Chile (coordinar por WhatsApp)'
)
on conflict (id) do nothing;

with cafes as (
  insert into public.products (slug, type, name, origin, tasting_notes, process, variety, description, image_url, sort_order)
  values
    ('castillo-colombia', 'cafe', 'Castillo', 'Colombia', 'Chocolate, caramelo, nueces', 'Lavado', 'Castillo',
     'Un café dulce y redondo, ideal para el día a día.',
     'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=800&auto=format&fit=crop', 1),
    ('caranavi-bolivia', 'cafe', 'Caranavi', 'Bolivia', 'Frutas de hueso, miel, equilibrio', 'Lavado', 'Caturra',
     'Notas frutales y un final a miel, muy equilibrado.',
     'https://images.unsplash.com/photo-1587734195503-904fca47e0e9?q=80&w=800&auto=format&fit=crop', 2),
    ('montalvan-peru', 'cafe', 'Montalvan', 'Perú', 'Dulzor, cacao, cuerpo', 'Lavado', 'Bourbon',
     'Cuerpo marcado y dulzor a cacao.',
     'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop', 3),
    ('bourbon-amarillo-brasil', 'cafe', 'Bourbon Amarillo', 'Brasil', 'Nueces, chocolate, balance', 'Natural', 'Bourbon',
     'Proceso natural con notas a nueces y chocolate.',
     'https://images.unsplash.com/photo-1611854779393-1b2da9d400fe?q=80&w=800&auto=format&fit=crop', 4)
  returning id
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select c.id, v.label, v.price, v.stock, v.sort_order
from cafes c
cross join (values ('250g', 12000, 30, 1), ('500g', 22000, 20, 2), ('1kg', 40000, 10, 3)) as v(label, price, stock, sort_order);

with drips as (
  insert into public.products (slug, type, name, tasting_notes, description, image_url, sort_order)
  values
    ('drip-bags-caja-5', 'drip_bag', 'Caja 5 Drip Bags', '5 sobres de 10g',
     'Café de especialidad en cualquier lugar. Abre el sobre, cuélgalo en tu taza y agrega agua caliente.',
     'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop', 10),
    ('drip-bags-caja-10', 'drip_bag', 'Caja 10 Drip Bags', '10 sobres de 10g',
     'Café de especialidad en cualquier lugar. Abre el sobre, cuélgalo en tu taza y agrega agua caliente.',
     'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=800&auto=format&fit=crop', 11)
  returning id, slug
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select d.id,
       case when d.slug = 'drip-bags-caja-5' then 'Caja x5' else 'Caja x10' end,
       case when d.slug = 'drip-bags-caja-5' then 6500 else 12000 end,
       25, 1
from drips d;
