export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: 'customer' | 'admin';
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  name_th: string;
  category: 'Milk Tea' | 'Fresh Tea' | 'Matcha' | 'Signature';
  price: number;
  description: string;
  image_url: string;
  is_bestseller: number | boolean;
  is_recommended: number | boolean;
  is_active: number | boolean;
  created_at: string;
}

export interface CartItem {
  cartId: string;
  product: Product;
  quantity: number;
  sweetness: string;
  ice_level: string;
  toppings: string[];
  toppings_price: number;
  unit_total: number;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string;
  quantity: number;
  unit_price: number;
  sweetness: string;
  ice_level: string;
  toppings: string[];
  toppings_price: number;
  line_total: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_method: 'delivery' | 'pickup';
  payment_method: 'promptpay' | 'card' | 'cod';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  status: 'pending' | 'preparing' | 'delivering' | 'completed' | 'cancelled';
  promo_code: string;
  discount_amount: number;
  subtotal: number;
  total: number;
  note: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface Promotion {
  id: number;
  code: string;
  description: string;
  discount_percent: number;
  min_order: number;
  expires_at: string;
  is_active: number | boolean;
}

export interface Ingredient {
  id: number;
  name: string;
  unit: string;
  stock: number;
  min_threshold: number;
  updated_at: string;
}

export interface IngredientLog {
  id: number;
  ingredient_id: number;
  ingredient_name: string;
  change_amount: number;
  reason: string;
  created_at: string;
}

export interface CustomerSummary {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
  order_count: number;
  total_spent: number;
}

export interface StoreSettings {
  store_name: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  logo_url: string;
  banner_url: string;
  phone: string;
  email: string;
  address: string;
  line_id: string;
  instagram: string;
  facebook: string;
  about_story: string;
  [key: string]: string;
}
