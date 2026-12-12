import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Compass, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../features/auth/AuthProvider.jsx';

export function SiteLayout() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [params] = useSearchParams();
  const selectedCategory = params.get('category');
  const navigate = useNavigate();
  const submitSearch = (event) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    navigate(`/?search=${encodeURIComponent(search)}`);
  };
  return <div className="min-h-screen">
    <div className="bg-ink px-4 py-2 text-center text-xs tracking-wide text-white">Thoughtful projects start here <span className="mx-2 text-white/40">·</span> Shop independent sellers</div>
    <header className="sticky top-0 z-30 border-b border-sand bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-5 px-4 py-4 md:px-8">
        <button className="icon-button md:hidden" aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen} aria-controls="mobile-menu" onClick={() => setMobileMenuOpen((open) => !open)}>
          {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
        <Link to="/" className="mr-auto font-display text-2xl font-bold tracking-tight text-ink">FULMORA<span className="text-clay">.</span></Link>
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
          <NavLink end to="/" className={({ isActive }) => `nav-link ${isActive ? 'text-moss' : ''}`}>Shop</NavLink>
          <NavLink to="/projects" className="nav-link">Projects</NavLink>
          <NavLink to="/seller/dashboard" className="nav-link">Sell with us</NavLink>
        </nav>
        <form onSubmit={submitSearch} className="hidden max-w-xs flex-1 items-center rounded-full border border-sand bg-white px-4 py-2.5 lg:flex">
          <Search size={16} className="text-moss" /><input value={search} onChange={(event) => setSearch(event.target.value)} className="ml-2 w-full bg-transparent text-sm outline-none" placeholder="Find something lovely" aria-label="Search products" />
        </form>
        <div className="flex items-center gap-1">
          <Link to="/cart" className="icon-button" aria-label="Cart"><ShoppingBag size={19} /></Link>
          {user ? <Link className="icon-button" to="/profile" title={`Account for ${user.name}`} aria-label="Your account"><UserRound size={19} /></Link> : <Link to="/login" className="icon-button" aria-label="Sign in"><UserRound size={19} /></Link>}
        </div>
      </div>
      {mobileMenuOpen && <div id="mobile-menu" className="border-t border-sand bg-cream px-4 py-4 md:hidden">
        <form onSubmit={submitSearch} className="flex items-center rounded-full border border-sand bg-white px-4 py-2.5">
          <Search size={16} className="text-moss" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} className="ml-2 w-full bg-transparent text-sm outline-none" placeholder="Find something lovely" aria-label="Search products" />
        </form>
        <nav className="mt-4 grid gap-3 text-sm font-medium">
          <Link to="/" onClick={() => setMobileMenuOpen(false)}>Shop all</Link>
          <Link to="/?category=lighting" aria-current={selectedCategory === 'lighting' ? 'page' : undefined} className={selectedCategory === 'lighting' ? 'font-semibold text-moss' : ''} onClick={() => setMobileMenuOpen(false)}>Lighting</Link>
          <Link to="/?category=furniture" aria-current={selectedCategory === 'furniture' ? 'page' : undefined} className={selectedCategory === 'furniture' ? 'font-semibold text-moss' : ''} onClick={() => setMobileMenuOpen(false)}>Furniture</Link>
          <Link to="/?category=tools-hardware" aria-current={selectedCategory === 'tools-hardware' ? 'page' : undefined} className={selectedCategory === 'tools-hardware' ? 'font-semibold text-moss' : ''} onClick={() => setMobileMenuOpen(false)}>DIY essentials</Link>
          <Link to="/projects" onClick={() => setMobileMenuOpen(false)}>Projects</Link>
          <Link to="/seller/dashboard" onClick={() => setMobileMenuOpen(false)}>Sell with us</Link>
        </nav>
      </div>}
      <div className="mx-auto flex max-w-7xl items-center gap-5 overflow-x-auto px-4 pb-3 text-xs text-stone-600 md:px-8">
        <span className="flex items-center gap-1 font-semibold uppercase tracking-wider"><Compass size={14} /> Room to imagine</span>
        <Link to="/projects/new" className="hover:text-ink">Plan a room <ArrowRight size={12} className="inline" /></Link>
        <Link to="/?category=lighting" aria-current={selectedCategory === 'lighting' ? 'page' : undefined} className={selectedCategory === 'lighting' ? 'font-semibold text-moss' : 'hover:text-ink'}>Lighting</Link>
        <Link to="/?category=furniture" aria-current={selectedCategory === 'furniture' ? 'page' : undefined} className={selectedCategory === 'furniture' ? 'font-semibold text-moss' : 'hover:text-ink'}>Furniture</Link>
        <Link to="/?category=tools-hardware" aria-current={selectedCategory === 'tools-hardware' ? 'page' : undefined} className={selectedCategory === 'tools-hardware' ? 'font-semibold text-moss' : 'hover:text-ink'}>DIY essentials</Link>
      </div>
    </header>
    <main><Outlet /></main>
    <footer className="mt-24 bg-ink px-5 py-12 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">
        <div><Link to="/" className="font-display text-2xl font-bold">FULMORA.</Link><p className="mt-3 max-w-xs text-sm leading-6 text-white/65">Everything your next idea needs. Discover materials, compare independent sellers and bring your next project to life.</p></div>
        <div><p className="text-xs font-bold uppercase tracking-[.2em] text-white/50">Explore</p><div className="mt-4 grid gap-2 text-sm text-white/80"><Link to="/projects">Project inspiration</Link><Link to="/?">Shop all</Link><Link to="/seller/dashboard">Become a seller</Link></div></div>
        <div><p className="text-xs font-bold uppercase tracking-[.2em] text-white/50">The fine print</p><p className="mt-4 text-sm leading-6 text-white/65">FULMORA is an MVP. Product availability depends on the configured marketplace catalog. Payment simulation is test-only; no real charge is made.</p></div>
      </div>
      <div className="mx-auto mt-10 max-w-7xl border-t border-white/15 pt-5 text-xs text-white/50">© {new Date().getFullYear()} FULMORA · Everything your next idea needs.</div>
    </footer>
  </div>;
}
