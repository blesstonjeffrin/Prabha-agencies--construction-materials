import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { WebsiteSettings } from '../src/types/domain.ts';

const DATA_DIR = path.resolve('data');
const UPLOADS_DIR = path.resolve('uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const DB_PATH = path.join(DATA_DIR, 'prabha.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    passwordHash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer',
    status TEXT NOT NULL DEFAULT 'active',
    addressesJson TEXT NOT NULL DEFAULT '[]',
    wishlistJson TEXT NOT NULL DEFAULT '[]',
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    iconKey TEXT NOT NULL DEFAULT 'cement',
    imageUrl TEXT NOT NULL DEFAULT '',
    sortOrder INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    categoryId TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    sku TEXT UNIQUE NOT NULL,
    price REAL NOT NULL,
    originalPrice REAL,
    unit TEXT NOT NULL DEFAULT 'Piece',
    stock INTEGER NOT NULL DEFAULT 0,
    lowStockThreshold INTEGER NOT NULL DEFAULT 20,
    imagesJson TEXT NOT NULL DEFAULT '[]',
    specsJson TEXT NOT NULL DEFAULT '[]',
    rating REAL NOT NULL DEFAULT 4.7,
    reviewCount INTEGER NOT NULL DEFAULT 100,
    featured INTEGER NOT NULL DEFAULT 0,
    bestSeller INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    shortDescription TEXT NOT NULL,
    fullDescription TEXT NOT NULL,
    pricingType TEXT NOT NULL DEFAULT 'custom',
    price REAL,
    unitLabel TEXT NOT NULL DEFAULT '',
    iconKey TEXT NOT NULL DEFAULT 'supply',
    imageUrl TEXT NOT NULL DEFAULT '',
    featuresJson TEXT NOT NULL DEFAULT '[]',
    featured INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    sortOrder INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS carts (
    userId TEXT PRIMARY KEY,
    itemsJson TEXT NOT NULL DEFAULT '[]',
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    orderNumber TEXT UNIQUE NOT NULL,
    userId TEXT,
    customerName TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    customerEmail TEXT NOT NULL,
    deliveryAddress TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pinCode TEXT NOT NULL,
    orderNotes TEXT NOT NULL DEFAULT '',
    itemsJson TEXT NOT NULL,
    subtotal REAL NOT NULL,
    discountAmount REAL NOT NULL DEFAULT 0,
    couponCode TEXT,
    deliveryCharge REAL NOT NULL DEFAULT 0,
    taxAmount REAL NOT NULL DEFAULT 0,
    totalAmount REAL NOT NULL,
    paymentMethod TEXT NOT NULL,
    paymentStatus TEXT NOT NULL DEFAULT 'pending',
    razorpayOrderId TEXT,
    razorpayPaymentId TEXT,
    orderStatus TEXT NOT NULL DEFAULT 'Pending',
    internalNotes TEXT NOT NULL DEFAULT '',
    statusHistoryJson TEXT NOT NULL DEFAULT '[]',
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id TEXT PRIMARY KEY,
    enquiryNumber TEXT UNIQUE NOT NULL,
    userId TEXT,
    customerName TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    serviceId TEXT,
    serviceTitle TEXT NOT NULL,
    projectLocation TEXT NOT NULL,
    projectDescription TEXT NOT NULL,
    estimatedBudget TEXT NOT NULL DEFAULT '',
    preferredDate TEXT NOT NULL DEFAULT '',
    attachmentsJson TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'New',
    assignedTo TEXT NOT NULL DEFAULT '',
    estimatedQuote REAL,
    internalNotes TEXT NOT NULL DEFAULT '',
    communicationLogJson TEXT NOT NULL DEFAULT '[]',
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    location TEXT NOT NULL,
    completionDate TEXT NOT NULL,
    description TEXT NOT NULL,
    beforeLabel TEXT NOT NULL DEFAULT 'Before',
    afterLabel TEXT NOT NULL DEFAULT 'Completed',
    imagesJson TEXT NOT NULL DEFAULT '[]',
    featured INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS testimonials (
    id TEXT PRIMARY KEY,
    customerName TEXT NOT NULL,
    role TEXT NOT NULL,
    location TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5,
    quote TEXT NOT NULL,
    projectType TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS banners (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    ctaPrimaryText TEXT NOT NULL,
    ctaPrimaryTarget TEXT NOT NULL,
    ctaSecondaryText TEXT NOT NULL,
    ctaSecondaryTarget TEXT NOT NULL,
    imageUrl TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    sortOrder INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS coupons (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    discountType TEXT NOT NULL,
    discountValue REAL NOT NULL,
    minOrderAmount REAL NOT NULL DEFAULT 0,
    maxDiscount REAL,
    active INTEGER NOT NULL DEFAULT 1,
    expiresAt TEXT
  );

  CREATE TABLE IF NOT EXISTS website_settings (
    key TEXT PRIMARY KEY,
    valueJson TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inventory_transactions (
    id TEXT PRIMARY KEY,
    productId TEXT NOT NULL,
    productName TEXT NOT NULL,
    changeQty INTEGER NOT NULL,
    previousStock INTEGER NOT NULL,
    newStock INTEGER NOT NULL,
    reason TEXT NOT NULL,
    actorEmail TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actorId TEXT,
    actorEmail TEXT NOT NULL,
    actorRole TEXT NOT NULL,
    action TEXT NOT NULL,
    entityType TEXT NOT NULL,
    entityId TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'system',
    read INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL
  );
`);

// Safe migration if users table existed without username column
{
  const cols = db.prepare('PRAGMA table_info(users)').all() as { name: string }[];
  if (!cols.some((c) => c.name === 'username')) {
    db.exec(`
      BEGIN IMMEDIATE;
      CREATE TABLE users_new (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        passwordHash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer',
        status TEXT NOT NULL DEFAULT 'active',
        addressesJson TEXT NOT NULL DEFAULT '[]',
        wishlistJson TEXT NOT NULL DEFAULT '[]',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
      INSERT INTO users_new (id, name, username, email, phone, passwordHash, role, status, addressesJson, wishlistJson, createdAt, updatedAt)
      SELECT id, name, email, email, phone, passwordHash, role, status, addressesJson, wishlistJson, createdAt, updatedAt FROM users;
      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;
      COMMIT;
    `);
  }
}

export const DEFAULT_SETTINGS: WebsiteSettings = {
  companyName: 'PRABHA AGENCIES',
  tagline: 'Build Your Dream With Quality You Can Trust',
  logoUrl: '',
  announcementText: 'Free Delivery on Orders Above ₹10,000',
  phone: '+91 98422 45678',
  whatsapp: '919842245678',
  email: 'sales@prabhaagencies.in',
  address: '142, Trichy Main Road, Salem, Tamil Nadu 636001',
  gstin: '33AABCP4821K1Z5',
  taxRatePercent: 18,
  freeDeliveryThreshold: 10000,
  standardDeliveryCharge: 450,
  codEnabled: true,
  enquiryCheckoutEnabled: true,
  razorpayEnabled: true,
  currencySymbol: '₹',
  maintenanceMode: false,
  aboutHeadline: 'Over Two Decades of Building Trust Across Tamil Nadu',
  aboutBody:
    'Prabha Agencies is a premier supplier of certified construction materials and end-to-end building solutions. From Grade-A OPC/PPC cement and Fe-550D TMT bars to turnkey villa construction, interiors, and structural remodeling, we partner with homeowners, architects, and contractors for punctual site delivery and transparent pricing.',
  footerText: '© 2026 Prabha Agencies. Certified Building Materials & Construction Services.',
  socialLinks: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
    linkedin: 'https://linkedin.com',
  },
  sectionVisibility: {
    categories: true,
    featuredProducts: true,
    bestSellers: true,
    latestProducts: true,
    services: true,
    whyChooseUs: true,
    projects: true,
    testimonials: true,
    offers: true,
    contactEnquiry: true,
  },
};

export function seedInitialData(): void {
  const now = new Date().toISOString();

  const existingSettings = db
    .prepare('SELECT key FROM website_settings WHERE key = ?')
    .get('main');
  if (!existingSettings) {
    db.prepare('INSERT INTO website_settings (key, valueJson, updatedAt) VALUES (?, ?, ?)').run(
      'main',
      JSON.stringify(DEFAULT_SETTINGS),
      now,
    );
  }

  const catCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  if (catCount === 0) {
    const initialCategories = [
      { id: 'cement', name: 'Cement', slug: 'cement', description: 'OPC 43/53 & PPC grade cements from top brands', iconKey: 'cement', imageUrl: '/src/assets/images/product_cement_bag_1796630755386.jpg', sortOrder: 1 },
      { id: 'steel-tmt', name: 'Steel & TMT Bars', slug: 'steel-tmt-bars', description: 'Fe-500D and Fe-550D earthquake-resistant TMT bars', iconKey: 'steel', imageUrl: '/src/assets/images/product_tmt_steel_1796630754916.jpg', sortOrder: 2 },
      { id: 'bricks-blocks', name: 'Bricks & Blocks', slug: 'bricks-blocks', description: 'First-quality red clay bricks, AAC blocks & fly ash bricks', iconKey: 'bricks', imageUrl: '/src/assets/images/product_red_bricks_1796630754543.jpg', sortOrder: 3 },
      { id: 'sand-aggregates', name: 'Sand & Aggregates', slug: 'sand-aggregates', description: 'Washed M-Sand, P-Sand & 20mm/12mm blue metal jelly', iconKey: 'sand', imageUrl: '', sortOrder: 4 },
      { id: 'plumbing', name: 'Plumbing Materials', slug: 'plumbing-materials', description: 'UPVC, CPVC pipes, water tanks & sanitary fittings', iconKey: 'plumbing', imageUrl: '', sortOrder: 5 },
      { id: 'electrical', name: 'Electrical Materials', slug: 'electrical-materials', description: 'FR-LSH copper wires, MCBs, modular switches & conduits', iconKey: 'electrical', imageUrl: '', sortOrder: 6 },
      { id: 'tiles-flooring', name: 'Tiles & Flooring', slug: 'tiles-flooring', description: 'Double-charge vitrified tiles, granite & anti-skid pavers', iconKey: 'tiles', imageUrl: '/src/assets/images/product_vitrified_tiles_1796630756343.jpg', sortOrder: 7 },
      { id: 'paints-finishes', name: 'Paints & Finishes', slug: 'paints-finishes', description: 'Luxury emulsions, weatherproof exteriors & waterproofing', iconKey: 'paints', imageUrl: '/src/assets/images/product_paint_bucket_1796630755521.jpg', sortOrder: 8 },
      { id: 'doors-windows', name: 'Doors & Windows', slug: 'doors-windows', description: 'Teakwood frames, flush doors & UPVC sliding windows', iconKey: 'doors', imageUrl: '', sortOrder: 9 },
      { id: 'hardware-tools', name: 'Hardware & Tools', slug: 'hardware-tools', description: 'Architectural locks, fasteners & power tools', iconKey: 'hardware', imageUrl: '', sortOrder: 10 },
      { id: 'roofing', name: 'Roofing Materials', slug: 'roofing-materials', description: 'Color-coated steel sheets, polycarbonate & clay tiles', iconKey: 'roofing', imageUrl: '', sortOrder: 11 },
      { id: 'equipment', name: 'Construction Equipment', slug: 'construction-equipment', description: 'Concrete vibrators, mixers, wheelbarrows & safety gear', iconKey: 'equipment', imageUrl: '', sortOrder: 12 },
    ];
    const stmt = db.prepare(
      'INSERT INTO categories (id, name, slug, description, iconKey, imageUrl, sortOrder, active, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)',
    );
    for (const c of initialCategories) {
      stmt.run(c.id, c.name, c.slug, c.description, c.iconKey, c.imageUrl, c.sortOrder, now);
    }
  }

  const prodCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  if (prodCount === 0) {
    const initialProducts = [
      {
        id: 'prod-ultratech-cement',
        name: 'UltraTech Premium Cement',
        slug: 'ultratech-premium-cement',
        description: 'High-strength Portland Pozzolana Cement (PPC) engineered for durable foundations, slabs, and crack-resistant plastering.',
        categoryId: 'cement',
        brand: 'UltraTech',
        sku: 'CEM-UT-001',
        price: 380,
        originalPrice: 400,
        unit: 'Bag',
        stock: 420,
        lowStockThreshold: 50,
        images: ['/src/assets/images/product_cement_bag_1796630755386.jpg'],
        specs: [
          { label: 'Grade', value: 'PPC (IS 1489 Part 1)' },
          { label: 'Pack Weight', value: '50 Kg Moisture-Proof Bag' },
          { label: 'Initial Setting Time', value: '140 Minutes' },
          { label: '28-Day Strength', value: '53+ MPa' },
        ],
        rating: 4.8,
        reviewCount: 1240,
        featured: 1,
        bestSeller: 1,
      },
      {
        id: 'prod-tata-tmt',
        name: 'TATA TMT Steel Bars',
        slug: 'tata-tmt-steel-bars',
        description: 'TATA Tiscon Fe-550D thermo-mechanically treated steel rebars with superior ductility, weldability, and seismic resistance.',
        categoryId: 'steel-tmt',
        brand: 'TATA Tiscon',
        sku: 'STL-TT-550',
        price: 520,
        originalPrice: 565,
        unit: 'Kg',
        stock: 3800,
        lowStockThreshold: 400,
        images: ['/src/assets/images/product_tmt_steel_1796630754916.jpg'],
        specs: [
          { label: 'Grade', value: 'Fe 550D Super Ductile' },
          { label: 'Diameter Options', value: '8mm, 10mm, 12mm, 16mm, 20mm' },
          { label: 'Standard Length', value: '12 Meters (40 Ft)' },
          { label: 'Certification', value: 'BIS IS 1786:2008' },
        ],
        rating: 4.7,
        reviewCount: 856,
        featured: 1,
        bestSeller: 1,
      },
      {
        id: 'prod-red-bricks',
        name: 'Red Bricks (First Quality)',
        slug: 'red-bricks-first-quality',
        description: 'Kiln-fired wire-cut chamber red clay bricks with uniform dimensions, low water absorption, and crisp metallic ring.',
        categoryId: 'bricks-blocks',
        brand: 'Prabha Kilns',
        sku: 'BRK-RC-101',
        price: 9,
        originalPrice: null,
        unit: 'Piece',
        stock: 25000,
        lowStockThreshold: 2000,
        images: ['/src/assets/images/product_red_bricks_1796630754543.jpg'],
        specs: [
          { label: 'Dimensions', value: '230 x 110 x 75 mm' },
          { label: 'Compressive Strength', value: '7.5 N/mm²' },
          { label: 'Water Absorption', value: '< 14%' },
          { label: 'Minimum Order', value: '500 Pieces' },
        ],
        rating: 4.6,
        reviewCount: 620,
        featured: 1,
        bestSeller: 1,
      },
      {
        id: 'prod-vitrified-tiles',
        name: 'Vitrified Floor Tiles',
        slug: 'vitrified-floor-tiles',
        description: 'Large-format 600x1200mm double-charged nano-polished vitrified floor tiles in warm stone travertine finish.',
        categoryId: 'tiles-flooring',
        brand: 'Kajaria Eternity',
        sku: 'TIL-KJ-612',
        price: 60,
        originalPrice: null,
        unit: 'Sq.Ft',
        stock: 4600,
        lowStockThreshold: 350,
        images: ['/src/assets/images/product_vitrified_tiles_1796630756343.jpg'],
        specs: [
          { label: 'Tile Size', value: '600 x 1200 mm (2x4 Ft)' },
          { label: 'Thickness', value: '9.5 mm Heavy Duty' },
          { label: 'Surface Finish', value: 'Satin Matte Stone' },
          { label: 'Coverage / Box', value: '15.5 Sq.Ft (2 Tiles)' },
        ],
        rating: 4.7,
        reviewCount: 450,
        featured: 1,
        bestSeller: 0,
      },
      {
        id: 'prod-asian-paints',
        name: 'Asian Paints Royale',
        slug: 'asian-paints-royale',
        description: 'Teflon-shielded ultra-luxury interior emulsion offering stain-guard washability, silky sheen, and anti-bacterial protection.',
        categoryId: 'paints-finishes',
        brand: 'Asian Paints',
        sku: 'PNT-AP-020',
        price: 1850,
        originalPrice: null,
        unit: '20L',
        stock: 95,
        lowStockThreshold: 15,
        images: ['/src/assets/images/product_paint_bucket_1796630755521.jpg'],
        specs: [
          { label: 'Pack Volume', value: '20 Litres' },
          { label: 'Finish', value: 'Soft Luxury Sheen' },
          { label: 'Coverage', value: '140 - 160 Sq.Ft / Litre (2 Coats)' },
          { label: 'VOC Level', value: 'Zero Added Lead & Low VOC' },
        ],
        rating: 4.8,
        reviewCount: 720,
        featured: 1,
        bestSeller: 1,
      },
      {
        id: 'prod-msand-aggregates',
        name: 'Washed Double-Grade M-Sand',
        slug: 'washed-double-grade-msand',
        description: 'Cubical granite-crushed manufactured sand washed for zero silt content, ideal for high-strength concrete and brickwork.',
        categoryId: 'sand-aggregates',
        brand: 'Prabha Quarries',
        sku: 'SND-MS-100',
        price: 58,
        originalPrice: 65,
        unit: 'Cu.Ft',
        stock: 6000,
        lowStockThreshold: 500,
        images: [],
        specs: [
          { label: 'Zone Grading', value: 'IS 383 Zone II' },
          { label: 'Silt Content', value: '< 2% (Triple Washed)' },
          { label: 'Delivery Unit', value: '100 Cu.Ft Unit Tippers' },
        ],
        rating: 4.7,
        reviewCount: 310,
        featured: 0,
        bestSeller: 1,
      },
      {
        id: 'prod-astral-cpvc',
        name: 'Astral CPVC Pro Plumbing Pipes',
        slug: 'astral-cpvc-pro-pipes',
        description: 'Lead-free SDR 11 hot and cold water CPVC plumbing pipes engineered for scale-free 50-year residential service.',
        categoryId: 'plumbing',
        brand: 'Astral Pipes',
        sku: 'PLM-AS-011',
        price: 340,
        originalPrice: 390,
        unit: 'Meter',
        stock: 720,
        lowStockThreshold: 80,
        images: [],
        specs: [
          { label: 'Class', value: 'SDR 11 (25mm / 1 Inch)' },
          { label: 'Max Temp', value: '93°C Continuous' },
          { label: 'Standard', value: 'IS 15778 Certified' },
        ],
        rating: 4.8,
        reviewCount: 284,
        featured: 0,
        bestSeller: 0,
      },
      {
        id: 'prod-finolex-wire',
        name: 'Finolex FR-LSH Copper Cable',
        slug: 'finolex-fr-lsh-copper-cable',
        description: '99.97% pure electrolytic copper 2.5 sq.mm flame-retardant low-smoke house wiring coil (90m).',
        categoryId: 'electrical',
        brand: 'Finolex',
        sku: 'ELC-FN-250',
        price: 2190,
        originalPrice: 2450,
        unit: 'Box',
        stock: 140,
        lowStockThreshold: 20,
        images: [],
        specs: [
          { label: 'Cross Section', value: '2.5 Sq.mm (36 Strands)' },
          { label: 'Coil Length', value: '90 Meters' },
          { label: 'Insulation', value: 'FR-LSH Flame Retardant' },
        ],
        rating: 4.9,
        reviewCount: 512,
        featured: 0,
        bestSeller: 1,
      },
      {
        id: 'prod-teak-door',
        name: 'Burma Teak Main Entrance Door',
        slug: 'burma-teak-main-door',
        description: 'Seasoned solid teakwood paneled main door shutter with CNC precision joinery and anti-termite treatment.',
        categoryId: 'doors-windows',
        brand: 'Prabha Timbercraft',
        sku: 'DOR-TK-007',
        price: 24500,
        originalPrice: 27800,
        unit: 'Piece',
        stock: 18,
        lowStockThreshold: 5,
        images: [],
        specs: [
          { label: 'Size', value: '84 x 42 Inches (38mm Thick)' },
          { label: 'Wood Moisture', value: 'Kiln Dried < 12%' },
          { label: 'Treatment', value: 'Borer & Termite Resistant' },
        ],
        rating: 4.9,
        reviewCount: 89,
        featured: 0,
        bestSeller: 0,
      },
      {
        id: 'prod-bosch-drill',
        name: 'Bosch Heavy-Duty Rotary Hammer',
        slug: 'bosch-rotary-hammer',
        description: '800W SDS-plus professional rotary hammer drill for concrete chiseling, anchoring, and site masonry.',
        categoryId: 'hardware-tools',
        brand: 'Bosch',
        sku: 'HRD-BS-800',
        price: 6850,
        originalPrice: 7990,
        unit: 'Set',
        stock: 14,
        lowStockThreshold: 5,
        images: [],
        specs: [
          { label: 'Power Input', value: '800W / 2.7 Joules' },
          { label: 'Chuck Type', value: 'SDS-Plus Quick Change' },
          { label: 'Warranty', value: '1 Year Manufacturer' },
        ],
        rating: 4.8,
        reviewCount: 195,
        featured: 0,
        bestSeller: 0,
      },
      {
        id: 'prod-jsw-roofing',
        name: 'JSW Colouron+ Roofing Sheet',
        slug: 'jsw-colouron-roofing-sheet',
        description: '0.50mm Al-Zn coated high-tensile corrugated roofing sheet with weather-lock royal blue finish.',
        categoryId: 'roofing',
        brand: 'JSW Steel',
        sku: 'ROF-JS-050',
        price: 495,
        originalPrice: 540,
        unit: 'Meter',
        stock: 640,
        lowStockThreshold: 60,
        images: [],
        specs: [
          { label: 'Thickness', value: '0.50 mm TCT' },
          { label: 'Width', value: '1070 mm Effective Cover' },
          { label: 'Coating', value: 'AZ150 Anti-Corrosion' },
        ],
        rating: 4.7,
        reviewCount: 142,
        featured: 0,
        bestSeller: 0,
      },
      {
        id: 'prod-concrete-vibrator',
        name: 'Heavy-Duty Concrete Needle Vibrator',
        slug: 'concrete-needle-vibrator',
        description: '2HP electric concrete vibrator with 40mm x 4m flexible poker shaft for void-free RCC column and slab compaction.',
        categoryId: 'equipment',
        brand: 'Krost Pro',
        sku: 'EQP-KP-200',
        price: 11200,
        originalPrice: 12900,
        unit: 'Set',
        stock: 9,
        lowStockThreshold: 4,
        images: [],
        specs: [
          { label: 'Motor Power', value: '2 HP Single Phase Copper' },
          { label: 'Shaft Length', value: '4 Meters / 40mm Needle' },
          { label: 'Speed', value: '4200 RPM' },
        ],
        rating: 4.6,
        reviewCount: 64,
        featured: 0,
        bestSeller: 0,
      },
    ];

    const stmt = db.prepare(`
      INSERT INTO products (
        id, name, slug, description, categoryId, brand, sku, price, originalPrice,
        unit, stock, lowStockThreshold, imagesJson, specsJson, rating, reviewCount,
        featured, bestSeller, active, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const p of initialProducts) {
      stmt.run(
        p.id,
        p.name,
        p.slug,
        p.description,
        p.categoryId,
        p.brand,
        p.sku,
        p.price,
        p.originalPrice,
        p.unit,
        p.stock,
        p.lowStockThreshold,
        JSON.stringify(p.images),
        JSON.stringify(p.specs),
        p.rating,
        p.reviewCount,
        p.featured,
        p.bestSeller,
        now,
        now,
      );
    }
  }

  const srvCount = (db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number }).c;
  if (srvCount === 0) {
    const initialServices = [
      {
        id: 'srv-materials-supply',
        title: 'Construction Materials Supply',
        slug: 'construction-materials-supply',
        shortDescription: 'Get premium building supplies—cement, steel, bricks, blocks, sand, plumbing & electrical.',
        fullDescription:
          'Bulk and scheduled site supply of certified cement, TMT steel bars, red bricks, AAC blocks, washed M-sand, plumbing, and electrical essentials directly to your construction site with digital weighbridge slips and GST invoicing.',
        pricingType: 'custom',
        price: null,
        unitLabel: 'Bulk BOQ Pricing',
        iconKey: 'supply',
        imageUrl: '/src/assets/images/product_cement_bag_1796630755386.jpg',
        features: [
          'Direct mill-certified UltraTech & TATA Tiscon dispatch',
          'Same-day tipper & flatbed delivery across Tamil Nadu',
          'Dedicated site material scheduling & credit invoicing',
        ],
        featured: 1,
        sortOrder: 1,
      },
      {
        id: 'srv-contracting',
        title: 'Contracting & Construction',
        slug: 'contracting-construction',
        shortDescription: 'From foundations to roofing and finishing, turnkey residential & commercial solutions.',
        fullDescription:
          'End-to-end civil engineering and turnkey building construction led by structural engineers and experienced site supervisors. Includes architectural 3D floor plans, RCC framing, waterproofing, MEP, and stage-wise quality audits.',
        pricingType: 'starting',
        price: 1950,
        unitLabel: 'per Sq.Ft',
        iconKey: 'contracting',
        imageUrl: '/src/assets/images/hero_prabha_villa_1796630754124.jpg',
        features: [
          'Transparent BOQ & fixed-milestone payment schedule',
          'In-house structural engineers & soil testing',
          '10-year structural waterproofing warranty',
        ],
        featured: 1,
        sortOrder: 2,
      },
      {
        id: 'srv-interiors',
        title: 'Interior Design & Finishing',
        slug: 'interior-design-finishing',
        shortDescription: 'Create elegant, functional interiors with modern designs, lighting, and quality finishes.',
        fullDescription:
          'Bespoke modular kitchens, wardrobes, false ceilings, architectural lighting, premium vitrified/wooden flooring, and luxury wall finishes crafted to elevate residential villas and corporate offices.',
        pricingType: 'starting',
        price: 145000,
        unitLabel: 'per Room Package',
        iconKey: 'interiors',
        imageUrl: '/src/assets/images/product_vitrified_tiles_1796630756343.jpg',
        features: [
          '3D photorealistic interior renders before execution',
          'BWP marine plywood & Hettich/Hafele hardware',
          '45-day guaranteed handover timeline',
        ],
        featured: 1,
        sortOrder: 3,
      },
      {
        id: 'srv-renovation',
        title: 'Renovation & Remodeling',
        slug: 'renovation-remodeling',
        shortDescription: 'Upgrade homes and workspaces through flooring, painting, structural changes, and remodeling.',
        fullDescription:
          'Transform aging residences, retail showrooms, and offices with structural reinforcement, modern facade uplift, bathroom & kitchen remodeling, dampness treatment, and repainting.',
        pricingType: 'custom',
        price: null,
        unitLabel: 'Custom Inspection Quote',
        iconKey: 'renovation',
        imageUrl: '/src/assets/images/product_paint_bucket_1796630755521.jpg',
        features: [
          'Complimentary on-site structural & dampness inspection',
          'Minimal-disruption phased execution for occupied homes',
          'Complete debris clearance & deep post-work clean',
        ],
        featured: 1,
        sortOrder: 4,
      },
    ];

    const stmt = db.prepare(`
      INSERT INTO services (
        id, title, slug, shortDescription, fullDescription, pricingType, price,
        unitLabel, iconKey, imageUrl, featuresJson, featured, active, sortOrder,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    for (const s of initialServices) {
      stmt.run(
        s.id,
        s.title,
        s.slug,
        s.shortDescription,
        s.fullDescription,
        s.pricingType,
        s.price,
        s.unitLabel,
        s.iconKey,
        s.imageUrl,
        JSON.stringify(s.features),
        s.featured,
        s.sortOrder,
        now,
        now,
      );
    }
  }

  const bannerCount = (db.prepare('SELECT COUNT(*) as c FROM banners').get() as { c: number }).c;
  if (bannerCount === 0) {
    const banners = [
      {
        id: 'banner-main',
        title: 'BUILD YOUR DREAM WITH QUALITY YOU CAN TRUST',
        subtitle:
          'Your trusted destination for premium construction materials, professional construction solutions, and beautiful interior spaces.',
        ctaPrimaryText: 'Explore Products',
        ctaPrimaryTarget: '/products',
        ctaSecondaryText: 'Explore Our Services',
        ctaSecondaryTarget: '/services',
        imageUrl: '/src/assets/images/hero_prabha_villa_1796630754124.jpg',
        active: 1,
        sortOrder: 1,
      },
      {
        id: 'banner-bulk',
        title: 'DIRECT SITE DELIVERY FOR CEMENT & TMT STEEL',
        subtitle:
          'Guaranteed mill-certified UltraTech Cement & TATA Tiscon Fe-550D steel delivered straight to your project site across Tamil Nadu.',
        ctaPrimaryText: 'Shop Bulk Materials',
        ctaPrimaryTarget: '/products?category=cement',
        ctaSecondaryText: 'Request Bulk Quote',
        ctaSecondaryTarget: '/contact',
        imageUrl: '/src/assets/images/hero_prabha_villa_1796630754124.jpg',
        active: 1,
        sortOrder: 2,
      },
    ];
    const stmt = db.prepare(
      'INSERT INTO banners (id, title, subtitle, ctaPrimaryText, ctaPrimaryTarget, ctaSecondaryText, ctaSecondaryTarget, imageUrl, active, sortOrder) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (const b of banners) {
      stmt.run(
        b.id,
        b.title,
        b.subtitle,
        b.ctaPrimaryText,
        b.ctaPrimaryTarget,
        b.ctaSecondaryText,
        b.ctaSecondaryTarget,
        b.imageUrl,
        b.active,
        b.sortOrder,
      );
    }
  }

  const projCount = (db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }).c;
  if (projCount === 0) {
    const projects = [
      {
        id: 'proj-anaya-villa',
        title: 'Anaya Contemporary Duplex Villa',
        category: 'Construction',
        location: 'Fairlands, Salem',
        completionDate: 'October 2026',
        description:
          '3,850 sq.ft turnkey contemporary villa constructed with Fe-550D seismic framing, exposed stone cladding, and warm architectural glazing.',
        beforeLabel: 'Excavation & RCC Plinth',
        afterLabel: 'Completed Turnkey Villa',
        images: ['/src/assets/images/hero_prabha_villa_1796630754124.jpg'],
        featured: 1,
      },
      {
        id: 'proj-kaveri-interiors',
        title: 'Kaveri Residence Stone & Tile Interiors',
        category: 'Interior Design',
        location: 'RS Puram, Coimbatore',
        completionDate: 'August 2026',
        description:
          'Minimalist living pavilion featuring 600x1200mm satin-matte travertine vitrified flooring, fluted oak paneling, and Royale Velvet walls.',
        beforeLabel: 'Bare Plastered Shell',
        afterLabel: 'Finished Living Suite',
        images: ['/src/assets/images/product_vitrified_tiles_1796630756343.jpg'],
        featured: 1,
      },
      {
        id: 'proj-emerald-remodel',
        title: 'Heritage Commercial Facade & Paint Uplift',
        category: 'Renovation',
        location: 'Anna Nagar, Chennai',
        completionDate: 'June 2026',
        description:
          'Complete structural crack rehabilitation, elastomeric waterproofing, brick-clad elevation, and low-VOC luxury interior repainting.',
        beforeLabel: 'Weathered Masonry',
        afterLabel: 'Restored Showroom',
        images: ['/src/assets/images/product_red_bricks_1796630754543.jpg'],
        featured: 1,
      },
    ];
    const stmt = db.prepare(
      'INSERT INTO projects (id, title, category, location, completionDate, description, beforeLabel, afterLabel, imagesJson, featured, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (const p of projects) {
      stmt.run(
        p.id,
        p.title,
        p.category,
        p.location,
        p.completionDate,
        p.description,
        p.beforeLabel,
        p.afterLabel,
        JSON.stringify(p.images),
        p.featured,
        now,
      );
    }
  }

  const testCount = (db.prepare('SELECT COUNT(*) as c FROM testimonials').get() as { c: number }).c;
  if (testCount === 0) {
    const testimonials = [
      {
        id: 'test-1',
        customerName: 'Karthikeyan Sundaram',
        role: 'Managing Director, SK Builders',
        location: 'Salem',
        rating: 5,
        quote:
          'We shifted 100% of our cement and TMT steel procurement to Prabha Agencies. Their weighbridge transparency and next-morning site dispatch saved us 12 days across three villa builds.',
        projectType: 'Bulk Material Supply',
      },
      {
        id: 'test-2',
        customerName: 'Meenakshi Rajagopal',
        role: 'Homeowner',
        location: 'Coimbatore',
        rating: 5,
        quote:
          'From 3D floor plans to vitrified tile installation and painting, the Prabha team delivered our 2,400 sq.ft home without a single surprise cost escalation.',
        projectType: 'Turnkey Villa & Interiors',
      },
      {
        id: 'test-3',
        customerName: 'Aravindh Krishnan',
        role: 'Principal Architect, Studio Grid',
        location: 'Erode',
        rating: 5,
        quote:
          'Genuine material grades, prompt GST billing, and dependable site supervision for renovation projects. Our go-to partner in Tamil Nadu.',
        projectType: 'Renovation & Flooring',
      },
    ];
    const stmt = db.prepare(
      'INSERT INTO testimonials (id, customerName, role, location, rating, quote, projectType, active, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)',
    );
    for (const t of testimonials) {
      stmt.run(t.id, t.customerName, t.role, t.location, t.rating, t.quote, t.projectType, now);
    }
  }

  const couponCount = (db.prepare('SELECT COUNT(*) as c FROM coupons').get() as { c: number }).c;
  if (couponCount === 0) {
    db.prepare(
      'INSERT INTO coupons (id, code, discountType, discountValue, minOrderAmount, maxDiscount, active, expiresAt) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
    ).run('coup-build5', 'PRABHA5', 'percent', 5, 5000, 2500, '2027-12-31T23:59:59.000Z');
    db.prepare(
      'INSERT INTO coupons (id, code, discountType, discountValue, minOrderAmount, maxDiscount, active, expiresAt) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
    ).run('coup-flat1000', 'SITE1000', 'flat', 1000, 20000, 1000, '2027-12-31T23:59:59.000Z');
  }
}

seedInitialData();
