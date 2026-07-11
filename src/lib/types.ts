export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: 'customer' | 'admin';
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: 'Kurta Sets' | 'Sarees' | 'Dupattas';
  fabric: string;
  price: number;
  offer_price: number | null;
  set_contents: string;
  is_active: boolean;
  created_at: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size: string; // 'S' | 'M' | 'L' | 'XL'
  color: string;
  color_code: string; // Hex color code
  stock_quantity: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  sort_order: number;
}

export interface Order {
  id: string;
  user_id: string | null; // Nullable for Guest Checkout
  guest_email?: string;
  guest_phone?: string;
  status: 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
  total_amount: number;
  discount_amount: number;
  shipping_address: Address;
  payment_status: 'Pending' | 'Paid' | 'Failed';
  payment_details?: {
    method: 'Stripe' | 'Razorpay' | 'Simulated';
    transaction_id?: string;
  };
  created_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_variant_id: string;
  quantity: number;
  price_at_purchase: number;
  product_name?: string;
  variant_size?: string;
  variant_color?: string;
}

export interface Address {
  id?: string;
  user_id?: string;
  name: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email?: string;
}

export interface OfferBanner {
  id: string;
  title: string;
  description: string;
  type: 'combo' | 'flat_discount';
  discount_percentage?: number;
  expires_at: string;
  is_active: boolean;
}
