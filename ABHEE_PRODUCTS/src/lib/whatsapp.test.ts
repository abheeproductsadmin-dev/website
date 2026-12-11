import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateAuthoritativeTotals,
  deliveryQuote,
  formatLkr,
  formatOrderNumber,
  sanitizeWhatsAppNumber,
  validateCheckoutInput,
} from './whatsapp';

test('formatLkr formats Sri Lankan Rupee prices with grouping', () => {
  assert.equal(formatLkr(1210), 'Rs. 1,210');
  assert.equal(formatLkr(150), 'Rs. 150');
  assert.equal(formatLkr(0), 'Rs. 0');
});

test('sanitizeWhatsAppNumber normalizes local Sri Lankan numbers and rejects empty/invalid inputs', () => {
  assert.equal(sanitizeWhatsAppNumber('077 123 4567'), '94771234567');
  assert.equal(sanitizeWhatsAppNumber('+94 71-987-6543'), '94719876543');
  assert.equal(sanitizeWhatsAppNumber('771234567'), '94771234567');
  assert.equal(sanitizeWhatsAppNumber(''), null);
  assert.equal(sanitizeWhatsAppNumber('12345'), null);
});

test('buildWhatsAppOrderMessage formats full ABHEE PRODUCTS order receipt and URL encodes cleanly', () => {
  const message = buildWhatsAppOrderMessage({
    brandName: 'ABHEE PRODUCTS',
    orderNumber: 'ABH-00001',
    customerName: 'John Silva',
    customerPhone: '0771234567',
    deliveryAddress: 'No. 24, Main Street',
    city: 'Matara',
    district: 'Matara',
    items: [
      { productName: 'Curry Powder', variantLabel: '100 g', quantity: 2, lineTotalLkr: 560 },
      { productName: 'Turmeric Powder', variantLabel: '250 g', quantity: 1, lineTotalLkr: 650 },
    ],
    subtotalLkr: 1210,
    deliveryChargeLkr: 0,
    deliveryNote: 'To be confirmed',
  });

  assert.match(message, /NEW ORDER — ABHEE PRODUCTS/);
  assert.match(message, /Order Number: ABH-00001/);
  assert.match(message, /1\. Curry Powder\nSize: 100 g\nQuantity: 2\nPrice: Rs\. 560/);
  assert.match(message, /Total: Rs\. 1,210 \+ delivery/);
  assert.match(message, /Payment: Cash on Delivery/);
  assert.match(message, /Delivery Instructions: None/);

  const url = buildWhatsAppUrl('0771234567', message);
  assert.ok(url?.startsWith('https://wa.me/94771234567?text='));
  assert.equal(buildWhatsAppUrl('', message), null);
});

test('calculateAuthoritativeTotals computes exact server totals', () => {
  const totals = calculateAuthoritativeTotals(
    [
      { unitPriceLkr: 280, quantity: 2 },
      { unitPriceLkr: 650, quantity: 1 },
    ],
    350
  );
  assert.equal(totals.subtotalLkr, 1210);
  assert.equal(totals.deliveryChargeLkr, 350);
  assert.equal(totals.totalLkr, 1560);
});

test('validateCheckoutInput rejects missing fields and accepts valid Sri Lankan customer info', () => {
  const invalid = validateCheckoutInput({
    customerName: '',
    customerPhone: '123',
    deliveryAddress: 'Hi',
    city: '',
    district: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.customerName);
  assert.ok(invalid.errors.customerPhone);
  assert.ok(invalid.errors.deliveryAddress);
  assert.ok(invalid.errors.city);
  assert.ok(invalid.errors.district);

  const valid = validateCheckoutInput({
    customerName: 'Nimal Perera',
    customerPhone: '0774567890',
    deliveryAddress: '45 Galle Road, Wellawatte',
    city: 'Colombo',
    district: 'Colombo',
    postalCode: '00600',
    deliveryInstructions: 'Call before delivery',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('formatOrderNumber zero-pads order sequence numbers', () => {
  assert.equal(formatOrderNumber(1), 'ABH-00001');
  assert.equal(formatOrderNumber(42), 'ABH-00042');
});

test('deliveryQuote: charge, free-delivery threshold and unknown delivery', () => {
  const settings = { deliveryChargeLkr: 350, freeDeliveryThresholdLkr: 5000, deliveryNote: 'To be confirmed' };
  assert.equal(deliveryQuote(settings, 1000).label, formatLkr(350));
  assert.equal(deliveryQuote(settings, 1000).total, formatLkr(1350));
  assert.equal(deliveryQuote(settings, 5000).free, true);
  assert.equal(deliveryQuote(settings, 5000).total, formatLkr(5000));
  const unknown = deliveryQuote({ deliveryChargeLkr: 0, freeDeliveryThresholdLkr: null, deliveryNote: 'Courier quote' }, 800);
  assert.equal(unknown.label, 'Courier quote');
  assert.equal(unknown.total, `${formatLkr(800)} + delivery`);
});

test('WhatsApp message says Free when the order qualifies', () => {
  const msg = buildWhatsAppOrderMessage({
    brandName: 'ABHEE PRODUCTS', orderNumber: 'ABH-00001', customerName: 'A B', customerPhone: '0771234567',
    deliveryAddress: '1 Road', city: 'Galle', district: 'Galle',
    items: [{ productName: 'Chilli', variantLabel: '100 g', quantity: 1, lineTotalLkr: 6000 }],
    subtotalLkr: 6000, deliveryChargeLkr: 0, freeDelivery: true,
  });
  assert.match(msg, /Delivery: Free/);
  assert.match(msg, /Total: Rs\. 6,000\n/);
});
