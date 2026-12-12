import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BarChart3, Boxes, CircleDollarSign, ClipboardList, Store } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, getApiError } from '../../services/api.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { Notice } from '../../components/ui/Notice.jsx';

export function SellerDashboard() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const seller = useQuery({ queryKey: ['seller-dashboard', refreshKey], queryFn: async () => (await api.get('/sellers/me/dashboard')).data.data, enabled: !!user });
  const profileQuery = useQuery({ queryKey: ['seller-profile'], queryFn: async () => (await api.get('/sellers/me/profile')).data.data.seller, enabled: !!user, retry: false });
  const listings = useQuery({ queryKey: ['seller-listings', refreshKey], queryFn: async () => (await api.get('/sellers/me/listings')).data.data.listings, enabled: !!profileQuery.data && profileQuery.data.status === 'APPROVED' });
  const refresh = () => setRefreshKey((value) => value + 1);
  if (!user) return <div className="page-shell py-16"><Notice error>Sign in before managing a seller account.</Notice></div>;
  if (profileQuery.isLoading) return <div className="page-shell py-16">Loading your seller account…</div>;
  if (profileQuery.isError && profileQuery.error.response?.status !== 404) return <div className="page-shell py-16"><Notice error>{getApiError(profileQuery.error)}</Notice></div>;
  if (!profileQuery.data) return <SellerRegistration onDone={() => profileQuery.refetch()} />;
  const sellerProfile = profileQuery.data;
  const isApproved = sellerProfile.status === 'APPROVED';
  return <div className="page-shell py-12"><p className="eyebrow"><Store size={14} /> Seller studio</p><div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-4xl">{sellerProfile.business_name}</h1><p className="mt-2 text-sm text-stone-500">Seller status: <b className={isApproved ? 'text-moss' : 'text-clay'}>{sellerProfile.status}</b></p></div><span className="rounded-full bg-sand/60 px-3 py-1 text-xs">Commission rate: {sellerProfile.commission_rate}%</span></div>
    {!isApproved && <div className="mt-6"><Notice>Your seller application is pending review. Listings and order processing are unavailable until an administrator approves the account. This MVP includes no operational admin approval screen.</Notice></div>}
    {isApproved && <>
      {seller.isLoading && <p className="mt-7">Loading your store…</p>}{seller.isError && <div className="mt-6"><Notice error>{getApiError(seller.error)}</Notice></div>}
      {seller.data && <div className="mt-7 grid gap-3 sm:grid-cols-3"><Metric icon={Boxes} title="Active products" value={seller.data.products} /><Metric icon={ClipboardList} title="Low stock" value={seller.data.low_stock} /><Metric icon={BarChart3} title="Seller orders" value={seller.data.orders.length} /></div>}
      <div className="mt-10 grid gap-8 lg:grid-cols-[.8fr_1.2fr]"><ListingForm onCreated={() => { refresh(); setMessage('Your offer is live.'); }} onError={setError} /><section><div className="flex items-center justify-between"><div><p className="eyebrow"><ClipboardList size={14} /> Order desk</p><h2 className="mt-2 font-display text-2xl">Recent orders</h2></div></div><Notice error>{error}</Notice><Notice>{message}</Notice><SellerOrders orders={seller.data?.orders || []} onUpdated={refresh} onError={setError} /></section></div>
      <section className="mt-10"><p className="eyebrow"><Boxes size={14} /> Listing management</p><h2 className="mt-2 font-display text-2xl">Your offers & inventory.</h2>{listings.isError && <div className="mt-4"><Notice error>{getApiError(listings.error)}</Notice></div>}{listings.isLoading && <p className="mt-4 text-sm">Loading listings…</p>}{listings.data?.length === 0 && <p className="mt-4 rounded-xl border border-dashed border-sand p-6 text-sm text-stone-500">No offers have been listed yet.</p>}<div className="mt-4 grid gap-3 md:grid-cols-2">{listings.data?.map((listing) => <ListingEditor key={listing.id} listing={listing} onUpdated={refresh} onError={setError} />)}</div></section>
      <section className="mt-10 rounded-2xl bg-[#f0eee7] p-6"><p className="flex items-center gap-2 font-semibold"><CircleDollarSign size={17} /> Financials and payouts</p><p className="mt-2 text-sm leading-6 text-stone-600">Seller sales are recorded with order-level commission snapshots. Payout requests, bank account data and settlements are not implemented or represented as paid in this MVP.</p></section>
    </>}
  </div>;
}
function ListingEditor({ listing, onUpdated, onError }) {
  const [busy, setBusy] = useState(false);
  const [stock, setStock] = useState(listing.stock_quantity);
  const [price, setPrice] = useState(listing.price);
  const [status, setStatus] = useState(listing.status);
  const save = async (event) => {
    event.preventDefault(); setBusy(true); onError('');
    try {
      await api.put(`/sellers/me/listings/${listing.id}`, { price: Number(price), status, stockQuantity: Number(stock) });
      onUpdated();
    } catch (issue) { onError(getApiError(issue)); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save} className="rounded-xl border border-sand bg-white p-4"><div className="flex justify-between gap-3"><p className="font-medium">{listing.product_name}</p><span className="text-xs text-stone-500">{listing.sku}</span></div><div className="mt-3 grid grid-cols-3 gap-2"><label className="field-label text-xs">Price<input className="field-input" type="number" step="0.01" min="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} /></label><label className="field-label text-xs">Stock<input className="field-input" type="number" min="0" required value={stock} onChange={(event) => setStock(event.target.value)} /></label><label className="field-label text-xs">Status<select className="field-input" value={status} onChange={(event) => setStatus(event.target.value)}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label></div><button className="button-small mt-3" disabled={busy}>{busy ? 'Saving…' : 'Save offer'}</button></form>;
}
function Metric({ icon: Icon, title, value }) {
  return <div className="rounded-xl border border-sand bg-white p-4"><Icon size={18} className="text-moss" /><p className="mt-3 text-xs text-stone-500">{title}</p><p className="mt-1 text-2xl font-semibold">{Number(value || 0)}</p></div>;
}
function SellerRegistration({ onDone }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit } = useForm();
  const submit = async (values) => {
    setError(''); setBusy(true);
    try { await api.post('/sellers/register', values); await onDone(); }
    catch (issue) { setError(getApiError(issue)); }
    finally { setBusy(false); }
  };
  return <div className="page-shell max-w-2xl py-12"><p className="eyebrow">Sell with FULMORA</p><h1 className="mt-3 font-display text-4xl">Your store, your point of view.</h1><p className="mt-3 text-sm text-stone-500">Seller applications are manually reviewed. Business and tax document uploads are not enabled in the MVP.</p><form onSubmit={handleSubmit(submit)} className="mt-7 grid gap-4 rounded-2xl border border-sand bg-white p-6 md:grid-cols-2">{[['businessName','Business name'],['businessType','Business type'],['phone','Contact phone'],['gstin','GSTIN (optional)']].map(([key,label]) => <label key={key} className="field-label">{label}<input required={key !== 'gstin'} className="field-input" {...register(key)} /></label>)}<label className="field-label md:col-span-2">Business address<textarea required minLength={8} className="field-input min-h-24" {...register('address')} /></label><div className="md:col-span-2"><Notice error>{error}</Notice><button className="button-primary mt-2" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'} <ArrowRight size={15} /></button></div></form></div>;
}
function ListingForm({ onCreated, onError }) {
  const catalog = useQuery({ queryKey: ['seller-catalog-products'], queryFn: async () => (await api.get('/products', { params: { limit: 48 } })).data.data.products });
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, reset } = useForm();
  const submit = async (values) => {
    onError(''); setBusy(true);
    try {
      await api.post('/sellers/me/listings', { ...values, productId: values.productId, price: Number(values.price), stockQuantity: Number(values.stockQuantity) });
      reset(); onCreated();
    } catch (issue) { onError(getApiError(issue)); }
    finally { setBusy(false); }
  };
  return <section><p className="eyebrow"><Boxes size={14} /> Your catalog offers</p><h2 className="mt-2 font-display text-2xl">Add a listing.</h2><p className="mt-2 text-xs leading-5 text-stone-500">Offer an existing catalog product. Create/edit master catalog products are reserved for platform curation.</p>
    <form className="mt-4 space-y-3 rounded-2xl border border-sand bg-white p-5" onSubmit={handleSubmit(submit)}><label className="field-label">Catalog product<select className="field-input" required {...register('productId')}><option value="">Choose a product</option>{catalog.data?.map((product) => <option value={product.id} key={product.id}>{product.name}</option>)}</select></label><div className="grid grid-cols-2 gap-3"><label className="field-label">SKU<input className="field-input" required minLength={2} {...register('sku')} /></label><label className="field-label">Price (₹)<input className="field-input" type="number" step="0.01" min="0.01" required {...register('price')} /></label></div><label className="field-label">Opening stock<input className="field-input" type="number" min="0" required {...register('stockQuantity')} /></label><button className="button-primary w-full" disabled={busy || !catalog.data?.length}>{busy ? 'Publishing…' : 'Publish offer'} <ArrowRight size={15} /></button></form>
    {catalog.data?.length === 0 && <p className="mt-3 text-xs text-stone-500">The catalog currently has no products.</p>}
  </section>;
}
function SellerOrders({ orders, onUpdated, onError }) {
  const update = async (order, status) => {
    onError('');
    try { await api.put(`/seller/orders/${order.id}/status`, { status }); onUpdated(); }
    catch (issue) { onError(getApiError(issue)); }
  };
  if (!orders.length) return <div className="mt-5 rounded-xl border border-dashed border-sand p-6 text-center text-sm text-stone-500">New seller orders will appear here.</div>;
  return <div className="mt-4 space-y-3">{orders.map((order) => <div key={order.id} className="rounded-xl border border-sand bg-white p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">{order.order_number}</p><p className="mt-1 text-xs text-stone-500">{order.item_count} items · ₹{Number(order.subtotal).toLocaleString('en-IN')}</p></div><span className="text-xs text-moss">{order.status}</span></div>{order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && <div className="mt-3 flex flex-wrap gap-2">{({ PLACED: [['PROCESSING','Accept & process'],['CANCELLED','Cancel']], PROCESSING: [['SHIPPED','Mark shipped'],['CANCELLED','Cancel']], SHIPPED: [['DELIVERED','Mark delivered']] })[order.status]?.map(([status,title]) => <button key={status} className="button-small" onClick={() => update(order,status)}>{title}</button>)}</div>}</div>)}</div>;
}
