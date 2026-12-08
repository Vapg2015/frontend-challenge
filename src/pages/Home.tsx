import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch, Outlet } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { api } from '@/api/axios';
import { queryKeys } from '@/api/queryClient';
import type { NFTListParams, PaginatedResponse, NFT, Collection } from '@/api/contracts';
import { formatETH, formatUSD } from '@/utils/format';
import artwork03 from '@/assets/NFT Artwork 03.svg';
import artwork04 from '@/assets/NFT Artwork 04.svg';
import artwork06 from '@/assets/NFT Artwork 06.svg';
import artwork07 from '@/assets/NFT Artwork 07.svg';
import artwork08 from '@/assets/NFT Artwork 08.svg';
import collection01 from '@/assets/NFT Collection Artwork 01.svg';
import collection06 from '@/assets/NFT Collection Artwork 06.svg';
import imageFallback from '@/assets/Image.svg';

export function HomePage() {
  const search = useSearch({ strict: false }) as any;
  const navigate = useNavigate();

  const queryParams: NFTListParams = {
    search: search.search,
    collectionId: search.collection,
    status: search.status,
    minPrice: search.minPrice,
    maxPrice: search.maxPrice,
    sortBy: search.sortBy ?? 'createdAt',
    sortOrder: search.sortOrder ?? 'desc',
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 6, // Updated to 6 to match design
  };

  const {
    data: nftsResponse,
    isLoading,
    isError,
  } = useQuery({
    queryKey: queryKeys.nfts({ ...queryParams }),
    queryFn: ({ signal }) => api.get<PaginatedResponse<NFT>>('/nfts', { params: queryParams, signal }),
    placeholderData: (previous) => previous,
  });

  const { data: collectionsResponse } = useQuery({
    queryKey: queryKeys.collections(),
    queryFn: ({ signal }) => api.get<Collection[]>('/collections', { signal }),
    staleTime: 5 * 60_000,
  });

  const [minPriceInput, setMinPriceInput] = useState<string>(search.minPrice ?? '');
  const [maxPriceInput, setMaxPriceInput] = useState<string>(search.maxPrice ?? '');

  const nfts = nftsResponse?.data?.data ?? [];
  const pagination = nftsResponse?.data?.pagination;
  const collections = collectionsResponse?.data ?? [];

  const updateSearch = (patch: Record<string, unknown>) => {
    navigate({
      to: '/',
      search: (prev: Record<string, unknown>) => ({ ...prev, ...patch }),
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 mb-24">
      {/* Hero Section */}
      <div className="flex flex-col lg:flex-row items-center gap-12 py-12 mb-16">
        <div className="lg:w-1/2 space-y-6">
          <p className="text-sm font-bold tracking-widest text-text-muted">Bem-vindo à Kurio</p>
          <h1 className="text-4xl lg:text-5xl font-extrabold text-text-primary leading-[1.1] tracking-wide uppercase drop-shadow-sm">
            SEJA DONO DO FUTURO<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber to-coral">DA ARTE DIGITAL</span>
          </h1>
          <p className="text-text-muted max-w-lg leading-relaxed text-sm font-medium">
            Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara, apoie artistas e tenha uma parte da cultura da internet.
          </p>
          <Button className="bg-amber hover:bg-amber/90 text-ink font-bold h-12 px-10 rounded-sm uppercase text-xs tracking-[0.2em] shadow-[0_0_20px_rgba(227,164,78,0.3)] transition-all hover:shadow-[0_0_30px_rgba(227,164,78,0.5)] hover:-translate-y-0.5">
            Explorar Coleção
          </Button>
          <div className="flex gap-3 pt-6">
            <div className="w-8 h-1 rounded-full bg-amber shadow-[0_0_8px_rgba(227,164,78,0.6)]"></div>
            <div className="w-8 h-1 rounded-full bg-border-soft hover:bg-amber/50 transition-colors cursor-pointer"></div>
            <div className="w-8 h-1 rounded-full bg-border-soft hover:bg-amber/50 transition-colors cursor-pointer"></div>
          </div>
        </div>
        <div className="lg:w-1/2 relative">
          <div className="absolute inset-0 bg-amber/20 blur-[100px] rounded-full mix-blend-screen pointer-events-none"></div>
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-surface-dark border border-border/50 shadow-2xl relative z-10">
            <img src={artwork07} alt="Hero" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-12">
        {/* Left Sidebar */}
        <aside className="lg:w-64 flex-shrink-0 space-y-10">
          <div>
            <h3 className="font-bold text-text-primary mb-6 tracking-wide">Coleções</h3>
            <ul className="space-y-4">
              {collections.map((c) => {
                const isActive = search.collection === c.id;
                return (
                  <li key={c.id} className="flex justify-between items-center text-sm">
                    <button
                      type="button"
                      onClick={() => updateSearch({ collection: isActive ? undefined : c.id, page: 1 })}
                      className={`text-left transition-colors ${isActive ? 'text-amber font-bold' : 'text-text-muted hover:text-amber'}`}
                    >
                      {c.name}
                    </button>
                    <span className="text-text-muted text-xs font-mono">({c.stats.totalItems})</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-text-primary mb-6 tracking-wide">Faixa de preço</h3>
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Min ETH"
                  aria-label="Preço mínimo"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                  className="w-1/2 h-8 bg-surface-card border border-border px-2 text-xs text-text-primary focus:outline-none focus:border-amber"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Max ETH"
                  aria-label="Preço máximo"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                  className="w-1/2 h-8 bg-surface-card border border-border px-2 text-xs text-text-primary focus:outline-none focus:border-amber"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  updateSearch({
                    minPrice: minPriceInput.trim() || undefined,
                    maxPrice: maxPriceInput.trim() || undefined,
                    page: 1,
                  })
                }
                className="h-8 border-amber text-amber hover:bg-amber/10 w-24 text-xs font-bold"
              >
                Aplicar
              </Button>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-text-primary mb-6 tracking-wide">Rede</h3>
            <ul className="space-y-4 text-sm text-text-muted">
              <li className="flex justify-between items-center"><span>Ethereum</span><span className="text-xs font-mono">(113)</span></li>
              <li className="flex justify-between items-center"><span>Polygon</span><span className="text-xs font-mono">(78)</span></li>
              <li className="flex justify-between items-center"><span>Solana</span><span className="text-xs font-mono">(56)</span></li>
            </ul>
          </div>

          <div className="bg-surface-card border border-border-soft rounded-xl p-6 text-center">
            <h3 className="text-amber font-bold tracking-widest text-sm mb-1 uppercase">NFT Em Destaque</h3>
            <p className="text-text-primary font-bold mb-6 text-sm">OFERTA LIMITADA</p>
            <div className="aspect-square rounded-lg overflow-hidden bg-background">
              <img src={artwork07} alt="Destaque" className="w-full h-full object-cover" />
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 space-y-8">
          {/* Tabs and Sort */}
          <div className="flex flex-col sm:flex-row justify-between items-end border-b border-border-soft pb-2">
            <div className="flex gap-6 text-sm font-bold">
              <button
                type="button"
                onClick={() => updateSearch({ sortBy: undefined, sortOrder: undefined, page: 1 })}
                className={`pb-2 ${!search.sortBy || search.sortBy === 'createdAt' ? 'text-amber border-b-2 border-amber' : 'text-text-muted hover:text-text-primary'}`}
              >
                Todos os NFTs
              </button>
              <button
                type="button"
                onClick={() => updateSearch({ sortBy: 'price', sortOrder: 'asc', page: 1 })}
                className={`pb-2 ${search.sortBy === 'price' ? 'text-amber border-b-2 border-amber' : 'text-text-muted hover:text-text-primary'}`}
              >
                Menor preço
              </button>
              <button
                type="button"
                onClick={() => updateSearch({ sortBy: 'popularity', sortOrder: 'desc', page: 1 })}
                className={`pb-2 ${search.sortBy === 'popularity' ? 'text-amber border-b-2 border-amber' : 'text-text-muted hover:text-text-primary'}`}
              >
                Em alta
              </button>
            </div>
            <div className="text-xs text-text-muted pb-2">
              Ordenar por: {search.sortBy === 'price' ? 'Menor preço' : search.sortBy === 'popularity' ? 'Popularidade' : 'Listados recentemente'}
            </div>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {isLoading ? (
              <div className="col-span-full py-12 text-center text-text-muted">Carregando NFTs...</div>
            ) : isError ? (
              <div className="col-span-full py-12 text-center text-error">Falha ao carregar NFTs.</div>
            ) : nfts.length === 0 ? (
              <div className="col-span-full py-12 text-center text-text-muted">Nenhum NFT encontrado.</div>
            ) : (
              nfts.map((nft, idx) => (
                <div key={nft.id} className="group cursor-pointer flex flex-col" onClick={() => navigate({ to: '/nft/$id', params: { id: nft.id } })}>
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-surface-dark border border-border-soft mb-4 shadow-lg group-hover:border-amber/50 transition-colors">
                    {/* Badge RARO */}
                    {(idx === 0 || idx === 3) && (
                      <div className="absolute top-3 left-3 z-10 bg-amber text-ink text-[10px] font-extrabold px-2 py-0.5 rounded-sm uppercase tracking-widest shadow-md">
                        Raro
                      </div>
                    )}
                    <img
                      src={nft.imageUrl}
                      alt={nft.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      onError={(e) => { e.currentTarget.src = artwork03 }}
                    />
                    {/* Hover overlay gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </div>
                  <div className="px-1">
                    <h3 className="font-bold text-sm text-text-primary truncate mb-1 group-hover:text-amber transition-colors">{nft.name} #{nft.tokenId || '0000'}</h3>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-2">
                        <span className="text-amber font-bold text-sm tracking-tight">{formatETH(nft.price.amount)}</span>
                        {nft.price.usdEquivalent !== undefined && (
                          <span className="text-text-muted text-xs font-medium">{formatUSD(nft.price.usdEquivalent)}</span>
                        )}
                      </div>
                      <span className="text-text-muted text-[10px] uppercase font-bold tracking-wider opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        Comprar →
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-end gap-2 pt-4">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateSearch({ page: p })}
                  className={`w-8 h-8 flex items-center justify-center rounded text-sm ${
                    p === pagination.page
                      ? 'bg-amber text-ink font-bold'
                      : 'border border-border-soft text-text-muted hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
              {pagination.hasNext && (
                <button
                  type="button"
                  onClick={() => updateSearch({ page: pagination.page + 1 })}
                  aria-label="Próxima página"
                  className="w-8 h-8 flex items-center justify-center rounded border border-border-soft text-text-muted hover:text-white text-sm"
                >
                  &gt;
                </button>
              )}
            </div>
          )}

          {/* Banners */}
          <div className="grid md:grid-cols-2 gap-6 pt-16">
            <div className="bg-surface-card rounded-xl overflow-hidden border border-border-soft flex">
              <div className="w-1/3 bg-background">
                <img src={collection01} alt="Lançamentos gênesis" className="w-full h-full object-cover" />
              </div>
              <div className="w-2/3 p-6 flex flex-col justify-center">
                <h3 className="font-bold text-text-primary mb-2">Lançamentos gênesis de edição limitada</h3>
                <p className="text-xs text-text-muted mb-4">Colecione edições escassas diretamente dos criadores antes da revelação pública.</p>
                <Button className="bg-amber text-ink font-bold h-8 text-xs w-fit px-4">Explorar →</Button>
              </div>
            </div>
            <div className="bg-surface-card rounded-xl overflow-hidden border border-border-soft flex">
              <div className="w-1/3 bg-background">
                <img src={collection06} alt="Arte digital selecionada" className="w-full h-full object-cover" />
              </div>
              <div className="w-2/3 p-6 flex flex-col justify-center">
                <h3 className="font-bold text-text-primary mb-2">Arte digital selecionada e muito mais</h3>
                <p className="text-xs text-text-muted mb-4">Explore novos artistas, coleções verificadas e obras digitais que definem a cultura.</p>
                <Button className="bg-amber text-ink font-bold h-8 text-xs w-fit px-4">Explorar →</Button>
              </div>
            </div>
          </div>

          {/* Diário da Cunhagem */}
          <div className="pt-16 text-center">
            <h2 className="text-2xl font-bold text-text-primary mb-2">Diário da Cunhagem</h2>
            <p className="text-xs text-text-muted mb-10">Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.</p>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-left">
              {[
                { title: 'Como funciona a propriedade de NFTs', date: '12 de setembro', read: 'Leitura de 4 min', img: artwork08 },
                { title: '10 artistas digitais para acompanhar', date: '12 de outubro', read: 'Leitura de 2 min', img: artwork07 },
                { title: 'Raridade, atributos e procedência', date: '15 de outubro', read: 'Leitura de 3 min', img: artwork04 },
                { title: 'Como proteger sua carteira', date: '16 de outubro', read: 'Leitura de 5 min', img: artwork06 }
              ].map((article, i) => (
                <div key={i} className="group cursor-pointer">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden border border-border-soft mb-4">
                    <img src={article.img} alt={article.title} className="w-full h-full object-cover transition-transform group-hover:scale-105" onError={(e) => { e.currentTarget.src = imageFallback }} />
                  </div>
                  <div className="text-[10px] text-text-muted mb-2 font-mono uppercase">{article.date} | {article.read}</div>
                  <h3 className="font-bold text-sm text-text-primary leading-tight mb-2 group-hover:text-amber transition-colors">{article.title}</h3>
                  <p className="text-xs text-text-muted mb-2 line-clamp-2">Aprenda a selecionar, negociar e verificar ativos digitais.</p>
                  <span className="text-amber text-[10px] font-bold uppercase tracking-wider">Ler mais →</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Outlet />
    </div>
  );
}