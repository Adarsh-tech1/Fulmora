import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Ruler, Sparkles } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, getApiError } from '../../services/api.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { useState } from 'react';

const types = { bedroom: 'Bedroom refresh', kitchen: 'Kitchen update', office: 'Home office', 'living-room': 'Living room', bathroom: 'Bathroom refresh', diy: 'DIY project' };
const schema = z.object({ name: z.string().min(2), projectType: z.enum(['bedroom', 'kitchen', 'office', 'living-room', 'bathroom', 'diy']), lengthM: z.coerce.number().positive(), widthM: z.coerce.number().positive(), heightM: z.coerce.number().positive(), budget: z.preprocess((value) => value === '' || value === undefined ? undefined : Number(value), z.number().positive().optional()) });
export function ProjectsPage() {
  const { user } = useAuth();
  const projects = useQuery({ queryKey: ['projects'], queryFn: async () => (await api.get('/projects')).data.data.projects, enabled: !!user });
  if (!user) return <div className="page-shell py-24 text-center"><p className="eyebrow justify-center">Bring the plan together</p><h1 className="mt-4 font-display text-4xl">Your projects start here.</h1><p className="mt-3 text-stone-500">Sign in to keep your room plans in one place.</p><Link to="/login" className="button-primary mt-6">Sign in</Link></div>;
  return <div className="page-shell py-12"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow"><Ruler size={14} /> The project studio</p><h1 className="section-title">Projects to make your own.</h1></div><Link to="/projects/new" className="button-primary">Plan a project <ArrowRight size={16} /></Link></div>{projects.isLoading && <p className="mt-8">Loading your projects…</p>}{projects.isError && <div className="mt-8"><Notice error>{getApiError(projects.error)}</Notice></div>}{projects.data?.length === 0 && <div className="mt-8 rounded-2xl border border-sand p-10 text-center"><h2 className="font-display text-2xl">A blank canvas</h2><p className="mt-2 text-sm text-stone-500">Start with your room measurements and we’ll create an editable supply estimate.</p><Link to="/projects/new" className="button-primary mt-5">Create a project</Link></div>}{projects.data?.length > 0 && <div className="mt-8 grid gap-4 md:grid-cols-2">{projects.data.map((project) => <Link key={project.id} to={`/projects/${project.id}`} className="rounded-2xl border border-sand p-6 transition hover:border-moss"><p className="eyebrow">{types[project.project_type] || project.project_type}</p><h2 className="mt-2 font-display text-2xl">{project.name}</h2><p className="mt-2 text-sm text-stone-500">{project.length_m} × {project.width_m} × {project.height_m} m</p><p className="mt-4 text-sm font-semibold text-moss">Open project <ArrowRight size={14} className="inline" /></p></Link>)}</div>}</div>;
}
export function CreateProjectPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { projectType: types[params.get('type')] ? params.get('type') : 'bedroom', lengthM: 4, widthM: 3, heightM: 2.7 } });
  const submit = async (values) => {
    setError('');
    try { const { data } = await api.post('/projects', values); navigate(`/projects/${data.data.project.id}`); }
    catch (issue) { setError(getApiError(issue)); }
  };
  if (!user) return <div className="page-shell py-24"><Notice error>Sign in to create and save a project.</Notice><Link to="/login" className="button-primary mt-4">Sign in</Link></div>;
  return <div className="page-shell max-w-3xl py-12"><p className="eyebrow"><Sparkles size={14} /> Project planner · Step 1</p><h1 className="mt-3 font-display text-4xl">Tell us about your space.</h1><p className="mt-3 max-w-xl text-stone-500">We’ll use simple planning rules to suggest a starter list. These quantities are estimates—not professional measurements—and can be changed.</p><form onSubmit={handleSubmit(submit)} className="mt-8 grid gap-5 rounded-2xl border border-sand bg-white p-6 md:grid-cols-2">
    <label className="field-label md:col-span-2">Project name<input className="field-input" placeholder="A calm bedroom refresh" {...register('name')} />{errors.name && <span className="field-error">{errors.name.message}</span>}</label>
    <label className="field-label md:col-span-2">Project type<select className="field-input" {...register('projectType')}>{Object.entries(types).map(([key, title]) => <option value={key} key={key}>{title}</option>)}</select></label>
    {[['lengthM','Length (m)'],['widthM','Width (m)'],['heightM','Height (m)']].map(([key,label]) => <label className="field-label" key={key}>{label}<input className="field-input" type="number" step="0.1" min="0.1" {...register(key)} />{errors[key] && <span className="field-error">{errors[key].message}</span>}</label>)}
    <label className="field-label md:col-span-2">Approximate budget (₹, optional)<input className="field-input" type="number" min="1" {...register('budget')} /></label>
    <div className="md:col-span-2"><Notice error>{error}</Notice><button className="button-primary mt-2" disabled={isSubmitting}>{isSubmitting ? 'Creating your plan…' : 'Generate my starter list'} <ArrowRight size={16} /></button></div>
  </form></div>;
}
export function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const project = useQuery({ queryKey: ['project', id], queryFn: async () => (await api.get(`/projects/${id}`)).data.data.project, enabled: !!user });
  const updateQuantity = async (item, quantity) => {
    try { await api.put(`/projects/${id}/items/${item.id}`, { quantity: Number(quantity) }); await project.refetch(); }
    catch (issue) { setError(getApiError(issue)); }
  };
  const add = async (listingId) => {
    try { await api.post('/cart/items', { listingId, quantity: 1 }); setMessage('Offer added to your cart.'); setError(''); }
    catch (issue) { setError(getApiError(issue)); }
  };
  const chooseOffer = async (item, listingId) => {
    try { setError(''); await api.put(`/projects/${id}/items/${item.id}`, { listingId }); await project.refetch(); setMessage('Seller offer saved to your project.'); }
    catch (issue) { setError(getApiError(issue)); }
  };
  if (!user) return <div className="page-shell py-16"><Notice error>Sign in to view your project.</Notice></div>;
  if (project.isLoading) return <div className="page-shell py-16">Loading your project…</div>;
  if (project.isError) return <div className="page-shell py-16"><Notice error>{getApiError(project.error)}</Notice></div>;
  return <div className="page-shell py-12"><p className="eyebrow">Project shopping list</p><h1 className="mt-3 font-display text-4xl">{project.data.name}</h1><p className="mt-2 text-sm text-stone-500">{project.data.length_m} × {project.data.width_m} × {project.data.height_m} m room dimensions</p><div className="mt-6"><Notice>{project.data.estimateNotice}</Notice></div><Notice error>{error}</Notice><Notice>{message}</Notice><div className="mt-7 space-y-4">{project.data.items.map((item) => <article key={item.id} className="rounded-2xl border border-sand bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{item.requirement_name}</h2><p className="mt-1 text-xs text-stone-500">{item.matched_product ? `Matched product: ${item.matched_product}` : 'No matching catalog product yet'} · {item.offers.length} offers</p></div><label className="text-xs text-stone-500">Quantity ({item.unit})<input aria-label={`${item.requirement_name} quantity`} className="ml-2 w-24 rounded-md border border-sand px-2 py-1.5 text-sm text-ink" type="number" min="0.01" step="0.01" defaultValue={item.quantity} onBlur={(event) => Number(event.target.value) !== Number(item.quantity) && updateQuantity(item, event.target.value)} /></label></div>{item.offers.length > 0 && <div className="mt-4 divide-y divide-sand border-t border-sand">{item.offers.map((offer) => <div key={offer.listing_id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><span>{offer.business_name} · {offer.stock_quantity} in stock</span><span className="flex items-center gap-3"><b>₹{Number(offer.price).toLocaleString('en-IN')}</b><button className="button-small" onClick={() => chooseOffer(item, offer.listing_id)}>{item.selected_listing_id === offer.listing_id ? 'Selected' : 'Select offer'}</button><button className="button-small" disabled={offer.stock_quantity < 1} onClick={() => add(offer.listing_id)}>Add to cart</button></span></div>)}</div>}</article>)}</div></div>;
}
