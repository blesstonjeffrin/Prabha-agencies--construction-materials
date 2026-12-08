import React, { useEffect, useState } from 'react';
import { Bell, Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Address, AppNotification, Order, UserProfile } from '../types/domain';
import { PrintableInvoice } from './CartAndCheckout';
import { ProductCard } from './ProductCard';

export function CustomerAccountPage() {
  const { user, token, setSession, logout, apiFetch, showToast, storefront, navigate } = useStore();
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [loginForm, setLoginForm] = useState({ phone: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', phone: '', password: '' });
  const [forgotForm, setForgotForm] = useState({ phone: '', code: '', newPassword: '', step: 1 });
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'wishlist' | 'notifications'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [newAddress, setNewAddress] = useState<Omit<Address, 'id'>>({
    label: 'Site / Home',
    fullName: '',
    phone: '',
    line1: '',
    city: '',
    state: 'Tamil Nadu',
    pinCode: '',
  });

  useEffect(() => {
    if (!user || !token) return;
    setProfileName(user.name);
    setProfilePhone(user.phone);
    apiFetch<{ orders: Order[] }>('/api/account/orders')
      .then((res) => setOrders(res.orders))
      .catch(() => {});
    apiFetch<{ notifications: AppNotification[] }>('/api/account/notifications')
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
  }, [user, token, apiFetch]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      setSession(res.token, res.user);
      showToast(`Welcome back, ${res.user.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Login failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(regForm),
      });
      setSession(res.token, res.user);
      showToast('Account created successfully!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (forgotForm.step === 1) {
        const res = await apiFetch<{ message: string; previewResetCode?: string }>(
          '/api/auth/forgot-password',
          { method: 'POST', body: JSON.stringify({ phone: forgotForm.phone }) },
        );
        if (res.previewResetCode) setPreviewResetCode(res.previewResetCode);
        setForgotForm((f) => ({ ...f, step: 2 }));
        showToast(res.message, 'info');
      } else {
        await apiFetch('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            phone: forgotForm.phone,
            code: forgotForm.code,
            newPassword: forgotForm.newPassword,
          }),
        });
        showToast('Password reset! You can now sign in.');
        setAuthMode('login');
        setPreviewResetCode(null);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reset password', 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = async (addresses = user?.addresses || []) => {
    if (!user) return;
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profileName, phone: profilePhone, addresses }),
      });
      setSession(token, res.user);
      showToast('Profile saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const next = [
      ...user.addresses,
      { ...newAddress, id: `addr-${Date.now()}`, isDefault: user.addresses.length === 0 },
    ];
    await saveProfile(next);
    setNewAddress({
      label: 'Site / Home',
      fullName: '',
      phone: '',
      line1: '',
      city: '',
      state: 'Tamil Nadu',
      pinCode: '',
    });
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-slate-200 p-7 shadow-sm space-y-5">
          <div className="text-center">
            <h1 className="font-display font-bold text-2xl text-[#073B78]">
              {authMode === 'login'
                ? 'Customer Sign In'
                : authMode === 'register'
                  ? 'Create Customer Account'
                  : 'Reset Your Password'}
            </h1>
            <p className="mt-1 text-xs text-[#687386]">
              Track orders, save delivery sites, and manage your building wishlist.
            </p>
          </div>

          <div className="flex rounded-xl bg-[#F3F6FC] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-2 rounded-lg transition-colors ${
                authMode === 'login' ? 'bg-white text-[#073B78] shadow-xs' : 'text-[#687386]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-2 rounded-lg transition-colors ${
                authMode === 'register' ? 'bg-white text-[#073B78] shadow-xs' : 'text-[#687386]'
              }`}
            >
              Register
            </button>
          </div>

          {authMode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <input
                required
                type="tel"
                autoComplete="tel"
                placeholder="Mobile Number"
                value={loginForm.phone}
                onChange={(e) => setLoginForm({ ...loginForm, phone: e.target.value })}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="password"
                placeholder="Password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-sm font-semibold"
              >
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('forgot')}
                className="w-full text-xs text-[#0B4A91] hover:underline"
              >
                Forgot password?
              </button>
            </form>
          )}

          {authMode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <input
                required
                type="text"
                placeholder="Full Name *"
                value={regForm.name}
                onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="tel"
                autoComplete="tel"
                placeholder="Mobile Number *"
                value={regForm.phone}
                onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                minLength={6}
                type="password"
                placeholder="Password (min 6 chars) *"
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-sm font-semibold"
              >
                {busy ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-3.5">
              <input
                required
                type="tel"
                autoComplete="tel"
                placeholder="Registered Mobile Number"
                value={forgotForm.phone}
                onChange={(e) => setForgotForm({ ...forgotForm, phone: e.target.value })}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
              {forgotForm.step === 2 && (
                <>
                  {previewResetCode && (
                    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-[#073B78]">
                      Preview Verification Code: <strong className="font-mono">{previewResetCode}</strong>
                    </div>
                  )}
                  <input
                    required
                    type="text"
                    placeholder="6-Digit Code"
                    value={forgotForm.code}
                    onChange={(e) => setForgotForm({ ...forgotForm, code: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                  <input
                    required
                    minLength={6}
                    type="password"
                    placeholder="New Password"
                    value={forgotForm.newPassword}
                    onChange={(e) => setForgotForm({ ...forgotForm, newPassword: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
                  />
                </>
              )}
              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
              >
                {forgotForm.step === 1 ? 'Send Reset Code' : 'Update Password'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="text-xs font-semibold text-[#073B78] hover:underline"
            >
              Admin Portal? Unlock with Passkey →
            </button>
          </div>
        </div>
      </div>
    );
  }

  const wishlistProducts = (storefront?.products ?? []).filter((p) => user.wishlist.includes(p.id));

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#073B78]">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-[#687386]">
            {user.phone || 'Customer Account'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {['super_admin', 'admin', 'staff'].includes(user.role) && (
            <button
              type="button"
              onClick={() => navigate('/admin/dashboard')}
              className="px-4 py-2 rounded-lg bg-[#073B78] text-white text-xs font-semibold"
            >
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-red-600 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: 'orders', label: `Order History (${orders.length})`, icon: Package },
          { id: 'profile', label: 'Profile & Delivery Sites', icon: User },
          { id: 'wishlist', label: `Saved Materials (${wishlistProducts.length})`, icon: Heart },
          { id: 'notifications', label: `Notifications (${notifications.filter((n) => !n.read).length})`, icon: Bell },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 border transition-colors ${
              activeTab === tab.id
                ? 'bg-[#073B78] text-white border-[#073B78]'
                : 'bg-white text-[#1B2430] border-slate-200 hover:border-[#073B78]'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-6">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <p className="font-display font-bold text-[#073B78]">No orders placed yet</p>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="mt-4 px-5 py-2 rounded-lg bg-[#073B78] text-white text-xs font-semibold"
              >
                Shop Construction Materials
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-mono font-bold text-sm text-[#073B78]">{o.orderNumber}</div>
                    <div className="text-xs text-[#687386]">
                      {new Date(o.createdAt).toLocaleString('en-IN')} · {o.items.length} item(s) ·{' '}
                      {o.city}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-bold text-base tabular-nums">
                        ₹{o.totalAmount.toLocaleString('en-IN')}
                      </div>
                      <div className="text-xs font-semibold text-[#0B4A91]">
                        {o.orderStatus} · {o.paymentStatus.toUpperCase()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(selectedOrder?.id === o.id ? null : o)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:border-[#073B78]"
                    >
                      {selectedOrder?.id === o.id ? 'Hide Invoice' : 'View Details'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedOrder && <PrintableInvoice order={selectedOrder} />}
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#073B78]">Profile Details</h2>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="Full Name"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              placeholder="Mobile Number"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={() => saveProfile()}
              className="px-5 py-2 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
            >
              Save Profile
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#073B78]">
              Saved Delivery Sites
            </h2>
            {user.addresses.map((addr) => (
              <div
                key={addr.id}
                className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-sm"
              >
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#073B78] shrink-0 mt-1" />
                  <div>
                    <div className="font-semibold">
                      {addr.label} · {addr.fullName}
                    </div>
                    <div className="text-xs text-[#687386]">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.pinCode}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => saveProfile(user.addresses.filter((a) => a.id !== addr.id))}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <form onSubmit={handleAddAddress} className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Site Label (e.g. Villa Plot)"
                value={newAddress.label}
                onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <input
                required
                placeholder="Contact Name"
                value={newAddress.fullName}
                onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <input
                required
                placeholder="Street / Site Address"
                value={newAddress.line1}
                onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                className="col-span-2 h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <input
                required
                placeholder="City"
                value={newAddress.city}
                onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <input
                required
                pattern="\d{6}"
                placeholder="6-Digit PIN"
                value={newAddress.pinCode}
                onChange={(e) => setNewAddress({ ...newAddress, pinCode: e.target.value })}
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="col-span-2 h-9 rounded-lg bg-[#0B4A91] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Delivery Address</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {wishlistProducts.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-[#687386]">
              No saved materials yet. Click the heart icon on any product to save it here.
            </div>
          ) : (
            wishlistProducts.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[#073B78]">Order & System Alerts</h2>
            <button
              type="button"
              onClick={() => {
                apiFetch('/api/account/notifications/read', { method: 'POST' }).then(() => {
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                });
              }}
              className="text-xs font-semibold text-[#0B4A91] hover:underline"
            >
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-[#687386]">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="p-3.5 rounded-xl border border-slate-200 flex justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm text-[#1B2430]">{n.title}</div>
                  <div className="text-xs text-[#687386]">{n.message}</div>
                </div>
                <div className="text-[11px] text-[#687386] whitespace-nowrap">
                  {new Date(n.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
