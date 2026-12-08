import React from 'react';
import { Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PrabhaLogo } from './MaterialArtwork';

export function Footer() {
  const { storefront, navigate } = useStore();
  const settings = storefront?.settings;
  const categories = storefront?.categories.slice(0, 6) ?? [];

  return (
    <footer className="bg-[#073B78] text-white mt-16">
      <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <PrabhaLogo light />
          <p className="mt-4 text-sm text-white/80 leading-relaxed">
            {settings?.aboutBody?.slice(0, 175) ||
              'Certified construction materials marketplace and turnkey residential & commercial construction partner across Tamil Nadu.'}
            ...
          </p>
          <div className="mt-4 text-xs text-[#13C9E8] font-mono">
            GSTIN: {settings?.gstin || '33AABCP4821K1Z5'}
          </div>
        </div>

        <div>
          <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white mb-4">
            Quick Links
          </h3>
          <ul className="space-y-2.5 text-sm text-white/80">
            {[
              { label: 'Shop All Materials', path: '/products' },
              { label: 'Construction Services', path: '/services' },
              { label: 'Completed Projects', path: '/projects' },
              { label: 'Track Your Order', path: '/track-order' },
              { label: 'About Prabha Agencies', path: '/about' },
              { label: 'Request Quotation', path: '/contact' },
            ].map((l) => (
              <li key={l.path}>
                <button
                  type="button"
                  onClick={() => navigate(l.path)}
                  className="hover:text-[#13C9E8] transition-colors"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white mb-4">
            Top Categories
          </h3>
          <ul className="space-y-2.5 text-sm text-white/80">
            {categories.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/products?category=${encodeURIComponent(c.id)}`)}
                  className="hover:text-[#13C9E8] transition-colors"
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white mb-4">
            Contact & Dispatch Yard
          </h3>
          <ul className="space-y-3 text-sm text-white/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#13C9E8] shrink-0 mt-0.5" />
              <span>{settings?.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#13C9E8] shrink-0" />
              <span>{settings?.phone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#13C9E8] shrink-0" />
              <span>{settings?.email}</span>
            </li>
          </ul>
          <a
            href={`https://wa.me/${settings?.whatsapp || '919842245678'}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#25D366] hover:bg-[#1fb958] text-white text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Order Desk</span>
          </a>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <div>{settings?.footerText}</div>
          <button
            type="button"
            onClick={() => navigate('/admin/login')}
            className="inline-flex items-center gap-1.5 text-white/75 hover:text-[#13C9E8] transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin Portal</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
