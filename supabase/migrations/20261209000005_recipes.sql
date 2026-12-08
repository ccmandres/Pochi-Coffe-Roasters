-- Recetas de preparación: explicación escrita, video y recomendaciones para tomar el café.
-- Lectura pública de las activas; solo el encargado (admin) puede editarlas.
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  summary text,
  image_url text,
  video_url text,
  ratio text,
  grind text,
  brew_time text,
  water_temp text,
  intro text,
  equipment text[] not null default '{}',
  steps text[] not null default '{}',
  serving_tips text[] not null default '{}',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger recipes_updated_at before update on public.recipes
  for each row execute function public.set_updated_at();

alter table public.recipes enable row level security;

create policy "recipes: lectura pública de activas" on public.recipes
  for select to anon, authenticated using (active or (select public.is_admin()));
create policy "recipes: admin inserta" on public.recipes
  for insert to authenticated with check ((select public.is_admin()));
create policy "recipes: admin actualiza" on public.recipes
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "recipes: admin elimina" on public.recipes
  for delete to authenticated using ((select public.is_admin()));

grant select on public.recipes to anon, authenticated;
grant insert, update, delete on public.recipes to authenticated;

-- Recetas iniciales (el video se agrega desde /admin/recetas)
insert into public.recipes (slug, name, summary, image_url, ratio, grind, brew_time, water_temp, intro, equipment, steps, serving_tips, sort_order) values
(
  'v60', 'V60',
  'Filtrado de cuerpo ligero y acidez brillante.',
  'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=1200&auto=format&fit=crop',
  '15g café / 250ml agua', 'Media fina', '2:30 – 3:00 min', '92 – 94 °C',
  'El V60 es un método de filtrado por goteo que entrega una taza limpia, de cuerpo ligero y con la acidez y las notas frutales del café bien marcadas. La clave está en verter el agua de forma lenta y pareja.',
  array[
    'Gotero V60 y filtro de papel',
    '15 g de café molido medio-fino',
    '250 ml de agua filtrada',
    'Hervidor (idealmente de cuello de cisne)',
    'Balanza y cronómetro (recomendados)',
    'Taza o jarra'
  ],
  array[
    'Calienta el agua a 92 – 94 °C. Si no tienes termómetro, deja reposar el agua 30 segundos después de que hierva.',
    'Pon el filtro en el V60 y enjuágalo con agua caliente: elimina el sabor a papel y temperas la taza. Bota esa agua.',
    'Agrega los 15 g de café y da un golpecito suave para nivelar la cama de café.',
    'Bloom: vierte 30 – 40 ml de agua mojando todo el café y espera 30 – 45 segundos para que libere gases.',
    'Vierte en espiral lenta, del centro hacia afuera, hasta llegar a 150 ml (alrededor del minuto 1:15).',
    'Completa hasta 250 ml con vertidos suaves, evitando echar agua directo sobre el papel.',
    'Deja drenar por completo. La preparación total debería durar entre 2:30 y 3:00 minutos.'
  ],
  array[
    'Pruébalo solo primero: el V60 resalta la acidez y las notas frutales de cada origen.',
    'Espera 2 o 3 minutos antes de tomarlo: a unos 60 °C se perciben mejor el dulzor y las notas de cata.',
    'Si lo sientes muy ácido o aguado, muele un poco más fino; si está amargo, muele más grueso.',
    'Acompáñalo con algo suave, como un queque de limón o fruta fresca, que no tape los sabores del café.'
  ],
  1
),
(
  'prensa-francesa', 'Prensa Francesa',
  'Inmersión completa para un cuerpo sedoso y aromático.',
  'https://images.unsplash.com/photo-1587734195503-904fca47e0e9?q=80&w=1200&auto=format&fit=crop',
  '18g café / 300ml agua', 'Gruesa', '4 min', '93 – 95 °C',
  'En la prensa francesa el café queda sumergido en el agua durante toda la preparación. El resultado es una taza con mucho cuerpo, textura sedosa y aroma intenso. Es de los métodos más fáciles para empezar en casa.',
  array[
    'Prensa francesa',
    '18 g de café molido grueso',
    '300 ml de agua filtrada',
    'Hervidor',
    'Cuchara y cronómetro'
  ],
  array[
    'Calienta el agua a 93 – 95 °C (unos 30 segundos después de hervir).',
    'Temperiza la prensa con un poco de agua caliente y bótala.',
    'Agrega los 18 g de café molido grueso.',
    'Vierte los 300 ml de agua de forma pareja, procurando mojar todo el café.',
    'Pon la tapa sin bajar el émbolo y espera 4 minutos.',
    'Rompe la costra de la superficie con una cuchara y, si quieres una taza más limpia, retira la espuma.',
    'Baja el émbolo lento y parejo, y sirve de inmediato para que el café no siga extrayéndose.'
  ],
  array[
    'Su cuerpo sedoso combina muy bien con un chorrito de leche caliente.',
    'No dejes el café dentro de la prensa: sírvelo todo o pásalo a un termo para que no se amargue.',
    'Deja reposar la taza un minuto para que decanten los sedimentos y evita el último sorbo.',
    'Ideal con desayunos contundentes, pan dulce o chocolate.'
  ],
  2
),
(
  'cafetera-italiana', 'Cafetera Italiana',
  'Extracción con presión para una taza intensa y con carácter.',
  'https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=1200&auto=format&fit=crop',
  '15g café / Cámara llena', 'Fina media', '4 – 5 min', 'Agua ya caliente',
  'La cafetera italiana (o moka) usa el vapor para empujar el agua a través del café. Entrega una taza concentrada y con carácter, muy cercana al espresso. El secreto es usar fuego bajo y retirarla a tiempo.',
  array[
    'Cafetera italiana (moka)',
    '15 g de café molido fino-medio (o lo que llene el filtro)',
    'Agua filtrada caliente',
    'Paño de cocina'
  ],
  array[
    'Llena la base con agua caliente justo por debajo de la válvula. Partir con agua caliente evita que el café se cocine y se amargue.',
    'Llena el filtro con café sin apretarlo y nivélalo con el dedo.',
    'Limpia los bordes y enrosca firme la parte superior usando un paño (la base estará caliente).',
    'Pon la cafetera a fuego medio-bajo con la tapa abierta.',
    'Cuando el café empiece a salir color avellana y luego se aclare a color miel o empiece a burbujear, retírala del fuego.',
    'Enfría la base con un paño húmedo o bajo el agua fría para cortar la extracción.',
    'Revuelve el café en la parte superior antes de servir.'
  ],
  array[
    'Es intenso: tómalo en taza pequeña o alárgalo con agua caliente para un americano.',
    'Con leche caliente espumada se convierte en un cortado o latte casero.',
    'Si te queda amargo, usa fuego más bajo o retírala del fuego un poco antes.',
    'Perfecto para la sobremesa con un trozo de chocolate amargo.'
  ],
  3
),
(
  'espresso', 'Espresso',
  'Concentración pura con crema espesa y sabor intenso.',
  'https://images.unsplash.com/photo-1611854779393-1b2da9d400fe?q=80&w=1200&auto=format&fit=crop',
  '18g café / 36ml bebida', 'Fina', '25 – 30 seg', '92 – 94 °C',
  'El espresso es una extracción corta y a presión que concentra todo el sabor del café en pocos mililitros, con una crema espesa encima. Es la base de cortados, cappuccinos y lattes.',
  array[
    'Máquina de espresso',
    '18 g de café molido fino para espresso',
    'Tamper',
    'Balanza y cronómetro',
    'Taza pequeña precalentada'
  ],
  array[
    'Enciende la máquina y deja que caliente 15 – 20 minutos con el portafiltro puesto.',
    'Purga el grupo unos segundos para estabilizar la temperatura.',
    'Pon los 18 g de café en el portafiltro seco y distribúyelos de forma pareja.',
    'Tampea firme y nivelado.',
    'Inserta el portafiltro e inicia la extracción de inmediato.',
    'Busca obtener unos 36 g de bebida en 25 – 30 segundos.',
    'Ajusta: si sale muy rápido y ácido, muele más fino; si sale muy lento y amargo, muele más grueso.'
  ],
  array[
    'Huele y prueba la crema primero, luego revuelve para integrar los sabores.',
    'Acompáñalo con un vaso de agua con gas para limpiar el paladar antes de tomarlo.',
    'Úsalo como base para un cortado, flat white o cappuccino, con leche espumada a 60 – 65 °C (sin hervirla).',
    'Tómalo pronto: en un par de minutos pierde aroma y crema.'
  ],
  4
);
