import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getApiError } from '../../services/api.js';
import { Notice } from '../../components/ui/Notice.jsx';
import { useAuth } from '../auth/AuthProvider.jsx';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

const money = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export function CartPage() {
  const { user } = useAuth();
  const [error, setError] = useState('');
  const query = useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/cart')).data.data.cart, enabled: !!user });
  const refresh = () => query.refetch();
  const change = async (item, quantity) => {
    setError('');
    try { if (quantity < 1) await api.delete(`/cart/items/${item.id}`); else await api.put(`/cart/items/${item.id}`, { quantity }); await refresh(); }
    catch (issue) { setError(getApiError(issue)); }
  };
  if (!user) return <div className="page-shell py-24 text-center"><ShoppingBag className="mx-auto text-moss" size={28} /><h1 className="mt-4 font-display text-4xl">Your bag is waiting.</h1><p className="mt-2 text-stone-500">Sign in to keep your cart in sync.</p><Link to="/login" className="button-primary mt-6">Sign in</Link></div>;
  if (query.isLoading) return <div className="page-shell py-16">Loading your bag…</div>;
  if (query.isError) return <div className="page-shell py-16"><Notice error>{getApiError(query.error)}</Notice></div>;
  const cart = query.data;
  return <div className="page-shell py-12"><Link to="/" className="inline-flex items-center gap-2 text-sm text-stone-500"><ArrowLeft size={15} /> Continue exploring</Link><h1 className="mt-4 font-display text-4xl">Your considered picks.</h1><p className="mt-2 text-sm text-stone-500">One order, with seller-specific fulfilment beneath.</p><Notice error>{error}</Notice>
    {!cart.items.length ? <div className="mt-8 rounded-2xl border border-sand p-10 text-center"><h2 className="font-display text-2xl">Your bag is taking a breather.</h2><p className="mt-2 text-sm text-stone-500">Browse the catalog or build a project shopping list.</p><Link to="/" className="button-primary mt-5">Explore the collection <ArrowRight size={15} /></Link></div> :
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]"><div className="space-y-3">{cart.items.map((item) => <article key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-sand p-4"><div className="flex h-20 w-20 shrink-0 items-center justify-center bg-sand/60 text-2xl text-moss">{item.image_url ? <img src={item.image_url} alt="" className="h-full w-full object-cover" /> : item.product_name[0]}</div><div className="min-w-40 flex-1"><Link className="font-medium" to={`/products/${item.product_id}`}>{item.product_name}</Link><p className="mt-1 text-xs text-stone-500">{item.business_name} · {money(item.price)} each</p></div><div className="flex items-center rounded-full border border-sand"><button aria-label={`Decrease ${item.product_name}`} className="p-2" onClick={() => change(item, item.quantity - 1)}><Minus size={14} /></button><span className="w-7 text-center text-sm">{item.quantity}</span><button aria-label={`Increase ${item.product_name}`} className="p-2" disabled={item.quantity >= item.stock_quantity} onClick={() => change(item, item.quantity + 1)}><Plus size={14} /></button></div><span className="w-24 text-right text-sm font-semibold">{money(Number(item.price) * item.quantity)}</span><button className="p-2 text-stone-400 hover:text-red-700" aria-label={`Remove ${item.product_name}`} onClick={() => change(item, 0)}><Trash2 size={16} /></button></article>)}</div>
        <aside className="h-fit rounded-2xl bg-[#f0eee7] p-5"><h2 className="font-display text-2xl">Order summary</h2><div className="mt-5 flex justify-between text-sm"><span>Subtotal</span><span>{money(cart.subtotal)}</span></div><div className="mt-2 flex justify-between text-sm text-stone-500"><span>Shipping</span><span>Calculated at checkout</span></div><div className="my-4 border-t border-sand" /><div className="flex justify-between font-semibold"><span>Total</span><span>{money(cart.total)}</span></div><p className="mt-3 text-xs leading-5 text-stone-500">Final availability and totals are revalidated by the server before checkout.</p><Link to="/checkout" className="button-primary mt-5 w-full">Continue to checkout <ArrowRight size={15} /></Link></aside>
      </div>}
  </div>;
}
const checkoutDefaults = { recipientName: '', phone: '', addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'India', paymentMethod: 'COD' };
export function CheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [isSubmitting, setSubmitting] = useState(false);
  const { register, handleSubmit } = useForm({ defaultValues: { ...checkoutDefaults, recipientName: user?.name || '' } });
  const cart = useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/cart')).data.data.cart, enabled: !!user });
  const submit = async (values) => {
    setError(''); setSubmitting(true);
    try {
      const { paymentMethod, ...address } = values;
      const { data } = await api.post('/checkout', { address, paymentMethod });
      navigate(`/orders/${data.data.order.id}`);
    } catch (issue) { setError(getApiError(issue)); await cart.refetch(); }
    finally { setSubmitting(false); }
  };
  if (!user) return <div className="page-shell py-16"><Notice error>Sign in before checkout.</Notice><Link to="/login" className="button-primary mt-4">Sign in</Link></div>;
  if (cart.isLoading) return <div className="page-shell py-16">Loading checkout…</div>;
  if (cart.isError) return <div className="page-shell py-16"><Notice error>{getApiError(cart.error)}</Notice></div>;
  if (cart.data?.items.length === 0) return <div className="page-shell py-16"><Notice error>Your cart is empty.</Notice><Link to="/" className="button-primary mt-4">Continue shopping</Link></div>;
  return <div className="page-shell max-w-5xl py-12"><p className="eyebrow">A few final details</p><h1 className="mt-3 font-display text-4xl">Checkout.</h1><div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]"><form onSubmit={handleSubmit(submit)} className="space-y-6"><fieldset className="rounded-2xl border border-sand bg-white p-5"><legend className="px-2 font-semibold">Delivery address</legend><div className="grid gap-4 sm:grid-cols-2">{[['recipientName','Recipient name'],['phone','Phone'],['addressLine1','Address'],['addressLine2','Apartment / landmark'],['city','City'],['state','State'],['postalCode','Postal code'],['country','Country']].map(([key,label]) => <label key={key} className="field-label">{label}<input required={key !== 'addressLine2'} className="field-input" {...register(key)} /></label>)}</div></fieldset><fieldset className="rounded-2xl border border-sand bg-white p-5"><legend className="px-2 font-semibold">Payment method</legend><label className="mt-2 flex cursor-pointer gap-3 rounded-xl border border-sand p-4"><input type="radio" value="COD" {...register('paymentMethod')} /><span><b className="text-sm">Cash on delivery</b><span className="mt-1 block text-xs text-stone-500">Pay the seller on delivery. Payment is pending in the order record.</span></span></label><label className="mt-3 flex cursor-pointer gap-3 rounded-xl border border-sand p-4"><input type="radio" value="MOCK" {...register('paymentMethod')} /><span><b className="text-sm">Mock payment (development only)</b><span className="mt-1 block text-xs text-stone-500">No charge and no payment provider. This test mode is not proof of a real payment.</span></span></label></fieldset><Notice error>{error}</Notice><button disabled={isSubmitting} className="button-primary">{isSubmitting ? 'Placing order…' : 'Place test order'} <ArrowRight size={16} /></button></form><aside className="h-fit rounded-2xl bg-[#f0eee7] p-5"><h2 className="font-display text-2xl">Your order</h2>{cart.data?.items.map((item) => <div key={item.id} className="mt-4 flex justify-between gap-3 text-sm"><span>{item.product_name} × {item.quantity}<small className="mt-1 block text-xs text-stone-500">{item.business_name}</small></span><b>{money(Number(item.price) * item.quantity)}</b></div>)}<div className="my-4 border-t border-sand" /><div className="flex justify-between font-semibold"><span>Total</span><span>{money(cart.data?.total)}</span></div><p className="mt-3 text-xs leading-5 text-stone-500">Shipping and taxes are not configured in this MVP. The server validates current listing prices and stock.</p></aside></div></div>;
}
