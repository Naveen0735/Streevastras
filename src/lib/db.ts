import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { User, Product, ProductVariant, ProductImage, Order, OrderItem, OfferBanner } from './types';

// Environment variables check
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const isSupabaseConfigured = supabaseUrl && supabaseServiceKey && !supabaseUrl.includes('placeholder');

// Local fallback DB paths
const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Initialize local database if fallback is active
function initLocalDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initialDb = {
      users: [
        {
          id: 'admin-id-1234',
          name: 'Streevastras Admin',
          email: 'admin@streevastras.com',
          phone: '9876543210',
          password_hash: '$2b$10$XsBG3mIgg02dP1RH4BFw7uZZ7VmapocBgdtPU5lnUYr.qBa0bywae', // password is 'admin123'
          role: 'admin',
          created_at: new Date().toISOString()
        },
        {
          id: 'customer-id-1234',
          name: 'Naveen Kumar',
          email: 'customer@example.com',
          phone: '9999988888',
          password_hash: '$2b$10$XsBG3mIgg02dP1RH4BFw7uZZ7VmapocBgdtPU5lnUYr.qBa0bywae', // password is 'admin123'
          role: 'customer',
          created_at: new Date().toISOString()
        }
      ],
      products: [
        {
          id: 'p1',
          name: 'Maroon Rayon Silk 3pc Kurta Set',
          description: 'Step into grace with our beautiful Maroon Rayon Silk Kurta Set. Adorned with delicate golden embroidery around the neckline, this set is perfect for festive wear and elegant family gatherings. Soft, breathable, and rich in touch.',
          category: 'Kurta Sets',
          fabric: 'Rayon Silk',
          price: 1899,
          offer_price: 1499,
          set_contents: '3 piece: Kurta, Bottom, Dupatta',
          is_active: true,
          created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'p2',
          name: 'Indigo Floral Anarkali Kurta Set',
          description: 'A timeless silhouette featuring deep indigo block prints on premium mulmul cotton. Includes a matching churidar pants and a lightweight chiffon dupatta with border lace. Breathable fabric tailored for effortless charm.',
          category: 'Kurta Sets',
          fabric: 'Mulmul Cotton',
          price: 2499,
          offer_price: 1999,
          set_contents: '3 piece: Anarkali Kurta, Churidar, Dupatta',
          is_active: true,
          created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'p3',
          name: 'Teal Cotton Printed A-Line Kurta Set',
          description: 'Chic everyday ethnic wear. Designed with an elegant A-line cut, comfortable side slits, and geometric border details. Paired with coordinating straight fit pants.',
          category: 'Kurta Sets',
          fabric: 'Pure Cotton',
          price: 1299,
          offer_price: 999,
          set_contents: '2 piece: Kurta, Straight Pants',
          is_active: true,
          created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'p4',
          name: 'Magenta Banarasi Georgette Saree',
          description: 'A masterpiece woven in traditional Banarasi style. Made from premium georgette fabric featuring golden zari bootas and an intricate pallu border. Includes unstitched running blouse material.',
          category: 'Sarees',
          fabric: 'Banarasi Georgette',
          price: 3499,
          offer_price: 2999,
          set_contents: 'Saree with Unstitched Blouse Fabric (6.3 meters total)',
          is_active: true,
          created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'p5',
          name: 'Mustard Chanderi Silk Saree',
          description: 'Glow in this vibrant Mustard Chanderi Silk Saree. Extremely lightweight with a subtle sheen, finished with silver border piping. Perfect choice for pujas and intimate celebrations.',
          category: 'Sarees',
          fabric: 'Chanderi Silk',
          price: 2199,
          offer_price: 1799,
          set_contents: 'Saree with Unstitched Blouse Fabric (6.3 meters total)',
          is_active: true,
          created_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'p6',
          name: 'Crimson Phulkari Chiffon Dupatta',
          description: 'Liven up any plain kurta with this heavy Crimson Phulkari Dupatta. Exquisite multicolored geometric threadwork hand-embroidered by local artisans. Finished with a gold gota patti border.',
          category: 'Dupattas',
          fabric: 'Chiffon Silk',
          price: 899,
          offer_price: 699,
          set_contents: '1 piece Dupatta (2.5 meters)',
          is_active: true,
          created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'p7',
          name: 'Sage Green Organza Floral Dupatta',
          description: 'Ethereal and airy. Made from premium glass organza, featuring hand-painted pastel floral motifs and delicate scalloped borders.',
          category: 'Dupattas',
          fabric: 'Organza Silk',
          price: 799,
          offer_price: 599,
          set_contents: '1 piece Dupatta (2.5 meters)',
          is_active: true,
          created_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      product_variants: [
        // Maroon Rayon Kurta variants
        { id: 'pv1', product_id: 'p1', size: 'S', color: 'Maroon', color_code: '#800000', stock_quantity: 10 },
        { id: 'pv2', product_id: 'p1', size: 'M', color: 'Maroon', color_code: '#800000', stock_quantity: 4 }, // Low Stock
        { id: 'pv3', product_id: 'p1', size: 'L', color: 'Maroon', color_code: '#800000', stock_quantity: 12 },
        { id: 'pv4', product_id: 'p1', size: 'XL', color: 'Maroon', color_code: '#800000', stock_quantity: 2 },  // Low Stock
        { id: 'pv5', product_id: 'p1', size: 'S', color: 'Emerald Green', color_code: '#046307', stock_quantity: 8 },
        { id: 'pv6', product_id: 'p1', size: 'M', color: 'Emerald Green', color_code: '#046307', stock_quantity: 3 }, // Low Stock
        
        // Indigo Anarkali variants
        { id: 'pv7', product_id: 'p2', size: 'S', color: 'Indigo Blue', color_code: '#4b0082', stock_quantity: 2 }, // Low Stock
        { id: 'pv8', product_id: 'p2', size: 'M', color: 'Indigo Blue', color_code: '#4b0082', stock_quantity: 1 }, // Low Stock
        { id: 'pv9', product_id: 'p2', size: 'L', color: 'Indigo Blue', color_code: '#4b0082', stock_quantity: 5 },
        { id: 'pv10', product_id: 'p2', size: 'XL', color: 'Indigo Blue', color_code: '#4b0082', stock_quantity: 0 }, // Out of stock

        // Teal A-Line variants
        { id: 'pv11', product_id: 'p3', size: 'S', color: 'Teal', color_code: '#008080', stock_quantity: 15 },
        { id: 'pv12', product_id: 'p3', size: 'M', color: 'Teal', color_code: '#008080', stock_quantity: 20 },
        { id: 'pv13', product_id: 'p3', size: 'L', color: 'Teal', color_code: '#008080', stock_quantity: 10 },
        
        // Sarees - Free Size (FS)
        { id: 'pv14', product_id: 'p4', size: 'FS', color: 'Magenta Pink', color_code: '#FF007F', stock_quantity: 10 },
        { id: 'pv15', product_id: 'p5', size: 'FS', color: 'Mustard Yellow', color_code: '#E1AD01', stock_quantity: 6 },

        // Dupattas - Free Size (FS)
        { id: 'pv16', product_id: 'p6', size: 'FS', color: 'Crimson Red', color_code: '#DC143C', stock_quantity: 15 },
        { id: 'pv17', product_id: 'p7', size: 'FS', color: 'Sage Green', color_code: '#8FBC8F', stock_quantity: 8 }
      ],
      product_images: [
        { id: 'img1_1', product_id: 'p1', image_url: '/images/products/kurta1_front.jpg', sort_order: 1 },
        { id: 'img1_2', product_id: 'p1', image_url: '/images/products/kurta1_folded.jpg', sort_order: 2 },
        { id: 'img1_3', product_id: 'p1', image_url: '/images/products/kurta1_close.jpg', sort_order: 3 },

        { id: 'img2_1', product_id: 'p2', image_url: '/images/products/kurta2_front.jpg', sort_order: 1 },
        { id: 'img2_2', product_id: 'p2', image_url: '/images/products/kurta2_folded.jpg', sort_order: 2 },
        
        { id: 'img3_1', product_id: 'p3', image_url: '/images/products/kurta3_front.jpg', sort_order: 1 },

        { id: 'img4_1', product_id: 'p4', image_url: '/images/products/saree1_front.jpg', sort_order: 1 },
        { id: 'img4_2', product_id: 'p4', image_url: '/images/products/saree1_detail.jpg', sort_order: 2 },

        { id: 'img5_1', product_id: 'p5', image_url: '/images/products/saree2_front.jpg', sort_order: 1 },

        { id: 'img6_1', product_id: 'p6', image_url: '/images/products/dupatta1_front.jpg', sort_order: 1 },
        { id: 'img7_1', product_id: 'p7', image_url: '/images/products/dupatta2_front.jpg', sort_order: 1 }
      ],
      orders: [
        {
          id: 'ord1',
          user_id: 'customer-id-1234',
          status: 'Delivered',
          total_amount: 1499,
          discount_amount: 0,
          shipping_address: {
            name: 'Naveen Kumar',
            address_line: '123, Green Meadows Layout',
            city: 'Bangalore',
            state: 'Karnataka',
            pincode: '560037',
            phone: '9999988888'
          },
          payment_status: 'Paid',
          payment_details: { method: 'Simulated', transaction_id: 'tx_992384' },
          created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      order_items: [
        {
          id: 'oi1',
          order_id: 'ord1',
          product_variant_id: 'pv1',
          quantity: 1,
          price_at_purchase: 1499
        }
      ],
      offers: [
        {
          id: 'off1',
          title: 'Festive Combo Offer',
          description: 'Buy Any 2 Kurta Sets @ ₹1500! (Discount applied automatically at checkout)',
          type: 'combo',
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true
        },
        {
          id: 'off2',
          title: 'Special Discount Banner',
          description: 'Get an extra 5% off on all sarees using simulated coupon code FESTIVE5',
          type: 'flat_discount',
          discount_percentage: 5,
          expires_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true
        }
      ]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2));
  }
}

// Read database file Helper
function readLocalDb(): any {
  initLocalDb();
  const data = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(data);
}

// Write database file Helper
function writeLocalDb(data: any) {
  initLocalDb();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Supabase client instance (if configured)
const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseServiceKey) : null;

// Database interface implementation
export const db = {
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
      return (data || []).map((p: any) => ({
        ...p,
        variants: p.product_variants,
        images: p.product_images
      }));
    } else {
      const data = readLocalDb();
      let productsList: Product[] = data.products.map((p: Product) => {
        return {
          ...p,
          variants: data.product_variants.filter((v: ProductVariant) => v.product_id === p.id),
          images: data.product_images.filter((img: ProductImage) => img.product_id === p.id)
        };
      });

      if (filters?.category) {
        productsList = productsList.filter(p => p.category === filters.category);
      }
      if (filters?.query) {
        const q = filters.query.toLowerCase();
        productsList = productsList.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
      }
      return productsList;
    }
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
        if (error.code === 'PGRST116') return null; // Not found
        throw error;
      }
      return {
        ...data,
        variants: data.product_variants,
        images: data.product_images
      };
    } else {
      const data = readLocalDb();
      const product = data.products.find((p: Product) => p.id === id);
      if (!product) return null;
      return {
        ...product,
        variants: data.product_variants.filter((v: ProductVariant) => v.product_id === id),
        images: data.product_images.filter((img: ProductImage) => img.product_id === id)
      };
    }
  },

  async createProduct(productData: Omit<Product, 'id' | 'created_at'>, variantsData: Omit<ProductVariant, 'id' | 'product_id'>[], imagesData: Omit<ProductImage, 'id' | 'product_id'>[]): Promise<Product> {
    const newId = Math.random().toString(36).substring(2, 11);
    const createdAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data: prod, error: prodErr } = await supabase
        .from('products')
        .insert([{ ...productData, created_at: createdAt }])
        .select()
        .single();
      if (prodErr) throw prodErr;

      const vars = variantsData.map(v => ({ ...v, product_id: prod.id }));
      if (vars.length > 0) {
        const { error: varErr } = await supabase.from('product_variants').insert(vars);
        if (varErr) throw varErr;
      }

      const imgs = imagesData.map(img => ({ ...img, product_id: prod.id }));
      if (imgs.length > 0) {
        const { error: imgErr } = await supabase.from('product_images').insert(imgs);
        if (imgErr) throw imgErr;
      }

      return this.getProductById(prod.id) as Promise<Product>;
    } else {
      const dbData = readLocalDb();
      const newProduct: Product = {
        ...productData,
        id: newId,
        is_active: true,
        created_at: createdAt
      };
      
      const newVariants = variantsData.map((v, i) => ({
        ...v,
        id: `pv_${newId}_${i}`,
        product_id: newId
      }));

      const newImages = imagesData.map((img, i) => ({
        ...img,
        id: `img_${newId}_${i}`,
        product_id: newId
      }));

      dbData.products.push(newProduct);
      dbData.product_variants.push(...newVariants);
      dbData.product_images.push(...newImages);
      writeLocalDb(dbData);

      return {
        ...newProduct,
        variants: newVariants,
        images: newImages
      };
    }
  },

  async updateProduct(id: string, productData: Partial<Product>, variantsData?: ProductVariant[], imagesData?: ProductImage[]): Promise<Product> {
    if (isSupabaseConfigured && supabase) {
      const { error: prodErr } = await supabase
        .from('products')
        .update(productData)
        .eq('id', id);
      if (prodErr) throw prodErr;

      if (variantsData) {
        // Simple variant update: delete old variants, insert new
        const { error: delErr } = await supabase.from('product_variants').delete().eq('product_id', id);
        if (delErr) throw delErr;
        const { error: insErr } = await supabase.from('product_variants').insert(variantsData.map(v => {
          const { id: _, ...rest } = v; // let DB assign UUIDs
          return { ...rest, product_id: id };
        }));
        if (insErr) throw insErr;
      }

      if (imagesData) {
        const { error: delErr } = await supabase.from('product_images').delete().eq('product_id', id);
        if (delErr) throw delErr;
        const { error: insErr } = await supabase.from('product_images').insert(imagesData.map(img => {
          const { id: _, ...rest } = img;
          return { ...rest, product_id: id };
        }));
        if (insErr) throw insErr;
      }

      return this.getProductById(id) as Promise<Product>;
    } else {
      const dbData = readLocalDb();
      const index = dbData.products.findIndex((p: Product) => p.id === id);
      if (index === -1) throw new Error('Product not found');

      dbData.products[index] = {
        ...dbData.products[index],
        ...productData
      };

      if (variantsData) {
        // Keep variants matching current product
        dbData.product_variants = dbData.product_variants.filter((v: ProductVariant) => v.product_id !== id);
        dbData.product_variants.push(...variantsData.map((v, idx) => ({
          ...v,
          id: v.id || `pv_${id}_${idx}`,
          product_id: id
        })));
      }

      if (imagesData) {
        dbData.product_images = dbData.product_images.filter((img: ProductImage) => img.product_id !== id);
        dbData.product_images.push(...imagesData.map((img, idx) => ({
          ...img,
          id: img.id || `img_${id}_${idx}`,
          product_id: id
        })));
      }

      writeLocalDb(dbData);
      return this.getProductById(id) as Promise<Product>;
    }
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('products').update({ is_active: false }).eq('id', id);
      if (error) throw error;
      return true;
    } else {
      const dbData = readLocalDb();
      const product = dbData.products.find((p: Product) => p.id === id);
      if (product) {
        product.is_active = false;
        writeLocalDb(dbData);
        return true;
      }
      return false;
    }
  },

  async bulkUpdateStock(updates: { variantId: string; quantity: number }[]): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      // Direct sequential updates (for simple setup)
      for (const update of updates) {
        const { error } = await supabase
          .from('product_variants')
          .update({ stock_quantity: update.quantity })
          .eq('id', update.variantId);
        if (error) throw error;
      }
      return true;
    } else {
      const dbData = readLocalDb();
      for (const update of updates) {
        const variant = dbData.product_variants.find((v: ProductVariant) => v.id === update.variantId);
        if (variant) {
          variant.stock_quantity = Math.max(0, update.quantity);
        }
      }
      writeLocalDb(dbData);
      return true;
    }
  },

  // USERS
  async getUserByEmail(email: string): Promise<User | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email.toLowerCase().trim())
        .single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      return data;
    } else {
      const dbData = readLocalDb();
      const user = dbData.users.find((u: User) => u.email.toLowerCase().trim() === email.toLowerCase().trim());
      return user || null;
    }
  },

  async createUser(userData: Omit<User, 'id' | 'created_at'>): Promise<User> {
    const newId = 'u_' + Math.random().toString(36).substring(2, 11);
    const createdAt = new Date().toISOString();
    const newUser: User = {
      ...userData,
      email: userData.email.toLowerCase().trim(),
      id: newId,
      created_at: createdAt
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('users')
        .insert([newUser])
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const dbData = readLocalDb();
      dbData.users.push(newUser);
      writeLocalDb(dbData);
      return newUser;
    }
  },

  async updateUserProfile(userId: string, updateData: Partial<Omit<User, 'id' | 'role' | 'password_hash' | 'created_at'>>): Promise<User> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', userId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const dbData = readLocalDb();
      const idx = dbData.users.findIndex((u: User) => u.id === userId);
      if (idx === -1) throw new Error('User not found');
      dbData.users[idx] = {
        ...dbData.users[idx],
        ...updateData
      };
      writeLocalDb(dbData);
      return dbData.users[idx];
    }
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
      return (data || []).map((o: any) => ({
        ...o,
        items: o.order_items
      }));
    } else {
      const dbData = readLocalDb();
      return [...dbData.orders].reverse().map((o: Order) => ({
        ...o,
        items: dbData.order_items.filter((item: OrderItem) => item.order_id === o.id).map((item: OrderItem) => {
          const variant = dbData.product_variants.find((v: ProductVariant) => v.id === item.product_variant_id);
          const product = variant ? dbData.products.find((p: Product) => p.id === variant.product_id) : null;
          return {
            ...item,
            product_name: product ? product.name : 'Unknown Product',
            variant_size: variant ? variant.size : '',
            variant_color: variant ? variant.color : ''
          };
        })
      }));
    }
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
      return (data || []).map((o: any) => ({
        ...o,
        items: o.order_items
      }));
    } else {
      const dbData = readLocalDb();
      const userOrders = dbData.orders.filter((o: Order) => o.user_id === userId);
      return [...userOrders].reverse().map((o: Order) => ({
        ...o,
        items: dbData.order_items.filter((item: OrderItem) => item.order_id === o.id).map((item: OrderItem) => {
          const variant = dbData.product_variants.find((v: ProductVariant) => v.id === item.product_variant_id);
          const product = variant ? dbData.products.find((p: Product) => p.id === variant.product_id) : null;
          return {
            ...item,
            product_name: product ? product.name : 'Unknown Product',
            variant_size: variant ? variant.size : '',
            variant_color: variant ? variant.color : ''
          };
        })
      }));
    }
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
      return {
        ...data,
        items: data.order_items
      };
    } else {
      const dbData = readLocalDb();
      const order = dbData.orders.find((o: Order) => o.id === id);
      if (!order) return null;
      return {
        ...order,
        items: dbData.order_items.filter((item: OrderItem) => item.order_id === id).map((item: OrderItem) => {
          const variant = dbData.product_variants.find((v: ProductVariant) => v.id === item.product_variant_id);
          const product = variant ? dbData.products.find((p: Product) => p.id === variant.product_id) : null;
          return {
            ...item,
            product_name: product ? product.name : 'Unknown Product',
            variant_size: variant ? variant.size : '',
            variant_color: variant ? variant.color : ''
          };
        })
      };
    }
  },

  async createOrder(orderData: Omit<Order, 'id' | 'status' | 'created_at'>, itemsData: Omit<OrderItem, 'id' | 'order_id'>[]): Promise<Order> {
    const newOrderId = 'ord_' + Math.random().toString(36).substring(2, 11);
    const createdAt = new Date().toISOString();
    const newOrder: Order = {
      ...orderData,
      id: newOrderId,
      status: 'Confirmed', // Automatically confirm on successful payment simulation
      created_at: createdAt
    };

    if (isSupabaseConfigured && supabase) {
      const { data: ord, error: ordErr } = await supabase
        .from('orders')
        .insert([newOrder])
        .select()
        .single();
      if (ordErr) throw ordErr;

      const items = itemsData.map(item => ({ ...item, order_id: ord.id }));
      const { error: itemsErr } = await supabase.from('order_items').insert(items);
      if (itemsErr) throw itemsErr;

      // Update variant stock in Supabase
      for (const item of itemsData) {
        // Fetch current stock
        const { data: vData } = await supabase.from('product_variants').select('stock_quantity').eq('id', item.product_variant_id).single();
        if (vData) {
          const newStock = Math.max(0, vData.stock_quantity - item.quantity);
          await supabase.from('product_variants').update({ stock_quantity: newStock }).eq('id', item.product_variant_id);
        }
      }

      return this.getOrderById(ord.id) as Promise<Order>;
    } else {
      const dbData = readLocalDb();
      
      const newItems = itemsData.map((item, idx) => ({
        ...item,
        id: `oi_${newOrderId}_${idx}`,
        order_id: newOrderId
      }));

      // Deduct stock
      for (const item of itemsData) {
        const variant = dbData.product_variants.find((v: ProductVariant) => v.id === item.product_variant_id);
        if (variant) {
          variant.stock_quantity = Math.max(0, variant.stock_quantity - item.quantity);
        }
      }

      dbData.orders.push(newOrder);
      dbData.order_items.push(...newItems);
      writeLocalDb(dbData);

      return {
        ...newOrder,
        items: newItems
      };
    }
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
      return data;
    } else {
      const dbData = readLocalDb();
      const order = dbData.orders.find((o: Order) => o.id === orderId);
      if (!order) throw new Error('Order not found');
      order.status = status;
      writeLocalDb(dbData);
      return this.getOrderById(orderId) as Promise<Order>;
    }
  },

  // OFFERS
  async getOffers(): Promise<OfferBanner[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('offers').select('*');
      if (error) throw error;
      return data;
    } else {
      const dbData = readLocalDb();
      return dbData.offers || [];
    }
  },

  async updateOffer(id: string, offerData: Partial<OfferBanner>): Promise<OfferBanner> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('offers')
        .update(offerData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const dbData = readLocalDb();
      const index = dbData.offers.findIndex((o: OfferBanner) => o.id === id);
      if (index === -1) throw new Error('Offer not found');
      dbData.offers[index] = {
        ...dbData.offers[index],
        ...offerData
      };
      writeLocalDb(dbData);
      return dbData.offers[index];
    }
  },

  // ANALYTICS / STATS
  async getStats() {
    if (isSupabaseConfigured && supabase) {
      // Fetch data to calculate metrics
      const { data: orders } = await supabase.from('orders').select('total_amount, status');
      const { data: variants } = await supabase.from('product_variants').select('stock_quantity, product_id');
      
      const completedOrders = (orders || []).filter(o => o.status !== 'Cancelled');
      const totalOrders = completedOrders.length;
      const totalRevenue = completedOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
      const lowStockAlerts = (variants || []).filter(v => v.stock_quantity < 5).length;

      return {
        totalOrders,
        totalRevenue,
        lowStockAlerts
      };
    } else {
      const dbData = readLocalDb();
      const activeOrders = dbData.orders.filter((o: Order) => o.status !== 'Cancelled');
      const totalOrders = activeOrders.length;
      const totalRevenue = activeOrders.reduce((sum: number, o: Order) => sum + o.total_amount, 0);
      const lowStockAlerts = dbData.product_variants.filter((v: ProductVariant) => v.stock_quantity < 5).length;

      return {
        totalOrders,
        totalRevenue,
        lowStockAlerts
      };
    }
  }
};
