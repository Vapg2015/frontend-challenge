import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { allHandlers } from '@/mocks/handlers';
import { resetStore } from '@/mocks/data/store';
import { FavoritesProvider, useFavorites } from '@/hooks/useFavorites';
import { CartProvider, useCart } from '@/hooks/useCart';
import { api, isTokenExpired, setAuthTokens, clearAuthTokens } from '@/api/axios';
import type { Order, AuthTokens } from '@/api/contracts';

const server = setupServer(...allHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetStore();
  clearAuthTokens();
  localStorage.clear();
});
afterAll(() => server.close());

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('Auth token expiry & refresh', () => {
  it('detects expired tokens when expiresAt is in the past', () => {
    expect(
      isTokenExpired({
        accessToken: 'a',
        refreshToken: 'r',
        expiresIn: 3600,
        expiresAt: Date.now() - 1000,
      })
    ).toBe(true);

    expect(
      isTokenExpired({
        accessToken: 'a',
        refreshToken: 'r',
        expiresIn: 3600,
        expiresAt: Date.now() + 3600 * 1000,
      })
    ).toBe(false);
  });

  it('refreshes token for the matching user from refreshToken', async () => {
    const res = await api.post<AuthTokens>('/auth/refresh', {
      refreshToken: 'refresh_user_2_12345_abc',
    });
    expect(res.data.accessToken).toBe('user_user_2');
    expect(res.data.refreshToken).toContain('refresh_user_2_');
  });
});

describe('FavoritesProvider', () => {
  it('loads, adds, and removes favorites without response unwrapping errors', async () => {
    setAuthTokens({
      accessToken: 'user_user_1',
      refreshToken: 'refresh_user_1_123_abc',
      expiresIn: 3600,
    });

    const BaseWrapper = createWrapper();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <BaseWrapper>
        <FavoritesProvider userId="user_1">{children}</FavoritesProvider>
      </BaseWrapper>
    );

    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const initialCount = result.current.favorites.length;

    await act(async () => {
      await result.current.toggleFavorite('nft_2');
    });
    expect(result.current.isFavorite('nft_2')).toBe(true);
    expect(result.current.favorites.length).toBe(initialCount + 1);

    await act(async () => {
      await result.current.toggleFavorite('nft_2');
    });
    expect(result.current.isFavorite('nft_2')).toBe(false);
    expect(result.current.favorites.length).toBe(initialCount);
  });
});

describe('CartProvider & Order Idempotency', () => {
  it('adds items to cart and updates itemCount', async () => {
    setAuthTokens({
      accessToken: 'user_user_1',
      refreshToken: 'refresh_user_1_123_abc',
      expiresIn: 3600,
    });

    const BaseWrapper = createWrapper();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <BaseWrapper>
        <CartProvider>{children}</CartProvider>
      </BaseWrapper>
    );

    const { result } = renderHook(() => useCart(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.addItem('nft_1', 1);
    });

    expect(result.current.itemCount).toBeGreaterThanOrEqual(1);
    expect(result.current.error).toBeNull();
  });

  it('returns existing order on idempotent retry with same quoteId', async () => {
    setAuthTokens({
      accessToken: 'user_user_1',
      refreshToken: 'refresh_user_1_123_abc',
      expiresIn: 3600,
    });

    await api.post('/cart/items', { nftId: 'nft_1', quantity: 1 });

    const walletsRes = await api.get<Array<{ address: string; network: string }>>('/wallets');
    const wallet = walletsRes.data[0];

    const payload = {
      idempotencyKey: 'idem_test_123',
      quoteId: 'quote_test_123',
      walletAddress: wallet.address,
      network: wallet.network,
      collectorInfo: { email: 'test@example.com', name: 'Test User' },
    };

    const first = await api.post<Order>('/orders', payload);
    const second = await api.post<Order>('/orders', payload);

    expect(second.data.id).toBe(first.data.id);
  });
});
