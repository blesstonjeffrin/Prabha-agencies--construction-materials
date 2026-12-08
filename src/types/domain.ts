export type UserRole = 'super_admin' | 'admin' | 'staff' | 'customer';
export type UserStatus = 'active' | 'disabled';

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  addresses: Address[];
  wishlist: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconKey: string;
  imageUrl: string;
  sortOrder: number;
  active: boolean;
  createdAt: string;
}

export type ProductUnit =
  | 'Bag'
  | 'Kg'
  | 'Ton'
  | 'Cu.Ft'
  | 'Piece'
  | 'Box'
  | 'Meter'
  | 'Sq.Ft'
  | '20L'
  | 'Set';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  brand: string;
  sku: string;
  price: number;
  originalPrice: number | null;
  unit: string;
  stock: number;
  lowStockThreshold: number;
  images: string[];
  specs: ProductSpec[];
  rating: number;
  reviewCount: number;
  featured: boolean;
  bestSeller: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ServicePricingType = 'fixed' | 'starting' | 'custom';

export interface ServiceItem {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  pricingType: ServicePricingType;
  price: number | null;
  unitLabel: string;
  iconKey: string;
  imageUrl: string;
  features: string[];
  featured: boolean;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product?: Product;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'razorpay' | 'cod' | 'enquiry';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  sku: string;
  unit: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  note: string;
  actor: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pinCode: string;
  orderNotes: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  deliveryCharge: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  orderStatus: OrderStatus;
  internalNotes: string;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Quotation Sent'
  | 'Approved'
  | 'Rejected'
  | 'Completed';

export interface Enquiry {
  id: string;
  enquiryNumber: string;
  userId: string | null;
  customerName: string;
  phone: string;
  email: string;
  serviceId: string | null;
  serviceTitle: string;
  projectLocation: string;
  projectDescription: string;
  estimatedBudget: string;
  preferredDate: string;
  attachments: string[];
  status: EnquiryStatus;
  assignedTo: string;
  estimatedQuote: number | null;
  internalNotes: string;
  communicationLog: { note: string; actor: string; timestamp: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: 'Construction' | 'Interior Design' | 'Renovation';
  location: string;
  completionDate: string;
  description: string;
  beforeLabel: string;
  afterLabel: string;
  images: string[];
  featured: boolean;
  createdAt: string;
}

export interface Testimonial {
  id: string;
  customerName: string;
  role: string;
  location: string;
  rating: number;
  quote: string;
  projectType: string;
  active: boolean;
  createdAt: string;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaPrimaryText: string;
  ctaPrimaryTarget: string;
  ctaSecondaryText: string;
  ctaSecondaryTarget: string;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  active: boolean;
  expiresAt: string | null;
}

export interface WebsiteSettings {
  companyName: string;
  tagline: string;
  logoUrl: string;
  announcementText: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  gstin: string;
  taxRatePercent: number;
  freeDeliveryThreshold: number;
  standardDeliveryCharge: number;
  codEnabled: boolean;
  enquiryCheckoutEnabled: boolean;
  razorpayEnabled: boolean;
  currencySymbol: string;
  maintenanceMode: boolean;
  aboutHeadline: string;
  aboutBody: string;
  footerText: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
    linkedin: string;
  };
  sectionVisibility: {
    categories: boolean;
    featuredProducts: boolean;
    bestSellers: boolean;
    latestProducts: boolean;
    services: boolean;
    whyChooseUs: boolean;
    projects: boolean;
    testimonials: boolean;
    offers: boolean;
    contactEnquiry: boolean;
  };
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  productName: string;
  changeQty: number;
  previousStock: number;
  newStock: number;
  reason: string;
  actorEmail: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'enquiry' | 'system';
  read: boolean;
  createdAt: string;
}

export interface AdminDashboardStats {
  totalProducts: number;
  totalServices: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalCustomers: number;
  newEnquiries: number;
  totalRevenue: number;
  lowStockProducts: number;
  monthlySales: { month: string; revenue: number; orders: number }[];
  orderStatusBreakdown: { status: string; count: number }[];
  topProducts: { name: string; soldQty: number; revenue: number }[];
}
