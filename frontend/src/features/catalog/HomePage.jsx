import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CircleCheck, Feather, Ruler, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, getApiError } from '../../services/api.js';
import { ProductCard } from '../../components/catalog/ProductCard.jsx';
import { Notice } from '../../components/ui/Notice.jsx';

export function HomePage() {
  const [params] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const products = useQuery({ queryKey: ['products', search, category], queryFn: async () => (await api.get('/products', { params: { search, category, limit: 12 } })).data.data.products });
  const categories = useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get('/categories')).data.data.categories });
  const categoryName = categories.data?.find((item) => item.slug === category)?.name
    || category.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
  const emptyTitle = search
    ? `No products found for “${search}”.`
    : category ? `No products found in ${categoryName}.` : 'No listings just yet';
  const emptyDescription = search || category
    ? 'Try another search or category, or browse all products.'
    : 'FULMORA shows products from the configured catalog and approved seller offers.';
  return <div>
    <section className="relative overflow-hidden bg-[#e9e9dc]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_25%,rgba(119,148,116,.25),transparent_38%),radial-gradient(ellipse_at_5%_90%,rgba(198,119,86,.18),transparent_35%)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-[1.05fr_.95fr] md:px-8 md:py-24">
        <div><p className="eyebrow"><Sparkles size={14} /> A more thoughtful way to shop</p><h1 className="mt-5 max-w-xl font-display text-5xl leading-[1.04] text-ink md:text-7xl">Make room for <em className="text-moss">what’s next.</em></h1><p className="mt-6 max-w-lg text-base leading-7 text-stone-600">From the first sketch to the finishing touches, find what your home project needs—all in one considered place.</p><div className="mt-8 flex flex-wrap gap-3"><Link to="/projects/new" className="button-primary">Plan your project <ArrowRight size={16} /></Link><Link to="/?category=furniture" className="button-secondary">Explore the edit</Link></div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-stone-600"><span className="flex items-center gap-2"><CircleCheck size={15} className="text-moss" /> Independent sellers</span><span className="flex items-center gap-2"><Feather size={15} className="text-moss" /> Made for your project</span></div></div>
        <div className="relative mx-auto w-full max-w-[500px]">
          <div className="aspect-[1/1.05] overflow-hidden rounded-[45%_45%_4px_4px] bg-[#d2d7c6]">
            <img className="h-full w-full object-cover mix-blend-multiply" src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85" alt="Soft neutral living room with thoughtful furnishings" />
          </div>
          <div className="absolute -bottom-4 left-0 max-w-[235px] rounded-xl border border-white/60 bg-white/90 p-4 shadow-lg backdrop-blur"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-moss">Start with a space</p><p className="mt-1 font-display text-lg">The Sunday living room</p><Link to="/projects/new" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold">See project plan <ArrowRight size={13} /></Link></div>
        </div>
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow"><Ruler size={14} /> Start with your space</p><h2 className="section-title">A project, not just a product.</h2></div><Link to="/projects" className="text-sm font-semibold text-moss">Explore projects <ArrowRight size={15} className="inline" /></Link></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[['Bedroom refresh', 'bedroom', 'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=900&q=80'], ['A kitchen of your own', 'kitchen', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80'], ['A better workday', 'office', 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80']].map(([title, type, image]) => <Link key={type} to={`/projects/new?type=${type}`} className="project-tile"><img src={image} alt="" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" /><div className="absolute bottom-5 left-5 text-white"><span className="text-xs uppercase tracking-[.2em] text-white/75">Project guide</span><h3 className="mt-1 font-display text-2xl">{title}</h3></div><ArrowRight className="absolute bottom-6 right-5 text-white" size={19} /></Link>)}
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow"><Sparkles size={14} /> The considered collection</p><h2 className="section-title">{search ? `Results for “${search}”` : category ? `Shop ${categoryName}` : 'Little details, big difference.'}</h2></div>{categories.data?.length > 0 && <div className="flex flex-wrap gap-2">{categories.data.slice(0, 4).map((item) => {
        const selected = item.slug === category;
        return <Link key={item.id} className={`category-chip ${selected ? 'border-moss bg-moss text-white' : ''}`} aria-current={selected ? 'page' : undefined} to={`/?category=${item.slug}`}>{item.name}</Link>;
      })}</div>}</div>
      {products.isLoading && <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{[1,2,3,4].map((i) => <div key={i} className="aspect-[4/3] animate-pulse bg-sand" />)}</div>}
      {products.isError && <div className="mt-8"><Notice error>{getApiError(products.error)} Make sure the API and MongoDB are available.</Notice></div>}
      {categories.isError && <div className="mt-4"><Notice error>Unable to load categories: {getApiError(categories.error)}</Notice></div>}
      {products.data?.length > 0 && <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{products.data.map((item) => <ProductCard key={item.id} product={item} />)}</div>}
      {products.data?.length === 0 && !products.isLoading && !products.isError && <div className="mt-8 rounded-2xl bg-sand/50 p-8 text-center"><h3 className="font-display text-2xl">{emptyTitle}</h3><p className="mt-2 text-sm text-stone-600">{emptyDescription}</p>{(search || category) && <Link to="/" className="mt-4 inline-block text-sm font-semibold text-moss underline">Browse all products</Link>}</div>}
    </section>
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8"><div className="grid items-center gap-7 rounded-3xl bg-[#e4e9df] p-8 md:grid-cols-[1fr_auto] md:p-12"><div><p className="eyebrow">Good ideas deserve a good start</p><h2 className="mt-3 max-w-xl font-display text-4xl text-ink">Your room. Your rules. A plan to get there.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-stone-600">Create a room project to get an editable, rule-based materials checklist and compare available seller offers.</p></div><Link to="/projects/new" className="button-primary">Build a project <ArrowRight size={16} /></Link></div></section>
  </div>;
}
