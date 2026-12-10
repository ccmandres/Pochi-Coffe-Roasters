# ☕ Pochi Coffee Roasters — Plataforma Web & E-Commerce

Plataforma web oficial y tienda e-commerce para **Pochi Coffee Roasters**, tostaduría de café de especialidad ubicada en Santiago, Chile. Vende cafés (en grano o molido) y drip bags con **pago por transferencia bancaria** y confirmación del comprobante vía WhatsApp, e incluye un **panel para el encargado** con ventas, exportación a Excel y gestión de productos.

---

## 🛠️ Stack Tecnológico

* **Framework Frontend:** Next.js 16 (App Router, `cacheComponents`) — JavaScript (`.js` / `.jsx`)
* **Estilos:** Tailwind CSS v4 (configuración mediante directiva `@theme` en `src/app/globals.css`)
* **Íconos:** `lucide-react` + componentes SVG personalizados (ej. Instagram)
* **Backend & Base de Datos:** Supabase (PostgreSQL + Auth + Storage) con `@supabase/ssr`
* **Excel:** `exceljs`
* **Pagos:** transferencia bancaria (actual). Fase futura: Transbank Webpay Plus / MercadoPago Chile
* **Control de Versiones:** Git & GitHub (`main` para producción, `develop` para desarrollo)

---

## 🎨 Identidad Visual y Sistema de Diseño

La marca combina estética artesanal cálida con contrastes limpios y modernos:

* **Paleta de Colores (Tailwind v4 `@theme`):**
  * `pochi-blue` (`#0A1322`): Azul marino profundo (Hero, sección de preparación, acentos).
  * `pochi-orange` (`#E85D22`) / hover (`#D04D16`): Naranja vibrante (Botones CTA, badges, acentos).
  * `pochi-cream` (`#F9F7F2`): Fondo crema suave (Catálogo de cafés, Historia, Footer).
  * `pochi-card` (`#FFFFFF`): Blanco puro (Tarjetas de producto y Header).
  * `pochi-dark` (`#121826`): Texto principal.
  * `pochi-gray` (`#6B7280`): Subtítulos y textos secundarios.
  * `pochi-border` (`#E5E7EB`): Bordes sutiles.
* **Tipografía:** Combinación de títulos con estilo `font-serif` y cuerpos de texto limpios en `font-sans`.

---

## 🛒 Flujo de compra (pago por transferencia)

1. El cliente elige productos en `/tienda` o `/productos/[slug]`:
   * **Cafés:** formato (250g / 500g / 1kg) + **En grano** o **Molido** (V60, Prensa francesa, Cafetera italiana, Espresso).
   * **Drip bags:** Caja x5 / Caja x10.
2. El carrito se guarda en el navegador (`localStorage`) y se abre desde el ícono de la bolsa.
3. En `/checkout` ingresa sus datos y elige **despacho** (dirección + comuna, costo fijo configurable) o **retiro** (gratis).
4. Al confirmar se llama a la función `create_order` de Postgres: **recalcula precios desde la BD, valida y descuenta stock** y crea la orden en una sola transacción.
5. El cliente llega a `/pedido/[id]` (**orden de compra**): ve los datos bancarios (con botones para copiar) y un botón **"Enviar comprobante por WhatsApp"** con el mensaje ya escrito (n.º de pedido, nombre y total).
6. El encargado verifica la transferencia en su banco y en el panel presiona **"Confirmar pago recibido"** → luego *En preparación* → *Enviado* → *Entregado*. Si cancela, el stock vuelve al inventario y el pedido queda como *Cancelado* (no cuenta como venta); un pedido cancelado se puede reactivar o **eliminar definitivamente**.

## 🎁 Promociones de temporada (Navidad, San Valentín, Halloween…)

* Cada campaña tiene **fechas** (hora de Chile) y se activa/desactiva sola; mientras está vigente aparece un **banner** en la portada y en `/promociones`.
* Mecánicas: **% de descuento** en todo el catálogo (cafés y drip bags) o en productos elegidos, **packs de regalo** exclusivos (producto tipo *Pack / regalo* marcado como "Exclusivo de campaña": solo se ve y se vende durante la campaña), **despacho gratis** desde un monto y **aviso de fecha límite** de despacho.
* En el checkout el cliente puede marcar **"Es para regalo"** y dejar el mensaje de la tarjeta.
* El descuento y el despacho gratis se calculan **en la base de datos** (`create_order`), igual que los precios. Si coinciden varias campañas, se aplica el mayor descuento.
* Cada ítem vendido guarda precio normal, % y campaña: el panel muestra ventas y descuento dado **por campaña**, y el Excel incluye columnas de promoción/regalo y una tabla *Por campaña*.

## 🧑‍💼 Panel del encargado (`/admin`)

