import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Minus,
  PackageCheck,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Order, PaymentMethod } from '../types/domain';
import { SafeMedia } from './MaterialArtwork';

export function CartDrawer() {
  const {
    storefront,
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const threshold = storefront?.settings.freeDeliveryThreshold ?? 10000;
  const remaining = Math.max(0, threshold - cartSubtotal);
  const pct = Math.min(100, Math.round((cartSubtotal / Math.max(1, threshold)) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={() => setCartDrawerOpen(false)}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-lg text-[#073B78]">
            <ShoppingBag className="w-5 h-5" />
            <span>Your Cart ({cartCount})</span>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart"
            className="p-2 rounded-lg hover:bg-slate-100 text-[#687386]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        <div className="px-5 py-3 bg-[#F3F6FC] border-b border-slate-200 text-xs">
          {remaining === 0 ? (
            <div className="font-semibold text-emerald-700 flex items-center gap-1.5">
              <Truck className="w-4 h-4" />
              <span>You unlocked FREE site delivery on this order!</span>
            </div>
          ) : (
            <div className="text-[#1B2430]">
              Add <span className="font-bold text-[#073B78] tabular-nums">₹{remaining.toLocaleString('en-IN')}</span>{' '}
              more for <span className="font-semibold">Free Delivery</span>
            </div>
          )}
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-[#073B78] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="font-display font-bold text-[#073B78]">Your cart is empty</p>
              <p className="mt-1 text-xs text-[#687386]">
                Browse certified cement, steel, tiles, and paints to start building.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/products');
                }}
                className="mt-4 px-5 py-2 rounded-lg bg-[#073B78] text-white text-xs font-semibold"
              >
                Explore Materials
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const p = item.product;
              if (!p) return null;
              return (
                <div
                  key={item.productId}
                  className="flex gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                >
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F3F6FC] shrink-0">
                    <SafeMedia src={p.images[0]} alt={p.name} fallbackKey={p.categoryId} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#1B2430] truncate">{p.name}</h4>
                      <button
                        type="button"
                        onClick={() => removeFromCart(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-[#687386] tabular-nums">
                      ₹{p.price.toLocaleString('en-IN')} / {p.unit}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center border border-slate-300 rounded-md h-7">
                        <button
                          type="button"
                          onClick={() => updateCartQty(p.id, item.quantity - 1)}
                          className="w-7 h-full flex items-center justify-center hover:bg-slate-100"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(p.id, item.quantity + 1)}
                          className="w-7 h-full flex items-center justify-center hover:bg-slate-100"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#073B78] tabular-nums">
                        ₹{(p.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#687386]">Estimated Subtotal</span>
              <span className="font-bold text-lg text-[#1B2430] tabular-nums">
                ₹{cartSubtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-[#687386]">
              GST & delivery charges calculated transparently at checkout.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/products');
                }}
                className="h-10 rounded-lg border border-slate-300 text-xs font-semibold text-[#1B2430] hover:border-[#073B78]"
              >
                Continue Shopping
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="h-10 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

interface PreviewTotals {
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  deliveryCharge: number;
  taxAmount: number;
  totalAmount: number;
  taxRatePercent: number;
}

export function PrintableInvoice({ order }: { order: Order }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="font-display font-extrabold text-xl text-[#073B78]">PRABHA AGENCIES</div>
          <div className="text-xs text-[#687386]">
            Tax Invoice & Dispatch Summary · GSTIN: 33AABCP4821K1Z5
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono font-bold text-sm text-[#073B78]">{order.orderNumber}</div>
          <div className="text-xs text-[#687386]">{new Date(order.createdAt).toLocaleString('en-IN')}</div>
          <div className="mt-1 text-xs font-semibold">
            Order: {order.orderStatus} · Payment: {order.paymentStatus.toUpperCase()} ({order.paymentMethod.toUpperCase()})
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div>
          <div className="text-xs font-bold uppercase text-[#687386]">Bill & Deliver To</div>
          <div className="mt-1 font-semibold text-[#1B2430]">{order.customerName}</div>
          <div className="text-[#687386]">
            {order.deliveryAddress}, {order.city}, {order.state} - {order.pinCode}
          </div>
          <div className="text-[#687386]">
            {order.customerPhone} · {order.customerEmail}
          </div>
        </div>
        {order.orderNotes && (
          <div>
            <div className="text-xs font-bold uppercase text-[#687386]">Site Instructions</div>
            <p className="mt-1 text-[#1B2430]">{order.orderNotes}</p>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase text-[#687386]">
              <th className="py-2 pr-3">Material</th>
              <th className="py-2 px-3">SKU</th>
              <th className="py-2 px-3 text-right">Rate</th>
              <th className="py-2 px-3 text-right">Qty</th>
              <th className="py-2 pl-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((it) => (
              <tr key={it.productId} className="border-b border-slate-100">
                <td className="py-2.5 pr-3 font-medium text-[#1B2430]">{it.name}</td>
                <td className="py-2.5 px-3 font-mono text-xs text-[#687386]">{it.sku}</td>
                <td className="py-2.5 px-3 text-right tabular-nums">
                  ₹{it.unitPrice.toLocaleString('en-IN')} / {it.unit}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums">{it.quantity}</td>
                <td className="py-2.5 pl-3 text-right font-semibold tabular-nums">
                  ₹{it.lineTotal.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col items-end space-y-1.5 text-sm">
        <div className="w-full sm:w-72 flex justify-between">
          <span className="text-[#687386]">Subtotal</span>
          <span className="tabular-nums">₹{order.subtotal.toLocaleString('en-IN')}</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="w-full sm:w-72 flex justify-between text-emerald-700">
            <span>Discount ({order.couponCode})</span>
            <span className="tabular-nums">-₹{order.discountAmount.toLocaleString('en-IN')}</span>
          </div>
        )}
        <div className="w-full sm:w-72 flex justify-between">
          <span className="text-[#687386]">Delivery</span>
          <span className="tabular-nums">
            {order.deliveryCharge === 0 ? 'FREE' : `₹${order.deliveryCharge.toLocaleString('en-IN')}`}
          </span>
        </div>
        <div className="w-full sm:w-72 flex justify-between">
          <span className="text-[#687386]">GST</span>
          <span className="tabular-nums">₹{order.taxAmount.toLocaleString('en-IN')}</span>
        </div>
        <div className="w-full sm:w-72 flex justify-between pt-2 border-t border-slate-200 font-bold text-base text-[#073B78]">
          <span>Total Amount</span>
          <span className="tabular-nums">₹{order.totalAmount.toLocaleString('en-IN')}</span>
        </div>
      </div>

      <div className="flex justify-end print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-lg border border-slate-300 hover:border-[#073B78] text-xs font-semibold inline-flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>Print GST Invoice</span>
        </button>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const { storefront, cart, user, clearCart, apiFetch, showToast, navigate, refreshStorefront } = useStore();
  const settings = storefront?.settings;

  const defaultAddr = user?.addresses.find((a) => a.isDefault) || user?.addresses[0];
  const [form, setForm] = useState({
    customerName: defaultAddr?.fullName || user?.name || '',
    customerPhone: defaultAddr?.phone || user?.phone || '',
    customerEmail: user?.email || '',
    deliveryAddress: defaultAddr?.line1 || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || 'Tamil Nadu',
    pinCode: defaultAddr?.pinCode || '',
    orderNotes: '',
  });
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewTotals | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings?.razorpayEnabled ? 'razorpay' : settings?.codEnabled ? 'cod' : 'enquiry',
  );
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [razorpayModal, setRazorpayModal] = useState<{
    order: Order;
    mode: 'live' | 'test';
    razorpayOrderId: string;
    amountPaise: number;
  } | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  useEffect(() => {
    if (cart.length === 0) {
      setPreview(null);
      return;
    }
    apiFetch<PreviewTotals>('/api/checkout/preview', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
        couponCode: appliedCoupon,
      }),
    })
      .then(setPreview)
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Unable to calculate totals', 'error');
        setAppliedCoupon(null);
      });
  }, [cart, appliedCoupon, apiFetch, showToast]);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setAppliedCoupon(code);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setPlacing(true);
    try {
      const res = await apiFetch<{
        order: Order;
        razorpay: { mode: 'live' | 'test'; razorpayOrderId: string; amountPaise: number } | null;
      }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          paymentMethod,
          couponCode: appliedCoupon,
          items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
        }),
      });

      clearCart();
      refreshStorefront();

      if (paymentMethod === 'razorpay' && res.razorpay) {
        setRazorpayModal({
          order: res.order,
          mode: res.razorpay.mode,
          razorpayOrderId: res.razorpay.razorpayOrderId,
          amountPaise: res.razorpay.amountPaise,
        });
      } else {
        setConfirmedOrder(res.order);
        showToast(`Order ${res.order.orderNumber} placed!`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Checkout failed', 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleCompleteTestPayment = async (outcome: 'success' | 'fail') => {
    if (!razorpayModal) return;
    setVerifyingPayment(true);
    try {
      const tokenRes = await apiFetch<{
        verified?: boolean;
        razorpay_order_id?: string;
        razorpay_payment_id?: string;
        razorpay_signature?: string;
      }>('/api/payments/razorpay/test-token', {
        method: 'POST',
        body: JSON.stringify({ orderId: razorpayModal.order.id, outcome }),
      });

      if (outcome === 'fail') {
        showToast('Payment failed. You can retry payment or contact support.', 'error');
        setConfirmedOrder({ ...razorpayModal.order, paymentStatus: 'failed' });
        setRazorpayModal(null);
        return;
      }

      const verifyRes = await apiFetch<{ order: Order }>('/api/payments/razorpay/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId: razorpayModal.order.id,
          razorpay_order_id: tokenRes.razorpay_order_id,
          razorpay_payment_id: tokenRes.razorpay_payment_id,
          razorpay_signature: tokenRes.razorpay_signature,
        }),
      });
      setConfirmedOrder(verifyRes.order);
      setRazorpayModal(null);
      showToast(`Payment verified! Order ${verifyRes.order.orderNumber} confirmed.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment verification failed', 'error');
    } finally {
      setVerifyingPayment(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 lg:px-6 py-10 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center gap-4">
          {confirmedOrder.paymentStatus === 'failed' ? (
            <XCircle className="w-10 h-10 text-red-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
          )}
          <div>
            <h1 className="font-display font-bold text-2xl text-[#073B78]">
              {confirmedOrder.paymentStatus === 'failed'
                ? `Payment Incomplete for ${confirmedOrder.orderNumber}`
                : `Thank You! Order ${confirmedOrder.orderNumber} Recorded`}
            </h1>
            <p className="text-sm text-[#687386]">
              Status: <strong className="text-[#1B2430]">{confirmedOrder.orderStatus}</strong> ·
              Payment: <strong className="text-[#1B2430]">{confirmedOrder.paymentStatus.toUpperCase()}</strong>
            </p>
          </div>
        </div>
        <PrintableInvoice order={confirmedOrder} />
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="px-5 py-2.5 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
          >
            Continue Shopping
          </button>
          <button
            type="button"
            onClick={() => navigate('/track-order')}
            className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold"
          >
            Track Order
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="w-14 h-14 text-slate-300 mx-auto mb-3" />
        <h1 className="font-display font-bold text-2xl text-[#073B78]">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-[#687386]">
          Add construction materials to your cart before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-5 px-6 py-2.5 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
        >
          Browse Materials
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-8">
      <h1 className="font-display font-bold text-2xl lg:text-3xl text-[#073B78] mb-6">
        Secure Site Delivery Checkout
      </h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Delivery & Payment Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-display font-bold text-lg text-[#073B78] mb-4">
              1. Customer & Site Delivery Address
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                type="text"
                placeholder="Full Name / Contractor Name *"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="tel"
                placeholder="Mobile Number *"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email for Invoice & Updates *"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                className="sm:col-span-2 h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="text"
                placeholder="Site Street Address / Plot No. *"
                value={form.deliveryAddress}
                onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })}
                className="sm:col-span-2 h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="text"
                placeholder="City / District *"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  placeholder="State *"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  required
                  type="text"
                  pattern="\d{6}"
                  maxLength={6}
                  placeholder="6-Digit PIN *"
                  value={form.pinCode}
                  onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                  className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Delivery notes (e.g., unloading timing, tipper access width)"
                value={form.orderNotes}
                onChange={(e) => setForm({ ...form, orderNotes: e.target.value })}
                className="sm:col-span-2 p-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-display font-bold text-lg text-[#073B78] mb-4">
              2. Payment Method (INR ₹)
            </h2>
            <div className="space-y-3">
              {settings?.razorpayEnabled && (
                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'razorpay'
                      ? 'border-[#073B78] bg-[#F3F6FC]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    className="mt-1 accent-[#073B78]"
                  />
                  <div className="flex-1">
                    <div className="font-semibold text-sm text-[#1B2430] flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#073B78]" />
                      <span>Razorpay Online Payment (UPI, Cards, NetBanking)</span>
                    </div>
                    <p className="text-xs text-[#687386] mt-0.5">
                      Cryptographically verified server-side payment confirmation.
                    </p>
                  </div>
                </label>
              )}

              {settings?.codEnabled && (
                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#073B78] bg-[#F3F6FC]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#073B78]"
                  />
                  <div>
                    <div className="font-semibold text-sm text-[#1B2430]">
                      Cash / UPI on Site Delivery (COD)
                    </div>
                    <p className="text-xs text-[#687386] mt-0.5">
                      Pay when materials arrive and pass site inspection.
                    </p>
                  </div>
                </label>
              )}

              {settings?.enquiryCheckoutEnabled && (
                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'enquiry'
                      ? 'border-[#073B78] bg-[#F3F6FC]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'enquiry'}
                    onChange={() => setPaymentMethod('enquiry')}
                    className="mt-1 accent-[#073B78]"
                  />
                  <div>
                    <div className="font-semibold text-sm text-[#1B2430]">
                      Request Proforma Invoice / Pay by Enquiry
                    </div>
                    <p className="text-xs text-[#687386] mt-0.5">
                      Ideal for contractor POs, NEFT/RTGS bank transfer, and bulk credit terms.
                    </p>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Right Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-28 space-y-5">
            <h2 className="font-display font-bold text-lg text-[#073B78]">Order Summary</h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.map((item) =>
                item.product ? (
                  <div key={item.productId} className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-10 rounded-md overflow-hidden bg-[#F3F6FC] shrink-0">
                        <SafeMedia
                          src={item.product.images[0]}
                          alt={item.product.name}
                          fallbackKey={item.product.categoryId}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#1B2430] truncate">{item.product.name}</div>
                        <div className="text-xs text-[#687386] tabular-nums">
                          {item.quantity} × ₹{item.product.price.toLocaleString('en-IN')} / {item.product.unit}
                        </div>
                      </div>
                    </div>
                    <span className="font-bold tabular-nums shrink-0">
                      ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ) : null,
              )}
            </div>

            {/* Coupon */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Promo code (e.g. PRABHA5)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs uppercase font-mono"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#073B78]"
              >
                Apply
              </button>
            </div>

            {preview && (
              <div className="space-y-2 pt-3 border-t border-slate-200 text-sm">
                <div className="flex justify-between text-[#687386]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{preview.subtotal.toLocaleString('en-IN')}</span>
                </div>
                {preview.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon ({preview.couponCode})</span>
                    <span className="tabular-nums">-₹{preview.discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#687386]">
                  <span>Delivery Charges</span>
                  <span className="tabular-nums">
                    {preview.deliveryCharge === 0
                      ? 'FREE'
                      : `₹${preview.deliveryCharge.toLocaleString('en-IN')}`}
                  </span>
                </div>
                <div className="flex justify-between text-[#687386]">
                  <span>GST ({preview.taxRatePercent}%)</span>
                  <span className="tabular-nums">₹{preview.taxAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-slate-200 font-bold text-lg text-[#073B78]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">₹{preview.totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={placing}
              className="w-full h-11 rounded-xl bg-[#073B78] hover:bg-[#0B4A91] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {placing
                  ? 'Processing Order...'
                  : paymentMethod === 'razorpay'
                    ? 'Proceed to Razorpay Payment'
                    : 'Confirm & Place Order'}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Razorpay Verification Modal (Test Mode / Live Gateway) */}
      {razorpayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-bold uppercase text-[#0B4A91]">
                  Razorpay {razorpayModal.mode === 'test' ? 'Test Mode' : 'Gateway'}
                </div>
                <h3 className="font-display font-bold text-lg text-[#073B78]">
                  Prabha Agencies Checkout
                </h3>
              </div>
              <span className="font-mono text-xs text-[#687386]">{razorpayModal.order.orderNumber}</span>
            </div>

            <div className="p-4 rounded-xl bg-[#F3F6FC] border border-slate-200 space-y-1">
              <div className="text-xs text-[#687386]">Amount Payable</div>
              <div className="text-2xl font-extrabold text-[#073B78] tabular-nums">
                ₹{(razorpayModal.amountPaise / 100).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] font-mono text-[#687386]">
                Gateway Order: {razorpayModal.razorpayOrderId}
              </div>
            </div>

            <p className="text-xs text-[#687386] leading-relaxed">
              Payment status is never trusted from browser state alone—clicking Complete invokes the
              server HMAC-SHA256 verification endpoint before confirming your order.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={verifyingPayment}
                onClick={() => handleCompleteTestPayment('success')}
                className="w-full h-11 rounded-xl bg-[#073B78] hover:bg-[#0B4A91] text-white text-sm font-semibold transition-colors"
              >
                {verifyingPayment ? 'Verifying Signature...' : 'Complete & Verify Payment'}
              </button>
              <button
                type="button"
                disabled={verifyingPayment}
                onClick={() => handleCompleteTestPayment('fail')}
                className="w-full h-10 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors"
              >
                Simulate Failed Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function OrderTrackPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&contact=${encodeURIComponent(contact.trim())}`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order not found');
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to track order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 lg:px-6 py-10 space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-8">
        <div className="flex items-center gap-3 mb-4">
          <PackageCheck className="w-7 h-7 text-[#073B78]" />
          <div>
            <h1 className="font-display font-bold text-2xl text-[#073B78]">Track Your Order</h1>
            <p className="text-sm text-[#687386]">
              Enter your Prabha Agencies Order ID and registered mobile number or email.
            </p>
          </div>
        </div>

        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            type="text"
            placeholder="Order Number (e.g. PA-20261207-1234)"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm font-mono"
          />
          <input
            required
            type="text"
            placeholder="Phone Number or Email"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-10 px-5 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Searching...' : 'Track Status'}</span>
          </button>
        </form>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      {order && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-display font-bold text-lg text-[#073B78] mb-4">
              Dispatch & Status Timeline
            </h2>
            <div className="space-y-3">
              {order.statusHistory.map((h, i) => (
                <div key={i} className="flex items-start gap-3 text-sm">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#073B78] mt-1.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-[#1B2430]">{h.status}</div>
                    <div className="text-xs text-[#687386]">
                      {h.note} · {new Date(h.timestamp).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <PrintableInvoice order={order} />
        </div>
      )}
    </div>
  );
}
