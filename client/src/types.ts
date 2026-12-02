export type Role = 'user' | 'admin';

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  title: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  categoryId: number;
  categoryName: string;
}

export interface ProductInput {
  title: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  categoryId: number;
}

export type SortKey = 'new' | 'price_asc' | 'price_desc';

export interface ProductFilters {
  q: string;
  categoryId: number | null;
  minPrice: string;
  maxPrice: string;
  sort: SortKey;
}

export interface CartItem {
  productId: number;
  title: string;
  price: number;
  imageUrl: string;
  stock: number;
  quantity: number;
}

export type OrderStatus = 'new' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: number;
  title: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  status: OrderStatus;
  total: number;
  address: string;
  createdAt: string;
  userId: number;
  userEmail: string;
  items: OrderItem[];
}
