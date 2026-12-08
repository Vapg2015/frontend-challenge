/**
 * Favorites Hook
 * Manages user favorites with optimistic updates and persistence
 */

import {
	createContext,
	useContext,
	useCallback,
	useMemo,
	type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/axios";
import { queryKeys, optimisticHelpers } from "../api/queryClient";
import { useOptionalAuth } from "./useAuth";
import type { Favorite } from "../api/contracts";

// ============================================
// Types
// ============================================

interface FavoritesContextType {
	favorites: Favorite[];
	favoriteIds: Set<string>;
	isLoading: boolean;
	error: string | null;

	// Actions
	toggleFavorite: (nftId: string) => Promise<void>;
	addFavorite: (nftId: string) => Promise<void>;
	removeFavorite: (nftId: string) => Promise<void>;
	isFavorite: (nftId: string) => boolean;
	refreshFavorites: () => Promise<void>;
	clearError: () => void;
}

// ============================================
// Context Creation
// ============================================

const FavoritesContext = createContext<FavoritesContextType | null>(null);

// ============================================
// Provider Component
// ============================================

interface FavoritesProviderProps {
	children: ReactNode;
	userId?: string;
}

type ToggleFavoriteResponse =
	{ type: "add"; favorite: Favorite } | { type: "remove"; nftId: string };

export const FavoritesProvider = ({
	children,
	userId,
}: FavoritesProviderProps) => {
	const queryClient = useQueryClient();
	const auth = useOptionalAuth();
	const effectiveUserId = userId ?? auth?.user?.id;

	// ============================================
	// Favorites Query
	// ============================================

	const {
		data: favorites = [],
		isLoading,
		refetch,
	} = useQuery({
		queryKey: queryKeys.favorites(effectiveUserId),
		queryFn: async () => {
			const res = await api.get<Favorite[]>("/favorites");
			return res.data;
		},
		enabled: !!effectiveUserId,
		staleTime: 30_000,
	});

	const favoriteIds = useMemo(
		() => new Set(favorites.map((f) => f.nftId)),
		[favorites],
	);

	// ============================================
	// Mutations
	// ============================================

	const toggleFavoriteMutation = useMutation<
		ToggleFavoriteResponse,
		Error,
		string,
		{ previousFavorites: Favorite[] | undefined; wasFav: boolean }
	>({
		mutationFn: async (nftId: string) => {
			const isFav = favoriteIds.has(nftId);
			if (isFav) {
				const response = await api.delete<{
					nftId?: string;
					success?: boolean;
				}>(`/favorites/${nftId}`);
				return { type: "remove", nftId: response.data?.nftId ?? nftId };
			}
			const response = await api.post<Favorite>("/favorites", { nftId });
			return { type: "add", favorite: response.data };
		},
		onMutate: async (nftId) => {
			await queryClient.cancelQueries({
				queryKey: queryKeys.favorites(effectiveUserId),
			});
			const previousFavorites = queryClient.getQueryData<Favorite[]>(
				queryKeys.favorites(effectiveUserId),
			);
			const wasFav = favoriteIds.has(nftId);

			// Optimistic update
			optimisticHelpers.toggleFavorite(
				queryClient,
				nftId,
				!wasFav,
				effectiveUserId,
			);

			return { previousFavorites, wasFav };
		},
		onError: (_err, nftId, context) => {
			if (context?.previousFavorites !== undefined) {
				queryClient.setQueryData(
					queryKeys.favorites(effectiveUserId),
					context.previousFavorites,
				);
				optimisticHelpers.toggleFavorite(
					queryClient,
					nftId,
					context.wasFav,
					effectiveUserId,
				);
			}
		},
		onSuccess: (result, nftId) => {
			queryClient.setQueryData<Favorite[]>(
				queryKeys.favorites(effectiveUserId),
				(old) => {
					const list = old ?? [];
					if (result.type === "remove") {
						return list.filter((f) => f.nftId !== nftId);
					}
					if (list.some((f) => f.nftId === nftId)) {
						return list;
					}
					return [...list, result.favorite];
				},
			);
		},
	});

	// ============================================
	// Actions
	// ============================================

	const toggleFavorite = useCallback(
		async (nftId: string) => {
			await toggleFavoriteMutation.mutateAsync(nftId);
		},
		[toggleFavoriteMutation],
	);

	const addFavorite = useCallback(
		async (nftId: string) => {
			if (!favoriteIds.has(nftId)) {
				await toggleFavoriteMutation.mutateAsync(nftId);
			}
		},
		[toggleFavoriteMutation, favoriteIds],
	);

	const removeFavorite = useCallback(
		async (nftId: string) => {
			if (favoriteIds.has(nftId)) {
				await toggleFavoriteMutation.mutateAsync(nftId);
			}
		},
		[toggleFavoriteMutation, favoriteIds],
	);

	const isFavorite = useCallback(
		(nftId: string) => {
			return favoriteIds.has(nftId);
		},
		[favoriteIds],
	);

	const refreshFavorites = useCallback(async () => {
		await refetch();
	}, [refetch]);

	const clearError = useCallback(() => {
		toggleFavoriteMutation.reset();
	}, [toggleFavoriteMutation]);

	// ============================================
	// Render
	// ============================================

	return (
		<FavoritesContext.Provider
			value={{
				favorites,
				favoriteIds,
				isLoading,
				error: toggleFavoriteMutation.error?.message || null,
				toggleFavorite,
				addFavorite,
				removeFavorite,
				isFavorite,
				refreshFavorites,
				clearError,
			}}>
			{children}
		</FavoritesContext.Provider>
	);
};

// ============================================
// Hook
// ============================================

export const useFavorites = (): FavoritesContextType => {
	const context = useContext(FavoritesContext);
	if (!context) {
		throw new Error("useFavorites must be used within a FavoritesProvider");
	}
	return context;
};
