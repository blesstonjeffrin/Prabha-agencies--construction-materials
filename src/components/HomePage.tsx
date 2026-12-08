import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  HardHat,
  Headset,
  Home,
  MessageCircle,
  PaintBucket,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Wrench,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CategoryIconVisual, SafeMedia } from './MaterialArtwork';
import { ProductCard } from './ProductCard';

function ServiceIconBadge({ iconKey }: { iconKey: string }) {
  const icon = (() => {
    switch (iconKey) {
      case 'supply':
        return <HardHat className="w-4 h-4" />;
      case 'contracting':
        return <Building2 className="w-4 h-4" />;
      case 'interiors':
        return <Home className="w-4 h-4" />;
      case 'renovation':
        return <PaintBucket className="w-4 h-4" />;
      default:
        return <Wrench className="w-4 h-4" />;
    }
  })();

  return (
    <div className="w-9 h-9 rounded-full bg-[#073B78] text-white flex items-center justify-center shrink-0 shadow-xs">
      {icon}
    </div>
  );
}

export function HomePage() {
  const { storefront, loadingStorefront, navigate, apiFetch, showToast, user } = useStore();
  const [bannerIndex, setBannerIndex] = useState(0);
  const [catalogTab, setCatalogTab] = useState<'bestsellers' | 'latest'>('bestsellers');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [enquiryForm, setEnquiryForm] = useState({
    customerName: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    serviceId: '',
    serviceTitle: 'Construction Materials Supply',
    projectLocation: '',
    estimatedBudget: '',
    preferredDate: '',
    projectDescription: '',
  });
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [submittedEnquiryNo, setSubmittedEnquiryNo] = useState<string | null>(null);

  const banners = storefront?.banners ?? [];
  const activeBanner = banners[bannerIndex % Math.max(1, banners.length)];
  const categories = storefront?.categories ?? [];
  const products = storefront?.products ?? [];
  const services = storefront?.services ?? [];
  const projects = storefront?.projects ?? [];
  const testimonials = storefront?.testimonials ?? [];
  const coupons = storefront?.coupons ?? [];
  const settings = storefront?.settings;

  const featuredProducts = useMemo(() => {
    const list = products.filter((p) => p.featured);
    return (list.length >= 5 ? list : products).slice(0, 5);
  }, [products]);

  const tabProducts = useMemo(() => {
    if (catalogTab === 'bestsellers') {
      const best = products.filter((p) => p.bestSeller);
      return (best.length ? best : products).slice(0, 5);
    }
    return [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  }, [catalogTab, products]);

  const filteredProjects = useMemo(() => {
    if (projectFilter === 'All') return projects;
    return projects.filter((p) => p.category === projectFilter);
  }, [projectFilter, projects]);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingEnquiry(true);
    try {
      const res = await apiFetch<{ enquiry: { enquiryNumber: string } }>('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify(enquiryForm),
      });
      setSubmittedEnquiryNo(res.enquiry.enquiryNumber);
      showToast(`Enquiry ${res.enquiry.enquiryNumber} submitted! Our team will contact you shortly.`);
      setEnquiryForm((prev) => ({ ...prev, projectLocation: '', estimatedBudget: '', preferredDate: '', projectDescription: '' }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit enquiry', 'error');
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  if (loadingStorefront) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-8 space-y-6">
        <div className="h-[380px] rounded-2xl bg-slate-200 animate-pulse" />
        <div className="h-28 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-72 rounded-xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12">
      {/* 1. HERO BANNER (Matches Screenshot Composition) */}
      <section className="relative w-full bg-[#DCEBF9] overflow-hidden">
        <div className="relative max-w-[1440px] mx-auto min-h-[380px] lg:min-h-[430px] flex items-center">
          {/* Background Architectural Image */}
          <img
            src={activeBanner?.imageUrl || '/src/assets/images/hero_prabha_villa_1796630754124.jpg'}
            alt={activeBanner?.title || 'Prabha Agencies Construction Materials & Villa'}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          {/* Measured Soft Sky Gradient Overlay on Left for Crisp Dark-Navy Readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#EBF4FD]/95 via-[#EBF4FD]/80 via-45% to-transparent" />

          {/* Left Carousel Arrow */}
          {banners.length > 1 && (
            <button
              type="button"
              aria-label="Previous banner"
              onClick={() => setBannerIndex((i) => (i - 1 + banners.length) % banners.length)}
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#073B78]/85 hover:bg-[#073B78] text-white items-center justify-center shadow-md transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {/* Hero Copy & CTAs */}
          <div className="relative z-10 max-w-[1400px] w-full mx-auto px-6 lg:px-14 py-10 lg:py-14">
            <div className="max-w-xl">
              <h1 className="font-display font-extrabold text-[28px] sm:text-[36px] lg:text-[42px] leading-[1.12] tracking-tight text-[#073B78] uppercase text-balance">
                {activeBanner?.title || 'BUILD YOUR DREAM WITH QUALITY YOU CAN TRUST'}
              </h1>
              <p className="mt-3 text-[15px] sm:text-[16px] text-[#1B2430] font-medium leading-relaxed max-w-lg">
                {activeBanner?.subtitle ||
                  'Your trusted destination for premium construction materials, professional construction solutions, and beautiful interior spaces.'}
              </p>

              {/* Three CTA Buttons matching Screenshot */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(activeBanner?.ctaPrimaryTarget || '/products')}
                  className="h-10 px-5 rounded-full bg-[#073B78] hover:bg-[#0B4A91] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap"
                >
                  <span>{activeBanner?.ctaPrimaryText || 'Explore Products'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(activeBanner?.ctaSecondaryTarget || '/services')}
                  className="h-10 px-5 rounded-full bg-white/95 hover:bg-white border border-[#073B78]/40 text-[#073B78] text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors whitespace-nowrap"
                >
                  <span>{activeBanner?.ctaSecondaryText || 'Explore Our Services'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={`https://wa.me/${settings?.whatsapp || '919842245678'}?text=${encodeURIComponent('Hello Prabha Agencies, I would like to enquire about construction materials and services.')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-10 px-4 rounded-full bg-white/95 hover:bg-white border border-slate-300 text-[#1B2430] text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors whitespace-nowrap"
                >
                  <span className="w-5 h-5 rounded-full bg-[#25D366] text-white flex items-center justify-center">
                    <MessageCircle className="w-3.5 h-3.5" />
                  </span>
                  <span>Contact Us</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Carousel Arrow */}
          {banners.length > 1 && (
            <button
              type="button"
              aria-label="Next banner"
              onClick={() => setBannerIndex((i) => (i + 1) % banners.length)}
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#073B78]/85 hover:bg-[#073B78] text-white items-center justify-center shadow-md transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {/* Carousel Dots */}
          {banners.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {banners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setBannerIndex(idx)}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === bannerIndex % banners.length
                      ? 'w-5 bg-[#13C9E8]'
                      : 'w-2.5 bg-white/80 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. SHOP BY CATEGORIES STRIP (Overlapping White Bar) */}
      {(settings?.sectionVisibility?.categories ?? true) && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 -mt-5 relative z-20">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/70 px-4 lg:px-6 py-4 flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex items-center gap-3 shrink-0 lg:pr-4 lg:border-r border-slate-200">
              <div className="w-1 h-9 rounded-full bg-[#073B78]" />
              <div className="font-display font-bold text-[17px] leading-tight text-[#073B78]">
                <div>Shop by</div>
                <div>Categories</div>
              </div>
            </div>

            <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar py-1 flex-1">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/products?category=${encodeURIComponent(cat.id)}`)}
                  className="group flex flex-col items-center text-center min-w-[82px] flex-1 px-1.5 py-1 rounded-xl hover:bg-[#F3F6FC] transition-colors"
                >
                  <div className="w-14 h-14 rounded-full bg-[#F3F6FC] border border-slate-200/80 overflow-hidden flex items-center justify-center group-hover:border-[#13C9E8] transition-colors">
                    {cat.imageUrl ? (
                      <SafeMedia
                        src={cat.imageUrl}
                        alt={cat.name}
                        fallbackKey={cat.iconKey}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CategoryIconVisual
                        iconKey={cat.iconKey}
                        className="w-6 h-6 text-[#0B4A91]"
                      />
                    )}
                  </div>
                  <span className="mt-1.5 text-[11px] font-semibold text-[#1B2430] group-hover:text-[#073B78] leading-tight line-clamp-2">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. FEATURED PRODUCTS (5-Column Grid matching Screenshot) */}
      {(settings?.sectionVisibility?.featuredProducts ?? true) && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display font-bold text-[22px] text-[#073B78]">
              Featured Products
            </h2>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="px-4 py-1.5 rounded-full bg-[#073B78] hover:bg-[#0B4A91] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>View All Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 4. OUR SERVICES (4 Horizontal Split Cards matching Screenshot) */}
      {(settings?.sectionVisibility?.services ?? true) && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-9">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display font-bold text-[22px] text-[#073B78]">Our Services</h2>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="px-4 py-1.5 rounded-full bg-[#073B78] hover:bg-[#0B4A91] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>View All Services</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {services.slice(0, 4).map((srv) => (
              <div
                key={srv.id}
                onClick={() => navigate(`/services/${encodeURIComponent(srv.slug)}`)}
                className="group bg-white rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all p-2.5 flex items-stretch gap-3 cursor-pointer"
              >
                <div className="w-[108px] sm:w-[116px] shrink-0 rounded-lg overflow-hidden bg-[#F3F6FC]">
                  <SafeMedia
                    src={srv.imageUrl}
                    alt={srv.title}
                    fallbackKey={srv.iconKey}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between py-0.5 min-w-0">
                  <div>
                    <div className="flex items-start gap-2">
                      <ServiceIconBadge iconKey={srv.iconKey} />
                      <h3 className="font-display font-bold text-[13px] leading-snug text-[#073B78] group-hover:text-[#0B4A91]">
                        {srv.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-[11.5px] text-[#687386] leading-relaxed line-clamp-2">
                      {srv.shortDescription}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#073B78] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Learn More</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                    <span className="text-[11px] font-semibold text-[#0B4A91] tabular-nums">
                      {srv.pricingType === 'custom' || srv.price == null
                        ? 'Quote'
                        : srv.pricingType === 'starting'
                          ? `From ₹${srv.price.toLocaleString('en-IN')}`
                          : `₹${srv.price.toLocaleString('en-IN')}`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. BOTTOM TRUST & GET A QUOTE BAR (Matches Screenshot) */}
      <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-7">
        <div className="bg-gradient-to-r from-[#073B78] via-[#094285] to-[#073B78] text-white rounded-2xl px-5 lg:px-8 py-4 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 w-full lg:w-auto flex-1">
            {[
              {
                icon: ShieldCheck,
                title: 'Trusted & Reliable',
                sub: 'Quality you can trust',
              },
              {
                icon: Truck,
                title: 'Fast & On-Time Delivery',
                sub: 'Across Tamil Nadu',
              },
              {
                icon: Headset,
                title: 'Expert Support',
                sub: 'Always here to help',
              },
              {
                icon: Award,
                title: 'Best Prices',
                sub: 'Unbeatable value',
              },
            ].map((item, idx) => (
              <div
                key={item.title}
                className={`flex items-center gap-3 ${
                  idx > 0 ? 'lg:border-l lg:border-white/15 lg:pl-5' : ''
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0">
                  <item.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-tight truncate">{item.title}</div>
                  <div className="text-xs text-white/75 truncate">{item.sub}</div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('enquiry-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
              else navigate('/contact');
            }}
            className="w-full lg:w-auto px-6 py-2.5 rounded-full bg-[#13C9E8] hover:bg-[#0fb8d6] text-[#073B78] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <span>Get a Quote</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 6. BEST SELLING & LATEST PRODUCTS */}
      {((settings?.sectionVisibility?.bestSellers ?? true) ||
        (settings?.sectionVisibility?.latestProducts ?? true)) && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-12">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display font-bold text-[22px] text-[#073B78]">
                Top Building Materials
              </h2>
              <p className="text-sm text-[#687386]">
                Mill-certified stock ready for immediate dispatch to your construction site.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setCatalogTab('bestsellers')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  catalogTab === 'bestsellers'
                    ? 'bg-[#073B78] text-white'
                    : 'text-[#687386] hover:text-[#1B2430]'
                }`}
              >
                Best Sellers
              </button>
              <button
                type="button"
                onClick={() => setCatalogTab('latest')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  catalogTab === 'latest'
                    ? 'bg-[#073B78] text-white'
                    : 'text-[#687386] hover:text-[#1B2430]'
                }`}
              >
                Latest Arrivals
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {tabProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 7. SPECIAL OFFERS & PROMO COUPONS */}
      {(settings?.sectionVisibility?.offers ?? true) && coupons.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-12">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0B4A91]">
                Trade & Contractor Offers
              </div>
              <h2 className="mt-1 font-display font-bold text-2xl text-[#073B78]">
                Save More on Bulk Construction Orders
              </h2>
              <p className="mt-1.5 text-sm text-[#687386]">
                Apply verified promo codes during checkout for instant GST-compliant material discounts.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="px-4 py-3 rounded-xl bg-[#F3F6FC] border border-dashed border-[#0B4A91]/40 flex items-center gap-4"
                >
                  <div>
                    <div className="font-mono font-bold text-sm text-[#073B78]">{c.code}</div>
                    <div className="text-xs text-[#687386] tabular-nums">
                      {c.discountType === 'percent'
                        ? `${c.discountValue}% Off (Min ₹${c.minOrderAmount.toLocaleString('en-IN')})`
                        : `₹${c.discountValue.toLocaleString('en-IN')} Flat Off (Min ₹${c.minOrderAmount.toLocaleString('en-IN')})`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(c.code);
                      showToast(`Coupon ${c.code} copied to clipboard`);
                    }}
                    className="p-2 rounded-lg bg-white hover:bg-[#073B78] hover:text-white text-[#073B78] border border-slate-200 transition-colors"
                    aria-label={`Copy coupon ${c.code}`}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. WHY CHOOSE PRABHA AGENCIES */}
      {(settings?.sectionVisibility?.whyChooseUs ?? true) && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-12">
          <div className="mb-5">
            <h2 className="font-display font-bold text-[22px] text-[#073B78]">
              Why Choose Prabha Agencies?
            </h2>
            <p className="text-sm text-[#687386]">
              {settings?.aboutHeadline || 'Over Two Decades of Building Trust Across Tamil Nadu'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: '100% Certified Brands',
                desc: 'Direct authorized dealership for UltraTech, TATA Tiscon, Kajaria, Asian Paints, and Astral.',
                icon: CheckCircle2,
              },
              {
                title: 'Digital Weighbridge & GST',
                desc: 'Every bulk sand, steel, and cement consignment ships with certified weight slips and GST tax invoices.',
                icon: ShieldCheck,
              },
              {
                title: 'Fleet & Crane Unloading',
                desc: 'Dedicated tippers, flatbeds, and site scheduling across Salem, Coimbatore, Erode, and Chennai.',
                icon: Truck,
              },
              {
                title: 'Turnkey Engineering Team',
                desc: 'In-house structural engineers and interior designers to take your plot from foundation to handover.',
                icon: Sparkles,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F3F6FC] text-[#073B78] flex items-center justify-center">
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base text-[#1B2430]">{item.title}</h3>
                <p className="text-sm text-[#687386] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9. FEATURED PROJECTS & COMPLETED WORK GALLERY */}
      {(settings?.sectionVisibility?.projects ?? true) && projects.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-12">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display font-bold text-[22px] text-[#073B78]">
                Featured Projects & Completed Work
              </h2>
              <p className="text-sm text-[#687386]">
                Residential villas, commercial interiors, and structural renovations executed by our teams.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
              {['All', 'Construction', 'Interior Design', 'Renovation'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setProjectFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    projectFilter === cat
                      ? 'bg-[#073B78] text-white'
                      : 'text-[#687386] hover:text-[#1B2430]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredProjects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#F3F6FC] overflow-hidden">
                  <SafeMedia
                    src={proj.images[0]}
                    alt={proj.title}
                    fallbackKey="equipment"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs font-medium text-[#687386] flex items-center gap-2">
                    <span className="text-[#0B4A91] font-semibold">{proj.category}</span>
                    <span>·</span>
                    <span>{proj.location}</span>
                    <span>·</span>
                    <span>{proj.completionDate}</span>
                  </div>
                  <h3 className="mt-1.5 font-display font-bold text-base text-[#1B2430]">
                    {proj.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#687386] leading-relaxed flex-1">
                    {proj.description}
                  </p>
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-[#687386] flex items-center justify-between">
                    <span>Stage: {proj.beforeLabel} → {proj.afterLabel}</span>
                    <button
                      type="button"
                      onClick={() => navigate('/projects')}
                      className="text-[#073B78] font-semibold hover:underline"
                    >
                      View Portfolio
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 10. CUSTOMER TESTIMONIALS */}
      {(settings?.sectionVisibility?.testimonials ?? true) && testimonials.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-12">
          <h2 className="font-display font-bold text-[22px] text-[#073B78] mb-5">
            Trusted by Builders, Architects & Homeowners
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400 mb-3">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[#1B2430] leading-relaxed">“{t.quote}”</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="font-semibold text-sm text-[#073B78]">{t.customerName}</div>
                  <div className="text-xs text-[#687386]">
                    {t.role} · {t.location} · {t.projectType}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 11. CONTACT & SERVICE ENQUIRY FORM */}
      {(settings?.sectionVisibility?.contactEnquiry ?? true) && (
        <section id="enquiry-section" className="max-w-[1400px] mx-auto px-4 lg:px-6 mt-12">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#0B4A91]">
                  Project & Material Desk
                </div>
                <h2 className="mt-1 font-display font-bold text-2xl text-[#073B78]">
                  Request a Custom Quote or Site Visit
                </h2>
                <p className="mt-2 text-sm text-[#687386] leading-relaxed">
                  Planning a new home, commercial building, or bulk material procurement? Share your
                  requirements and our engineering estimators will respond within 24 hours.
                </p>

                <div className="mt-6 space-y-3 text-sm text-[#1B2430]">
                  <div>
                    <span className="font-semibold text-[#073B78]">Showroom & Yard: </span>
                    {settings?.address}
                  </div>
                  <div>
                    <span className="font-semibold text-[#073B78]">Direct Phone: </span>
                    {settings?.phone}
                  </div>
                  <div>
                    <span className="font-semibold text-[#073B78]">Email: </span>
                    {settings?.email}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap gap-3">
                <a
                  href={`https://wa.me/${settings?.whatsapp || '919842245678'}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-lg bg-[#25D366] hover:bg-[#1fb958] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 hover:border-[#073B78] text-sm font-semibold text-[#073B78] transition-colors"
                >
                  Upload Blueprint / BOQ
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              {submittedEnquiryNo ? (
                <div className="h-full rounded-xl bg-[#F3F6FC] border border-slate-200 p-8 flex flex-col items-center justify-center text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mb-3" />
                  <h3 className="font-display font-bold text-xl text-[#073B78]">
                    Enquiry Received ({submittedEnquiryNo})
                  </h3>
                  <p className="mt-2 text-sm text-[#687386] max-w-md">
                    Thank you for contacting Prabha Agencies. Our estimator is reviewing your project
                    brief and will send a quotation shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedEnquiryNo(null)}
                    className="mt-5 px-5 py-2 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    type="text"
                    placeholder="Your Full Name *"
                    value={enquiryForm.customerName}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, customerName: e.target.value })}
                    className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
                  />
                  <input
                    required
                    type="tel"
                    placeholder="Mobile Number *"
                    value={enquiryForm.phone}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                    className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address *"
                    value={enquiryForm.email}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, email: e.target.value })}
                    className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
                  />
                  <select
                    value={enquiryForm.serviceTitle}
                    onChange={(e) => {
                      const srv = services.find((s) => s.title === e.target.value);
                      setEnquiryForm({
                        ...enquiryForm,
                        serviceTitle: e.target.value,
                        serviceId: srv?.id || '',
                      });
                    }}
                    className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#073B78]"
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
                    placeholder="Project Location / City *"
                    value={enquiryForm.projectLocation}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, projectLocation: e.target.value })}
                    className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
                  />
                  <input
                    type="text"
                    placeholder="Estimated Budget (e.g. ₹15 Lakhs)"
                    value={enquiryForm.estimatedBudget}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, estimatedBudget: e.target.value })}
                    className="h-10 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe your material requirements, built-up area, or project timeline *"
                    value={enquiryForm.projectDescription}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, projectDescription: e.target.value })}
                    className="sm:col-span-2 p-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={submittingEnquiry}
                      className="h-10 px-6 rounded-lg bg-[#073B78] hover:bg-[#0B4A91] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                    >
                      {submittingEnquiry ? 'Submitting...' : 'Submit Enquiry'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
