import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { User, Product, ProductVariant, ProductImage, Order, OrderItem, OfferBanner } from './types';
import { getInitialPublicCatalog } from './seed-data';
import { generateSecureId } from './security';

// Environment variables check (server-only service role key)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const isSupabaseConfigured =
  Boolean(supabaseUrl) && Boolean(supabaseServiceKey) && !supabaseUrl.includes('placeholder');

// Local fallback DB paths (development / non-Supabase catalog preview only)
const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

export class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientStockError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

interface LocalDbSchema {
  users: User[];
  products: Product[];
  product_variants: ProductVariant[];
  product_images: ProductImage[];
  orders: Order[];
  order_items: OrderItem[];
  offers: OfferBanner[];
}

function createInitialDb(): LocalDbSchema {
  const base = getInitialPublicCatalog() as LocalDbSchema;

  // Optional admin bootstrap via environment variable only (NEVER hardcoded passwords)
  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const seedAdminHash = process.env.SEED_ADMIN_PASSWORD_HASH?.trim();
  if (seedAdminEmail && seedAdminHash) {
    base.users.push({
      // Deterministic ID so sessions remain valid across serverless cold starts without a DB
      id: 'u_admin_seed',
      name: process.env.SEED_ADMIN_NAME?.trim() || 'Streevastras Admin',
      email: seedAdminEmail,
      phone: process.env.SEED_ADMIN_PHONE?.trim() || '',
      password_hash: seedAdminHash,
      role: 'admin',
      created_at: new Date().toISOString(),
    });
  }

  return base;
}

function readLocalDb(): LocalDbSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(raw) as LocalDbSchema;
    }
    const initialDb = createInitialDb();
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), { mode: 0o600 });
    } catch {
      // Serverless / read-only filesystem: serve public catalog in memory only
    }
    return initialDb;
  } catch {
    return createInitialDb();
  }
}

function writeLocalDb(data: LocalDbSchema): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  // Atomic write via temp file + rename
  const tmpFile = `${DB_FILE}.${generateSecureId('tmp')}`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, DB_FILE);
}

// Supabase client instance (server-side only; service role bypasses RLS)
const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

function mapSupabaseProduct(p: Record<string, unknown>): Product {
  return {
    ...(p as unknown as Product),
    variants: (p.product_variants as ProductVariant[] | undefined) || [],
    images: (p.product_images as ProductImage[] | undefined) || [],
  };
}

function mapSupabaseOrder(o: Record<string, unknown>): Order {
  return {
    ...(o as unknown as Order),
    items: (o.order_items as OrderItem[] | undefined) || [],
  };
}

