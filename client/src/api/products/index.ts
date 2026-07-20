import { buildUrl, buildHeaders, handleResponse } from '../http.ts';
import type { CounterOffer } from '../offers/index.ts';

export interface ProductSummary {
  id: string;
  name: string;
  price: string;
  status: 'available' | 'reserved' | 'sold';
  createdAt: string;
  seller: { id: string; name: string };
  firstImage: string | null;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  displayOrder: number;
}

export interface ProductDetail {
  id: string;
  name: string;
  description: string | null;
  price: string;
  status: 'available' | 'reserved' | 'sold';
  reservedForUserId: string | null;
  createdAt: string;
  updatedAt: string;
  seller: { id: string; name: string };
  images: ProductImage[];
  offers: CounterOffer[];
}

export interface ProductsResponse {
  products: ProductSummary[];
}

export async function fetchProducts(): Promise<ProductsResponse> {
  const res = await fetch(buildUrl('/products'), {
    headers: buildHeaders(),
  });
  return handleResponse<ProductsResponse>(res);
}

export async function fetchProduct(id: string): Promise<{ product: ProductDetail }> {
  const res = await fetch(buildUrl(`/products/${id}`), {
    headers: buildHeaders(),
  });
  return handleResponse<{ product: ProductDetail }>(res);
}

export async function createProduct(formData: FormData): Promise<{ product: { id: string } }> {
  const res = await fetch(buildUrl('/products'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${localStorage.getItem('token') ?? ''}` },
    body: formData,
  });
  return handleResponse<{ product: { id: string } }>(res);
}

export async function purchaseProduct(id: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(buildUrl(`/products/${id}/purchase`), {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
  });
  return handleResponse<{ success: boolean; message: string }>(res);
}