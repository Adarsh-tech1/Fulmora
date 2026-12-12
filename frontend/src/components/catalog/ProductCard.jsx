import { Link } from 'react-router-dom';
import { ArrowUpRight, Store } from 'lucide-react';

export function ProductCard({ product }) {
  return <article className="product-card group">
    <Link to={`/products/${product.id}`} className="relative block aspect-[4/3] overflow-hidden bg-sand">
      {product.image_url ? <img src={product.image_url} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> :
        <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#e7e1d4] via-[#dce4d9] to-[#f6e5d8] text-moss"><span className="font-display text-5xl">{product.name?.slice(0, 1)}</span><span className="mt-2 text-[10px] uppercase tracking-[.25em]">FULMORA finds</span></div>}
      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink">{product.category}</span>
      <span className="absolute bottom-3 right-3 rounded-full bg-white p-2 text-ink shadow-sm transition group-hover:bg-ink group-hover:text-white"><ArrowUpRight size={16} /></span>
    </Link>
    <div className="pt-4">
      <div className="flex items-start justify-between gap-2"><h3 className="font-medium text-ink">{product.name}</h3><span className="shrink-0 text-sm font-semibold">{product.lowest_price == null ? 'No offers' : `₹${Number(product.lowest_price).toLocaleString('en-IN')}`}</span></div>
      <p className="mt-1 line-clamp-2 text-sm leading-5 text-stone-500">{product.description}</p>
      <div className="mt-3 flex items-center gap-1.5 text-xs text-stone-500"><Store size={13} /> {product.seller_count || 0} independent {Number(product.seller_count) === 1 ? 'seller' : 'sellers'}</div>
    </div>
  </article>;
}
