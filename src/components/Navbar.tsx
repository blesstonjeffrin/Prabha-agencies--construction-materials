import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Facebook,
  Instagram,
  Linkedin,
  Megaphone,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PrabhaLogo, SafeMedia } from './MaterialArtwork';

export function Navbar() {
  const {
    storefront,
    currentPath,
    navigate,
    user,
    logout,
    cartCount,
    setCartDrawerOpen,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'products' | 'services' | 'account' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const settings = storefront?.settings;
  const categories = storefront?.categories ?? [];
  const services = storefront?.services ?? [];
  const products = storefront?.products ?? [];

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [searchQuery, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    const q = searchQuery.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const baseRoute = currentPath.split('?')[0];

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Top Announcement Bar */}
      <div className="bg-[#073B78] text-white text-xs">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-6 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="w-3.5 h-3.5 text-[#13C9E8] shrink-0" />
            <span className="font-medium truncate">
              {settings?.announcementText || 'Free Delivery on Orders Above ₹10,000'}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-3 text-white/90">
              <button
                type="button"
                onClick={() => navigate('/track-order')}
                className="hover:text-[#13C9E8] transition-colors whitespace-nowrap"
              >
                Track Order
              </button>
              <span className="text-white/30">|</span>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="hover:text-[#13C9E8] transition-colors whitespace-nowrap"
              >
                Help
              </button>
              <span className="text-white/30">|</span>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="hover:text-[#13C9E8] transition-colors whitespace-nowrap"
              >
                Contact Us
              </button>
              <span className="text-white/30">|</span>
              <button
                type="button"
                onClick={() => navigate('/admin/login')}
                className="hover:text-[#13C9E8] font-semibold text-[#13C9E8] transition-colors whitespace-nowrap"
              >
                Admin Login
              </button>
            </div>
            <div className="hidden md:flex items-center gap-2.5 pl-2 border-l border-white/20">
              <a
                href={settings?.socialLinks?.facebook || '#'}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="hover:text-[#13C9E8] transition-colors"
              >
                <Facebook className="w-3.5 h-3.5" />
              </a>
              <a
                href={settings?.socialLinks?.instagram || '#'}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="hover:text-[#13C9E8] transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
              </a>
              <a
                href={settings?.socialLinks?.youtube || '#'}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="hover:text-[#13C9E8] transition-colors"
              >
                <Youtube className="w-3.5 h-3.5" />
              </a>
              <a
                href={settings?.socialLinks?.linkedin || '#'}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="hover:text-[#13C9E8] transition-colors"
              >
                <Linkedin className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main White Navigation Bar */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073B78] rounded-lg"
          >
            <PrabhaLogo />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1.5 text-[14px] font-medium text-[#1B2430]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`px-4 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                baseRoute === '/'
                  ? 'bg-[#073B78] text-white font-semibold'
                  : 'hover:text-[#073B78] hover:bg-slate-100'
              }`}
            >
              Home
            </button>

            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('products')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => navigate('/products')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  baseRoute.startsWith('/products')
                    ? 'bg-[#073B78] text-white font-semibold'
                    : 'hover:text-[#073B78] hover:bg-slate-100'
                }`}
              >
                <span>Products</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>
              {openDropdown === 'products' && (
                <div className="absolute left-0 top-full pt-1.5 w-64 z-50">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200 py-2 max-h-96 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        navigate('/products');
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-[#073B78] hover:bg-[#F3F6FC]"
                    >
                      All Construction Materials
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setOpenDropdown(null);
                          navigate(`/products?category=${encodeURIComponent(cat.id)}`);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-[#1B2430] hover:bg-[#F3F6FC] hover:text-[#073B78] transition-colors"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('services')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => navigate('/services')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  baseRoute.startsWith('/services')
                    ? 'bg-[#073B78] text-white font-semibold'
                    : 'hover:text-[#073B78] hover:bg-slate-100'
                }`}
              >
                <span>Services</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>
              {openDropdown === 'services' && (
                <div className="absolute left-0 top-full pt-1.5 w-72 z-50">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200 py-2">
                    {services.map((srv) => (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          setOpenDropdown(null);
                          navigate(`/services/${encodeURIComponent(srv.slug)}`);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-[#1B2430] hover:bg-[#F3F6FC] hover:text-[#073B78]"
                      >
                        <div className="font-medium">{srv.title}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/projects')}
              className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                baseRoute === '/projects'
                  ? 'bg-[#073B78] text-white font-semibold'
                  : 'hover:text-[#073B78] hover:bg-slate-100'
              }`}
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                baseRoute === '/about'
                  ? 'bg-[#073B78] text-white font-semibold'
                  : 'hover:text-[#073B78] hover:bg-slate-100'
              }`}
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                baseRoute === '/contact'
                  ? 'bg-[#073B78] text-white font-semibold'
                  : 'hover:text-[#073B78] hover:bg-slate-100'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Search + Account + Cart */}
          <div className="flex items-center gap-3 flex-1 lg:flex-initial justify-end">
            {/* Search Input */}
            <div className="relative hidden md:block w-56 xl:w-64">
              <form onSubmit={handleSearchSubmit}>
                <Search className="w-4 h-4 text-[#687386] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for products..."
                  className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F3F6FC] border border-slate-200 text-sm text-[#1B2430] placeholder:text-[#687386] focus:outline-none focus:border-[#073B78] focus:bg-white transition-colors"
                />
              </form>
              {searchFocused && searchSuggestions.length > 0 && (
                <div className="absolute right-0 left-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
                  {searchSuggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => {
                        setSearchFocused(false);
                        navigate(`/products/${encodeURIComponent(p.slug)}`);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[#F3F6FC] text-left transition-colors"
                    >
                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <SafeMedia src={p.images[0]} alt={p.name} fallbackKey={p.categoryId} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#1B2430] truncate">{p.name}</div>
                        <div className="text-[11px] text-[#687386] tabular-nums">
                          ₹{p.price.toLocaleString('en-IN')} / {p.unit}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Login / Account */}
            <div className="relative">
              {user ? (
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'account' ? null : 'account')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition-colors"
                >
                  <User className="w-4 h-4 text-[#073B78]" />
                  <div className="hidden sm:block leading-tight">
                    <div className="text-xs font-semibold text-[#1B2430] max-w-[96px] truncate">
                      {user.name}
                    </div>
                    <div className="text-[10px] text-[#687386]">My Account</div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#687386]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/account')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition-colors"
                >
                  <User className="w-4 h-4 text-[#073B78]" />
                  <div className="hidden sm:block leading-tight text-xs font-medium text-[#1B2430]">
                    <div>Login /</div>
                    <div>Register</div>
                  </div>
                </button>
              )}

              {openDropdown === 'account' && user && (
                <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate('/account');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-[#1B2430] hover:bg-[#F3F6FC]"
                  >
                    Profile & Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate('/track-order');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-[#1B2430] hover:bg-[#F3F6FC]"
                  >
                    Track Order
                  </button>
                  {['super_admin', 'admin', 'staff'].includes(user.role) && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        navigate('/admin/dashboard');
                      }}
                      className="w-full text-left px-4 py-2 text-sm font-semibold text-[#073B78] hover:bg-[#F3F6FC] flex items-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Admin Dashboard
                    </button>
                  )}
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      logout();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            {/* Cart Icon with Count */}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping cart"
              className="relative p-2 rounded-lg hover:bg-slate-100 text-[#073B78] transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-[#073B78]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#687386] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cement, steel, tiles..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F3F6FC] border border-slate-200 text-sm"
              />
            </form>
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              {[
                { label: 'Home', path: '/' },
                { label: 'Products', path: '/products' },
                { label: 'Services', path: '/services' },
                { label: 'Projects', path: '/projects' },
                { label: 'About Us', path: '/about' },
                { label: 'Contact', path: '/contact' },
                { label: 'Track Order', path: '/track-order' },
                { label: 'Admin Portal', path: '/admin/login' },
              ].map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(item.path);
                  }}
                  className="text-left px-3 py-2.5 rounded-lg bg-[#F3F6FC] text-[#1B2430] hover:text-[#073B78]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
