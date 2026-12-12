import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, PackageCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api, getApiError } from '../../services/api.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { Notice } from '../../components/ui/Notice.jsx';

const money = (value) => `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
export function OrdersPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ['orders'], queryFn: async () => (await api.get('/orders')).data.data.orders, enabled: !!user });
  if (!user) return <div className="page-shell py-16"><Notice error>Sign in to view your orders.</Notice><Link className="button-primary mt-4" to="/login">Sign in</Link></div>;
  return <div className="page-shell py-12"><p className="eyebrow">Your orders</p><h1 className="mt-3 font-display text-4xl">Made it yours.</h1>{query.isError && <div className="mt-6"><Notice error>{getApiError(query.error)}</Notice></div>}{query.isLoading && <p className="mt-6">Loading your orders…</p>}{query.data?.length === 0 && <div className="mt-7 rounded-2xl border border-sand p-8 text-center"><p>No orders yet.</p><Link className="button-primary mt-4" to="/">Explore the catalog</Link></div>}<div className="mt-7 space-y-3">{query.data?.map((order) => <Link key={order.id} to={`/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-white p-5"><div><p className="font-semibold">{order.order_number}</p><p className="mt-1 text-xs text-stone-500">{new Date(order.created_at).toLocaleDateString()} · {order.payment_method === 'MOCK' ? 'Mock payment (no charge)' : 'Cash on delivery'}</p></div><div className="text-right"><p className="font-semibold">{money(order.total)}</p><p className="mt-1 text-xs text-moss">{order.status} · payment {order.payment_status.toLowerCase()}</p></div></Link>)}</div></div>;
}
export function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const query = useQuery({ queryKey: ['order', id], queryFn: async () => (await api.get(`/orders/${id}`)).data.data.order, enabled: !!user });
  if (!user) return <div className="page-shell py-16"><Notice error>Sign in to view this order.</Notice></div>;
  if (query.isLoading) return <div className="page-shell py-16">Loading order…</div>;
  if (query.isError) return <div className="page-shell py-16"><Notice error>{getApiError(query.error)}</Notice></div>;
  const order = query.data;
  return <div className="page-shell py-12"><Link to="/orders" className="inline-flex items-center gap-2 text-sm text-stone-500"><ArrowLeft size={15} /> All orders</Link><p className="eyebrow mt-6"><PackageCheck size={14} /> Order {order.order_number}</p><h1 className="mt-3 font-display text-4xl">It’s in motion.</h1><p className="mt-2 text-sm text-stone-500">Status: {order.status} · Payment: {order.payment_status}{order.payment_method === 'MOCK' ? ' (development-only simulation; no charge)' : ''}</p><div className="mt-8 space-y-4">{order.sellerOrders.map((seller) => <section key={seller.id} className="rounded-2xl border border-sand p-5"><div className="flex flex-wrap justify-between gap-3"><h2 className="font-semibold">{seller.business_name}</h2><span className="text-sm text-moss">{seller.status}</span></div>{seller.items.map((item) => <div key={item.sku} className="mt-4 flex justify-between gap-3 border-t border-sand pt-4 text-sm"><span>{item.product_name} <small className="text-stone-500">× {item.quantity}</small></span><span>{money(item.line_total)}</span></div>)}</section>)}</div><div className="mt-6 rounded-xl bg-[#f0eee7] p-5"><div className="flex justify-between font-semibold"><span>Order total</span><span>{money(order.total)}</span></div><p className="mt-2 text-xs text-stone-500">Shipment tracking is not connected; no live tracking details are shown.</p></div></div>;
}