* **Ventas:** filtros por fecha y estado, indicadores (ventas confirmadas, ganancia estimada, pendientes de pago, ticket promedio) y tabla de pedidos con acceso directo al WhatsApp del cliente.
* **Exportar a Excel** (`/admin/exportar`): archivo `.xlsx` con 3 hojas: *Pedidos*, *Detalle* (una fila por producto, con costo y margen) y *Resumen* (totales por mes y por producto).
* **Productos:** crear, editar u ocultar productos; subir imagen (Supabase Storage); editar formatos con precio, **costo** (opcional, para calcular la ganancia) y stock.
* **Recetas:** editar cada método de preparación (V60, prensa, italiana, espresso o nuevos): link del **video publicado** (YouTube/Shorts, Instagram, TikTok o Vimeo, se incrusta en la página), utensilios, pasos y **recomendaciones para tomarlo** (una por línea). En la portada, cada receta abre `/recetas/[slug]` en una pestaña nueva.
* **Promociones:** crear y editar campañas (fechas, banner y color, descuento, despacho gratis, aviso) con sus ventas. Los packs se crean en Productos.
* **Imágenes:** productos, recetas y promociones aceptan **varias imágenes** (hasta 12, se pueden subir varias a la vez). La marcada como *Portada* se usa en tarjetas; en la tienda se ven como galería y en el banner de la promoción van rotando.
* **Configuración:** número de WhatsApp que recibe comprobantes, datos bancarios, costo de despacho y dirección de retiro.

### Crear el usuario encargado
1. En Supabase: **Authentication → Users → Add user** (correo + contraseña, marcar *Auto Confirm User*).
2. En **SQL Editor** ejecutar:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'correo-del-encargado@ejemplo.cl';
   ```
3. Ingresar en `/admin/login` (también accesible desde el ícono de usuario del header).

---

## ⚙️ Puesta en marcha

```bash
npm install
cp .env.example .env.local   # completar URL y publishable key de Supabase
npm run dev
```

Base de datos: aplicar en orden los archivos de `supabase/migrations/` (SQL Editor o `supabase db push`):

| Archivo | Contenido |
| --- | --- |
| `*_schema.sql` | Tablas, RLS, funciones `create_order` / `get_order_public` / `is_admin` y triggers de estado/stock |
| `*_storage.sql` | Bucket público `product-images` (escritura solo admin) |
| `*_seed.sql` | Catálogo inicial. **Los precios de 500g/1kg, el stock y los datos bancarios son de ejemplo**: ajustarlos en `/admin` |
| `*_delete_cancelled_orders.sql` | Permite al admin eliminar pedidos cancelados |
| `*_recipes.sql` | Tabla `recipes` (lectura pública, edición admin) con las 4 recetas iniciales (sin video) |
| `*_image_galleries.sql` | Columna `gallery` (imágenes adicionales) en productos, recetas y promociones |
| `*_product_type_pack.sql` | Agrega el tipo de producto `pack` |
| `*_promotions.sql` | Tablas `promotions` / `promotion_products`, campos de descuento y regalo en pedidos, nuevo `create_order`. Incluye la campaña **Navidad 2026** y el **Pack Navidad** de ejemplo (ajustar precio, stock e imagen) |

**Seguridad:** la app solo usa la *publishable key*. Los clientes no pueden leer ni escribir las tablas de pedidos directamente: lo hacen mediante funciones `SECURITY DEFINER` que validan todo. El panel valida la sesión y el rol admin en el servidor (`requireAdmin()`), además de las políticas RLS.

## 📁 Estructura del Proyecto

```text
pochi-coffe-roasters/
├── supabase/migrations/          # Esquema, storage y datos iniciales (SQL)
├── src/
│   ├── proxy.js                  # Refresca la sesión de Supabase y protege /admin (Next 16: ex-middleware)
│   ├── app/
│   │   ├── page.js               # Landing (catálogo desde Supabase)
│   │   ├── tienda/               # Listado completo con filtro Cafés / Drip Bags
│   │   ├── productos/[slug]/     # Ficha de producto: formato, molienda, cantidad
│   │   ├── checkout/             # Formulario + Server Action placeOrder
│   │   ├── pedido/[id]/          # Orden de compra: datos de transferencia + WhatsApp
│   │   ├── recetas/              # Listado y receta: video, paso a paso y cómo disfrutarlo
│   │   └── admin/
│   │       ├── login/            # Ingreso del encargado
│   │       ├── actions.js        # Server Actions del panel
│   │       ├── exportar/route.js # Descarga Excel
│   │       └── (panel)/          # Ventas, detalle de pedido, productos, recetas, configuración
│   ├── components/
│   │   ├── cart/                 # CartProvider (localStorage) y CartDrawer
│   │   ├── shop/                 # ProductPurchase, CheckoutForm, CopyButton
│   │   ├── admin/                # OrderStatusActions, ProductForm, RecipeForm, ImageField, SettingsForm
│   │   ├── recipes/              # RecipeCard y RecipeVideo (incrustar video)
│   │   ├── promotions/           # PromoBanner y CampaignBadge (etiqueta y precio tachado)
│   │   └── Header, Footer, ProductCatalog, DripBags, HowToBuy, OurStory, BrewingGuide
│   └── lib/
│       ├── supabase/             # Clientes server (cookies), public (anónimo/cacheable) y browser
│       ├── catalog.js            # Lecturas cacheadas ('use cache' + cacheTag) de productos y configuración
│       ├── orders.js             # Filtros, consultas y métricas de ventas
│       ├── auth.js               # requireAdmin()
│       ├── format.js             # CLP, estados, moliendas, links de WhatsApp
│       └── video.js              # Convierte links de YouTube/Instagram/TikTok/Vimeo en URL embebible
├── .env.example
└── next.config.mjs               # cacheComponents + partialPrefetching activados
```
