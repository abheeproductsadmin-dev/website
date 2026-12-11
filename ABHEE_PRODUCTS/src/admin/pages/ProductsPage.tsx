import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import type { Category, Product } from '../../types/store';
import { SafeImage } from '../../components/ui/SafeImage';
import { api, errorMessage } from '../api';
import { formatLkr } from '../format';
import { useApi, useFlash } from '../hooks';
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Select, Spinner, TextInput } from '../ui';
import { StockEditor } from './StockEditor';

export function ProductsPage() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi<{ products: Product[]; categories: Category[] }>('/products');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [show, setShow] = useState<'all' | 'live' | 'hidden' | 'low'>('all');
  const [flash, setFlash] = useFlash();
  const [actionError, setActionError] = useState<string | null>(null);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.products ?? []).filter((p) => {
      if (cat && p.categoryId !== cat) return false;
      if (show === 'live' && !p.isAvailable) return false;
      if (show === 'hidden' && p.isAvailable) return false;
      if (show === 'low' && !p.variants.some((v) => v.stockQuantity <= 10)) return false;
      if (term && !`${p.name} ${p.sinhalaName} ${p.sku}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [data, q, cat, show]);

  const toggleVisible = async (p: Product) => {
    setActionError(null);
    try {
      await api(`/products/${p.id}/visibility`, { method: 'PATCH', body: { isAvailable: !p.isAvailable } });
      setFlash(`${p.name} is now ${p.isAvailable ? 'hidden from' : 'shown in'} the shop.`);
      void reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Products"
        description="Prices, sizes, stock and photos. Changes show in the shop within a minute."
        actions={
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => navigate('/products/new')}>
            Add product
          </Button>
        }
      />
      {flash && <Alert tone="success" className="mb-4">{flash}</Alert>}
      {(error || actionError) && <Alert className="mb-4">{error || actionError}</Alert>}

      <Card>
        <div className="grid gap-3 sm:grid-cols-[1fr_200px_160px] mb-4">
          <div className="relative">
            <Search className="w-4 h-4 text-abhee-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="product-search" className="sr-only">
              Search products
            </label>
            <TextInput id="product-search" type="search" className="pl-9" placeholder="Name or code" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div>
            <label htmlFor="product-cat" className="sr-only">
              Category
            </label>
            <Select id="product-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">All categories</option>
              {data?.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="product-show" className="sr-only">
              Show
            </label>
            <Select id="product-show" value={show} onChange={(e) => setShow(e.target.value as typeof show)}>
              <option value="all">All products</option>
              <option value="live">In the shop</option>
              <option value="hidden">Hidden</option>
              <option value="low">Low stock</option>
            </Select>
          </div>
        </div>

        {loading && !data ? (
          <Spinner />
        ) : list.length === 0 ? (
          <EmptyState title={data?.products.length ? 'No products match' : 'No products yet'} action={!data?.products.length ? <Button onClick={() => navigate('/products/new')}>Add your first product</Button> : undefined}>
            {data?.products.length ? 'Try a different search or filter.' : 'Add a product to start selling.'}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-abhee-line -my-2">
            {list.map((p) => (
              <li key={p.id} className="py-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] md:items-center">
                <div className="flex items-center gap-3 min-w-0">
                  <SafeImage src={p.images[0]?.imageUrl ?? ''} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0">
                    <Link to={`/products/${p.id}`} className="font-heading font-extrabold hover:text-abhee-red block truncate">
                      {p.name}
                    </Link>
                    <p className="text-xs text-abhee-muted truncate">
                      {p.categoryName} · {p.sku}
                    </p>
                    <div className="flex gap-1.5 mt-1">
                      {p.isAvailable ? <Badge tone="green">In shop</Badge> : <Badge tone="gray">Hidden</Badge>}
                      {p.isFeatured && <Badge tone="amber">Featured</Badge>}
                    </div>
                  </div>
                </div>
                <ul className="space-y-1.5">
                  {p.variants.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate">
                        <span className="font-semibold">{v.label}</span> · {formatLkr(v.priceLkr)}
                        {!v.isAvailable && <span className="text-xs text-abhee-muted"> (off)</span>}
                      </span>
                      <StockEditor variantId={v.id} value={v.stockQuantity} onSaved={() => void reload()} />
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 md:justify-end">
                  <Button variant="secondary" size="sm" onClick={() => void toggleVisible(p)}>
                    {p.isAvailable ? 'Hide' : 'Show'}
                  </Button>
                  <Button size="sm" onClick={() => navigate(`/products/${p.id}`)}>
                    Edit
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
