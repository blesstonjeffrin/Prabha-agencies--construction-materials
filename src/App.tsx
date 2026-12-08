import React from 'react';
import { Wrench } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginPage } from './components/AdminLoginPage';
import { CartDrawer, CheckoutPage, OrderTrackPage } from './components/CartAndCheckout';
import { ProductDetailPage, ProductsPage } from './components/CatalogPages';
import { CustomerAccountPage } from './components/CustomerAccountPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import {
  AboutPage,
  ContactPage,
  ProjectsPage,
  ServiceDetailPage,
  ServicesPage,
} from './components/ServicesAndPortfolioPages';
import { StoreProvider, useStore } from './context/StoreContext';

function AppRouter() {
  const { currentPath, storefront, navigate } = useStore();
  const pathOnly = currentPath.split('?')[0] || '/';

  if (pathOnly === '/admin/login') {
    return <AdminLoginPage />;
  }
  if (pathOnly.startsWith('/admin/dashboard')) {
    return <AdminDashboard />;
  }

  if (storefront?.settings?.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[#F3F6FC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md space-y-3 shadow-sm">
          <Wrench className="w-10 h-10 text-[#073B78] mx-auto" />
          <h1 className="font-display font-bold text-2xl text-[#073B78]">
            Scheduled Catalog Maintenance
          </h1>
          <p className="text-sm text-[#687386]">
            Prabha Agencies is updating material pricing and stock schedules. Please check back
            shortly or contact {storefront.settings.phone}.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin/login')}
            className="mt-2 text-xs font-semibold text-[#0B4A91] hover:underline"
          >
            Administrator Login
          </button>
        </div>
      </div>
    );
  }

  let view: React.ReactNode = <HomePage />;
  if (pathOnly === '/products') {
    view = <ProductsPage />;
  } else if (pathOnly.startsWith('/products/')) {
    const slug = decodeURIComponent(pathOnly.replace('/products/', ''));
    view = <ProductDetailPage slugOrId={slug} />;
  } else if (pathOnly === '/services') {
    view = <ServicesPage />;
  } else if (pathOnly.startsWith('/services/')) {
    const slug = decodeURIComponent(pathOnly.replace('/services/', ''));
    view = <ServiceDetailPage slugOrId={slug} />;
  } else if (pathOnly === '/projects') {
    view = <ProjectsPage />;
  } else if (pathOnly === '/about') {
    view = <AboutPage />;
  } else if (pathOnly === '/contact') {
    view = <ContactPage />;
  } else if (pathOnly === '/checkout') {
    view = <CheckoutPage />;
  } else if (pathOnly === '/track-order') {
    view = <OrderTrackPage />;
  } else if (pathOnly === '/account') {
    view = <CustomerAccountPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FC]">
      <Navbar />
      <main className="flex-1">{view}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
