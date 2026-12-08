import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, Response } from 'express';
import {
  hashPassword,
  optionalAuth,
  recordAuditLog,
  requireAuth,
  requireRole,
  signToken,
  verifyPassword,
  type AuthedRequest,
} from './auth.ts';
import { db, DEFAULT_SETTINGS } from './db.ts';
import type {
  AdminDashboardStats,
  Category,
  Coupon,
  Enquiry,
  EnquiryStatus,
  HeroBanner,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProjectItem,
  ServiceItem,
  Testimonial,
  UserProfile,
  UserRole,
  WebsiteSettings,
} from '../src/types/domain.ts';

const UPLOADS_DIR = path.resolve('uploads');
const TEST_RAZORPAY_SECRET = crypto.randomBytes(24).toString('hex');

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function getSettings(): WebsiteSettings {
  const row = db.prepare('SELECT valueJson FROM website_settings WHERE key = ?').get('main') as
    | { valueJson: string }
    | undefined;
  if (!row) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.valueJson) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    categoryId: String(row.categoryId),
    brand: String(row.brand ?? ''),
    sku: String(row.sku),
    price: Number(row.price),
    originalPrice: row.originalPrice != null ? Number(row.originalPrice) : null,
    unit: String(row.unit),
    stock: Number(row.stock),
    lowStockThreshold: Number(row.lowStockThreshold ?? 20),
    images: JSON.parse(String(row.imagesJson ?? '[]')),
    specs: JSON.parse(String(row.specsJson ?? '[]')),
    rating: Number(row.rating ?? 4.7),
    reviewCount: Number(row.reviewCount ?? 0),
    featured: Boolean(row.featured),
    bestSeller: Boolean(row.bestSeller),
    active: Boolean(row.active),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

function mapService(row: Record<string, unknown>): ServiceItem {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    shortDescription: String(row.shortDescription),
    fullDescription: String(row.fullDescription),
    pricingType: row.pricingType as ServiceItem['pricingType'],
    price: row.price != null ? Number(row.price) : null,
    unitLabel: String(row.unitLabel ?? ''),
    iconKey: String(row.iconKey ?? 'supply'),
    imageUrl: String(row.imageUrl ?? ''),
    features: JSON.parse(String(row.featuresJson ?? '[]')),
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    sortOrder: Number(row.sortOrder ?? 0),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    iconKey: String(row.iconKey ?? 'cement'),
    imageUrl: String(row.imageUrl ?? ''),
    sortOrder: Number(row.sortOrder ?? 0),
    active: Boolean(row.active),
    createdAt: String(row.createdAt),
  };
}

function mapOrder(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.orderNumber),
    userId: row.userId ? String(row.userId) : null,
    customerName: String(row.customerName),
    customerPhone: String(row.customerPhone),
    customerEmail: String(row.customerEmail),
    deliveryAddress: String(row.deliveryAddress),
    city: String(row.city),
    state: String(row.state),
    pinCode: String(row.pinCode),
    orderNotes: String(row.orderNotes ?? ''),
    items: JSON.parse(String(row.itemsJson ?? '[]')),
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discountAmount ?? 0),
    couponCode: row.couponCode ? String(row.couponCode) : null,
    deliveryCharge: Number(row.deliveryCharge ?? 0),
    taxAmount: Number(row.taxAmount ?? 0),
    totalAmount: Number(row.totalAmount),
    paymentMethod: row.paymentMethod as PaymentMethod,
    paymentStatus: row.paymentStatus as Order['paymentStatus'],
    razorpayOrderId: row.razorpayOrderId ? String(row.razorpayOrderId) : null,
    razorpayPaymentId: row.razorpayPaymentId ? String(row.razorpayPaymentId) : null,
    orderStatus: row.orderStatus as OrderStatus,
    internalNotes: String(row.internalNotes ?? ''),
    statusHistory: JSON.parse(String(row.statusHistoryJson ?? '[]')),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

function mapEnquiry(row: Record<string, unknown>): Enquiry {
  return {
    id: String(row.id),
    enquiryNumber: String(row.enquiryNumber),
    userId: row.userId ? String(row.userId) : null,
    customerName: String(row.customerName),
    phone: String(row.phone),
    email: String(row.email),
    serviceId: row.serviceId ? String(row.serviceId) : null,
    serviceTitle: String(row.serviceTitle),
    projectLocation: String(row.projectLocation),
    projectDescription: String(row.projectDescription),
    estimatedBudget: String(row.estimatedBudget ?? ''),
    preferredDate: String(row.preferredDate ?? ''),
    attachments: JSON.parse(String(row.attachmentsJson ?? '[]')),
    status: row.status as EnquiryStatus,
    assignedTo: String(row.assignedTo ?? ''),
    estimatedQuote: row.estimatedQuote != null ? Number(row.estimatedQuote) : null,
    internalNotes: String(row.internalNotes ?? ''),
    communicationLog: JSON.parse(String(row.communicationLogJson ?? '[]')),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

function mapUser(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    name: String(row.name),
    username: String(row.username),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    role: row.role as UserRole,
    status: row.status as UserProfile['status'],
    addresses: JSON.parse(String(row.addressesJson ?? '[]')),
    wishlist: JSON.parse(String(row.wishlistJson ?? '[]')),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 180;
}

function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9._-]{3,40}$/.test(username);
}

function cleanStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function calculateCheckoutTotals(
  rawItems: { productId: string; quantity: number }[],
  couponCodeInput?: string | null,
) {
  const settings = getSettings();
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 50) {
    throw new Error('Cart must contain between 1 and 50 line items');
  }

  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const item of rawItems) {
    const productId = cleanStr(item?.productId, 120);
    const qty = Math.floor(Number(item?.quantity));
    if (!productId || !Number.isFinite(qty) || qty < 1 || qty > 100000) {
      throw new Error('Invalid product quantity in cart');
    }
    const prodRow = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
      | Record<string, unknown>
      | undefined;
    if (!prodRow) throw new Error(`Product not found: ${productId}`);
    const product = mapProduct(prodRow);
    if (!product.active) throw new Error(`Product "${product.name}" is currently unavailable`);
    if (product.stock < qty) {
      throw new Error(`Insufficient stock for "${product.name}" (available: ${product.stock})`);
    }
    const lineTotal = Math.round(product.price * qty * 100) / 100;
    subtotal += lineTotal;
    orderItems.push({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      sku: product.sku,
      unit: product.unit,
      imageUrl: product.images[0] || '',
      unitPrice: product.price,
      quantity: qty,
      lineTotal,
    });
  }

  let discountAmount = 0;
  let appliedCoupon: string | null = null;
  const code = cleanStr(couponCodeInput, 40).toUpperCase();
  if (code) {
    const couponRow = db
      .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1')
      .get(code) as Record<string, unknown> | undefined;
    if (!couponRow) throw new Error('Invalid or expired coupon code');
    if (couponRow.expiresAt && new Date(String(couponRow.expiresAt)).getTime() < Date.now()) {
      throw new Error('This coupon has expired');
    }
    const minOrder = Number(couponRow.minOrderAmount ?? 0);
    if (subtotal < minOrder) {
      throw new Error(`Coupon ${code} requires a minimum order of ₹${minOrder.toLocaleString('en-IN')}`);
    }
    if (couponRow.discountType === 'percent') {
      discountAmount = (subtotal * Number(couponRow.discountValue)) / 100;
      if (couponRow.maxDiscount != null) {
        discountAmount = Math.min(discountAmount, Number(couponRow.maxDiscount));
      }
    } else {
      discountAmount = Number(couponRow.discountValue);
    }
    discountAmount = Math.min(Math.round(discountAmount * 100) / 100, subtotal);
    appliedCoupon = String(couponRow.code);
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const deliveryCharge =
    discountedSubtotal >= settings.freeDeliveryThreshold ? 0 : settings.standardDeliveryCharge;
  const taxAmount = Math.round(((discountedSubtotal * settings.taxRatePercent) / 100) * 100) / 100;
  const totalAmount = Math.round((discountedSubtotal + deliveryCharge + taxAmount) * 100) / 100;

  return {
    items: orderItems,
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount,
    couponCode: appliedCoupon,
    deliveryCharge,
    taxAmount,
    totalAmount,
    taxRatePercent: settings.taxRatePercent,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
  };
}

function createNotification(userId: string, title: string, message: string, type: 'order' | 'enquiry' | 'system') {
  db.prepare(
    'INSERT INTO notifications (id, userId, title, message, type, read, createdAt) VALUES (?, ?, ?, ?, ?, 0, ?)',
  ).run(`ntf-${crypto.randomUUID()}`, userId, title, message, type, new Date().toISOString());
}

const passwordResetTokens = new Map<string, { username: string; code: string; expiresAt: number }>();

