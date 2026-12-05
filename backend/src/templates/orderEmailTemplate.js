const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const LABELS = {
  en: {
    confirmSubject: (num) => `Order Confirmed — #${num}`,
    confirmHeading: (name) => `Thank you for your order, ${name}!`,
    confirmSub: 'We have received your order and will notify you as it progresses.',
    orderNumber: 'Order Number',
    paymentMethod: 'Payment Method',
    status: 'Status',
    itemsHeading: 'Ordered Products',
    productCol: 'Product',
    qtyCol: 'Qty',
    priceCol: 'Price',
    totalCol: 'Total',
    addressHeading: 'Delivery Address',
    phone: 'Phone',
    summaryHeading: 'Price Breakdown',
    mrp: 'Total MRP',
    discount: 'Product Discount',
    subtotal: 'Subtotal',
    delivery: 'Delivery Charge',
    free: 'FREE',
    tax: (rate) => `Tax (GST ${rate}%)`,
    grandTotal: 'Grand Total',
    statusSubject: (num, st) => `Order #${num} Update — ${st.toUpperCase()}`,
    statusHeading: (name, st) => `Hi ${name}, your order is now ${st.toUpperCase()}`,
    carrier: 'Courier',
    trackingNo: 'Tracking Number',
    note: 'Update Note',
    footer: 'Thank you for shopping with Full-stack Practice.',
  },
  hi: {
    confirmSubject: (num) => `ऑर्डर कन्फ़र्म हो गया — #${num}`,
    confirmHeading: (name) => `आपके ऑर्डर के लिए धन्यवाद, ${name}!`,
    confirmSub: 'हमें आपका ऑर्डर मिल गया है। हर अपडेट की जानकारी आपको ईमेल से मिलती रहेगी।',
    orderNumber: 'ऑर्डर नंबर',
    paymentMethod: 'भुगतान का तरीका',
    status: 'स्थिति',
    itemsHeading: 'ऑर्डर किए गए प्रोडक्ट्स',
    productCol: 'प्रोडक्ट',
    qtyCol: 'मात्रा',
    priceCol: 'कीमत',
    totalCol: 'कुल',
    addressHeading: 'डिलीवरी का पता',
    phone: 'मोबाइल',
    summaryHeading: 'कीमत का विवरण',
    mrp: 'कुल MRP',
    discount: 'प्रोडक्ट छूट',
    subtotal: 'उप-योग (Subtotal)',
    delivery: 'डिलीवरी शुल्क',
    free: 'मुफ़्त',
    tax: (rate) => `कर (GST ${rate}%)`,
    grandTotal: 'कुल देय राशि',
    statusSubject: (num, st) => `ऑर्डर #${num} अपडेट — ${st.toUpperCase()}`,
    statusHeading: (name, st) => `नमस्ते ${name}, आपके ऑर्डर की नई स्थिति: ${st.toUpperCase()}`,
    carrier: 'कूरियर',
    trackingNo: 'ट्रैकिंग नंबर',
    note: 'अपडेट नोट',
    footer: 'Full-stack Practice के साथ शॉपिंग करने के लिए धन्यवाद।',
  },
};

