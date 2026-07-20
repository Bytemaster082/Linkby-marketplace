import { buildUrl, buildHeaders, handleResponse } from '../http.ts';

export interface CounterOffer {
  id: string;
  buyerId: string;
  buyerName: string;
  offeredBy: 'buyer' | 'seller';
  price: string;
  status: 'pending' | 'accepted' | 'countered';
  parentOfferId: string | null;
  createdAt: string;
}

export async function createOffer(
  productId: string,
  price: number,
): Promise<{ offer: CounterOffer }> {
  const res = await fetch(buildUrl(`/products/${productId}/offers`), {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ price }),
  });
  return handleResponse<{ offer: CounterOffer }>(res);
}

export async function counterOffer(
  productId: string,
  offerId: string,
  price: number,
): Promise<{ offer: CounterOffer }> {
  const res = await fetch(buildUrl(`/products/${productId}/offers/${offerId}/counter`), {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ price }),
  });
  return handleResponse<{ offer: CounterOffer }>(res);
}

export async function acceptOffer(
  productId: string,
  offerId: string,
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(buildUrl(`/products/${productId}/offers/${offerId}/accept`), {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
  });
  return handleResponse<{ success: boolean; message: string }>(res);
}