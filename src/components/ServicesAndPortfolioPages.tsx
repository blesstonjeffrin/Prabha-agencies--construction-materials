import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileUp,
  HardHat,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  PaintBucket,
  Phone,
  Wrench,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { ServiceItem } from '../types/domain';
import { SafeMedia } from './MaterialArtwork';

function formatServicePricing(srv: ServiceItem): string {
  if (srv.pricingType === 'custom' || srv.price == null) return 'Request a Quote';
  if (srv.pricingType === 'starting') {
    return `Starting from ₹${srv.price.toLocaleString('en-IN')}${srv.unitLabel ? ` ${srv.unitLabel}` : ''}`;
  }
  return `₹${srv.price.toLocaleString('en-IN')}${srv.unitLabel ? ` ${srv.unitLabel}` : ''}`;
}

function ServiceGlyph({ iconKey }: { iconKey: string }) {
  switch (iconKey) {
    case 'supply':
      return <HardHat className="w-5 h-5" />;
    case 'contracting':
      return <Building2 className="w-5 h-5" />;
    case 'interiors':
      return <Home className="w-5 h-5" />;
    case 'renovation':
      return <PaintBucket className="w-5 h-5" />;
    default:
      return <Wrench className="w-5 h-5" />;
  }
}

export function ServiceEnquiryForm({ defaultService }: { defaultService?: ServiceItem | null }) {
  const { storefront, user, apiFetch, showToast } = useStore();
  const services = storefront?.services ?? [];
  const [form, setForm] = useState({
    customerName: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    serviceId: defaultService?.id || services[0]?.id || '',
    serviceTitle: defaultService?.title || services[0]?.title || 'Construction Materials Supply',
    projectLocation: '',
    estimatedBudget: '',
    preferredDate: '',
    projectDescription: '',
  });
  const [attachments, setAttachments] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedNo, setSubmittedNo] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
      setAttachments((prev) => [...prev, res.url]);
      showToast('Reference file uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'File upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ enquiry: { enquiryNumber: string } }>('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({ ...form, attachments }),
      });
      setSubmittedNo(res.enquiry.enquiryNumber);
      showToast(`Enquiry ${res.enquiry.enquiryNumber} confirmed!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit enquiry', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedNo) {
    return (
      <div className="bg-[#F3F6FC] border border-slate-200 rounded-xl p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
        <h3 className="font-display font-bold text-xl text-[#073B78]">
          Service Booking Confirmed ({submittedNo})
        </h3>
        <p className="mt-2 text-sm text-[#687386]">
          Our engineering coordinator will reach out within 24 hours to schedule your site discussion.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmittedNo(null);
            setAttachments([]);
          }}
          className="mt-5 px-5 py-2 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
        >
          Book Another Service
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <input
        required
        type="text"
        placeholder="Full Name *"
        value={form.customerName}
        onChange={(e) => setForm({ ...form, customerName: e.target.value })}
        className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
      />
      <input
        required
        type="tel"
        placeholder="Phone Number *"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
      />
      <input
        required
        type="email"
        placeholder="Email Address *"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
      />
      <select
        value={form.serviceTitle}
        onChange={(e) => {
          const srv = services.find((s) => s.title === e.target.value);
          setForm({ ...form, serviceTitle: e.target.value, serviceId: srv?.id || '' });
        }}
        className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
      >
        {services.map((s) => (
          <option key={s.id} value={s.title}>
            {s.title}
          </option>
        ))}
        <option value="Bulk Material BOQ">Bulk Material BOQ</option>
      </select>
      <input
        required
        type="text"
        placeholder="Project Location / Site Address *"
        value={form.projectLocation}
        onChange={(e) => setForm({ ...form, projectLocation: e.target.value })}
        className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
      />
      <input
        type="text"
        placeholder="Estimated Budget (e.g. ₹25 Lakhs)"
        value={form.estimatedBudget}
        onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
        className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
      />
      <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#687386] mb-1">
            Preferred Site Visit Date
          </label>
          <input
            type="date"
            value={form.preferredDate}
            onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
            className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#687386] mb-1">
            Upload Reference Plan / Site Photo (JPG/PNG/PDF)
          </label>
          <label className="w-full h-10 px-3.5 rounded-lg border border-dashed border-[#0B4A91] bg-[#F3F6FC] text-xs font-semibold text-[#073B78] flex items-center justify-center gap-2 cursor-pointer hover:bg-blue-50">
            <FileUp className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : `Attach File (${attachments.length} added)`}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {attachments.length > 0 && (
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          {attachments.map((url) => (
            <span
              key={url}
              className="text-xs px-2.5 py-1 rounded-md bg-slate-100 text-[#1B2430] border border-slate-200"
            >
              {url.split('/').pop()}
            </span>
          ))}
        </div>
      )}

      <textarea
        required
        rows={4}
        placeholder="Describe your project scope, plot dimensions, or material requirements *"
        value={form.projectDescription}
        onChange={(e) => setForm({ ...form, projectDescription: e.target.value })}
        className="sm:col-span-2 p-3.5 rounded-lg border border-slate-300 text-sm bg-white"
      />
      <div className="sm:col-span-2 flex justify-end">
        <button
          type="submit"
          disabled={submitting || uploading}
          className="h-11 px-7 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
        >
          {submitting ? 'Submitting...' : 'Submit Service Enquiry'}
        </button>
      </div>
    </form>
  );
}

export function ServicesPage() {
  const { storefront, navigate } = useStore();
  const services = storefront?.services ?? [];

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-10 space-y-10">
      <div className="bg-gradient-to-r from-[#073B78] to-[#0B4A91] text-white rounded-2xl p-8 lg:p-10">
        <h1 className="font-display font-bold text-3xl lg:text-4xl">
          Professional Construction & Interior Services
        </h1>
        <p className="mt-2 text-white/85 max-w-2xl text-sm sm:text-base">
          From direct bulk building supply to turnkey construction, interior design, and structural
          remodeling—delivered by certified engineers and skilled craftspeople.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col sm:flex-row"
          >
            <div className="sm:w-56 h-52 sm:h-auto shrink-0 bg-[#F3F6FC]">
              <SafeMedia
                src={srv.imageUrl}
                alt={srv.title}
                fallbackKey={srv.iconKey}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#073B78] text-white flex items-center justify-center shrink-0">
                    <ServiceGlyph iconKey={srv.iconKey} />
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#073B78]">{srv.title}</h2>
                </div>
                <p className="mt-3 text-sm text-[#687386] leading-relaxed">{srv.shortDescription}</p>
                <div className="mt-3 text-sm font-bold text-[#0B4A91] tabular-nums">
                  {formatServicePricing(srv)}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate(`/services/${encodeURIComponent(srv.slug)}`)}
                  className="px-4 py-2 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Book a Service</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/services/${encodeURIComponent(srv.slug)}#book`)}
                  className="px-4 py-2 rounded-lg border border-slate-300 hover:border-[#073B78] text-[#1B2430] text-xs font-semibold"
                >
                  Request a Quote
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-8">
        <h2 className="font-display font-bold text-2xl text-[#073B78] mb-5">
          Book a Site Inspection or Request Quotation
        </h2>
        <ServiceEnquiryForm />
      </div>
    </div>
  );
}

