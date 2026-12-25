import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const ReceiptPrinter = ({ order, dashboardUrl }) => {
  const [phase, setPhase] = useState('printing');
  const [printRun, setPrintRun] = useState(0);
  const items = order.items || [];
  const subtotal = Number(order.subtotal ?? items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0));
  const tax = Number(order.taxAmount ?? Math.max(0, Number(order.totalAmount || 0) - subtotal));
  const total = Number(order.totalAmount || subtotal + tax);
  const orderLabel = String(order.id || '').slice(-6).toUpperCase();
  const orderDate = useMemo(() => {
    const stamp = order.timestamp;
    const date = Array.isArray(stamp)
      ? new Date(stamp[0], Number(stamp[1]) - 1, stamp[2], stamp[3] || 0, stamp[4] || 0, stamp[5] || 0)
      : stamp ? new Date(stamp) : new Date();
    return Number.isNaN(date.getTime()) ? new Date().toLocaleString() : date.toLocaleString();
  }, [order.timestamp]);

  useEffect(() => {
    setPhase('printing');
    const timer = window.setTimeout(() => setPhase('printed'), 1150);
    return () => window.clearTimeout(timer);
  }, [printRun]);

  const reprint = () => {
    setPrintRun((run) => run + 1);
  };

  return (
    <section className="receipt-printer" aria-label="Printed order receipt">
      <div className="receipt-printer-housing">
        <div className="receipt-printer-display">
          <div>
            <span className="receipt-display-caption">ORDER TOTAL</span>
            <strong>${total.toFixed(2)}</strong>
          </div>
          <span className={`receipt-printer-status ${phase}`} role="status">
            <i aria-hidden="true" />{phase === 'printing' ? 'Printing' : 'Printed'}
          </span>
        </div>
        <div className="receipt-printer-slot" aria-hidden="true"><span /></div>
        <button type="button" className="receipt-printer-button" onClick={reprint} disabled={phase === 'printing'}>
          {phase === 'printing' ? 'Printing receipt…' : 'Print another copy'}
        </button>
      </div>

      <article className={`receipt-paper${phase === 'printing' ? ' is-printing' : ''}`} key={printRun}>
        <div className="receipt-paper-tear receipt-paper-tear-top" aria-hidden="true" />
        <header className="receipt-paper-header">
          <span className="receipt-paper-logo">B<span>&amp;</span>B</span>
          <p>BEIGE &amp; BEANS</p>
          <small>ARTISAN COFFEE · ORDER RECEIPT</small>
        </header>

        <div className="receipt-paper-meta">
          <span>ORDER #{orderLabel}</span>
          <span>{orderDate}</span>
        </div>
        <div className="receipt-paper-meta receipt-paper-fulfillment">
          <strong>{order.fulfillmentType === 'DELIVERY' ? 'DELIVERY' : 'PICKUP'}</strong>
          {order.deliveryAddress && <span>{order.deliveryAddress}</span>}
        </div>

        <div className="receipt-paper-rule" />
        <div className="receipt-paper-items">
          {items.map((item, index) => (
            <div className="receipt-paper-line" key={`${item.productId || item.id || item.name}-${index}`}>
              <span>{item.quantity} × {item.name}</span>
              <strong>${(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2)}</strong>
            </div>
          ))}
        </div>
        <div className="receipt-paper-rule" />
        <div className="receipt-paper-line receipt-paper-subtotal"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
        <div className="receipt-paper-line receipt-paper-subtotal"><span>Tax</span><span>${tax.toFixed(2)}</span></div>
        <div className="receipt-paper-line receipt-paper-total"><strong>Total paid</strong><strong>${total.toFixed(2)}</strong></div>

        {order.fulfillmentType !== 'DELIVERY' && (
          <div className="receipt-paper-qr">
            <p>SCAN TO SEND PICKUP ORDER</p>
            <QRCodeSVG value={dashboardUrl} size={132} level="M" includeMargin title="Pickup order dashboard QR code" />
            <small>Order items will appear as a text ticket in the store dashboard.</small>
          </div>
        )}
        <div className="receipt-paper-barcode" aria-hidden="true">
          {Array.from({ length: 48 }, (_, index) => <i key={index} style={{ width: `${[1, 2, 1, 3, 2, 1][(index * 7 + orderLabel.length) % 6]}px` }} />)}
        </div>
        <p className="receipt-paper-thanks">THANK YOU · SEE YOU SOON</p>
        <div className="receipt-paper-tear receipt-paper-tear-bottom" aria-hidden="true" />
      </article>
    </section>
  );
};

export default ReceiptPrinter;
