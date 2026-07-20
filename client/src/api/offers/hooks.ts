import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createOffer, counterOffer, acceptOffer } from './index.ts';
import { productKeys } from '../products/hooks.ts';

export function useCreateOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, price }: { productId: string; price: number }) =>
      createOffer(productId, price),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(variables.productId) });
    },
  });
}

export function useCounterOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      offerId,
      price,
    }: {
      productId: string;
      offerId: string;
      price: number;
    }) => counterOffer(productId, offerId, price),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(variables.productId) });
    },
  });
}

export function useAcceptOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, offerId }: { productId: string; offerId: string }) =>
      acceptOffer(productId, offerId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(variables.productId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}