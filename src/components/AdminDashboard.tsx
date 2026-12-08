import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Box,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type {
  AdminDashboardStats,
  AuditLog,
  Category,
  Coupon,
  Enquiry,
  HeroBanner,
  InventoryTransaction,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProjectItem,
  ServiceItem,
  ServicePricingType,
  Testimonial,
  UserProfile,
  WebsiteSettings,
} from '../types/domain';
import {
  AdminCmsPanel,
  AdminCustomersPanel,
  AdminEnquiriesPanel,
  AdminSettingsPanel,
  useImageUploader,
} from './AdminSubPanels';
import { PrintableInvoice } from './CartAndCheckout';
import { PrabhaLogo, SafeMedia } from './MaterialArtwork';

type AdminTab =
  | 'overview'
  | 'products'
  | 'services'
  | 'orders'
  | 'enquiries'
  | 'customers'
  | 'cms'
  | 'settings';

export function AdminDashboard() {
  const { user, token, logout, navigate, apiFetch, showToast, refreshStorefront } = useStore();
  const { uploadFile, uploading } = useImageUploader();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [customers, setCustomers] = useState<(UserProfile & { orderCount: number; totalSpent: number })[]>([]);
  const [cmsData, setCmsData] = useState<{
    banners: HeroBanner[];
    projects: ProjectItem[];
    testimonials: Testimonial[];
    coupons: Coupon[];
    settings: WebsiteSettings;
  } | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryTransaction[]>([]);

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [prodForm, setProdForm] = useState({
    name: '',
    categoryId: 'cement',
    brand: '',
    sku: '',
    price: 0,
    originalPrice: '',
    unit: 'Bag',
    stock: 100,
    lowStockThreshold: 20,
    description: '',
    images: [] as string[],
    featured: true,
    bestSeller: false,
    active: true,
  });

  // Category Quick Form
  const [newCatName, setNewCatName] = useState('');

  // Service Form State
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [srvForm, setSrvForm] = useState({
    title: '',
    shortDescription: '',
    fullDescription: '',
    pricingType: 'starting' as ServicePricingType,
    price: '',
    unitLabel: 'per Sq.Ft',
    iconKey: 'contracting',
    imageUrl: '',
    featuresText: '',
    featured: true,
    active: true,
    sortOrder: 1,
  });

  // Order Management State
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderEdit, setOrderEdit] = useState({
    orderStatus: 'Pending' as OrderStatus,
    paymentStatus: 'pending' as PaymentStatus,
    internalNotes: '',
    statusNote: '',
  });

  const loadAllAdminData = useCallback(async () => {
    if (!token || !user || !['super_admin', 'admin', 'staff'].includes(user.role)) return;
    try {
      const [st, pr, ct, sr, or, en, cu, cm, inv] = await Promise.all([
        apiFetch<AdminDashboardStats>('/api/admin/stats'),
        apiFetch<{ products: Product[] }>('/api/admin/products'),
        apiFetch<{ categories: Category[] }>('/api/admin/categories'),
        apiFetch<{ services: ServiceItem[] }>('/api/admin/services'),
        apiFetch<{ orders: Order[] }>('/api/admin/orders'),
        apiFetch<{ enquiries: Enquiry[] }>('/api/admin/enquiries'),
        apiFetch<{ customers: (UserProfile & { orderCount: number; totalSpent: number })[] }>(
          '/api/admin/customers',
        ),
        apiFetch<{
          banners: HeroBanner[];
          projects: ProjectItem[];
          testimonials: Testimonial[];
          coupons: Coupon[];
          settings: WebsiteSettings;
        }>('/api/admin/cms'),
        apiFetch<{ transactions: InventoryTransaction[] }>('/api/admin/inventory-transactions'),
      ]);
      setStats(st);
      setProducts(pr.products);
      setCategories(ct.categories);
      setServices(sr.services);
      setOrders(or.orders);
      setEnquiries(en.enquiries);
      setCustomers(cu.customers);
      setCmsData(cm);
      setInventoryLogs(inv.transactions);

      if (['super_admin', 'admin'].includes(user.role)) {
        const aud = await apiFetch<{ logs: AuditLog[] }>('/api/admin/audit-logs');
        setAuditLogs(aud.logs);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin data', 'error');
    }
  }, [token, user, apiFetch, showToast]);

  useEffect(() => {
    if (!user || !['super_admin', 'admin', 'staff'].includes(user.role)) {
      navigate('/admin/login');
      return;
    }
    loadAllAdminData();
  }, [user, navigate, loadAllAdminData]);

  if (!user || !['super_admin', 'admin', 'staff'].includes(user.role)) {
    return null;
  }

  const openNewProduct = () => {
    setEditingProduct(null);
    setProdForm({
      name: '',
      categoryId: categories[0]?.id || 'cement',
      brand: '',
      sku: `PA-${Date.now().toString().slice(-5)}`,
      price: 0,
      originalPrice: '',
      unit: 'Bag',
      stock: 100,
      lowStockThreshold: 20,
      description: '',
      images: [],
      featured: true,
      bestSeller: false,
      active: true,
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdForm({
      name: p.name,
      categoryId: p.categoryId,
      brand: p.brand,
      sku: p.sku,
      price: p.price,
      originalPrice: p.originalPrice != null ? String(p.originalPrice) : '',
      unit: p.unit,
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold,
      description: p.description,
      images: p.images,
      featured: p.featured,
      bestSeller: p.bestSeller,
      active: p.active,
    });
    setProductModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        originalPrice: prodForm.originalPrice ? Number(prodForm.originalPrice) : null,
      };
      if (editingProduct) {
        await apiFetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated on storefront');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New product published');
      }
      setProductModalOpen(false);
      await loadAllAdminData();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product', 'error');
    }
  };

  const deleteProduct = async (p: Product) => {
    try {
      await apiFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      showToast(`Deleted ${p.name}`);
      await loadAllAdminData();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const openNewService = () => {
    setEditingService(null);
    setSrvForm({
      title: '',
      shortDescription: '',
      fullDescription: '',
      pricingType: 'starting',
      price: '',
      unitLabel: 'per Sq.Ft',
      iconKey: 'contracting',
      imageUrl: '',
      featuresText: '',
      featured: true,
      active: true,
      sortOrder: services.length + 1,
    });
    setServiceModalOpen(true);
  };

  const openEditService = (s: ServiceItem) => {
    setEditingService(s);
    setSrvForm({
      title: s.title,
      shortDescription: s.shortDescription,
      fullDescription: s.fullDescription,
      pricingType: s.pricingType,
      price: s.price != null ? String(s.price) : '',
      unitLabel: s.unitLabel,
      iconKey: s.iconKey,
      imageUrl: s.imageUrl,
      featuresText: s.features.join('\n'),
      featured: s.featured,
      active: s.active,
      sortOrder: s.sortOrder,
    });
    setServiceModalOpen(true);
  };

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...srvForm,
        price: srvForm.pricingType === 'custom' || !srvForm.price ? null : Number(srvForm.price),
        features: srvForm.featuresText
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
      };
      if (editingService) {
        await apiFetch(`/api/admin/services/${editingService.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Service updated');
      } else {
        await apiFetch('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Service added');
      }
      setServiceModalOpen(false);
      await loadAllAdminData();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save service', 'error');
    }
  };

  const openOrderModal = (o: Order) => {
    setSelectedOrder(o);
    setOrderEdit({
      orderStatus: o.orderStatus,
      paymentStatus: o.paymentStatus,
      internalNotes: o.internalNotes,
      statusNote: '',
    });
  };

  const saveOrderUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await apiFetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify(orderEdit),
      });
      showToast(`Order ${selectedOrder.orderNumber} updated`);
      setSelectedOrder(null);
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const exportOrdersCsv = () => {
    const headers = ['OrderNumber', 'Date', 'Customer', 'Phone', 'City', 'Total', 'Payment', 'Status'];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.createdAt,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      `"${o.city}"`,
      o.totalAmount,
      `${o.paymentMethod}:${o.paymentStatus}`,
      o.orderStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prabha-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'All' && o.orderStatus !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q)
      );
    }
    return true;
  });

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Stock', icon: Package },
    { id: 'services', label: 'Services', icon: Wrench },
    { id: 'orders', label: 'Orders & Invoices', icon: ShoppingBag },
    { id: 'enquiries', label: 'Service Enquiries', icon: MessageSquare },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'cms', label: 'Content & Gallery', icon: Layers },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const maxRev = Math.max(1, ...(stats?.monthlySales.map((m) => m.revenue) || [1]));

  return (
    <div className="min-h-screen bg-[#F3F6FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#073B78] text-white flex-col shrink-0">
        <div className="p-5 border-b border-white/15">
          <PrabhaLogo light />
          <div className="mt-2 text-[11px] text-[#13C9E8] font-medium uppercase tracking-wider">
            Admin Console
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                tab === item.id
                  ? 'bg-white text-[#073B78] font-bold shadow-xs'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/15 space-y-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Live Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/admin/login');
            }}
            className="w-full px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 lg:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-[#073B78]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-semibold text-[#1B2430]">
              Prabha Agencies Admin /{' '}
              <span className="text-[#073B78] capitalize">{tab}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-[#687386]">{user.name}</span>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-[#073B78] hover:border-[#073B78]"
            >
              Storefront
            </button>
          </div>
        </header>

        {mobileNavOpen && (
          <div className="lg:hidden bg-[#073B78] text-white p-3 grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                  tab === item.id ? 'bg-white text-[#073B78]' : 'bg-white/10 text-white'
                }`}
              >
                <item.icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <main className="p-4 lg:p-8 flex-1 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {[
                  { label: 'Total Revenue', val: `₹${stats.totalRevenue.toLocaleString('en-IN')}` },
                  { label: 'Total Orders', val: stats.totalOrders },
                  { label: 'Pending Orders', val: stats.pendingOrders },
                  { label: 'Completed Orders', val: stats.completedOrders },
                  { label: 'New Enquiries', val: stats.newEnquiries },
                  { label: 'Total Products', val: stats.totalProducts },
                  { label: 'Active Services', val: stats.totalServices },
                  { label: 'Customers', val: stats.totalCustomers },
                  { label: 'Low Stock Alerts', val: stats.lowStockProducts },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs font-medium text-[#687386]">{kpi.label}</div>
                    <div className="mt-1 font-display font-bold text-2xl text-[#073B78] tabular-nums">
                      {kpi.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Monthly Sales Chart */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-base text-[#073B78] flex items-center gap-2">
                      <BarChart3 className="w-4 h-4" />
                      <span>Monthly Revenue Trend</span>
                    </h3>
                  </div>
                  {stats.monthlySales.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#687386]">
                      Revenue chart populates automatically as orders are placed.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {stats.monthlySales.map((m) => (
                        <div key={m.month} className="space-y-1 text-xs">
                          <div className="flex justify-between font-medium">
                            <span className="font-mono">{m.month}</span>
                            <span className="tabular-nums font-bold text-[#073B78]">
                              ₹{m.revenue.toLocaleString('en-IN')} ({m.orders} orders)
                            </span>
                          </div>
                          <div className="h-3 rounded-full bg-[#F3F6FC] overflow-hidden">
                            <div
                              className="h-full bg-[#0B4A91] rounded-full"
                              style={{ width: `${Math.max(6, Math.round((m.revenue / maxRev) * 100))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Order Status & Low Stock */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h3 className="font-display font-bold text-base text-[#073B78] mb-3">
                      Order Status Breakdown
                    </h3>
                    {stats.orderStatusBreakdown.length === 0 ? (
                      <p className="text-xs text-[#687386]">No orders placed yet.</p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {stats.orderStatusBreakdown.map((s) => (
                          <div key={s.status} className="flex justify-between py-1.5 border-b border-slate-100">
                            <span className="font-medium">{s.status}</span>
                            <span className="font-bold tabular-nums text-[#073B78]">{s.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h3 className="font-display font-bold text-base text-[#073B78] mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Low Stock Products</span>
                    </h3>
                    {products.filter((p) => p.stock <= p.lowStockThreshold).length === 0 ? (
                      <p className="text-xs text-emerald-700 font-medium">
                        All products are above minimum stock thresholds.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {products
                          .filter((p) => p.stock <= p.lowStockThreshold)
                          .map((p) => (
                            <div key={p.id} className="flex justify-between items-center">
                              <span className="font-medium truncate">{p.name}</span>
                              <span className="font-bold text-red-600 tabular-nums">
                                {p.stock} {p.unit}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCTS & CATEGORIES */}
          {tab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl text-[#073B78]">
                  Product Catalog & Inventory ({products.length})
                </h2>
                <button
                  type="button"
                  onClick={openNewProduct}
                  className="px-4 py-2 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F3F6FC] text-xs uppercase text-[#687386] text-left">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4 text-right">Price (₹)</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4">Flags</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-9 rounded-md overflow-hidden bg-slate-100 shrink-0">
                              <SafeMedia src={p.images[0]} alt={p.name} fallbackKey={p.categoryId} />
                            </div>
                            <div>
                              <div className="font-semibold text-xs text-[#1B2430]">{p.name}</div>
                              <div className="text-[11px] text-[#687386]">
                                {p.brand} · {p.categoryId}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#687386]">{p.sku}</td>
                        <td className="py-3 px-4 text-right font-bold text-xs tabular-nums">
                          ₹{p.price.toLocaleString('en-IN')} / {p.unit}
                        </td>
                        <td className="py-3 px-4 text-right text-xs tabular-nums">
                          <span
                            className={
                              p.stock <= p.lowStockThreshold
                                ? 'text-red-600 font-bold'
                                : 'text-[#1B2430]'
                            }
                          >
                            {p.stock}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-[#687386]">
                          {p.active ? 'Active' : 'Hidden'}
                          {p.featured ? ' · Featured' : ''}
                          {p.bestSeller ? ' · Best Seller' : ''}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="p-1.5 rounded-md border border-slate-200 hover:border-[#073B78] text-[#073B78]"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(p)}
                            className="p-1.5 rounded-md border border-slate-200 hover:border-red-500 text-red-600"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Category Manager */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-[#073B78] flex items-center gap-2">
                  <Box className="w-4 h-4" />
                  <span>Product Categories ({categories.length})</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="px-3 py-1.5 rounded-lg bg-[#F3F6FC] border border-slate-200 text-xs font-medium flex items-center gap-2"
                    >
                      <span>{c.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          apiFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' }).then(() => {
                            loadAllAdminData();
                            refreshStorefront();
                          })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newCatName.trim()) return;
                    await apiFetch('/api/admin/categories', {
                      method: 'POST',
                      body: JSON.stringify({ name: newCatName.trim() }),
                    });
                    setNewCatName('');
                    loadAllAdminData();
                    refreshStorefront();
                    showToast('Category added');
                  }}
                  className="flex gap-2 max-w-md"
                >
                  <input
                    type="text"
                    placeholder="New Category Name"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 h-9 rounded-lg bg-[#0B4A91] text-white text-xs font-semibold"
                  >
                    Add Category
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: SERVICES */}
          {tab === 'services' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-xl text-[#073B78]">
                  Construction & Interior Services ({services.length})
                </h2>
                <button
                  type="button"
                  onClick={openNewService}
                  className="px-4 py-2 rounded-lg bg-[#073B78] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Service</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services.map((s) => (
                  <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4 flex gap-4">
                    <div className="w-24 h-20 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                      <SafeMedia src={s.imageUrl} alt={s.title} fallbackKey={s.iconKey} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-[#073B78]">{s.title}</div>
                      <div className="text-xs text-[#687386] line-clamp-2 mt-0.5">
                        {s.shortDescription}
                      </div>
                      <div className="mt-2 text-xs font-semibold text-[#0B4A91]">
                        {s.pricingType === 'custom' || s.price == null
                          ? 'Custom Quotation'
                          : `${s.pricingType === 'starting' ? 'From ' : ''}₹${s.price.toLocaleString('en-IN')} ${s.unitLabel}`}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditService(s)}
                        className="p-1.5 rounded-md border border-slate-200 text-[#073B78]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          apiFetch(`/api/admin/services/${s.id}`, { method: 'DELETE' }).then(() => {
                            loadAllAdminData();
                            refreshStorefront();
                          })
                        }
                        className="p-1.5 rounded-md border border-slate-200 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl text-[#073B78]">
                  Customer Orders ({filteredOrders.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    placeholder="Search order #, customer, phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {['All', 'Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map(
                      (st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ),
                    )}
                  </select>
                  <button
                    type="button"
                    onClick={exportOrdersCsv}
                    className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#073B78]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F3F6FC] text-xs uppercase text-[#687386] text-left">
                    <tr>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Order Status</th>
                      <th className="py-3 px-4 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-xs text-[#687386]">
                          No orders found.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((o) => (
                        <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-mono font-bold text-xs text-[#073B78]">
                              {o.orderNumber}
                            </div>
                            <div className="text-[11px] text-[#687386]">
                              {new Date(o.createdAt).toLocaleDateString('en-IN')}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-xs">{o.customerName}</div>
                            <div className="text-[11px] text-[#687386]">
                              {o.customerPhone} · {o.city}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-xs tabular-nums">
                            ₹{o.totalAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <span className="uppercase font-semibold">{o.paymentMethod}</span> ·{' '}
                            {o.paymentStatus}
                          </td>
                          <td className="py-3 px-4 text-xs font-bold text-[#0B4A91]">{o.orderStatus}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openOrderModal(o)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:border-[#073B78] inline-flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Manage & Invoice</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'enquiries' && (
            <AdminEnquiriesPanel enquiries={enquiries} onRefresh={loadAllAdminData} />
          )}

          {tab === 'customers' && (
            <AdminCustomersPanel customers={customers} onRefresh={loadAllAdminData} />
          )}

          {tab === 'cms' && cmsData && (
            <AdminCmsPanel
              banners={cmsData.banners}
              projects={cmsData.projects}
              testimonials={cmsData.testimonials}
              coupons={cmsData.coupons}
              settings={cmsData.settings}
              onRefresh={loadAllAdminData}
            />
          )}

          {tab === 'settings' && cmsData && (
            <AdminSettingsPanel
              settings={cmsData.settings}
              auditLogs={auditLogs}
              inventoryLogs={inventoryLogs}
              onRefresh={loadAllAdminData}
            />
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-lg text-[#073B78]">
                {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add New Product'}
              </h3>
              <button type="button" onClick={() => setProductModalOpen(false)}>
                <X className="w-5 h-5 text-[#687386]" />
              </button>
            </div>

            <form onSubmit={saveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              <input
                required
                placeholder="Product Name *"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <select
                value={prodForm.categoryId}
                onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                placeholder="Brand (e.g. UltraTech)"
                value={prodForm.brand}
                onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                required
                placeholder="SKU *"
                value={prodForm.sku}
                onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value.toUpperCase() })}
                className="h-10 px-3 rounded-lg border border-slate-300 font-mono"
              />
              <div>
                <label className="text-xs font-semibold text-[#687386]">Selling Price (₹) *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={prodForm.price}
                  onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })}
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#687386]">Original MRP (optional)</label>
                <input
                  type="number"
                  min={0}
                  value={prodForm.originalPrice}
                  onChange={(e) => setProdForm({ ...prodForm, originalPrice: e.target.value })}
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#687386]">Unit of Measurement</label>
                <select
                  value={prodForm.unit}
                  onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white"
                >
                  {['Bag', 'Kg', 'Ton', 'Cu.Ft', 'Piece', 'Box', 'Meter', 'Sq.Ft', '20L', 'Set'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#687386]">Stock Quantity</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={prodForm.stock}
                  onChange={(e) => setProdForm({ ...prodForm, stock: Number(e.target.value) })}
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 tabular-nums"
                />
              </div>

              <textarea
                rows={3}
                placeholder="Product Description"
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                className="sm:col-span-2 p-3 rounded-lg border border-slate-300"
              />

              {/* Multi-Image Upload */}
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#687386]">Product Images</span>
                  <label className="px-3 py-1.5 rounded-lg bg-[#F3F6FC] border border-dashed border-[#0B4A91] text-xs font-semibold text-[#073B78] cursor-pointer inline-flex items-center gap-1.5">
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadFile(f);
                        if (url) setProdForm((prev) => ({ ...prev, images: [...prev.images, url] }));
                      }}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {prodForm.images.map((img, i) => (
                    <div key={i} className="relative w-20 h-16 rounded-lg overflow-hidden border border-slate-200">
                      <img src={img} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setProdForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-5 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.active}
                    onChange={(e) => setProdForm({ ...prodForm, active: e.target.checked })}
                    className="accent-[#073B78]"
                  />
                  <span>Active (Visible on Storefront)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.featured}
                    onChange={(e) => setProdForm({ ...prodForm, featured: e.target.checked })}
                    className="accent-[#073B78]"
                  />
                  <span>Featured Product</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.bestSeller}
                    onChange={(e) => setProdForm({ ...prodForm, bestSeller: e.target.checked })}
                    className="accent-[#073B78]"
                  />
                  <span>Best Seller</span>
                </label>
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-lg bg-[#073B78] text-white text-xs font-semibold"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Service Add/Edit Modal */}
      {serviceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-lg text-[#073B78]">
                {editingService ? `Edit Service: ${editingService.title}` : 'Add Construction Service'}
              </h3>
              <button type="button" onClick={() => setServiceModalOpen(false)}>
                <X className="w-5 h-5 text-[#687386]" />
              </button>
            </div>

            <form onSubmit={saveService} className="space-y-3 text-sm">
              <input
                required
                placeholder="Service Title *"
                value={srvForm.title}
                onChange={(e) => setSrvForm({ ...srvForm, title: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300"
              />
              <textarea
                required
                rows={2}
                placeholder="Short Card Description *"
                value={srvForm.shortDescription}
                onChange={(e) => setSrvForm({ ...srvForm, shortDescription: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-300"
              />
              <textarea
                rows={3}
                placeholder="Full Service Scope & Details"
                value={srvForm.fullDescription}
                onChange={(e) => setSrvForm({ ...srvForm, fullDescription: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-300"
              />
              <div className="grid grid-cols-3 gap-2.5">
                <select
                  value={srvForm.pricingType}
                  onChange={(e) => setSrvForm({ ...srvForm, pricingType: e.target.value as ServicePricingType })}
                  className="h-10 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value="fixed">Fixed Price</option>
                  <option value="starting">Starting From</option>
                  <option value="custom">Request a Quote</option>
                </select>
                <input
                  type="number"
                  disabled={srvForm.pricingType === 'custom'}
                  placeholder="Price (₹)"
                  value={srvForm.price}
                  onChange={(e) => setSrvForm({ ...srvForm, price: e.target.value })}
                  className="h-10 px-2.5 rounded-lg border border-slate-300 text-xs disabled:bg-slate-100"
                />
                <input
                  placeholder="Unit (e.g. per Sq.Ft)"
                  value={srvForm.unitLabel}
                  onChange={(e) => setSrvForm({ ...srvForm, unitLabel: e.target.value })}
                  className="h-10 px-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex items-center gap-3">
                <label className="px-3 py-2 rounded-lg bg-[#F3F6FC] border border-dashed border-[#0B4A91] text-xs font-semibold text-[#073B78] cursor-pointer inline-flex items-center gap-1.5">
                  <FileUp className="w-3.5 h-3.5" />
                  <span>{srvForm.imageUrl ? 'Change Image' : 'Upload Service Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadFile(f);
                      if (url) setSrvForm((prev) => ({ ...prev, imageUrl: url }));
                    }}
                  />
                </label>
                {srvForm.imageUrl && (
                  <img src={srvForm.imageUrl} alt="Service" className="w-16 h-12 rounded-md object-cover border" />
                )}
              </div>

              <textarea
                rows={3}
                placeholder="Key Highlights (one per line)"
                value={srvForm.featuresText}
                onChange={(e) => setSrvForm({ ...srvForm, featuresText: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-300 text-xs"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setServiceModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#073B78] text-white text-xs font-semibold">
                  Save Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Status & Invoice Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-lg text-[#073B78]">
                Manage Order {selectedOrder.orderNumber}
              </h3>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5 text-[#687386]" />
              </button>
            </div>

            <form onSubmit={saveOrderUpdate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#F3F6FC] p-4 rounded-xl">
              <div>
                <label className="text-xs font-semibold text-[#687386]">Order Status</label>
                <select
                  value={orderEdit.orderStatus}
                  onChange={(e) => setOrderEdit({ ...orderEdit, orderStatus: e.target.value as OrderStatus })}
                  className="mt-1 w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#687386]">Payment Status</label>
                <select
                  value={orderEdit.paymentStatus}
                  onChange={(e) => setOrderEdit({ ...orderEdit, paymentStatus: e.target.value as PaymentStatus })}
                  className="mt-1 w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {['pending', 'paid', 'failed', 'refunded'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#687386]">Dispatch Note</label>
                <input
                  value={orderEdit.statusNote}
                  onChange={(e) => setOrderEdit({ ...orderEdit, statusNote: e.target.value })}
                  placeholder="e.g. Dispatched via lorry TN-30"
                  className="mt-1 w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-[#073B78] text-white text-xs font-semibold"
                >
                  Update Order
                </button>
              </div>
            </form>

            <PrintableInvoice order={selectedOrder} />
          </div>
        </div>
      )}
    </div>
  );
}