export const db = {
  isSupabaseConfigured: () => Boolean(isSupabaseConfigured && supabase),

  // PRODUCTS
  async getProducts(filters?: { category?: string; query?: string }): Promise<Product[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('products').select(`
        *,
        product_variants (*),
        product_images (*)
      `);
      if (filters?.category) {
        query = query.eq('category', filters.category);
      }
      const { data, error } = await query;
      if (error) throw error;
      let productsList = (data || []).map((p) => mapSupabaseProduct(p as Record<string, unknown>));
      if (filters?.query) {
        const q = filters.query.toLowerCase();
        productsList = productsList.filter(
          (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
        );
      }
      return productsList;
    }

    const data = readLocalDb();
    let productsList: Product[] = data.products.map((p: Product) => ({
      ...p,
      variants: data.product_variants.filter((v: ProductVariant) => v.product_id === p.id),
      images: data.product_images.filter((img: ProductImage) => img.product_id === p.id),
    }));

    if (filters?.category) {
      productsList = productsList.filter((p) => p.category === filters.category);
    }
    if (filters?.query) {
      const q = filters.query.toLowerCase();
      productsList = productsList.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }
    return productsList;
  },

  async getProductById(id: string): Promise<Product | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          product_variants (*),
          product_images (*)
        `)
        .eq('id', id)
        .single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      return mapSupabaseProduct(data as Record<string, unknown>);
    }

    const data = readLocalDb();
    const product = data.products.find((p: Product) => p.id === id);
    if (!product) return null;
    return {
      ...product,
      variants: data.product_variants.filter((v: ProductVariant) => v.product_id === id),
      images: data.product_images.filter((img: ProductImage) => img.product_id === id),
    };
  },

  async getVariantWithProduct(
    variantId: string
  ): Promise<{ variant: ProductVariant; product: Product } | null> {
    if (isSupabaseConfigured && supabase) {
      const { data: variant, error } = await supabase
        .from('product_variants')
        .select('*')
        .eq('id', variantId)
        .single();
      if (error || !variant) return null;
      const product = await this.getProductById((variant as ProductVariant).product_id);
      if (!product) return null;
      return { variant: variant as ProductVariant, product };
    }

    const data = readLocalDb();
    const variant = data.product_variants.find((v) => v.id === variantId);
    if (!variant) return null;
    const product = data.products.find((p) => p.id === variant.product_id);
    if (!product) return null;
    return { variant, product };
  },

  async createProduct(
    productData: Omit<Product, 'id' | 'created_at' | 'is_active'>,
    variantsData: Omit<ProductVariant, 'id' | 'product_id'>[],
    imagesData: Omit<ProductImage, 'id' | 'product_id'>[]
  ): Promise<Product> {
    const newId = generateSecureId('p');
    const createdAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data: prod, error: prodErr } = await supabase
        .from('products')
        .insert([{ ...productData, is_active: true, created_at: createdAt }])
        .select()
        .single();
      if (prodErr) throw prodErr;

      if (variantsData.length > 0) {
        const { error: varErr } = await supabase
          .from('product_variants')
          .insert(variantsData.map((v) => ({ ...v, product_id: prod.id })));
        if (varErr) throw varErr;
      }

      if (imagesData.length > 0) {
        const { error: imgErr } = await supabase
          .from('product_images')
          .insert(imagesData.map((img) => ({ ...img, product_id: prod.id })));
        if (imgErr) throw imgErr;
      }

      return (await this.getProductById(prod.id)) as Product;
    }

    const dbData = readLocalDb();
    const newProduct: Product = {
      ...productData,
      id: newId,
      is_active: true,
      created_at: createdAt,
    };

    const newVariants: ProductVariant[] = variantsData.map((v) => ({
      ...v,
      id: generateSecureId('pv'),
      product_id: newId,
    }));

    const newImages: ProductImage[] = imagesData.map((img) => ({
      ...img,
      id: generateSecureId('img'),
      product_id: newId,
    }));

    dbData.products.push(newProduct);
    dbData.product_variants.push(...newVariants);
    dbData.product_images.push(...newImages);
    writeLocalDb(dbData);

    return { ...newProduct, variants: newVariants, images: newImages };
  },

  async updateProduct(
    id: string,
    productData: Partial<Omit<Product, 'id' | 'created_at' | 'variants' | 'images'>>,
    variantsData?: Array<Omit<ProductVariant, 'id' | 'product_id'> & { id?: string }>,
    imagesData?: Array<Omit<ProductImage, 'id' | 'product_id'> & { id?: string }>
  ): Promise<Product> {
    if (isSupabaseConfigured && supabase) {
      if (Object.keys(productData).length > 0) {
        const { error: prodErr } = await supabase
          .from('products')
          .update(productData)
          .eq('id', id);
        if (prodErr) throw prodErr;
      }

      if (variantsData) {
        const { error: delErr } = await supabase.from('product_variants').delete().eq('product_id', id);
        if (delErr) throw delErr;
        if (variantsData.length > 0) {
          const { error: insErr } = await supabase.from('product_variants').insert(
            variantsData.map((v) => ({
              product_id: id,
              size: v.size,
              color: v.color,
              color_code: v.color_code,
              stock_quantity: v.stock_quantity,
            }))
          );
          if (insErr) throw insErr;
        }
      }

      if (imagesData) {
        const { error: delErr } = await supabase.from('product_images').delete().eq('product_id', id);
        if (delErr) throw delErr;
        if (imagesData.length > 0) {
          const { error: insErr } = await supabase.from('product_images').insert(
            imagesData.map((img) => ({
              product_id: id,
              image_url: img.image_url,
              sort_order: img.sort_order,
            }))
          );
          if (insErr) throw insErr;
        }
      }

      const updated = await this.getProductById(id);
      if (!updated) throw new NotFoundError('Product not found');
      return updated;
    }

    const dbData = readLocalDb();
    const index = dbData.products.findIndex((p: Product) => p.id === id);
    if (index === -1) throw new NotFoundError('Product not found');

    dbData.products[index] = {
      ...dbData.products[index],
      ...productData,
    };

    if (variantsData) {
      dbData.product_variants = dbData.product_variants.filter(
        (v: ProductVariant) => v.product_id !== id
      );
      dbData.product_variants.push(
        ...variantsData.map((v) => ({
          id: v.id || generateSecureId('pv'),
          product_id: id,
          size: v.size,
          color: v.color,
          color_code: v.color_code,
          stock_quantity: v.stock_quantity,
        }))
      );
    }

    if (imagesData) {
      dbData.product_images = dbData.product_images.filter(
        (img: ProductImage) => img.product_id !== id
      );
      dbData.product_images.push(
        ...imagesData.map((img) => ({
          id: img.id || generateSecureId('img'),
          product_id: id,
          image_url: img.image_url,
          sort_order: img.sort_order,
        }))
      );
    }

    writeLocalDb(dbData);
    return (await this.getProductById(id)) as Product;
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
      return true;
    }

    const dbData = readLocalDb();
    const product = dbData.products.find((p: Product) => p.id === id);
    if (product) {
      product.is_active = false;
      writeLocalDb(dbData);
      return true;
    }
    return false;
  },

  // USERS
  async getUserByEmail(email: string): Promise<User | null> {
    const normalized = email.toLowerCase().trim();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', normalized)
        .single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      return data as User;
    }

    const dbData = readLocalDb();
    return dbData.users.find((u: User) => u.email.toLowerCase().trim() === normalized) || null;
  },

  async getUserById(id: string): Promise<User | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('users').select('*').eq('id', id).single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      return data as User;
    }

    const dbData = readLocalDb();
    return dbData.users.find((u: User) => u.id === id) || null;
  },

  async createUser(userData: Omit<User, 'id' | 'created_at'>): Promise<User> {
    const newId = generateSecureId('u');
    const createdAt = new Date().toISOString();
    const newUser: User = {
      ...userData,
      email: userData.email.toLowerCase().trim(),
      id: newId,
      created_at: createdAt,
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('users').insert([newUser]).select().single();
      if (error) throw error;
      return data as User;
    }

    const dbData = readLocalDb();
    dbData.users.push(newUser);
    writeLocalDb(dbData);
    return newUser;
  },

  async updateUserProfile(
    userId: string,
    updateData: { name: string; phone: string }
  ): Promise<User> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('users')
        .update({ name: updateData.name, phone: updateData.phone })
        .eq('id', userId)
        .select()
        .single();
      if (error) throw error;
      return data as User;
    }

    const dbData = readLocalDb();
    const idx = dbData.users.findIndex((u: User) => u.id === userId);
    if (idx === -1) throw new NotFoundError('User not found');
    dbData.users[idx] = {
      ...dbData.users[idx],
      name: updateData.name,
      phone: updateData.phone,
    };
    writeLocalDb(dbData);
    return dbData.users[idx];
  },

  // ORDERS
  async getOrders(): Promise<Order[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((o) => mapSupabaseOrder(o as Record<string, unknown>));
    }

    const dbData = readLocalDb();
    return [...dbData.orders].reverse().map((o: Order) => ({
      ...o,
      items: dbData.order_items
        .filter((item: OrderItem) => item.order_id === o.id)
        .map((item: OrderItem) => {
          const variant = dbData.product_variants.find(
            (v: ProductVariant) => v.id === item.product_variant_id
          );
          const product = variant
            ? dbData.products.find((p: Product) => p.id === variant.product_id)
            : null;
          return {
            ...item,
            product_name: product ? product.name : 'Unknown Product',
            variant_size: variant ? variant.size : '',
            variant_color: variant ? variant.color : '',
          };
        }),
    }));
  },

  async getOrdersByUserId(userId: string): Promise<Order[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((o) => mapSupabaseOrder(o as Record<string, unknown>));
    }

    const dbData = readLocalDb();
    const userOrders = dbData.orders.filter((o: Order) => o.user_id === userId);
    return [...userOrders].reverse().map((o: Order) => ({
      ...o,
      items: dbData.order_items
        .filter((item: OrderItem) => item.order_id === o.id)
        .map((item: OrderItem) => {
          const variant = dbData.product_variants.find(
            (v: ProductVariant) => v.id === item.product_variant_id
          );
          const product = variant
            ? dbData.products.find((p: Product) => p.id === variant.product_id)
            : null;
          return {
            ...item,
            product_name: product ? product.name : 'Unknown Product',
            variant_size: variant ? variant.size : '',
            variant_color: variant ? variant.color : '',
          };
        }),
    }));
  },

  async getOrderById(id: string): Promise<Order | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('id', id)
        .single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      return mapSupabaseOrder(data as Record<string, unknown>);
    }

    const dbData = readLocalDb();
    const order = dbData.orders.find((o: Order) => o.id === id);
    if (!order) return null;
    return {
      ...order,
      items: dbData.order_items
        .filter((item: OrderItem) => item.order_id === id)
        .map((item: OrderItem) => {
          const variant = dbData.product_variants.find(
            (v: ProductVariant) => v.id === item.product_variant_id
          );
          const product = variant
            ? dbData.products.find((p: Product) => p.id === variant.product_id)
            : null;
          return {
            ...item,
            product_name: product ? product.name : 'Unknown Product',
            variant_size: variant ? variant.size : '',
            variant_color: variant ? variant.color : '',
          };
        }),
    };
  },

  async createOrder(
    orderData: Omit<Order, 'id' | 'status' | 'created_at'>,
    itemsData: Array<Omit<OrderItem, 'id' | 'order_id'>>
  ): Promise<Order> {
    const newOrderId = generateSecureId('ord');
    const createdAt = new Date().toISOString();
    const newOrder: Order = {
      ...orderData,
      id: newOrderId,
      // Payment is simulated until a verified payment gateway webhook is configured.
      status: 'Pending',
      created_at: createdAt,
    };

    if (isSupabaseConfigured && supabase) {
      // Pre-check stock and deduct conditionally to prevent negative inventory races
      const decremented: Array<{ variantId: string; quantity: number; prevStock: number }> = [];
      try {
        for (const item of itemsData) {
          const { data: vData, error: vErr } = await supabase
            .from('product_variants')
            .select('stock_quantity')
            .eq('id', item.product_variant_id)
            .single();
          if (vErr || !vData) {
            throw new NotFoundError('Selected product variant was not found.');
          }
          const prevStock = Number(vData.stock_quantity);
          if (prevStock < item.quantity) {
            throw new InsufficientStockError('One or more items do not have enough stock.');
          }
          const { data: updatedRow, error: updErr } = await supabase
            .from('product_variants')
            .update({ stock_quantity: prevStock - item.quantity })
            .eq('id', item.product_variant_id)
            .eq('stock_quantity', prevStock)
            .select('id')
            .single();
          if (updErr || !updatedRow) {
            throw new InsufficientStockError('Stock changed during checkout. Please try again.');
          }
          decremented.push({ variantId: item.product_variant_id, quantity: item.quantity, prevStock });
        }

        const { data: ord, error: ordErr } = await supabase
          .from('orders')
          .insert([newOrder])
          .select()
          .single();
        if (ordErr) throw ordErr;

        const items = itemsData.map((item) => ({
          id: generateSecureId('oi'),
          order_id: ord.id,
          product_variant_id: item.product_variant_id,
          quantity: item.quantity,
          price_at_purchase: item.price_at_purchase,
        }));
        const { error: itemsErr } = await supabase.from('order_items').insert(items);
        if (itemsErr) throw itemsErr;

        return (await this.getOrderById(ord.id)) as Order;
      } catch (err) {
        // Best-effort stock rollback if order creation failed
        for (const d of decremented) {
          await supabase
            .from('product_variants')
            .update({ stock_quantity: d.prevStock })
            .eq('id', d.variantId);
        }
        throw err;
      }
    }

    const dbData = readLocalDb();
    for (const item of itemsData) {
      const variant = dbData.product_variants.find(
        (v: ProductVariant) => v.id === item.product_variant_id
      );
      if (!variant) {
        throw new NotFoundError('Selected product variant was not found.');
      }
      if (variant.stock_quantity < item.quantity) {
        throw new InsufficientStockError('One or more items do not have enough stock.');
      }
    }

    const newItems: OrderItem[] = itemsData.map((item) => ({
      id: generateSecureId('oi'),
      order_id: newOrderId,
      product_variant_id: item.product_variant_id,
      quantity: item.quantity,
      price_at_purchase: item.price_at_purchase,
    }));

    for (const item of itemsData) {
      const variant = dbData.product_variants.find(
        (v: ProductVariant) => v.id === item.product_variant_id
      );
      if (variant) {
        variant.stock_quantity -= item.quantity;
      }
    }

    dbData.orders.push(newOrder);
    dbData.order_items.push(...newItems);
    writeLocalDb(dbData);

    return { ...newOrder, items: newItems };
  },

  async updateOrderStatus(orderId: string, status: Order['status']): Promise<Order> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select()
        .single();
      if (error) throw error;
      return data as Order;
    }

    const dbData = readLocalDb();
    const order = dbData.orders.find((o: Order) => o.id === orderId);
    if (!order) throw new NotFoundError('Order not found');
    order.status = status;
    writeLocalDb(dbData);
    return (await this.getOrderById(orderId)) as Order;
  },

  // OFFERS
  async getOffers(): Promise<OfferBanner[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('offers').select('*');
      if (error) throw error;
      return data as OfferBanner[];
    }

    const dbData = readLocalDb();
    return dbData.offers || [];
  },

  async updateOffer(
    id: string,
    offerData: Partial<Omit<OfferBanner, 'id'>>
  ): Promise<OfferBanner> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('offers')
        .update(offerData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as OfferBanner;
    }

    const dbData = readLocalDb();
    const index = dbData.offers.findIndex((o: OfferBanner) => o.id === id);
    if (index === -1) throw new NotFoundError('Offer not found');
    dbData.offers[index] = {
      ...dbData.offers[index],
      ...offerData,
    };
    writeLocalDb(dbData);
    return dbData.offers[index];
  },

  // ANALYTICS / STATS
  async getStats() {
    if (isSupabaseConfigured && supabase) {
      const { data: orders } = await supabase.from('orders').select('total_amount, status');
      const { data: variants } = await supabase.from('product_variants').select('stock_quantity');

      const completedOrders = (orders || []).filter((o) => o.status !== 'Cancelled');
      const totalOrders = completedOrders.length;
      const totalRevenue = completedOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
      const lowStockAlerts = (variants || []).filter((v) => v.stock_quantity < 5).length;

      return { totalOrders, totalRevenue, lowStockAlerts };
    }

    const dbData = readLocalDb();
    const activeOrders = dbData.orders.filter((o: Order) => o.status !== 'Cancelled');
    const totalOrders = activeOrders.length;
    const totalRevenue = activeOrders.reduce((sum: number, o: Order) => sum + o.total_amount, 0);
    const lowStockAlerts = dbData.product_variants.filter(
      (v: ProductVariant) => v.stock_quantity < 5
    ).length;

    return { totalOrders, totalRevenue, lowStockAlerts };
  },
};