export function buildOrderConfirmationEmail({ order, userName = 'Customer', lang = 'en' }) {
  const L = LABELS[lang] ?? LABELS.en;
  const p = order.pricing;
  const a = order.address;

  const subject = L.confirmSubject(order.orderNumber);

  const itemRowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e9f0;">
          <strong>${escapeHtml(item.name)}</strong>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e9f0;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e9f0;text-align:right;">${inr.format(item.unitPrice)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e9f0;text-align:right;"><strong>${inr.format(item.lineTotal)}</strong></td>
      </tr>`,
    )
    .join('');

  const addressLine = `${a.line1}${a.line2 ? `, ${a.line2}` : ''}, ${a.city}, ${a.state} - ${a.pincode}`;

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;padding:24px;color:#172033;background:#f6f7fb;">
      <div style="background:#ffffff;border:1px solid #e6e9f0;border-radius:12px;padding:24px;">
        <h2 style="margin:0 0 8px;color:#4658d8;">${escapeHtml(L.confirmHeading(userName))}</h2>
        <p style="margin:0 0 18px;color:#64708a;">${escapeHtml(L.confirmSub)}</p>

        <div style="background:#f1f3f8;border-radius:8px;padding:12px 16px;margin-bottom:20px;font-size:14px;">
          <div><strong>${L.orderNumber}:</strong> ${escapeHtml(order.orderNumber)}</div>
          <div><strong>${L.paymentMethod}:</strong> ${escapeHtml(order.paymentMethod)} &nbsp;|&nbsp; <strong>${L.status}:</strong> ${escapeHtml(order.status.toUpperCase())}</div>
        </div>

        <h3 style="margin:0 0 10px;font-size:15px;">${L.itemsHeading}</h3>
        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
          <thead>
            <tr style="background:#f1f3f8;color:#64708a;">
              <th style="padding:8px;text-align:left;">${L.productCol}</th>
              <th style="padding:8px;text-align:center;">${L.qtyCol}</th>
              <th style="padding:8px;text-align:right;">${L.priceCol}</th>
              <th style="padding:8px;text-align:right;">${L.totalCol}</th>
            </tr>
          </thead>
          <tbody>${itemRowsHtml}</tbody>
        </table>

        <h3 style="margin:0 0 8px;font-size:15px;">${L.summaryHeading}</h3>
        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
          <tr><td style="padding:4px 0;color:#64708a;">${L.mrp}</td><td style="text-align:right;">${inr.format(p.mrpTotal)}</td></tr>
          ${p.productDiscount > 0 ? `<tr><td style="padding:4px 0;color:#11734f;">${L.discount}</td><td style="text-align:right;color:#11734f;">-${inr.format(p.productDiscount)}</td></tr>` : ''}
          <tr><td style="padding:4px 0;color:#64708a;">${L.subtotal}</td><td style="text-align:right;">${inr.format(p.itemsSubtotal)}</td></tr>
          <tr><td style="padding:4px 0;color:#64708a;">${L.delivery}</td><td style="text-align:right;">${p.deliveryCharge === 0 ? L.free : inr.format(p.deliveryCharge)}</td></tr>
          <tr><td style="padding:4px 0;color:#64708a;">${L.tax(p.taxRatePercent)}</td><td style="text-align:right;">${inr.format(p.taxAmount)}</td></tr>
          <tr style="border-top:2px solid #e6e9f0;font-size:16px;"><td style="padding:10px 0 0;"><strong>${L.grandTotal}</strong></td><td style="padding:10px 0 0;text-align:right;"><strong>${inr.format(p.grandTotal)}</strong></td></tr>
        </table>

        <h3 style="margin:0 0 8px;font-size:15px;">${L.addressHeading}</h3>
        <div style="background:#f1f3f8;border-radius:8px;padding:12px 16px;font-size:14px;line-height:1.5;">
          <strong>${escapeHtml(a.fullName)}</strong> (${escapeHtml(a.label)})<br/>
          ${escapeHtml(addressLine)}<br/>
          ${L.phone}: ${escapeHtml(a.phone)}
        </div>

        <p style="margin:20px 0 0;font-size:12px;color:#64708a;">${escapeHtml(L.footer)}</p>
      </div>
    </div>
  `;

  const itemsText = order.items
    .map((item) => `- ${item.name} x ${item.quantity} @ ${inr.format(item.unitPrice)} = ${inr.format(item.lineTotal)}`)
    .join('\n');

  const text = [
    L.confirmHeading(userName),
    `${L.orderNumber}: ${order.orderNumber} (${order.paymentMethod})`,
    '',
    `${L.itemsHeading}:`,
    itemsText,
    '',
    `${L.mrp}: ${inr.format(p.mrpTotal)}`,
    `${L.discount}: -${inr.format(p.productDiscount)}`,
    `${L.subtotal}: ${inr.format(p.itemsSubtotal)}`,
    `${L.delivery}: ${p.deliveryCharge === 0 ? L.free : inr.format(p.deliveryCharge)}`,
    `${L.tax(p.taxRatePercent)}: ${inr.format(p.taxAmount)}`,
    `${L.grandTotal}: ${inr.format(p.grandTotal)}`,
    '',
    `${L.addressHeading}: ${a.fullName} (${a.label}), ${addressLine}, ${L.phone}: ${a.phone}`,
  ].join('\n');

  return { subject, html, text };
}

