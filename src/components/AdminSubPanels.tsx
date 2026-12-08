import React, { useState } from 'react';
import { FileUp, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type {
  AuditLog,
  Coupon,
  Enquiry,
  EnquiryStatus,
  HeroBanner,
  InventoryTransaction,
  ProjectItem,
  Testimonial,
  UserProfile,
  WebsiteSettings,
} from '../types/domain';
import { SafeMedia } from './MaterialArtwork';

export function useImageUploader() {
  const { apiFetch, showToast } = useStore();
  const [uploading, setUploading] = useState(false);

  const uploadFile = async (file: File): Promise<string | null> => {
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ url: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      showToast('Image uploaded');
      return res.url;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
      return null;
    } finally {
      setUploading(false);
    }
  };

  return { uploadFile, uploading };
}

export function AdminEnquiriesPanel({
  enquiries,
  onRefresh,
}: {
  enquiries: Enquiry[];
  onRefresh: () => void;
}) {
  const { apiFetch, showToast } = useStore();
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [filter, setFilter] = useState('All');
  const [edit, setEdit] = useState({
    status: 'New' as EnquiryStatus,
    assignedTo: '',
    estimatedQuote: '',
    internalNotes: '',
    communicationEntry: '',
  });

  const openEnquiry = (enq: Enquiry) => {
    setSelected(enq);
    setEdit({
      status: enq.status,
      assignedTo: enq.assignedTo,
      estimatedQuote: enq.estimatedQuote != null ? String(enq.estimatedQuote) : '',
      internalNotes: enq.internalNotes,
      communicationEntry: '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await apiFetch(`/api/admin/enquiries/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify(edit),
      });
      showToast(`Enquiry ${selected.enquiryNumber} updated`);
      setSelected(null);
      onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const list = filter === 'All' ? enquiries : enquiries.filter((e) => e.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-xl text-[#073B78]">
          Service Enquiries & Quotations ({list.length})
        </h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
        >
          {['All', 'New', 'Contacted', 'Quotation Sent', 'Approved', 'Rejected', 'Completed'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F3F6FC] text-xs uppercase text-[#687386] text-left">
                <tr>
                  <th className="py-3 px-4">Enquiry</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-[#687386]">
                      No enquiries matching this filter.
                    </td>
                  </tr>
                ) : (
                  list.map((enq) => (
                    <tr key={enq.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs font-bold text-[#073B78]">
                          {enq.enquiryNumber}
                        </div>
                        <div className="text-[11px] text-[#687386]">{enq.projectLocation}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-xs">{enq.customerName}</div>
                        <div className="text-[11px] text-[#687386]">{enq.phone}</div>
                      </td>
                      <td className="py-3 px-4 text-xs">{enq.serviceTitle}</td>
                      <td className="py-3 px-4 text-xs font-semibold text-[#0B4A91]">{enq.status}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEnquiry(enq)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:border-[#073B78]"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5">
          {selected ? (
            <form
              onSubmit={handleSave}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <div className="font-mono font-bold text-sm text-[#073B78]">
                    {selected.enquiryNumber}
                  </div>
                  <div className="text-xs text-[#687386]">
                    {selected.customerName} · {selected.email} · {selected.phone}
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F3F6FC] text-xs space-y-1">
                <div>
                  <strong>Service:</strong> {selected.serviceTitle}
                </div>
                <div>
                  <strong>Location:</strong> {selected.projectLocation}
                </div>
                <div>
                  <strong>Budget:</strong> {selected.estimatedBudget || 'Not specified'}
                </div>
                <div>
                  <strong>Brief:</strong> {selected.projectDescription}
                </div>
                {selected.attachments.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-2">
                    {selected.attachments.map((u) => (
                      <a
                        key={u}
                        href={u}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0B4A91] underline font-semibold"
                      >
                        View Attachment
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#687386]">Status</label>
                  <select
                    value={edit.status}
                    onChange={(e) => setEdit({ ...edit, status: e.target.value as EnquiryStatus })}
                    className="mt-1 w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {['New', 'Contacted', 'Quotation Sent', 'Approved', 'Rejected', 'Completed'].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#687386]">Estimated Quote (₹)</label>
                  <input
                    type="number"
                    value={edit.estimatedQuote}
                    onChange={(e) => setEdit({ ...edit, estimatedQuote: e.target.value })}
                    placeholder="Amount in INR"
                    className="mt-1 w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs tabular-nums"
                  />
                </div>
              </div>

              <input
                type="text"
                placeholder="Assigned Estimator / Engineer"
                value={edit.assignedTo}
                onChange={(e) => setEdit({ ...edit, assignedTo: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Internal notes..."
                value={edit.internalNotes}
                onChange={(e) => setEdit({ ...edit, internalNotes: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="text"
                placeholder="Log customer call/email note (optional)"
                value={edit.communicationEntry}
                onChange={(e) => setEdit({ ...edit, communicationEntry: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />

              <button
                type="submit"
                className="w-full h-9 rounded-lg bg-[#073B78] text-white text-xs font-semibold"
              >
                Save Enquiry Update
              </button>
            </form>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-[#687386]">
              Select an enquiry to view attachments, assign staff, or issue a quotation.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminCustomersPanel({
  customers,
  onRefresh,
}: {
  customers: (UserProfile & { orderCount: number; totalSpent: number })[];
  onRefresh: () => void;
}) {
  const { apiFetch, showToast } = useStore();
  const [search, setSearch] = useState('');

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search),
  );

  const toggleStatus = async (c: UserProfile) => {
    const next = c.status === 'active' ? 'disabled' : 'active';
    try {
      await apiFetch(`/api/admin/customers/${c.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      showToast(`Customer ${c.name} is now ${next}`);
      onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-xl text-[#073B78]">
          Registered Customers ({filtered.length})
        </h2>
        <input
          type="text"
          placeholder="Search name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white w-64"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F3F6FC] text-xs uppercase text-[#687386] text-left">
            <tr>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4 text-right">Orders</th>
              <th className="py-3 px-4 text-right">Total Spend</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-[#687386]">
                  No registered customers found.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="border-t border-slate-100">
                  <td className="py-3 px-4 font-semibold text-xs text-[#1B2430]">{c.name}</td>
                  <td className="py-3 px-4 text-xs text-[#687386]">
                    {c.phone || c.email || '—'}
                  </td>
                  <td className="py-3 px-4 text-right text-xs tabular-nums">{c.orderCount}</td>
                  <td className="py-3 px-4 text-right text-xs font-bold tabular-nums">
                    ₹{c.totalSpent.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    <span className={c.status === 'active' ? 'text-emerald-700' : 'text-red-600'}>
                      {c.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:border-[#073B78]"
                    >
                      {c.status === 'active' ? 'Disable' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCmsPanel({
  banners,
  projects,
  testimonials,
  coupons,
  settings,
  onRefresh,
}: {
  banners: HeroBanner[];
  projects: ProjectItem[];
  testimonials: Testimonial[];
  coupons: Coupon[];
  settings: WebsiteSettings;
  onRefresh: () => void;
}) {
  const { apiFetch, showToast, refreshStorefront } = useStore();
  const { uploadFile, uploading } = useImageUploader();

  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    ctaPrimaryText: 'Explore Products',
    ctaPrimaryTarget: '/products',
    ctaSecondaryText: 'Explore Our Services',
    ctaSecondaryTarget: '/services',
    imageUrl: '/src/assets/images/hero_prabha_villa_1796630754124.jpg',
  });

  const [newProject, setNewProject] = useState({
    title: '',
    category: 'Construction',
    location: '',
    completionDate: '',
    description: '',
    beforeLabel: 'Before',
    afterLabel: 'Completed',
    imageUrl: '',
  });

  const [newTestimonial, setNewTestimonial] = useState({
    customerName: '',
    role: '',
    location: '',
    rating: 5,
    quote: '',
    projectType: '',
  });

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percent',
    discountValue: 5,
    minOrderAmount: 5000,
    maxDiscount: 2000,
  });

  const [visibility, setVisibility] = useState(settings.sectionVisibility);

  const saveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/banners', { method: 'POST', body: JSON.stringify(newBanner) });
    showToast('Homepage banner added');
    setNewBanner({
      title: '',
      subtitle: '',
      ctaPrimaryText: 'Explore Products',
      ctaPrimaryTarget: '/products',
      ctaSecondaryText: 'Explore Our Services',
      ctaSecondaryTarget: '/services',
      imageUrl: '/src/assets/images/hero_prabha_villa_1796630754124.jpg',
    });
    onRefresh();
    refreshStorefront();
  };

  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/projects', {
      method: 'POST',
      body: JSON.stringify({
        ...newProject,
        images: newProject.imageUrl ? [newProject.imageUrl] : [],
      }),
    });
    showToast('Project added to portfolio');
    setNewProject({
      title: '',
      category: 'Construction',
      location: '',
      completionDate: '',
      description: '',
      beforeLabel: 'Before',
      afterLabel: 'Completed',
      imageUrl: '',
    });
    onRefresh();
    refreshStorefront();
  };

  const saveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/testimonials', {
      method: 'POST',
      body: JSON.stringify(newTestimonial),
    });
    showToast('Testimonial added');
    setNewTestimonial({ customerName: '', role: '', location: '', rating: 5, quote: '', projectType: '' });
    onRefresh();
    refreshStorefront();
  };

  const saveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/coupons', { method: 'POST', body: JSON.stringify(newCoupon) });
    showToast('Promo coupon created');
    setNewCoupon({ code: '', discountType: 'percent', discountValue: 5, minOrderAmount: 5000, maxDiscount: 2000 });
    onRefresh();
    refreshStorefront();
  };

  const saveVisibility = async () => {
    await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ sectionVisibility: visibility }),
    });
    showToast('Homepage section visibility updated');
    onRefresh();
    refreshStorefront();
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display font-bold text-xl text-[#073B78]">
        Website Content, Banners, Projects & Offers CMS
      </h2>

      {/* Section Visibility */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-[#073B78]">
            Homepage Section Visibility
          </h3>
          <button
            type="button"
            onClick={saveVisibility}
            className="px-4 py-1.5 rounded-lg bg-[#073B78] text-white text-xs font-semibold"
          >
            Save Visibility
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          {Object.entries(visibility).map(([key, val]) => (
            <label key={key} className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F3F6FC] cursor-pointer">
              <input
                type="checkbox"
                checked={val}
                onChange={(e) => setVisibility({ ...visibility, [key]: e.target.checked })}
                className="accent-[#073B78]"
              />
              <span className="capitalize font-medium">{key.replace(/([A-Z])/g, ' $1')}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Hero Banners */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h3 className="font-display font-bold text-base text-[#073B78]">Hero Banners</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((b) => (
            <div key={b.id} className="p-3 rounded-xl border border-slate-200 flex gap-3 items-center">
              <div className="w-24 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-100">
                <SafeMedia src={b.imageUrl} alt={b.title} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-xs text-[#073B78] truncate">{b.title}</div>
                <div className="text-[11px] text-[#687386] line-clamp-2">{b.subtitle}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  apiFetch(`/api/admin/banners/${b.id}`, { method: 'DELETE' }).then(() => {
                    onRefresh();
                    refreshStorefront();
                  })
                }
                className="text-red-500 hover:text-red-700 p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={saveBanner} className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Hero Headline *"
            value={newBanner.title}
            onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
          />
          <label className="h-9 px-3 rounded-lg border border-dashed border-[#0B4A91] bg-[#F3F6FC] text-xs font-semibold text-[#073B78] flex items-center justify-center gap-2 cursor-pointer">
            <FileUp className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Banner Image'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const url = await uploadFile(f);
                if (url) setNewBanner((prev) => ({ ...prev, imageUrl: url }));
              }}
            />
          </label>
          <input
            required
            placeholder="Supporting Subtitle *"
            value={newBanner.subtitle}
            onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
            className="sm:col-span-2 h-9 px-3 rounded-lg border border-slate-300 text-xs"
          />
          <button
            type="submit"
            className="sm:col-span-2 h-9 rounded-lg bg-[#0B4A91] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Hero Banner</span>
          </button>
        </form>
      </div>

      {/* Projects Portfolio */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h3 className="font-display font-bold text-base text-[#073B78]">Completed Projects Gallery</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {projects.map((p) => (
            <div key={p.id} className="p-3 rounded-xl border border-slate-200 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-xs text-[#1B2430] truncate">{p.title}</div>
                <div className="text-[11px] text-[#687386]">
                  {p.category} · {p.location}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  apiFetch(`/api/admin/projects/${p.id}`, { method: 'DELETE' }).then(() => {
                    onRefresh();
                    refreshStorefront();
                  })
                }
                className="text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={saveProject} className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Project Title *"
            value={newProject.title}
            onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
          />
          <select
            value={newProject.category}
            onChange={(e) => setNewProject({ ...newProject, category: e.target.value })}
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="Construction">Construction</option>
            <option value="Interior Design">Interior Design</option>
            <option value="Renovation">Renovation</option>
          </select>
          <input
            required
            placeholder="Location & Date *"
            value={newProject.location}
            onChange={(e) => setNewProject({ ...newProject, location: e.target.value })}
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Project Description *"
            value={newProject.description}
            onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
            className="sm:col-span-2 h-9 px-3 rounded-lg border border-slate-300 text-xs"
          />
          <label className="h-9 px-3 rounded-lg border border-dashed border-[#0B4A91] bg-[#F3F6FC] text-xs font-semibold text-[#073B78] flex items-center justify-center gap-2 cursor-pointer">
            <FileUp className="w-4 h-4" />
            <span>{newProject.imageUrl ? 'Photo Ready' : 'Upload Photo'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const url = await uploadFile(f);
                if (url) setNewProject((prev) => ({ ...prev, imageUrl: url }));
              }}
            />
          </label>
          <button type="submit" className="sm:col-span-3 h-9 rounded-lg bg-[#0B4A91] text-white text-xs font-semibold">
            Add Project to Gallery
          </button>
        </form>
      </div>

      {/* Testimonials & Coupons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-display font-bold text-base text-[#073B78]">Customer Testimonials</h3>
          {testimonials.map((t) => (
            <div key={t.id} className="p-2.5 rounded-lg bg-[#F3F6FC] flex justify-between gap-2 text-xs">
              <div>
                <strong>{t.customerName}</strong> ({t.location}) — “{t.quote.slice(0, 75)}...”
              </div>
              <button
                type="button"
                onClick={() =>
                  apiFetch(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' }).then(() => {
                    onRefresh();
                    refreshStorefront();
                  })
                }
                className="text-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <form onSubmit={saveTestimonial} className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <input
              required
              placeholder="Customer Name"
              value={newTestimonial.customerName}
              onChange={(e) => setNewTestimonial({ ...newTestimonial, customerName: e.target.value })}
              className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
            />
            <input
              required
              placeholder="Role & Location"
              value={newTestimonial.role}
              onChange={(e) => setNewTestimonial({ ...newTestimonial, role: e.target.value })}
              className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
            />
            <input
              required
              placeholder="Testimonial Quote"
              value={newTestimonial.quote}
              onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })}
              className="col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
            />
            <button type="submit" className="col-span-2 h-9 rounded-lg bg-[#073B78] text-white text-xs font-semibold">
              Add Testimonial
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-display font-bold text-base text-[#073B78]">Discount Coupons</h3>
          {coupons.map((c) => (
            <div key={c.id} className="p-2.5 rounded-lg bg-[#F3F6FC] flex justify-between items-center text-xs">
              <div>
                <strong className="font-mono text-[#073B78]">{c.code}</strong> ·{' '}
                {c.discountType === 'percent' ? `${c.discountValue}%` : `₹${c.discountValue}`} (Min ₹
                {c.minOrderAmount})
              </div>
              <button
                type="button"
                onClick={() =>
                  apiFetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' }).then(() => {
                    onRefresh();
                    refreshStorefront();
                  })
                }
                className="text-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <form onSubmit={saveCoupon} className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <input
              required
              placeholder="CODE (e.g. DIWALI10)"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-mono"
            />
            <select
              value={newCoupon.discountType}
              onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
              className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat (₹)</option>
            </select>
            <input
              type="number"
              placeholder="Discount Value"
              value={newCoupon.discountValue}
              onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
              className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs tabular-nums"
            />
            <input
              type="number"
              placeholder="Min Order (₹)"
              value={newCoupon.minOrderAmount}
              onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })}
              className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs tabular-nums"
            />
            <button type="submit" className="col-span-2 h-9 rounded-lg bg-[#073B78] text-white text-xs font-semibold">
              Create Coupon
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  settings,
  auditLogs,
  inventoryLogs,
  onRefresh,
}: {
  settings: WebsiteSettings;
  auditLogs: AuditLog[];
  inventoryLogs: InventoryTransaction[];
  onRefresh: () => void;
}) {
  const { apiFetch, showToast, refreshStorefront } = useStore();
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [passkeyForm, setPasskeyForm] = useState({ currentPasscode: '', newPasscode: '' });
  const [subTab, setSubTab] = useState<'general' | 'passkey' | 'audit' | 'inventory'>('general');

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(form) });
      showToast('Website settings saved and published!');
      onRefresh();
      refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings', 'error');
    }
  };

  const handleUpdatePasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/passcode', {
        method: 'PUT',
        body: JSON.stringify(passkeyForm),
      });
      showToast('Admin passkey updated');
      setPasskeyForm({ currentPasscode: '', newPasscode: '' });
      onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update passkey', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-xl text-[#073B78]">
          Settings & System Ledgers
        </h2>
        <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl text-xs font-semibold">
          {[
            { id: 'general', label: 'Website & Payment Settings' },
            { id: 'passkey', label: 'Admin Passkey' },
            { id: 'inventory', label: 'Inventory History' },
            { id: 'audit', label: 'Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg ${
                subTab === t.id ? 'bg-[#073B78] text-white' : 'text-[#687386]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'general' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#687386]">Company Name</label>
              <input
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">Top Announcement Bar Text</label>
              <input
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">Phone Number</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">WhatsApp Number (digits with 91)</label>
              <input
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">Contact Email</label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">GSTIN</label>
              <input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-[#687386]">Showroom & Yard Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">Free Delivery Threshold (₹)</label>
              <input
                type="number"
                value={form.freeDeliveryThreshold}
                onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">Standard Delivery Charge (₹)</label>
              <input
                type="number"
                value={form.standardDeliveryCharge}
                onChange={(e) => setForm({ ...form, standardDeliveryCharge: Number(e.target.value) })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#687386]">GST Tax Rate (%)</label>
              <input
                type="number"
                value={form.taxRatePercent}
                onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-5 text-xs font-semibold">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.razorpayEnabled}
                  onChange={(e) => setForm({ ...form, razorpayEnabled: e.target.checked })}
                  className="accent-[#073B78]"
                />
                <span>Razorpay Online</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.codEnabled}
                  onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
                  className="accent-[#073B78]"
                />
                <span>Cash on Delivery</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enquiryCheckoutEnabled}
                  onChange={(e) => setForm({ ...form, enquiryCheckoutEnabled: e.target.checked })}
                  className="accent-[#073B78]"
                />
                <span>Pay by Enquiry</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-red-600">
                <input
                  type="checkbox"
                  checked={form.maintenanceMode}
                  onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
                  className="accent-red-600"
                />
                <span>Maintenance Mode</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-sm font-semibold"
            >
              Save & Publish Settings
            </button>
          </div>
        </form>
      )}

      {subTab === 'passkey' && (
        <div className="max-w-md bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#073B78] text-white flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-[#073B78]">Admin Passkey</h3>
              <p className="text-xs text-[#687386]">
                Single-administrator numeric passkey for unlocking the dashboard.
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdatePasskey} className="space-y-3">
            <input
              required
              type="password"
              inputMode="numeric"
              pattern="\d{5,6}"
              maxLength={6}
              placeholder="Current Passkey *"
              value={passkeyForm.currentPasscode}
              onChange={(e) =>
                setPasskeyForm({
                  ...passkeyForm,
                  currentPasscode: e.target.value.replace(/\D/g, '').slice(0, 6),
                })
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
            />
            <input
              required
              type="password"
              inputMode="numeric"
              pattern="\d{5,6}"
              maxLength={6}
              placeholder="New 5–6 Digit Passkey *"
              value={passkeyForm.newPasscode}
              onChange={(e) =>
                setPasskeyForm({
                  ...passkeyForm,
                  newPasscode: e.target.value.replace(/\D/g, '').slice(0, 6),
                })
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-xs font-semibold"
            >
              Update Admin Passkey
            </button>
          </form>
        </div>
      )}

      {subTab === 'inventory' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F3F6FC] text-[#687386] uppercase text-left">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4 text-right">Change</th>
                <th className="py-3 px-4 text-right">New Stock</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Actor</th>
              </tr>
            </thead>
            <tbody>
              {inventoryLogs.map((tx) => (
                <tr key={tx.id} className="border-t border-slate-100">
                  <td className="py-2.5 px-4 text-[#687386]">
                    {new Date(tx.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-4 font-semibold">{tx.productName}</td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono font-bold tabular-nums ${
                      tx.changeQty >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {tx.changeQty >= 0 ? `+${tx.changeQty}` : tx.changeQty}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums">{tx.newStock}</td>
                  <td className="py-2.5 px-4">{tx.reason}</td>
                  <td className="py-2.5 px-4 text-[#687386]">{tx.actorEmail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'audit' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F3F6FC] text-[#687386] uppercase text-left">
              <tr>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id} className="border-t border-slate-100">
                  <td className="py-2.5 px-4 text-[#687386]">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-4 font-medium">
                    {log.actorEmail} ({log.actorRole})
                  </td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#073B78]">{log.action}</td>
                  <td className="py-2.5 px-4 text-[#1B2430]">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
