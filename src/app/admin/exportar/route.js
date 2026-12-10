import ExcelJS from 'exceljs';
import { getAdminOrNull } from '@/lib/auth';
import { computeStats, fetchOrders, parseOrderFilters } from '@/lib/orders';
import { DELIVERY_LABELS, PAID_STATUSES, formatOrderNumber, grindLabel, statusInfo } from '@/lib/format';
import { PRODUCT_TYPE_LABELS } from '@/lib/promotions';

const CLP_FORMAT = '"$"#,##0;[Red]-"$"#,##0';
const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A1322' } };

// Fecha en hora de Chile como Date "naive" para que Excel la muestre tal cual.
function chileDate(value) {
  if (!value) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(value));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute')));
}

function styleSheet(sheet, moneyColumns = []) {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = HEADER_FILL;
  header.alignment = { vertical: 'middle' };
  header.height = 22;
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  for (const key of moneyColumns) sheet.getColumn(key).numFmt = CLP_FORMAT;
  if (sheet.rowCount > 1) {
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } };
  }
}

export async function GET(request) {
  const admin = await getAdminOrNull();
  if (!admin) return new Response('No autorizado', { status: 401 });

  const { searchParams } = new URL(request.url);
  const filters = parseOrderFilters(Object.fromEntries(searchParams));
  const orders = await fetchOrders(admin.supabase, filters);
  const stats = computeStats(orders);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Pochi Coffee Roasters';
  wb.created = new Date();

  // ---------- Hoja 1: Pedidos ----------
  const pedidos = wb.addWorksheet('Pedidos');
  pedidos.columns = [
    { header: 'N.º pedido', key: 'numero', width: 12 },
    { header: 'Fecha', key: 'fecha', width: 18, style: { numFmt: 'dd-mm-yyyy hh:mm' } },
    { header: 'Estado', key: 'estado', width: 18 },
    { header: 'Fecha pago', key: 'pago', width: 18, style: { numFmt: 'dd-mm-yyyy hh:mm' } },
    { header: 'Cliente', key: 'cliente', width: 26 },
    { header: 'Correo', key: 'email', width: 28 },
    { header: 'Teléfono', key: 'telefono', width: 16 },
    { header: 'Entrega', key: 'entrega', width: 22 },
    { header: 'Dirección', key: 'direccion', width: 30 },
    { header: 'Comuna', key: 'comuna', width: 16 },
    { header: 'Subtotal', key: 'subtotal', width: 13 },
    { header: 'Descuento', key: 'descuento', width: 12 },
    { header: 'Envío', key: 'envio', width: 11 },
    { header: 'Envío gratis (ahorro)', key: 'envio_gratis', width: 18 },
    { header: 'Total', key: 'total', width: 13 },
    { header: 'Costo productos', key: 'costo', width: 15 },
    { header: 'Ganancia', key: 'ganancia', width: 13 },
    { header: 'Promociones', key: 'promociones', width: 20 },
    { header: 'Regalo', key: 'regalo', width: 9 },
    { header: 'Mensaje regalo', key: 'mensaje', width: 30 },
    { header: 'Notas cliente', key: 'notas', width: 30 },
    { header: 'Notas internas', key: 'notas_admin', width: 30 },
  ];
  for (const o of orders) {
    const cost = o.order_items.reduce((s, i) => s + (i.unit_cost ?? 0) * i.quantity, 0);
    const missingCost = o.order_items.some((i) => i.unit_cost == null);
    pedidos.addRow({
      numero: formatOrderNumber(o.order_number),
      fecha: chileDate(o.created_at),
      estado: statusInfo(o.status).label,
      pago: chileDate(o.paid_at),
      cliente: o.customer_name,
      email: o.email,
      telefono: o.phone,
      entrega: DELIVERY_LABELS[o.delivery_method],
      direccion: o.address ?? '',
      comuna: o.comuna ?? '',
      subtotal: o.subtotal,
      descuento: o.discount_total || null,
      envio: o.shipping_cost,
      envio_gratis: o.shipping_discount || null,
      total: o.total,
      costo: missingCost ? null : cost,
      ganancia: missingCost ? null : o.subtotal - cost,
      promociones: (o.promotion_names ?? []).join(', '),
      regalo: o.is_gift ? 'Sí' : '',
      mensaje: o.gift_message ?? '',
      notas: o.notes ?? '',
      notas_admin: o.admin_notes ?? '',
    });
  }
  styleSheet(pedidos, ['subtotal', 'descuento', 'envio', 'envio_gratis', 'total', 'costo', 'ganancia']);

  // ---------- Hoja 2: Detalle por producto ----------
  const detalle = wb.addWorksheet('Detalle');
  detalle.columns = [
    { header: 'N.º pedido', key: 'numero', width: 12 },
    { header: 'Fecha', key: 'fecha', width: 18, style: { numFmt: 'dd-mm-yyyy hh:mm' } },
    { header: 'Estado', key: 'estado', width: 18 },
    { header: 'Producto', key: 'producto', width: 24 },
    { header: 'Tipo', key: 'tipo', width: 12 },
    { header: 'Formato', key: 'formato', width: 12 },
    { header: 'Molienda', key: 'molienda', width: 28 },
    { header: 'Cantidad', key: 'cantidad', width: 10 },
    { header: 'Precio normal', key: 'precio_lista', width: 14 },
    { header: '% desc.', key: 'pct', width: 9 },
    { header: 'Promoción', key: 'promocion', width: 18 },
    { header: 'Precio unitario', key: 'precio', width: 15 },
    { header: 'Costo unitario', key: 'costo_unit', width: 15 },
    { header: 'Total línea', key: 'total', width: 13 },
    { header: 'Costo línea', key: 'costo', width: 13 },
    { header: 'Margen', key: 'margen', width: 13 },
  ];
  for (const o of orders) {
    for (const i of o.order_items) {
      const costLine = i.unit_cost == null ? null : i.unit_cost * i.quantity;
      detalle.addRow({
        numero: formatOrderNumber(o.order_number),
        fecha: chileDate(o.created_at),
        estado: statusInfo(o.status).label,
        producto: i.product_name,
        tipo: PRODUCT_TYPE_LABELS[i.product_type] ?? i.product_type,
        formato: i.variant_label,
        molienda: i.grind ? grindLabel(i.grind) : '',
        cantidad: i.quantity,
        precio_lista: i.list_price ?? i.unit_price,
        pct: i.discount_percent ? i.discount_percent / 100 : null,
        promocion: i.promotion_name ?? '',
        precio: i.unit_price,
        costo_unit: i.unit_cost,
        total: i.line_total,
        costo: costLine,
        margen: costLine == null ? null : i.line_total - costLine,
      });
    }
  }
  styleSheet(detalle, ['precio_lista', 'precio', 'costo_unit', 'total', 'costo', 'margen']);
  detalle.getColumn('pct').numFmt = '0%';

  // ---------- Hoja 3: Resumen (solo ventas confirmadas) ----------
  const resumen = wb.addWorksheet('Resumen');
  resumen.columns = [
    { key: 'a', width: 30 },
    { key: 'b', width: 16 },
    { key: 'c', width: 16 },
    { key: 'd', width: 16 },
    { key: 'e', width: 16 },
  ];
  const title = resumen.addRow(['Pochi Coffee Roasters — Resumen de ventas']);
  title.font = { bold: true, size: 14 };
  resumen.addRow([`Período: ${filters.from} a ${filters.to}${filters.status ? ` · Estado: ${statusInfo(filters.status).label}` : ''}`]);
  resumen.addRow(['Se consideran ventas confirmadas: Pagado, En preparación, Enviado y Entregado.']).font = {
    italic: true,
    color: { argb: 'FF6B7280' },
  };
  resumen.addRow([]);

  const kpis = [
    ['Ventas confirmadas (total)', stats.revenue],
    ['Ingresos por productos', stats.productRevenue],
    ['Ingresos por envío', stats.shipping],
    ['Descuentos por promociones', stats.discounts],
    ['Envíos gratis por promociones', stats.shippingDiscounts],
    ['Costo de productos', stats.cost],
    ['Ganancia estimada', stats.profit],
    ['Pedidos pagados', stats.paidCount],
    ['Ticket promedio', stats.averageTicket],
    ['Pedidos pendientes de pago', stats.pendingCount],
    ['Monto pendiente de verificar', stats.pendingAmount],
  ];
  for (const [label, value] of kpis) {
    const row = resumen.addRow([label, value]);
    row.getCell(1).font = { bold: true };
    if (!/^Pedidos/.test(label)) row.getCell(2).numFmt = CLP_FORMAT;
  }
  if (stats.itemsWithoutCost) {
    resumen.addRow([`⚠ ${stats.itemsWithoutCost} ítems vendidos sin costo cargado: la ganancia está sobreestimada.`]).font = {
      color: { argb: 'FFB45309' },
    };
  }

  const paid = orders.filter((o) => PAID_STATUSES.includes(o.status));

  // Por mes
  resumen.addRow([]);
  const monthHeader = resumen.addRow(['Mes', 'Pedidos', 'Ventas', 'Costo', 'Ganancia']);
  monthHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  monthHeader.fill = HEADER_FILL;
  const byMonth = new Map();
  for (const o of paid) {
    const d = chileDate(o.created_at);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const cost = o.order_items.reduce((s, i) => s + (i.unit_cost ?? 0) * i.quantity, 0);
    const m = byMonth.get(key) ?? { count: 0, revenue: 0, cost: 0, products: 0 };
    m.count += 1;
    m.revenue += o.total;
    m.products += o.subtotal;
    m.cost += cost;
    byMonth.set(key, m);
  }
  for (const [key, m] of [...byMonth.entries()].sort()) {
    const row = resumen.addRow([key, m.count, m.revenue, m.cost, m.products - m.cost]);
    [3, 4, 5].forEach((c) => (row.getCell(c).numFmt = CLP_FORMAT));
  }

  // Por producto
  resumen.addRow([]);
  const prodHeader = resumen.addRow(['Producto / formato', 'Unidades', 'Ventas', 'Costo', 'Margen']);
  prodHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  prodHeader.fill = HEADER_FILL;
  const byProduct = new Map();
  for (const o of paid) {
    for (const i of o.order_items) {
      const key = `${i.product_name} · ${i.variant_label}`;
      const p = byProduct.get(key) ?? { units: 0, revenue: 0, cost: 0 };
      p.units += i.quantity;
      p.revenue += i.line_total;
      p.cost += (i.unit_cost ?? 0) * i.quantity;
      byProduct.set(key, p);
    }
  }
  for (const [key, p] of [...byProduct.entries()].sort((a, b) => b[1].revenue - a[1].revenue)) {
    const row = resumen.addRow([key, p.units, p.revenue, p.cost, p.revenue - p.cost]);
    [3, 4, 5].forEach((c) => (row.getCell(c).numFmt = CLP_FORMAT));
  }

  // Por campaña (ítems vendidos con una promoción)
  const byCampaign = new Map();
  for (const o of paid) {
    for (const i of o.order_items) {
      if (!i.promotion_name) continue;
      const c = byCampaign.get(i.promotion_name) ?? { orders: new Set(), units: 0, revenue: 0, discount: 0, cost: 0 };
      c.orders.add(o.id);
      c.units += i.quantity;
      c.revenue += i.line_total;
      c.discount += ((i.list_price ?? i.unit_price) - i.unit_price) * i.quantity;
      c.cost += (i.unit_cost ?? 0) * i.quantity;
      byCampaign.set(i.promotion_name, c);
    }
  }
  if (byCampaign.size) {
    resumen.addRow([]);
    const campHeader = resumen.addRow(['Promoción', 'Pedidos', 'Unidades', 'Ventas', 'Descuento dado', 'Margen']);
    campHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    campHeader.fill = HEADER_FILL;
    for (const [name, c] of byCampaign) {
      const row = resumen.addRow([name, c.orders.size, c.units, c.revenue, c.discount, c.revenue - c.cost]);
      [4, 5, 6].forEach((col) => (row.getCell(col).numFmt = CLP_FORMAT));
    }
  }

  // Resumen primero al abrir el archivo
  wb.views = [{ activeTab: 2 }];

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `ventas-pochi_${filters.from}_a_${filters.to}.xlsx`;
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
