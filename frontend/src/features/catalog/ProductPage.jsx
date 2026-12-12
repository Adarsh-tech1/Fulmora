import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, PackageCheck, ShoppingBag, Store } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api, getApiError } from '../../services/api.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { useState } from 'react';

export function ProductPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const query = useQuery({ queryKey: ['product', id], queryFn: async () => (await api.get(`/products/${id}`)).data.data.product });
  const add = async (listingId) => {
    setMessage(''); setError('');
    if (!user) { setError('Sign in before adding items to your cart.'); return; }
    try { await api.post('/cart/items', { listingId, quantity: 1 }); setMessage('Added to your cart.'); }
    catch (issue) { setError(getApiError(issue)); }
  };
  if (query.isLoading) return <div className="page-shell py-20">Loading product…</div>;
  if (query.isError) return <div className="page-shell py-20"><Notice error>{getApiError(query.error)}</Notice><Link to="/" className="mt-4 inline-block text-sm">Back to the collection</Link></div>;
  const product = query.data;
  return <div className="page-shell py-10"><Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-stone-500"><ArrowLeft size={15} /> Collection</Link><div className="grid gap-10 md:grid-cols-2">
    <div className="aspect-[4/3] overflow-hidden bg-sand">{product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-sand to-[#dce4d9] font-display text-8xl text-moss">{product.name[0]}</div>}</div>
    <div className="py-2"><p className="eyebrow">{product.category}</p><h1 className="mt-3 font-display text-4xl text-ink">{product.name}</h1>{product.brand && <p className="mt-2 text-sm text-stone-500">{product.brand}</p>}<p className="mt-6 leading-7 text-stone-600">{product.description}</p><Notice error={!!error}>{error}</Notice><Notice>{message}</Notice><div className="mt-8 border-t border-sand pt-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Available seller offers</h2><span className="text-xs text-stone-500">{product.offers.length} offers</span></div>
      {product.offers.length ? <div className="mt-4 space-y-3">{product.offers.map((offer) => <div key={offer.listing_id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sand p-4"><div><p className="flex items-center gap-2 font-medium"><Store size={15} /> {offer.business_name}</p><p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500"><PackageCheck size={13} /> {offer.stock_quantity} in stock · {offer.sku}</p></div><div className="flex items-center gap-4"><span className="font-semibold">₹{Number(offer.price).toLocaleString('en-IN')}</span><button className="button-small" disabled={!offer.stock_quantity} onClick={() => add(offer.listing_id)}><ShoppingBag size={14} /> Add</button></div></div>)}</div> : <p className="mt-4 text-sm text-stone-500">No approved seller offers are available for this product.</p>}</div></div></div></div>;
}