export function registerRoutes(app: Express): void {
  // ---------------- HEALTH & PUBLIC STOREFRONT ----------------
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/storefront', (_req: Request, res: Response) => {
    const categories = db
      .prepare('SELECT * FROM categories WHERE active = 1 ORDER BY sortOrder ASC, name ASC')
      .all()
      .map((r) => mapCategory(r as Record<string, unknown>));

    const products = db
      .prepare('SELECT * FROM products WHERE active = 1 ORDER BY featured DESC, bestSeller DESC, createdAt DESC')
      .all()
      .map((r) => mapProduct(r as Record<string, unknown>));

    const services = db
      .prepare('SELECT * FROM services WHERE active = 1 ORDER BY sortOrder ASC, createdAt DESC')
      .all()
      .map((r) => mapService(r as Record<string, unknown>));

    const banners = db
      .prepare('SELECT * FROM banners WHERE active = 1 ORDER BY sortOrder ASC')
      .all()
      .map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: String(row.id),
          title: String(row.title),
          subtitle: String(row.subtitle),
          ctaPrimaryText: String(row.ctaPrimaryText),
          ctaPrimaryTarget: String(row.ctaPrimaryTarget),
          ctaSecondaryText: String(row.ctaSecondaryText),
          ctaSecondaryTarget: String(row.ctaSecondaryTarget),
          imageUrl: String(row.imageUrl),
          active: Boolean(row.active),
          sortOrder: Number(row.sortOrder),
        } satisfies HeroBanner;
      });

    const projects = db
      .prepare('SELECT * FROM projects ORDER BY featured DESC, createdAt DESC')
      .all()
      .map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: String(row.id),
          title: String(row.title),
          category: row.category as ProjectItem['category'],
          location: String(row.location),
          completionDate: String(row.completionDate),
          description: String(row.description),
          beforeLabel: String(row.beforeLabel),
          afterLabel: String(row.afterLabel),
          images: JSON.parse(String(row.imagesJson ?? '[]')),
          featured: Boolean(row.featured),
          createdAt: String(row.createdAt),
        } satisfies ProjectItem;
      });

    const testimonials = db
      .prepare('SELECT * FROM testimonials WHERE active = 1 ORDER BY createdAt DESC')
      .all()
      .map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: String(row.id),
          customerName: String(row.customerName),
          role: String(row.role),
          location: String(row.location),
          rating: Number(row.rating),
          quote: String(row.quote),
          projectType: String(row.projectType),
          active: Boolean(row.active),
          createdAt: String(row.createdAt),
        } satisfies Testimonial;
      });

    const coupons = db
      .prepare('SELECT * FROM coupons WHERE active = 1')
      .all()
      .map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: String(row.id),
          code: String(row.code),
          discountType: row.discountType as Coupon['discountType'],
          discountValue: Number(row.discountValue),
          minOrderAmount: Number(row.minOrderAmount),
          maxDiscount: row.maxDiscount != null ? Number(row.maxDiscount) : null,
          active: Boolean(row.active),
          expiresAt: row.expiresAt ? String(row.expiresAt) : null,
        } satisfies Coupon;
      });

    res.json({
      settings: getSettings(),
      categories,
      products,
      services,
      banners,
      projects,
      testimonials,
      coupons,
    });
  });

  app.get('/api/products', (req: Request, res: Response) => {
    const category = cleanStr(req.query.category, 80);
    const brand = cleanStr(req.query.brand, 80);
    const search = cleanStr(req.query.search, 120).toLowerCase();
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const inStock = req.query.inStock === 'true';
    const featured = req.query.featured === 'true';
    const bestSeller = req.query.bestSeller === 'true';
    const sort = cleanStr(req.query.sort, 30);

    let list = db
      .prepare('SELECT * FROM products WHERE active = 1')
      .all()
      .map((r) => mapProduct(r as Record<string, unknown>));

    if (category && category !== 'all') list = list.filter((p) => p.categoryId === category);
    if (brand && brand !== 'all') list = list.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.brand.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search),
      );
    }
    if (minPrice != null && Number.isFinite(minPrice)) list = list.filter((p) => p.price >= minPrice);
    if (maxPrice != null && Number.isFinite(maxPrice)) list = list.filter((p) => p.price <= maxPrice);
    if (inStock) list = list.filter((p) => p.stock > 0);
    if (featured) list = list.filter((p) => p.featured);
    if (bestSeller) list = list.filter((p) => p.bestSeller);

    if (sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'bestselling') list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || b.reviewCount - a.reviewCount);
    else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({ products: list, total: list.length });
  });

  app.get('/api/products/:idOrSlug', (req: Request, res: Response) => {
    const key = cleanStr(req.params.idOrSlug, 160);
    const row = db
      .prepare('SELECT * FROM products WHERE (id = ? OR slug = ?) AND active = 1')
      .get(key, key) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const product = mapProduct(row);
    const related = db
      .prepare('SELECT * FROM products WHERE categoryId = ? AND id != ? AND active = 1 LIMIT 4')
      .all(product.categoryId, product.id)
      .map((r) => mapProduct(r as Record<string, unknown>));
    res.json({ product, related });
  });

  app.get('/api/services', (_req: Request, res: Response) => {
    const services = db
      .prepare('SELECT * FROM services WHERE active = 1 ORDER BY sortOrder ASC')
      .all()
      .map((r) => mapService(r as Record<string, unknown>));
    res.json({ services });
  });

  // ---------------- CUSTOMER AUTH ----------------
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const ipKey = `reg:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 15, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many registration attempts. Please try again later.' });
      return;
    }

    const name = cleanStr(req.body?.name, 100);
    const phoneRaw = cleanStr(req.body?.phone, 20);
    const phoneDigits = phoneRaw.replace(/\D/g, '');
    const usernameInput = cleanStr(req.body?.username, 40).toLowerCase();
    const email = cleanStr(req.body?.email, 180).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name' });
      return;
    }
    if (phoneDigits.length < 8) {
      res.status(400).json({ error: 'Please enter a valid mobile number' });
      return;
    }
    if (usernameInput && !isValidUsername(usernameInput)) {
      res.status(400).json({ error: 'Username must be 3–40 characters (letters, numbers, ., _, -)' });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters long' });
      return;
    }

    const existingPhone = db
      .prepare('SELECT id FROM users WHERE REPLACE(REPLACE(REPLACE(phone, \'+\', \'\'), \' \', \'\'), \'-\', \'\') = ?')
      .get(phoneDigits);
    if (existingPhone) {
      res.status(409).json({ error: 'An account with this mobile number already exists' });
      return;
    }

    const username = usernameInput || `user_${phoneDigits}`;
    const existingUsername = db.prepare('SELECT id FROM users WHERE LOWER(username) = ?').get(username);
    if (existingUsername) {
      res.status(409).json({ error: 'An account with these details already exists' });
      return;
    }

    const now = new Date().toISOString();
    const id = `usr-${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, name, username, email, phone, passwordHash, role, status, addressesJson, wishlistJson, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, 'customer', 'active', '[]', '[]', ?, ?)`,
    ).run(id, name, username, email, phoneRaw, passwordHash, now, now);

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    const token = signToken(id, 'customer');
    res.status(201).json({ token, user: mapUser(userRow) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const ipKey = `login:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 25, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
      return;
    }

    const identifier = cleanStr(req.body?.phone ?? req.body?.username, 180).toLowerCase();
    const digits = identifier.replace(/\D/g, '');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    let row = db.prepare('SELECT * FROM users WHERE LOWER(username) = ?').get(identifier) as
      | Record<string, unknown>
      | undefined;
    if (!row && digits.length >= 8) {
      row = db
        .prepare("SELECT * FROM users WHERE REPLACE(REPLACE(REPLACE(phone, '+', ''), ' ', ''), '-', '') = ?")
        .get(digits) as Record<string, unknown> | undefined;
    }

    if (!row || !verifyPassword(password, String(row.passwordHash))) {
      res.status(401).json({ error: 'Invalid mobile number or password' });
      return;
    }
    if (row.status !== 'active') {
      res.status(403).json({ error: 'Your account has been disabled. Contact Prabha Agencies support.' });
      return;
    }

    const user = mapUser(row);
    const token = signToken(user.id, user.role);
    res.json({ token, user });
  });

  app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
    const identifier = cleanStr(req.body?.phone ?? req.body?.username, 40).toLowerCase();
    const digits = identifier.replace(/\D/g, '');
    if (digits.length < 8 && !isValidUsername(identifier)) {
      res.status(400).json({ error: 'Valid mobile number is required' });
      return;
    }
    let row = db.prepare('SELECT id, username FROM users WHERE LOWER(username) = ?').get(identifier) as
      | { id: string; username: string }
      | undefined;
    if (!row && digits.length >= 8) {
      row = db
        .prepare("SELECT id, username FROM users WHERE REPLACE(REPLACE(REPLACE(phone, '+', ''), ' ', ''), '-', '') = ?")
        .get(digits) as { id: string; username: string } | undefined;
    }
    const key = digits.length >= 8 ? digits : identifier;
    if (row) {
      const code = String(crypto.randomInt(100000, 999999));
      passwordResetTokens.set(key, { username: row.username, code, expiresAt: Date.now() + 10 * 60 * 1000 });
      res.json({
        ok: true,
        message: 'If an account matches this mobile number, a 6-digit verification code has been issued.',
        previewResetCode: process.env.NODE_ENV === 'production' ? undefined : code,
      });
      return;
    }
    res.json({
      ok: true,
      message: 'If an account matches this mobile number, a 6-digit verification code has been issued.',
    });
  });

  app.post('/api/auth/reset-password', (req: Request, res: Response) => {
    const identifier = cleanStr(req.body?.phone ?? req.body?.username, 40).toLowerCase();
    const digits = identifier.replace(/\D/g, '');
    const key = digits.length >= 8 ? digits : identifier;
    const code = cleanStr(req.body?.code, 12);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters' });
      return;
    }
    const entry = passwordResetTokens.get(key);
    if (!entry || entry.expiresAt < Date.now() || entry.code !== code) {
      res.status(400).json({ error: 'Invalid or expired reset code' });
      return;
    }
    passwordResetTokens.delete(key);
    db.prepare('UPDATE users SET passwordHash = ?, updatedAt = ? WHERE LOWER(username) = ?').run(
      hashPassword(newPassword),
      new Date().toISOString(),
      entry.username,
    );
    res.json({ ok: true, message: 'Password updated successfully' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
    res.json({ user: mapUser(row) });
  });

  // ---------------- CUSTOMER ACCOUNT, CART, WISHLIST, ORDERS ----------------
  app.put('/api/account/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const name = cleanStr(req.body?.name, 100);
    const hasPhone = req.body?.phone !== undefined;
    const phone = hasPhone ? cleanStr(req.body?.phone, 20) : undefined;
    const addresses = Array.isArray(req.body?.addresses) ? req.body.addresses.slice(0, 10) : undefined;
    const wishlist = Array.isArray(req.body?.wishlist) ? req.body.wishlist.slice(0, 100) : undefined;

    const currentRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
    const current = mapUser(currentRow);

    const updatedName = name || current.name;
    const updatedPhone = phone !== undefined ? phone : current.phone;
    const updatedAddresses = addresses ?? current.addresses;
    const updatedWishlist = wishlist ?? current.wishlist;

    db.prepare(
      'UPDATE users SET name = ?, phone = ?, addressesJson = ?, wishlistJson = ?, updatedAt = ? WHERE id = ?',
    ).run(
      updatedName,
      updatedPhone,
      JSON.stringify(updatedAddresses),
      JSON.stringify(updatedWishlist),
      new Date().toISOString(),
      req.user!.id,
    );

    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
    res.json({ user: mapUser(row) });
  });

  app.get('/api/cart', requireAuth, (req: AuthedRequest, res: Response) => {
    const row = db.prepare('SELECT itemsJson FROM carts WHERE userId = ?').get(req.user!.id) as
      | { itemsJson: string }
      | undefined;
    const rawItems: { productId: string; quantity: number }[] = row ? JSON.parse(row.itemsJson) : [];
    const hydrated = rawItems
      .map((item) => {
        const prodRow = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(item.productId) as
          | Record<string, unknown>
          | undefined;
        if (!prodRow) return null;
        return { productId: item.productId, quantity: Math.max(1, Number(item.quantity)), product: mapProduct(prodRow) };
      })
      .filter(Boolean);
    res.json({ items: hydrated });
  });

  app.put('/api/cart', requireAuth, (req: AuthedRequest, res: Response) => {
    const raw = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
    const normalized = raw
      .map((it: { productId?: unknown; quantity?: unknown }) => ({
        productId: cleanStr(it.productId, 120),
        quantity: Math.max(1, Math.min(10000, Math.floor(Number(it.quantity) || 1))),
      }))
      .filter((it: { productId: string }) => Boolean(it.productId));

    db.prepare(
      `INSERT INTO carts (userId, itemsJson, updatedAt) VALUES (?, ?, ?)
       ON CONFLICT(userId) DO UPDATE SET itemsJson = excluded.itemsJson, updatedAt = excluded.updatedAt`,
    ).run(req.user!.id, JSON.stringify(normalized), new Date().toISOString());
    res.json({ ok: true });
  });

  app.post('/api/checkout/preview', (req: Request, res: Response) => {
    try {
      const summary = calculateCheckoutTotals(req.body?.items, req.body?.couponCode);
      res.json(summary);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate order summary' });
    }
  });

  app.post('/api/orders', optionalAuth, async (req: AuthedRequest, res: Response) => {
    const settings = getSettings();
    const customerName = cleanStr(req.body?.customerName, 120);
    const customerPhone = cleanStr(req.body?.customerPhone, 25);
    const customerEmail = cleanStr(req.body?.customerEmail, 180);
    const deliveryAddress = cleanStr(req.body?.deliveryAddress, 400);
    const city = cleanStr(req.body?.city, 80);
    const state = cleanStr(req.body?.state, 80) || 'Tamil Nadu';
    const pinCode = cleanStr(req.body?.pinCode, 12);
    const orderNotes = cleanStr(req.body?.orderNotes, 500);
    const paymentMethod = cleanStr(req.body?.paymentMethod, 20) as PaymentMethod;

    if (customerName.length < 2 || customerPhone.length < 8 || !isValidEmail(customerEmail)) {
      res.status(400).json({ error: 'Please provide valid contact name, mobile number, and email' });
      return;
    }
    if (deliveryAddress.length < 5 || city.length < 2 || !/^\d{6}$/.test(pinCode)) {
      res.status(400).json({ error: 'Please provide a complete delivery address, city, and 6-digit PIN code' });
      return;
    }
    if (!['razorpay', 'cod', 'enquiry'].includes(paymentMethod)) {
      res.status(400).json({ error: 'Unsupported payment method' });
      return;
    }
    if (paymentMethod === 'cod' && !settings.codEnabled) {
      res.status(400).json({ error: 'Cash on Delivery is currently disabled by administrator' });
      return;
    }
    if (paymentMethod === 'enquiry' && !settings.enquiryCheckoutEnabled) {
      res.status(400).json({ error: 'Pay by Enquiry is currently disabled' });
      return;
    }
    if (paymentMethod === 'razorpay' && !settings.razorpayEnabled) {
      res.status(400).json({ error: 'Online Razorpay payment is currently disabled' });
      return;
    }

    try {
      const calc = calculateCheckoutTotals(req.body?.items, req.body?.couponCode);
      const now = new Date().toISOString();
      const orderId = `ord-${crypto.randomUUID()}`;
      const dateCode = now.slice(0, 10).replace(/-/g, '');
      const orderNumber = `PA-${dateCode}-${crypto.randomInt(1000, 9999)}`;

      let razorpayOrderId: string | null = null;
      let razorpayMode: 'live' | 'test' = 'test';
      const amountPaise = Math.round(calc.totalAmount * 100);

      if (paymentMethod === 'razorpay') {
        if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
          const authHeader = Buffer.from(
            `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
          ).toString('base64');
          const rpRes = await fetch('https://api.razorpay.com/v1/orders', {
            method: 'POST',
            headers: {
              Authorization: `Basic ${authHeader}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              amount: amountPaise,
              currency: 'INR',
              receipt: orderNumber,
              notes: { orderId, customerEmail },
            }),
          });
          if (!rpRes.ok) {
            throw new Error('Unable to initiate Razorpay payment order');
          }
          const rpData = (await rpRes.json()) as { id: string };
          razorpayOrderId = rpData.id;
          razorpayMode = 'live';
        } else {
          razorpayOrderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
          razorpayMode = 'test';
        }
      }

      const initialStatus: OrderStatus = paymentMethod === 'cod' ? 'Confirmed' : 'Pending';
      const statusHistory = [
        {
          status: initialStatus,
          note:
            paymentMethod === 'razorpay'
              ? 'Order placed; awaiting verified payment'
              : paymentMethod === 'cod'
                ? 'Order confirmed with Cash on Delivery'
                : 'Quotation / pay-by-enquiry order submitted',
          actor: customerEmail,
          timestamp: now,
        },
      ];

      db.exec('BEGIN IMMEDIATE');
      try {
        for (const item of calc.items) {
          const prodRow = db
            .prepare('SELECT stock FROM products WHERE id = ?')
            .get(item.productId) as { stock: number } | undefined;
          if (!prodRow || prodRow.stock < item.quantity) {
            throw new Error(`Insufficient stock for ${item.name}`);
          }
          const newStock = prodRow.stock - item.quantity;
          db.prepare('UPDATE products SET stock = ?, updatedAt = ? WHERE id = ?').run(
            newStock,
            now,
            item.productId,
          );
          db.prepare(
            'INSERT INTO inventory_transactions (id, productId, productName, changeQty, previousStock, newStock, reason, actorEmail, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          ).run(
            `inv-${crypto.randomUUID()}`,
            item.productId,
            item.name,
            -item.quantity,
            prodRow.stock,
            newStock,
            `Order ${orderNumber}`,
            customerEmail,
            now,
          );
        }

        db.prepare(
          `INSERT INTO orders (
            id, orderNumber, userId, customerName, customerPhone, customerEmail,
            deliveryAddress, city, state, pinCode, orderNotes, itemsJson,
            subtotal, discountAmount, couponCode, deliveryCharge, taxAmount, totalAmount,
            paymentMethod, paymentStatus, razorpayOrderId, razorpayPaymentId, orderStatus,
            internalNotes, statusHistoryJson, createdAt, updatedAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, NULL, ?, '', ?, ?, ?)`,
        ).run(
          orderId,
          orderNumber,
          req.user?.id ?? null,
          customerName,
          customerPhone,
          customerEmail,
          deliveryAddress,
          city,
          state,
          pinCode,
          orderNotes,
          JSON.stringify(calc.items),
          calc.subtotal,
          calc.discountAmount,
          calc.couponCode,
          calc.deliveryCharge,
          calc.taxAmount,
          calc.totalAmount,
          paymentMethod,
          razorpayOrderId,
          initialStatus,
          JSON.stringify(statusHistory),
          now,
          now,
        );

        if (req.user?.id) {
          db.prepare('UPDATE carts SET itemsJson = ?, updatedAt = ? WHERE userId = ?').run(
            '[]',
            now,
            req.user.id,
          );
          createNotification(
            req.user.id,
            `Order ${orderNumber} Created`,
            `Your order totaling ₹${calc.totalAmount.toLocaleString('en-IN')} has been recorded.`,
            'order',
          );
        }
        db.exec('COMMIT');
      } catch (innerErr) {
        db.exec('ROLLBACK');
        throw innerErr;
      }

      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      res.status(201).json({
        order: mapOrder(orderRow),
        razorpay:
          paymentMethod === 'razorpay'
            ? {
                mode: razorpayMode,
                keyId: process.env.RAZORPAY_KEY_ID || null,
                razorpayOrderId,
                amountPaise,
                currency: 'INR',
              }
            : null,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create order' });
    }
  });

  app.post('/api/payments/razorpay/test-token', (req: Request, res: Response) => {
    if (process.env.RAZORPAY_KEY_SECRET) {
      res.status(403).json({ error: 'Test payment token disabled when live Razorpay keys are active' });
      return;
    }
    const orderId = cleanStr(req.body?.orderId, 120);
    const outcome = req.body?.outcome === 'fail' ? 'fail' : 'success';
    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as
      | Record<string, unknown>
      | undefined;
    if (!orderRow || !orderRow.razorpayOrderId) {
      res.status(404).json({ error: 'Order not found for payment' });
      return;
    }
    if (outcome === 'fail') {
      db.prepare('UPDATE orders SET paymentStatus = ?, updatedAt = ? WHERE id = ?').run(
        'failed',
        new Date().toISOString(),
        orderId,
      );
      res.json({ verified: false, status: 'failed' });
      return;
    }
    const paymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
    const signature = crypto
      .createHmac('sha256', TEST_RAZORPAY_SECRET)
      .update(`${String(orderRow.razorpayOrderId)}|${paymentId}`)
      .digest('hex');
    res.json({
      razorpay_order_id: String(orderRow.razorpayOrderId),
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    });
  });

  app.post('/api/payments/razorpay/verify', (req: Request, res: Response) => {
    const orderId = cleanStr(req.body?.orderId, 120);
    const rpOrderId = cleanStr(req.body?.razorpay_order_id, 120);
    const rpPaymentId = cleanStr(req.body?.razorpay_payment_id, 120);
    const rpSignature = cleanStr(req.body?.razorpay_signature, 200);

    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as
      | Record<string, unknown>
      | undefined;
    if (!orderRow) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    if (orderRow.paymentStatus === 'paid') {
      res.json({ ok: true, order: mapOrder(orderRow), duplicate: true });
      return;
    }
    if (!rpOrderId || !rpPaymentId || !rpSignature || rpOrderId !== orderRow.razorpayOrderId) {
      res.status(400).json({ error: 'Invalid Razorpay payment payload' });
      return;
    }

    const secret = process.env.RAZORPAY_KEY_SECRET || TEST_RAZORPAY_SECRET;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${rpOrderId}|${rpPaymentId}`)
      .digest('hex');
    const a = Buffer.from(rpSignature, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      db.prepare('UPDATE orders SET paymentStatus = ?, updatedAt = ? WHERE id = ?').run(
        'failed',
        new Date().toISOString(),
        orderId,
      );
      res.status(400).json({ error: 'Payment signature verification failed' });
      return;
    }

    const now = new Date().toISOString();
    const order = mapOrder(orderRow);
    const history = [
      ...order.statusHistory,
      {
        status: 'Confirmed' as OrderStatus,
        note: `Payment verified (${rpPaymentId})`,
        actor: 'Razorpay Verification',
        timestamp: now,
      },
    ];

    db.prepare(
      `UPDATE orders SET paymentStatus = 'paid', razorpayPaymentId = ?, orderStatus = 'Confirmed', statusHistoryJson = ?, updatedAt = ? WHERE id = ?`,
    ).run(rpPaymentId, JSON.stringify(history), now, orderId);

    const updatedRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
    res.json({ ok: true, order: mapOrder(updatedRow) });
  });

  app.post('/api/payments/razorpay/webhook', (req: Request, res: Response) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      res.status(503).json({ error: 'Webhook secret not configured' });
      return;
    }
    const sig = cleanStr(req.headers['x-razorpay-signature'], 200);
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(400).json({ error: 'Invalid webhook signature' });
      return;
    }
    const event = req.body?.event;
    if (event === 'payment.captured') {
      const rpOrderId = cleanStr(req.body?.payload?.payment?.entity?.order_id, 120);
      const rpPaymentId = cleanStr(req.body?.payload?.payment?.entity?.id, 120);
      if (rpOrderId && rpPaymentId) {
        db.prepare(
          `UPDATE orders SET paymentStatus = 'paid', razorpayPaymentId = ?, orderStatus = 'Confirmed', updatedAt = ? WHERE razorpayOrderId = ? AND paymentStatus != 'paid'`,
        ).run(rpPaymentId, new Date().toISOString(), rpOrderId);
      }
    }
    res.json({ received: true });
  });

  app.get('/api/account/orders', requireAuth, (req: AuthedRequest, res: Response) => {
    const userEmail = req.user!.email || '';
    const rows = db
      .prepare('SELECT * FROM orders WHERE userId = ? OR (? != \'\' AND LOWER(customerEmail) = LOWER(?)) ORDER BY createdAt DESC')
      .all(req.user!.id, userEmail, userEmail);
    res.json({ orders: rows.map((r) => mapOrder(r as Record<string, unknown>)) });
  });

  app.get('/api/account/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 30')
      .all(req.user!.id);
    res.json({ notifications: rows });
  });

  app.post('/api/account/notifications/read', requireAuth, (req: AuthedRequest, res: Response) => {
    db.prepare('UPDATE notifications SET read = 1 WHERE userId = ?').run(req.user!.id);
    res.json({ ok: true });
  });

  app.get('/api/orders/track', (req: Request, res: Response) => {
    const orderNumber = cleanStr(req.query.orderNumber, 60).toUpperCase();
    const contact = cleanStr(req.query.contact, 180).toLowerCase();
    if (!orderNumber || !contact) {
      res.status(400).json({ error: 'Order number and phone/email are required' });
      return;
    }
    const row = db
      .prepare('SELECT * FROM orders WHERE UPPER(orderNumber) = ?')
      .get(orderNumber) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Order not found. Check your order number and contact details.' });
      return;
    }
    const order = mapOrder(row);
    const phoneMatch = order.customerPhone.replace(/\D/g, '').endsWith(contact.replace(/\D/g, '')) && contact.replace(/\D/g, '').length >= 6;
    const emailMatch = order.customerEmail.toLowerCase() === contact;
    if (!phoneMatch && !emailMatch) {
      res.status(404).json({ error: 'Order not found. Check your order number and contact details.' });
      return;
    }
    res.json({ order });
  });

  // ---------------- SERVICE ENQUIRIES & UPLOADS ----------------
  app.post('/api/enquiries', optionalAuth, (req: AuthedRequest, res: Response) => {
    const customerName = cleanStr(req.body?.customerName, 120);
    const phone = cleanStr(req.body?.phone, 25);
    const email = cleanStr(req.body?.email, 180);
    const serviceId = cleanStr(req.body?.serviceId, 120) || null;
    const serviceTitle = cleanStr(req.body?.serviceTitle, 140) || 'General Construction Enquiry';
    const projectLocation = cleanStr(req.body?.projectLocation, 200);
    const projectDescription = cleanStr(req.body?.projectDescription, 2000);
    const estimatedBudget = cleanStr(req.body?.estimatedBudget, 80);
    const preferredDate = cleanStr(req.body?.preferredDate, 40);
    const attachments = Array.isArray(req.body?.attachments)
      ? req.body.attachments.filter((u: unknown) => typeof u === 'string' && u.startsWith('/uploads/')).slice(0, 6)
      : [];

    if (customerName.length < 2 || phone.length < 8 || !isValidEmail(email)) {
      res.status(400).json({ error: 'Valid name, phone number, and email are required' });
      return;
    }
    if (projectLocation.length < 2 || projectDescription.length < 10) {
      res.status(400).json({ error: 'Please include project location and a brief project description' });
      return;
    }

    const now = new Date().toISOString();
    const id = `enq-${crypto.randomUUID()}`;
    const enquiryNumber = `ENQ-${now.slice(0, 10).replace(/-/g, '')}-${crypto.randomInt(1000, 9999)}`;

    db.prepare(
      `INSERT INTO enquiries (
        id, enquiryNumber, userId, customerName, phone, email, serviceId, serviceTitle,
        projectLocation, projectDescription, estimatedBudget, preferredDate, attachmentsJson,
        status, assignedTo, estimatedQuote, internalNotes, communicationLogJson, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', '', NULL, '', '[]', ?, ?)`,
    ).run(
      id,
      enquiryNumber,
      req.user?.id ?? null,
      customerName,
      phone,
      email,
      serviceId,
      serviceTitle,
      projectLocation,
      projectDescription,
      estimatedBudget,
      preferredDate,
      JSON.stringify(attachments),
      now,
      now,
    );

    const row = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ enquiry: mapEnquiry(row) });
  });

  app.post('/api/upload', (req: Request, res: Response) => {
    const ipKey = `upl:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 40, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Upload rate limit exceeded' });
      return;
    }
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Unsupported file type. Upload JPEG, PNG, WebP, or PDF.' });
      return;
    }
    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'File size exceeds 5MB limit' });
      return;
    }

    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'application/pdf': '.pdf',
    };
    const fileName = `${Date.now()}-${crypto.randomUUID()}${extMap[mime]}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, fileName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path' });
      return;
    }
    fs.writeFileSync(resolvedPath, buffer);
    res.status(201).json({ url: `/uploads/${fileName}` });
  });

  // ---------------- ADMIN BOOTSTRAP & LOGIN ----------------
  function timingSafeStringMatch(aStr: string, bStr: string): boolean {
    const aHash = crypto.createHash('sha256').update(aStr, 'utf8').digest();
    const bHash = crypto.createHash('sha256').update(bStr, 'utf8').digest();
    return crypto.timingSafeEqual(aHash, bHash);
  }

  function getEnvAdminPasscode(): string {
    return typeof process.env.ADMIN_PASSCODE === 'string' ? process.env.ADMIN_PASSCODE.trim() : '';
  }

  function isValidAdminPasscode(code: string): boolean {
    return /^\d{5,6}$/.test(code);
  }

  app.get('/api/admin/bootstrap-status', (_req: Request, res: Response) => {
    const envPasscode = getEnvAdminPasscode();
    const count = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'super_admin'").get() as { c: number }).c;
    res.json({
      needsSetup: !envPasscode && count === 0,
      requiresSetupKey: !envPasscode && Boolean(process.env.ADMIN_SETUP_KEY),
      envManaged: Boolean(envPasscode),
    });
  });

  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    const ipKey = `admboot:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 15, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many setup attempts. Please wait before trying again.' });
      return;
    }

    if (getEnvAdminPasscode()) {
      res.status(403).json({ error: 'Admin passcode is managed via server secrets. Please unlock with your passcode.' });
      return;
    }

    if (process.env.ADMIN_SETUP_KEY) {
      const providedKey = typeof req.body?.setupKey === 'string' ? req.body.setupKey : '';
      if (!timingSafeStringMatch(providedKey, process.env.ADMIN_SETUP_KEY)) {
        res.status(403).json({ error: 'Invalid Admin Setup Key' });
        return;
      }
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!isValidAdminPasscode(passcode)) {
      res.status(400).json({ error: 'Please choose a 5 or 6 digit numeric passcode' });
      return;
    }

    const now = new Date().toISOString();
    const id = `adm-${crypto.randomUUID()}`;
    const baseUsername = 'admin';
    const existingUsername = db.prepare('SELECT id FROM users WHERE LOWER(username) = ?').get(baseUsername);
    const username = existingUsername ? `admin_${crypto.randomBytes(2).toString('hex')}` : baseUsername;

    db.exec('BEGIN IMMEDIATE');
    try {
      const existingCount = (
        db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'super_admin'").get() as { c: number }
      ).c;
      if (existingCount > 0) {
        db.exec('ROLLBACK');
        res.status(403).json({ error: 'Admin passcode is already set. Please sign in.' });
        return;
      }

      db.prepare(
        `INSERT INTO users (id, name, username, email, phone, passwordHash, role, status, addressesJson, wishlistJson, createdAt, updatedAt)
         VALUES (?, 'Administrator', ?, '', '', ?, 'super_admin', 'active', '[]', '[]', ?, ?)`,
      ).run(id, username, hashPassword(passcode), now, now);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to save admin passcode' });
      return;
    }

    recordAuditLog({ id, username, role: 'super_admin' }, 'BOOTSTRAP_SUPER_ADMIN', 'user', id, 'Initial Admin passcode claimed');
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    const token = signToken(id, 'super_admin');
    res.status(201).json({ token, user: mapUser(row) });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ipKey = `admlog:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 15, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait before trying again.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const envPasscode = getEnvAdminPasscode();

    if (envPasscode) {
      if (!passcode || !timingSafeStringMatch(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid admin passcode' });
        return;
      }

      let row = db
        .prepare("SELECT * FROM users WHERE role = 'super_admin' ORDER BY createdAt ASC LIMIT 1")
        .get() as Record<string, unknown> | undefined;

      if (!row) {
        const now = new Date().toISOString();
        const id = `adm-${crypto.randomUUID()}`;
        const existingUsername = db.prepare('SELECT id FROM users WHERE LOWER(username) = ?').get('admin');
        const username = existingUsername ? `admin_${crypto.randomBytes(2).toString('hex')}` : 'admin';
        db.prepare(
          `INSERT INTO users (id, name, username, email, phone, passwordHash, role, status, addressesJson, wishlistJson, createdAt, updatedAt)
           VALUES (?, 'Administrator', ?, '', '', 'env-managed', 'super_admin', 'active', '[]', '[]', ?, ?)`,
        ).run(id, username, now, now);
        row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
      }

      const user = mapUser(row);
      if (user.status !== 'active') {
        res.status(403).json({ error: 'Administrator account is disabled' });
        return;
      }
      recordAuditLog(user, 'ADMIN_LOGIN', 'user', user.id, 'Signed in with admin passcode');
      const token = signToken(user.id, user.role);
      res.json({ token, user });
      return;
    }

    if (!isValidAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid admin passkey' });
      return;
    }

    const row = db
      .prepare("SELECT * FROM users WHERE role = 'super_admin' AND status = 'active' ORDER BY createdAt ASC LIMIT 1")
      .get() as Record<string, unknown> | undefined;

    if (!row || !verifyPassword(passcode, String(row.passwordHash))) {
      res.status(401).json({ error: 'Invalid admin passkey' });
      return;
    }

    const user = mapUser(row);
    recordAuditLog(user, 'ADMIN_LOGIN', 'user', user.id, 'Signed in with admin passkey');
    const token = signToken(user.id, user.role);
    res.json({ token, user });
  });

  app.put('/api/admin/passcode', requireRole(['super_admin']), (req: AuthedRequest, res: Response) => {
    if (getEnvAdminPasscode()) {
      res.status(403).json({
        error: 'Admin passkey is managed by the ADMIN_PASSCODE secret in Settings -> Secrets.',
      });
      return;
    }
    const currentPasscode =
      typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode.trim() : '';
    const newPasscode =
      typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';

    if (!isValidAdminPasscode(newPasscode)) {
      res.status(400).json({ error: 'New passkey must be 5 or 6 numeric digits' });
      return;
    }

    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as
      | Record<string, unknown>
      | undefined;
    if (!row || !verifyPassword(currentPasscode, String(row.passwordHash))) {
      res.status(401).json({ error: 'Current passkey is incorrect' });
      return;
    }

    db.prepare('UPDATE users SET passwordHash = ?, updatedAt = ? WHERE id = ?').run(
      hashPassword(newPasscode),
      new Date().toISOString(),
      req.user!.id,
    );
    recordAuditLog(req.user!, 'UPDATE_ADMIN_PASSCODE', 'user', req.user!.id, 'Admin passkey updated');
    res.json({ ok: true });
  });

  // ---------------- ADMIN PROTECTED ROUTES ----------------
  const adminGuard = requireRole(['super_admin', 'admin', 'staff']);
  const managerGuard = requireRole(['super_admin', 'admin']);
  const superAdminGuard = requireRole(['super_admin']);

  app.get('/api/admin/stats', adminGuard, (_req: AuthedRequest, res: Response) => {
    const totalProducts = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
    const totalServices = (db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number }).c;
    const totalOrders = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
    const pendingOrders = (
      db.prepare("SELECT COUNT(*) as c FROM orders WHERE orderStatus IN ('Pending','Confirmed','Processing','Packed','Shipped')").get() as {
        c: number;
      }
    ).c;
    const completedOrders = (
      db.prepare("SELECT COUNT(*) as c FROM orders WHERE orderStatus = 'Delivered'").get() as { c: number }
    ).c;
    const totalCustomers = (
      db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'").get() as { c: number }
    ).c;
    const newEnquiries = (
      db.prepare("SELECT COUNT(*) as c FROM enquiries WHERE status = 'New'").get() as { c: number }
    ).c;
    const revRow = db
      .prepare("SELECT COALESCE(SUM(totalAmount), 0) as rev FROM orders WHERE orderStatus != 'Cancelled'")
      .get() as { rev: number };
    const lowStockProducts = (
      db.prepare('SELECT COUNT(*) as c FROM products WHERE stock <= lowStockThreshold').get() as { c: number }
    ).c;

    const allOrders = db.prepare('SELECT * FROM orders ORDER BY createdAt ASC').all().map((r) => mapOrder(r as Record<string, unknown>));
    const monthlyMap = new Map<string, { revenue: number; orders: number }>();
    const statusMap = new Map<string, number>();
    const prodSalesMap = new Map<string, { soldQty: number; revenue: number }>();

    for (const o of allOrders) {
      statusMap.set(o.orderStatus, (statusMap.get(o.orderStatus) || 0) + 1);
      if (o.orderStatus !== 'Cancelled') {
        const ym = o.createdAt.slice(0, 7);
        const cur = monthlyMap.get(ym) || { revenue: 0, orders: 0 };
        cur.revenue += o.totalAmount;
        cur.orders += 1;
        monthlyMap.set(ym, cur);

        for (const item of o.items) {
          const pCur = prodSalesMap.get(item.name) || { soldQty: 0, revenue: 0 };
          pCur.soldQty += item.quantity;
          pCur.revenue += item.lineTotal;
          prodSalesMap.set(item.name, pCur);
        }
      }
    }

    const stats: AdminDashboardStats = {
      totalProducts,
      totalServices,
      totalOrders,
      pendingOrders,
      completedOrders,
      totalCustomers,
      newEnquiries,
      totalRevenue: Math.round(revRow.rev * 100) / 100,
      lowStockProducts,
      monthlySales: Array.from(monthlyMap.entries()).map(([month, v]) => ({
        month,
        revenue: Math.round(v.revenue),
        orders: v.orders,
      })),
      orderStatusBreakdown: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      topProducts: Array.from(prodSalesMap.entries())
        .map(([name, v]) => ({ name, soldQty: v.soldQty, revenue: Math.round(v.revenue) }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6),
    };

    res.json(stats);
  });

  // Products Admin CRUD
  app.get('/api/admin/products', adminGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM products ORDER BY updatedAt DESC').all();
    res.json({ products: rows.map((r) => mapProduct(r as Record<string, unknown>)) });
  });

  app.post('/api/admin/products', adminGuard, (req: AuthedRequest, res: Response) => {
    const name = cleanStr(req.body?.name, 160);
    const categoryId = cleanStr(req.body?.categoryId, 80);
    const brand = cleanStr(req.body?.brand, 80);
    const sku = cleanStr(req.body?.sku, 60).toUpperCase();
    const price = Number(req.body?.price);
    const originalPrice = req.body?.originalPrice ? Number(req.body.originalPrice) : null;
    const unit = cleanStr(req.body?.unit, 30) || 'Piece';
    const stock = Math.max(0, Math.floor(Number(req.body?.stock) || 0));
    const lowStockThreshold = Math.max(1, Math.floor(Number(req.body?.lowStockThreshold) || 20));
    const description = cleanStr(req.body?.description, 3000);
    const images = Array.isArray(req.body?.images) ? req.body.images.slice(0, 8) : [];
    const specs = Array.isArray(req.body?.specs) ? req.body.specs.slice(0, 15) : [];
    const featured = req.body?.featured ? 1 : 0;
    const bestSeller = req.body?.bestSeller ? 1 : 0;
    const active = req.body?.active === false ? 0 : 1;

    if (!name || !categoryId || !sku || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Name, category, SKU, and valid price are required' });
      return;
    }

    const now = new Date().toISOString();
    const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`;

    try {
      db.prepare(
        `INSERT INTO products (
          id, name, slug, description, categoryId, brand, sku, price, originalPrice,
          unit, stock, lowStockThreshold, imagesJson, specsJson, rating, reviewCount,
          featured, bestSeller, active, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4.8, 12, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        name,
        slug,
        description,
        categoryId,
        brand,
        sku,
        price,
        originalPrice,
        unit,
        stock,
        lowStockThreshold,
        JSON.stringify(images),
        JSON.stringify(specs),
        featured,
        bestSeller,
        active,
        now,
        now,
      );
      db.prepare(
        'INSERT INTO inventory_transactions (id, productId, productName, changeQty, previousStock, newStock, reason, actorEmail, createdAt) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)',
      ).run(`inv-${crypto.randomUUID()}`, id, name, stock, stock, 'Initial stock', req.user!.username, now);
      recordAuditLog(req.user!, 'CREATE_PRODUCT', 'product', id, `Created ${name} (₹${price})`);
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>;
      res.status(201).json({ product: mapProduct(row) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'SKU must be unique' });
    }
  });

  app.put('/api/admin/products/:id', adminGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 120);
    const existingRow = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existingRow) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const prev = mapProduct(existingRow);
    const now = new Date().toISOString();

    const name = cleanStr(req.body?.name, 160) || prev.name;
    const categoryId = cleanStr(req.body?.categoryId, 80) || prev.categoryId;
    const brand = req.body?.brand !== undefined ? cleanStr(req.body.brand, 80) : prev.brand;
    const sku = cleanStr(req.body?.sku, 60).toUpperCase() || prev.sku;
    const price = req.body?.price !== undefined ? Number(req.body.price) : prev.price;
    const originalPrice =
      req.body?.originalPrice !== undefined
        ? req.body.originalPrice === null || req.body.originalPrice === ''
          ? null
          : Number(req.body.originalPrice)
        : prev.originalPrice;
    const unit = cleanStr(req.body?.unit, 30) || prev.unit;
    const stock = req.body?.stock !== undefined ? Math.max(0, Math.floor(Number(req.body.stock))) : prev.stock;
    const lowStockThreshold =
      req.body?.lowStockThreshold !== undefined ? Math.max(1, Math.floor(Number(req.body.lowStockThreshold))) : prev.lowStockThreshold;
    const description = req.body?.description !== undefined ? cleanStr(req.body.description, 3000) : prev.description;
    const images = Array.isArray(req.body?.images) ? req.body.images.slice(0, 8) : prev.images;
    const specs = Array.isArray(req.body?.specs) ? req.body.specs.slice(0, 15) : prev.specs;
    const featured = req.body?.featured !== undefined ? (req.body.featured ? 1 : 0) : prev.featured ? 1 : 0;
    const bestSeller = req.body?.bestSeller !== undefined ? (req.body.bestSeller ? 1 : 0) : prev.bestSeller ? 1 : 0;
    const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : prev.active ? 1 : 0;

    db.prepare(
      `UPDATE products SET name = ?, description = ?, categoryId = ?, brand = ?, sku = ?,
       price = ?, originalPrice = ?, unit = ?, stock = ?, lowStockThreshold = ?,
       imagesJson = ?, specsJson = ?, featured = ?, bestSeller = ?, active = ?, updatedAt = ?
       WHERE id = ?`,
    ).run(
      name,
      description,
      categoryId,
      brand,
      sku,
      price,
      originalPrice,
      unit,
      stock,
      lowStockThreshold,
      JSON.stringify(images),
      JSON.stringify(specs),
      featured,
      bestSeller,
      active,
      now,
      id,
    );

    if (stock !== prev.stock) {
      db.prepare(
        'INSERT INTO inventory_transactions (id, productId, productName, changeQty, previousStock, newStock, reason, actorEmail, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      ).run(
        `inv-${crypto.randomUUID()}`,
        id,
        name,
        stock - prev.stock,
        prev.stock,
        stock,
        cleanStr(req.body?.stockReason, 120) || 'Admin stock update',
        req.user!.username,
        now,
      );
    }

    recordAuditLog(
      req.user!,
      'UPDATE_PRODUCT',
      'product',
      id,
      `Updated ${name} (Price: ₹${prev.price} -> ₹${price}, Stock: ${prev.stock} -> ${stock})`,
    );
    const updatedRow = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ product: mapProduct(updatedRow) });
  });

  app.delete('/api/admin/products/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 120);
    const row = db.prepare('SELECT name FROM products WHERE id = ?').get(id) as { name: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    recordAuditLog(req.user!, 'DELETE_PRODUCT', 'product', id, `Deleted ${row.name}`);
    res.json({ ok: true });
  });

  // Categories Admin CRUD
  app.get('/api/admin/categories', adminGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM categories ORDER BY sortOrder ASC, name ASC').all();
    res.json({ categories: rows.map((r) => mapCategory(r as Record<string, unknown>)) });
  });

  app.post('/api/admin/categories', managerGuard, (req: AuthedRequest, res: Response) => {
    const name = cleanStr(req.body?.name, 100);
    if (!name) {
      res.status(400).json({ error: 'Category name is required' });
      return;
    }
    const id = slugify(name);
    const now = new Date().toISOString();
    const maxOrderRow = db.prepare('SELECT COALESCE(MAX(sortOrder), 0) as m FROM categories').get() as { m: number };
    db.prepare(
      'INSERT INTO categories (id, name, slug, description, iconKey, imageUrl, sortOrder, active, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)',
    ).run(
      id,
      name,
      id,
      cleanStr(req.body?.description, 400),
      cleanStr(req.body?.iconKey, 40) || 'cement',
      cleanStr(req.body?.imageUrl, 300),
      Number(req.body?.sortOrder ?? maxOrderRow.m + 1),
      now,
    );
    recordAuditLog(req.user!, 'CREATE_CATEGORY', 'category', id, `Created category ${name}`);
    const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ category: mapCategory(row) });
  });

  app.put('/api/admin/categories/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 100);
    const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    const prev = mapCategory(row);
    db.prepare(
      'UPDATE categories SET name = ?, description = ?, iconKey = ?, imageUrl = ?, sortOrder = ?, active = ? WHERE id = ?',
    ).run(
      cleanStr(req.body?.name, 100) || prev.name,
      req.body?.description !== undefined ? cleanStr(req.body.description, 400) : prev.description,
      cleanStr(req.body?.iconKey, 40) || prev.iconKey,
      req.body?.imageUrl !== undefined ? cleanStr(req.body.imageUrl, 300) : prev.imageUrl,
      req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : prev.sortOrder,
      req.body?.active !== undefined ? (req.body.active ? 1 : 0) : prev.active ? 1 : 0,
      id,
    );
    const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ category: mapCategory(updated) });
  });

  app.delete('/api/admin/categories/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 100);
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    recordAuditLog(req.user!, 'DELETE_CATEGORY', 'category', id, 'Deleted category');
    res.json({ ok: true });
  });

  // Services Admin CRUD
  app.get('/api/admin/services', adminGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM services ORDER BY sortOrder ASC, createdAt DESC').all();
    res.json({ services: rows.map((r) => mapService(r as Record<string, unknown>)) });
  });

  app.post('/api/admin/services', adminGuard, (req: AuthedRequest, res: Response) => {
    const title = cleanStr(req.body?.title, 140);
    const shortDescription = cleanStr(req.body?.shortDescription, 400);
    const fullDescription = cleanStr(req.body?.fullDescription, 3000) || shortDescription;
    if (!title || !shortDescription) {
      res.status(400).json({ error: 'Service title and description are required' });
      return;
    }
    const id = `srv-${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${slugify(title)}-${crypto.randomBytes(2).toString('hex')}`;
    const now = new Date().toISOString();
    const pricingType = ['fixed', 'starting', 'custom'].includes(req.body?.pricingType)
      ? req.body.pricingType
      : 'custom';
    const price = pricingType === 'custom' || !req.body?.price ? null : Number(req.body.price);

    db.prepare(
      `INSERT INTO services (
        id, title, slug, shortDescription, fullDescription, pricingType, price,
        unitLabel, iconKey, imageUrl, featuresJson, featured, active, sortOrder, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      title,
      slug,
      shortDescription,
      fullDescription,
      pricingType,
      price,
      cleanStr(req.body?.unitLabel, 60),
      cleanStr(req.body?.iconKey, 40) || 'supply',
      cleanStr(req.body?.imageUrl, 300),
      JSON.stringify(Array.isArray(req.body?.features) ? req.body.features.slice(0, 10) : []),
      req.body?.featured === false ? 0 : 1,
      req.body?.active === false ? 0 : 1,
      Number(req.body?.sortOrder ?? 10),
      now,
      now,
    );
    recordAuditLog(req.user!, 'CREATE_SERVICE', 'service', id, `Created service ${title}`);
    const row = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ service: mapService(row) });
  });

  app.put('/api/admin/services/:id', adminGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 120);
    const row = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    const prev = mapService(row);
    const pricingType = ['fixed', 'starting', 'custom'].includes(req.body?.pricingType)
      ? req.body.pricingType
      : prev.pricingType;
    const price =
      pricingType === 'custom'
        ? null
        : req.body?.price !== undefined
          ? req.body.price === null || req.body.price === ''
            ? null
            : Number(req.body.price)
          : prev.price;

    db.prepare(
      `UPDATE services SET title = ?, shortDescription = ?, fullDescription = ?, pricingType = ?,
       price = ?, unitLabel = ?, iconKey = ?, imageUrl = ?, featuresJson = ?,
       featured = ?, active = ?, sortOrder = ?, updatedAt = ? WHERE id = ?`,
    ).run(
      cleanStr(req.body?.title, 140) || prev.title,
      req.body?.shortDescription !== undefined ? cleanStr(req.body.shortDescription, 400) : prev.shortDescription,
      req.body?.fullDescription !== undefined ? cleanStr(req.body.fullDescription, 3000) : prev.fullDescription,
      pricingType,
      price,
      req.body?.unitLabel !== undefined ? cleanStr(req.body.unitLabel, 60) : prev.unitLabel,
      cleanStr(req.body?.iconKey, 40) || prev.iconKey,
      req.body?.imageUrl !== undefined ? cleanStr(req.body.imageUrl, 300) : prev.imageUrl,
      JSON.stringify(Array.isArray(req.body?.features) ? req.body.features.slice(0, 10) : prev.features),
      req.body?.featured !== undefined ? (req.body.featured ? 1 : 0) : prev.featured ? 1 : 0,
      req.body?.active !== undefined ? (req.body.active ? 1 : 0) : prev.active ? 1 : 0,
      req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : prev.sortOrder,
      new Date().toISOString(),
      id,
    );
    recordAuditLog(req.user!, 'UPDATE_SERVICE', 'service', id, `Updated service ${prev.title}`);
    const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ service: mapService(updated) });
  });

  app.delete('/api/admin/services/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 120);
    db.prepare('DELETE FROM services WHERE id = ?').run(id);
    recordAuditLog(req.user!, 'DELETE_SERVICE', 'service', id, 'Deleted service');
    res.json({ ok: true });
  });

  // Orders Management
  app.get('/api/admin/orders', adminGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM orders ORDER BY createdAt DESC LIMIT 500').all();
    res.json({ orders: rows.map((r) => mapOrder(r as Record<string, unknown>)) });
  });

  app.patch('/api/admin/orders/:id', adminGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 120);
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    const prev = mapOrder(row);
    const now = new Date().toISOString();
    const validStatuses: OrderStatus[] = [
      'Pending',
      'Confirmed',
      'Processing',
      'Packed',
      'Shipped',
      'Delivered',
      'Cancelled',
    ];
    const nextStatus = validStatuses.includes(req.body?.orderStatus) ? req.body.orderStatus : prev.orderStatus;
    const nextPaymentStatus = ['pending', 'paid', 'failed', 'refunded'].includes(req.body?.paymentStatus)
      ? req.body.paymentStatus
      : prev.paymentStatus;
    const internalNotes =
      req.body?.internalNotes !== undefined ? cleanStr(req.body.internalNotes, 1000) : prev.internalNotes;

    const history = [...prev.statusHistory];
    if (nextStatus !== prev.orderStatus || req.body?.statusNote) {
      history.push({
        status: nextStatus,
        note: cleanStr(req.body?.statusNote, 300) || `Status updated to ${nextStatus}`,
        actor: req.user!.username,
        timestamp: now,
      });
    }

    db.prepare(
      'UPDATE orders SET orderStatus = ?, paymentStatus = ?, internalNotes = ?, statusHistoryJson = ?, updatedAt = ? WHERE id = ?',
    ).run(nextStatus, nextPaymentStatus, internalNotes, JSON.stringify(history), now, id);

    if (prev.userId && nextStatus !== prev.orderStatus) {
      createNotification(
        prev.userId,
        `Order ${prev.orderNumber}: ${nextStatus}`,
        `Your order status was updated to ${nextStatus}.`,
        'order',
      );
    }

    recordAuditLog(
      req.user!,
      'UPDATE_ORDER',
      'order',
      id,
      `Order ${prev.orderNumber}: ${prev.orderStatus} -> ${nextStatus}, payment=${nextPaymentStatus}`,
    );
    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ order: mapOrder(updated) });
  });

  // Enquiries Management
  app.get('/api/admin/enquiries', adminGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM enquiries ORDER BY createdAt DESC LIMIT 500').all();
    res.json({ enquiries: rows.map((r) => mapEnquiry(r as Record<string, unknown>)) });
  });

  app.patch('/api/admin/enquiries/:id', adminGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 120);
    const row = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Enquiry not found' });
      return;
    }
    const prev = mapEnquiry(row);
    const now = new Date().toISOString();
    const validStatuses: EnquiryStatus[] = ['New', 'Contacted', 'Quotation Sent', 'Approved', 'Rejected', 'Completed'];
    const status = validStatuses.includes(req.body?.status) ? req.body.status : prev.status;
    const assignedTo = req.body?.assignedTo !== undefined ? cleanStr(req.body.assignedTo, 120) : prev.assignedTo;
    const estimatedQuote =
      req.body?.estimatedQuote !== undefined
        ? req.body.estimatedQuote === null || req.body.estimatedQuote === ''
          ? null
          : Number(req.body.estimatedQuote)
        : prev.estimatedQuote;
    const internalNotes =
      req.body?.internalNotes !== undefined ? cleanStr(req.body.internalNotes, 1000) : prev.internalNotes;

    const commLog = [...prev.communicationLog];
    if (req.body?.communicationEntry) {
      commLog.push({
        note: cleanStr(req.body.communicationEntry, 500),
        actor: req.user!.username,
        timestamp: now,
      });
    }

    db.prepare(
      `UPDATE enquiries SET status = ?, assignedTo = ?, estimatedQuote = ?, internalNotes = ?, communicationLogJson = ?, updatedAt = ? WHERE id = ?`,
    ).run(status, assignedTo, estimatedQuote, internalNotes, JSON.stringify(commLog), now, id);

    recordAuditLog(req.user!, 'UPDATE_ENQUIRY', 'enquiry', id, `Enquiry ${prev.enquiryNumber} -> ${status}`);
    const updated = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ enquiry: mapEnquiry(updated) });
  });

  // Customers & Team RBAC
  app.get('/api/admin/customers', adminGuard, (_req: AuthedRequest, res: Response) => {
    const users = db
      .prepare("SELECT * FROM users WHERE role = 'customer' ORDER BY createdAt DESC")
      .all()
      .map((r) => mapUser(r as Record<string, unknown>));

    const orderAgg = db
      .prepare("SELECT userId, COUNT(*) as orderCount, COALESCE(SUM(totalAmount), 0) as totalSpent FROM orders WHERE userId IS NOT NULL AND orderStatus != 'Cancelled' GROUP BY userId")
      .all() as { userId: string; orderCount: number; totalSpent: number }[];
    const aggMap = new Map(orderAgg.map((a) => [a.userId, a]));

    res.json({
      customers: users.map((u) => ({
        ...u,
        orderCount: aggMap.get(u.id)?.orderCount ?? 0,
        totalSpent: Math.round((aggMap.get(u.id)?.totalSpent ?? 0) * 100) / 100,
      })),
    });
  });

  app.patch('/api/admin/customers/:id/status', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 120);
    const status = req.body?.status === 'disabled' ? 'disabled' : 'active';
    db.prepare("UPDATE users SET status = ?, updatedAt = ? WHERE id = ? AND role = 'customer'").run(
      status,
      new Date().toISOString(),
      id,
    );
    recordAuditLog(req.user!, 'UPDATE_CUSTOMER_STATUS', 'user', id, `Set status=${status}`);
    res.json({ ok: true });
  });

  app.get('/api/admin/team', managerGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare("SELECT * FROM users WHERE role IN ('super_admin', 'admin', 'staff') ORDER BY createdAt ASC")
      .all();
    res.json({ team: rows.map((r) => mapUser(r as Record<string, unknown>)) });
  });

  app.post('/api/admin/team', superAdminGuard, (req: AuthedRequest, res: Response) => {
    const name = cleanStr(req.body?.name, 100);
    const usernameInput = cleanStr(req.body?.username, 40).toLowerCase();
    const role = ['admin', 'staff'].includes(req.body?.role) ? req.body.role : 'staff';
    const passcodeRaw = typeof req.body?.passcode === 'string' ? req.body.passcode : req.body?.password;
    const passcode = typeof passcodeRaw === 'string' ? passcodeRaw.trim() : '';
    if (!name || !isValidAdminPasscode(passcode)) {
      res.status(400).json({ error: 'Full name and 5–6 digit passcode are required' });
      return;
    }
    const username =
      usernameInput && isValidUsername(usernameInput)
        ? usernameInput
        : `${slugify(name).slice(0, 24)}_${crypto.randomBytes(2).toString('hex')}`;
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(username) = ?').get(username);
    if (existing) {
      res.status(409).json({ error: 'This team member handle already exists' });
      return;
    }
    const adminRows = db
      .prepare("SELECT passwordHash FROM users WHERE role IN ('super_admin', 'admin', 'staff') AND status = 'active'")
      .all() as { passwordHash: string }[];
    if (adminRows.some((r) => verifyPassword(passcode, String(r.passwordHash)))) {
      res.status(409).json({ error: 'This passkey is already assigned to another team member' });
      return;
    }
    const now = new Date().toISOString();
    const id = `stf-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO users (id, name, username, email, phone, passwordHash, role, status, addressesJson, wishlistJson, createdAt, updatedAt)
       VALUES (?, ?, ?, '', '', ?, ?, 'active', '[]', '[]', ?, ?)`,
    ).run(id, name, username, hashPassword(passcode), role, now, now);
    recordAuditLog(req.user!, 'CREATE_TEAM_MEMBER', 'user', id, `Added ${name} as ${role}`);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ member: mapUser(row) });
  });

  // CMS: Banners, Projects, Testimonials, Coupons, Settings
  app.get('/api/admin/cms', adminGuard, (_req: AuthedRequest, res: Response) => {
    const banners = db.prepare('SELECT * FROM banners ORDER BY sortOrder ASC').all();
    const projects = db.prepare('SELECT * FROM projects ORDER BY createdAt DESC').all().map((r) => {
      const row = r as Record<string, unknown>;
      return { ...row, images: JSON.parse(String(row.imagesJson ?? '[]')), featured: Boolean(row.featured) };
    });
    const testimonials = db.prepare('SELECT * FROM testimonials ORDER BY createdAt DESC').all().map((r) => {
      const row = r as Record<string, unknown>;
      return { ...row, active: Boolean(row.active) };
    });
    const coupons = db.prepare('SELECT * FROM coupons ORDER BY code ASC').all().map((r) => {
      const row = r as Record<string, unknown>;
      return { ...row, active: Boolean(row.active) };
    });
    res.json({ banners, projects, testimonials, coupons, settings: getSettings() });
  });

  app.post('/api/admin/banners', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = `ban-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      'INSERT INTO banners (id, title, subtitle, ctaPrimaryText, ctaPrimaryTarget, ctaSecondaryText, ctaSecondaryTarget, imageUrl, active, sortOrder) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(
      id,
      cleanStr(req.body?.title, 180),
      cleanStr(req.body?.subtitle, 400),
      cleanStr(req.body?.ctaPrimaryText, 50) || 'Explore Products',
      cleanStr(req.body?.ctaPrimaryTarget, 120) || '/products',
      cleanStr(req.body?.ctaSecondaryText, 50) || 'Explore Our Services',
      cleanStr(req.body?.ctaSecondaryTarget, 120) || '/services',
      cleanStr(req.body?.imageUrl, 300) || '/src/assets/images/hero_prabha_villa_1796630754124.jpg',
      req.body?.active === false ? 0 : 1,
      Number(req.body?.sortOrder ?? 1),
    );
    recordAuditLog(req.user!, 'CREATE_BANNER', 'banner', id, 'Created hero banner');
    res.status(201).json({ ok: true, id });
  });

  app.put('/api/admin/banners/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = cleanStr(req.params.id, 100);
    db.prepare(
      'UPDATE banners SET title = ?, subtitle = ?, ctaPrimaryText = ?, ctaPrimaryTarget = ?, ctaSecondaryText = ?, ctaSecondaryTarget = ?, imageUrl = ?, active = ?, sortOrder = ? WHERE id = ?',
    ).run(
      cleanStr(req.body?.title, 180),
      cleanStr(req.body?.subtitle, 400),
      cleanStr(req.body?.ctaPrimaryText, 50),
      cleanStr(req.body?.ctaPrimaryTarget, 120),
      cleanStr(req.body?.ctaSecondaryText, 50),
      cleanStr(req.body?.ctaSecondaryTarget, 120),
      cleanStr(req.body?.imageUrl, 300),
      req.body?.active ? 1 : 0,
      Number(req.body?.sortOrder ?? 1),
      id,
    );
    recordAuditLog(req.user!, 'UPDATE_BANNER', 'banner', id, 'Updated hero banner');
    res.json({ ok: true });
  });

  app.delete('/api/admin/banners/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    db.prepare('DELETE FROM banners WHERE id = ?').run(cleanStr(req.params.id, 100));
    res.json({ ok: true });
  });

  app.post('/api/admin/projects', adminGuard, (req: AuthedRequest, res: Response) => {
    const id = `proj-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      'INSERT INTO projects (id, title, category, location, completionDate, description, beforeLabel, afterLabel, imagesJson, featured, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(
      id,
      cleanStr(req.body?.title, 160),
      cleanStr(req.body?.category, 60) || 'Construction',
      cleanStr(req.body?.location, 120),
      cleanStr(req.body?.completionDate, 60),
      cleanStr(req.body?.description, 1500),
      cleanStr(req.body?.beforeLabel, 60) || 'Before',
      cleanStr(req.body?.afterLabel, 60) || 'After',
      JSON.stringify(Array.isArray(req.body?.images) ? req.body.images.slice(0, 8) : []),
      req.body?.featured === false ? 0 : 1,
      new Date().toISOString(),
    );
    recordAuditLog(req.user!, 'CREATE_PROJECT', 'project', id, `Created project ${req.body?.title}`);
    res.status(201).json({ ok: true, id });
  });

  app.delete('/api/admin/projects/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    db.prepare('DELETE FROM projects WHERE id = ?').run(cleanStr(req.params.id, 100));
    res.json({ ok: true });
  });

  app.post('/api/admin/testimonials', adminGuard, (req: AuthedRequest, res: Response) => {
    const id = `test-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      'INSERT INTO testimonials (id, customerName, role, location, rating, quote, projectType, active, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)',
    ).run(
      id,
      cleanStr(req.body?.customerName, 120),
      cleanStr(req.body?.role, 120),
      cleanStr(req.body?.location, 100),
      Math.max(1, Math.min(5, Number(req.body?.rating ?? 5))),
      cleanStr(req.body?.quote, 600),
      cleanStr(req.body?.projectType, 100),
      new Date().toISOString(),
    );
    res.status(201).json({ ok: true, id });
  });

  app.delete('/api/admin/testimonials/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    db.prepare('DELETE FROM testimonials WHERE id = ?').run(cleanStr(req.params.id, 100));
    res.json({ ok: true });
  });

  app.post('/api/admin/coupons', managerGuard, (req: AuthedRequest, res: Response) => {
    const id = `coup-${crypto.randomUUID().slice(0, 8)}`;
    const code = cleanStr(req.body?.code, 30).toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Coupon code is required' });
      return;
    }
    db.prepare(
      'INSERT INTO coupons (id, code, discountType, discountValue, minOrderAmount, maxDiscount, active, expiresAt) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
    ).run(
      id,
      code,
      req.body?.discountType === 'flat' ? 'flat' : 'percent',
      Number(req.body?.discountValue || 5),
      Number(req.body?.minOrderAmount || 0),
      req.body?.maxDiscount ? Number(req.body.maxDiscount) : null,
      req.body?.expiresAt ? cleanStr(req.body.expiresAt, 40) : null,
    );
    recordAuditLog(req.user!, 'CREATE_COUPON', 'coupon', id, `Created coupon ${code}`);
    res.status(201).json({ ok: true, id });
  });

  app.delete('/api/admin/coupons/:id', managerGuard, (req: AuthedRequest, res: Response) => {
    db.prepare('DELETE FROM coupons WHERE id = ?').run(cleanStr(req.params.id, 100));
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', managerGuard, (req: AuthedRequest, res: Response) => {
    const current = getSettings();
    const merged: WebsiteSettings = {
      ...current,
      ...req.body,
      socialLinks: { ...current.socialLinks, ...(req.body?.socialLinks || {}) },
      sectionVisibility: { ...current.sectionVisibility, ...(req.body?.sectionVisibility || {}) },
    };
    db.prepare(
      'INSERT INTO website_settings (key, valueJson, updatedAt) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET valueJson = excluded.valueJson, updatedAt = excluded.updatedAt',
    ).run('main', JSON.stringify(merged), new Date().toISOString());
    recordAuditLog(req.user!, 'UPDATE_SETTINGS', 'website_settings', 'main', 'Updated website settings');
    res.json({ settings: merged });
  });

  app.get('/api/admin/inventory-transactions', adminGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM inventory_transactions ORDER BY createdAt DESC LIMIT 200').all();
    res.json({ transactions: rows });
  });

  app.get('/api/admin/audit-logs', managerGuard, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT 200').all();
    res.json({ logs: rows });
  });
}
