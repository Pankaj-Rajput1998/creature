import { formatINR } from '../data/catalog';
import { OrderRecord, StoreSettings } from '../types';

export function buildInvoiceHtml(order: OrderRecord, settings: StoreSettings): string {
  const rows = order.items
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${idx + 1}</td>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;">
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="color:#64748b;font-size:12px;">SKU: ${escapeHtml(item.sku)} · Finish: ${escapeHtml(item.finish)}</span>
        </td>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${item.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatINR(item.unitPrice)}</td>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatINR(item.unitPrice * item.quantity)}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Tax Invoice ${escapeHtml(order.orderNumber)} — ${escapeHtml(settings.companyName)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #071D49; margin: 32px; background: #fff; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0052CC; padding-bottom: 16px; margin-bottom: 24px; }
  h1 { color: #0052CC; margin: 0 0 4px 0; font-size: 22px; }
  .meta { font-size: 13px; line-height: 1.5; color: #334155; }
  .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 24px; }
  .box { flex: 1; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; font-size: 13px; line-height: 1.55; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 24px; }
  th { background: #F3F7FC; text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; }
  .totals { width: 320px; margin-left: auto; font-size: 13px; }
  .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
  .totals-grand { border-top: 2px solid #071D49; margin-top: 8px; padding-top: 10px; font-weight: bold; font-size: 16px; color: #0052CC; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(settings.companyName)}</h1>
      <div class="meta">
        ${escapeHtml(settings.addressLine1)}, ${escapeHtml(settings.addressLine2)}<br/>
        ${escapeHtml(settings.cityPostal)}<br/>
        GSTIN: ${escapeHtml(settings.gstin)} · Phone: ${escapeHtml(settings.phone)}
      </div>
    </div>
    <div style="text-align:right;">
      <strong style="font-size:16px;">GST TAX INVOICE</strong>
      <div class="meta">
        Invoice / Order No: <strong>${escapeHtml(order.orderNumber)}</strong><br/>
        Date: ${escapeHtml(order.createdAtText || new Date().toLocaleDateString('en-IN'))}<br/>
        Payment: ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})<br/>
        Order Status: ${escapeHtml(order.status)}
      </div>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <strong>Billed &amp; Shipped To</strong><br/>
      ${escapeHtml(order.customerName)}<br/>
      ${order.companyName ? `${escapeHtml(order.companyName)}<br/>` : ''}
      ${order.gstin ? `Buyer GSTIN: ${escapeHtml(order.gstin)}<br/>` : ''}
      ${escapeHtml(order.shippingAddress.line1)}${order.shippingAddress.line2 ? `, ${escapeHtml(order.shippingAddress.line2)}` : ''}<br/>
      ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} - ${escapeHtml(order.shippingAddress.pincode)}<br/>
      Phone: ${escapeHtml(order.phone)} · Email: ${escapeHtml(order.email)}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Item &amp; Specification</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="totals">
    <div class="totals-row"><span>Taxable Subtotal</span><span>${formatINR(order.subtotal)}</span></div>
    ${order.discountAmount > 0 ? `<div class="totals-row"><span>Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</span><span>-${formatINR(order.discountAmount)}</span></div>` : ''}
    <div class="totals-row"><span>Shipping &amp; Placement</span><span>${order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}</span></div>
    <div class="totals-row"><span>IGST / CGST+SGST (${settings.gstRatePercent}%)</span><span>${formatINR(order.gstAmount)}</span></div>
    <div class="totals-row totals-grand"><span>Grand Total</span><span>${formatINR(order.totalAmount)}</span></div>
  </div>
</body>
</html>`;
}

export function downloadInvoiceFile(order: OrderRecord, settings: StoreSettings) {
  const html = buildInvoiceHtml(order, settings);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${order.orderNumber}-Invoice.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