export function buildOrderStatusEmail({ order, userName = 'Customer', lang = 'en' }) {
  const L = LABELS[lang] ?? LABELS.en;
  const a = order.address;
  const tr = order.tracking ?? {};

  const subject = L.statusSubject(order.orderNumber, order.status);
  const addressLine = `${a.line1}${a.line2 ? `, ${a.line2}` : ''}, ${a.city}, ${a.state} - ${a.pincode}`;

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#172033;background:#f6f7fb;">
      <div style="background:#ffffff;border:1px solid #e6e9f0;border-radius:12px;padding:24px;">
        <h2 style="margin:0 0 12px;color:#4658d8;">${escapeHtml(L.statusHeading(userName, order.status))}</h2>
        <div style="background:#f1f3f8;border-radius:8px;padding:12px 16px;margin-bottom:16px;font-size:14px;line-height:1.6;">
          <div><strong>${L.orderNumber}:</strong> ${escapeHtml(order.orderNumber)}</div>
          <div><strong>${L.status}:</strong> ${escapeHtml(order.status.toUpperCase())}</div>
          ${tr.carrier ? `<div><strong>${L.carrier}:</strong> ${escapeHtml(tr.carrier)}</div>` : ''}
          ${tr.trackingNumber ? `<div><strong>${L.trackingNo}:</strong> ${escapeHtml(tr.trackingNumber)}</div>` : ''}
          ${tr.note ? `<div><strong>${L.note}:</strong> ${escapeHtml(tr.note)}</div>` : ''}
        </div>
        <div style="font-size:14px;color:#64708a;">
          <strong>${L.addressHeading}:</strong> ${escapeHtml(a.fullName)}, ${escapeHtml(addressLine)}
        </div>
        <p style="margin:20px 0 0;font-size:12px;color:#64708a;">${escapeHtml(L.footer)}</p>
      </div>
    </div>
  `;

  const text = [
    L.statusHeading(userName, order.status),
    `${L.orderNumber}: ${order.orderNumber}`,
    tr.carrier ? `${L.carrier}: ${tr.carrier}` : '',
    tr.trackingNumber ? `${L.trackingNo}: ${tr.trackingNumber}` : '',
    tr.note ? `${L.note}: ${tr.note}` : '',
    `${L.addressHeading}: ${a.fullName}, ${addressLine}`,
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, html, text };
}

export function buildBackInStockEmail({
  product,
  userName = 'Customer',
  clientOrigin = 'http://localhost:5173',
  lang = 'en',
}) {
  const isHi = lang === 'hi';
  const productUrl = `${clientOrigin}/products/${product.slug}`;
  const price =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price
      ? product.discountPrice
      : product.price;

  const subject = isHi
    ? `स्टॉक में वापस आ गया: ${product.name}`
    : `Back in Stock: ${product.name}`;

  const heading = isHi
    ? `खुशखबरी ${userName}! आपका पसंदीदा प्रोडक्ट स्टॉक में वापस आ गया है।`
    : `Good news, ${userName}! Your item is back in stock.`;

  const cta = isHi ? 'अभी देखें और ऑर्डर करें' : 'View Product & Shop Now';
  const stockLine = isHi
    ? `उपलब्ध स्टॉक: ${product.stock} | कीमत: ${inr.format(price)}`
    : `Available stock: ${product.stock} | Price: ${inr.format(price)}`;

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#172033;background:#f6f7fb;">
      <div style="background:#ffffff;border:1px solid #e6e9f0;border-radius:12px;padding:24px;">
        <h2 style="margin:0 0 12px;color:#4658d8;">${escapeHtml(heading)}</h2>
        <div style="background:#f1f3f8;border-radius:8px;padding:14px 16px;margin-bottom:18px;">
          <div style="font-size:16px;font-weight:700;margin-bottom:6px;">${escapeHtml(product.name)}</div>
          <div style="font-size:14px;color:#64708a;">${escapeHtml(stockLine)}</div>
        </div>
        <a href="${escapeHtml(productUrl)}" style="display:inline-block;background:#4658d8;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;">
          ${escapeHtml(cta)}
        </a>
      </div>
    </div>
  `;

  const text = `${heading}\n\n${product.name}\n${stockLine}\n${productUrl}`;
  return { subject, html, text };
}