export function ServiceDetailPage({ slugOrId }: { slugOrId: string }) {
  const { storefront, navigate } = useStore();
  const service = storefront?.services.find((s) => s.slug === slugOrId || s.id === slugOrId);

  if (!service) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-16 text-center">
        <h1 className="font-display font-bold text-2xl text-[#073B78]">Service Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="mt-4 px-5 py-2 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
        >
          View All Services
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-8 space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 min-h-[280px] bg-[#F3F6FC]">
          <SafeMedia
            src={service.imageUrl}
            alt={service.title}
            fallbackKey={service.iconKey}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 lg:p-10 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#0B4A91]">
              Prabha Agencies Service Division
            </div>
            <h1 className="mt-1.5 font-display font-bold text-2xl lg:text-3xl text-[#073B78]">
              {service.title}
            </h1>
            <div className="mt-3 inline-block px-3.5 py-1.5 rounded-lg bg-[#F3F6FC] text-sm font-bold text-[#073B78] tabular-nums">
              {formatServicePricing(service)}
            </div>
            <p className="mt-4 text-sm sm:text-base text-[#1B2430] leading-relaxed">
              {service.fullDescription}
            </p>
            {service.features.length > 0 && (
              <ul className="mt-5 space-y-2.5">
                {service.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-[#1B2430]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div id="book" className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-8">
        <h2 className="font-display font-bold text-xl text-[#073B78] mb-5">
          Request Quotation for {service.title}
        </h2>
        <ServiceEnquiryForm defaultService={service} />
      </div>
    </div>
  );
}

export function ProjectsPage() {
  const { storefront } = useStore();
  const [filter, setFilter] = useState('All');
  const projects = storefront?.projects ?? [];
  const filtered = filter === 'All' ? projects : projects.filter((p) => p.category === filter);

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#073B78]">
            Completed Projects & Portfolio
          </h1>
          <p className="text-sm text-[#687386]">
            Explore residential construction, interiors, and structural remodeling delivered across Tamil Nadu.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          {['All', 'Construction', 'Interior Design', 'Renovation'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === c ? 'bg-[#073B78] text-white' : 'text-[#687386] hover:text-[#1B2430]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((proj) => (
          <div
            key={proj.id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/10] bg-[#F3F6FC]">
              <SafeMedia
                src={proj.images[0]}
                alt={proj.title}
                fallbackKey="equipment"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs font-medium text-[#687386]">
                  <span className="text-[#0B4A91] font-semibold">{proj.category}</span> · {proj.location} ·{' '}
                  {proj.completionDate}
                </div>
                <h2 className="mt-1.5 font-display font-bold text-lg text-[#1B2430]">{proj.title}</h2>
                <p className="mt-2 text-sm text-[#687386] leading-relaxed">{proj.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-[#073B78]">
                Transformation: {proj.beforeLabel} → {proj.afterLabel}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  const { storefront, navigate } = useStore();
  const settings = storefront?.settings;

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-10 space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0B4A91]">
            About Prabha Agencies
          </div>
          <h1 className="mt-2 font-display font-bold text-3xl text-[#073B78]">
            {settings?.aboutHeadline}
          </h1>
          <p className="mt-4 text-base text-[#1B2430] leading-relaxed">{settings?.aboutBody}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="px-5 py-2.5 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
            >
              Explore Materials
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#073B78] text-sm font-semibold"
            >
              Visit Our Yard
            </button>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-xl overflow-hidden aspect-[4/3] bg-[#F3F6FC]">
          <SafeMedia
            src="/src/assets/images/hero_prabha_villa_1796630754124.jpg"
            alt="Prabha Agencies Showcase"
            fallbackKey="equipment"
          />
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { storefront } = useStore();
  const settings = storefront?.settings;

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#073B78] text-white rounded-2xl p-8 flex flex-col justify-between">
          <div>
            <h1 className="font-display font-bold text-3xl">Contact Prabha Agencies</h1>
            <p className="mt-2 text-sm text-white/80">
              Speak with our material supply desk or book an engineering consultation.
            </p>
            <div className="mt-8 space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#13C9E8] shrink-0" />
                <div>
                  <div className="font-semibold">Head Office & Dispatch Yard</div>
                  <div className="text-white/80">{settings?.address}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#13C9E8] shrink-0" />
                <div>
                  <div className="font-semibold">Sales & Order Desk</div>
                  <div className="text-white/80">{settings?.phone}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#13C9E8] shrink-0" />
                <div>
                  <div className="font-semibold">Email</div>
                  <div className="text-white/80">{settings?.email}</div>
                </div>
              </div>
            </div>
          </div>

          <a
            href={`https://wa.me/${settings?.whatsapp || '919842245678'}`}
            target="_blank"
            rel="noreferrer"
            className="mt-8 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1fb958] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Message on WhatsApp</span>
          </a>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 lg:p-8">
          <h2 className="font-display font-bold text-2xl text-[#073B78] mb-5">
            Send Enquiry / Upload Reference Plan
          </h2>
          <ServiceEnquiryForm />
        </div>
      </div>
    </div>
  );
}
