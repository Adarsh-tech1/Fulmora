import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, UserRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from './AuthProvider.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { getApiError } from '../../services/api.js';

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit } = useForm({ defaultValues: { name: user?.name || '', email: user?.email || '' } });
  if (!user) return <div className="page-shell py-16"><Notice error>Sign in to view your account.</Notice><Link to="/login" className="button-primary mt-4">Sign in</Link></div>;
  const submit = async (values) => {
    setBusy(true); setError(''); setMessage('');
    try { await updateProfile(values); setMessage('Your profile has been updated.'); }
    catch (issue) { setError(getApiError(issue)); }
    finally { setBusy(false); }
  };
  return <div className="page-shell max-w-3xl py-12"><p className="eyebrow"><UserRound size={14} /> Your FULMORA account</p><h1 className="mt-3 font-display text-4xl">A little about you.</h1><div className="mt-7 grid gap-5 md:grid-cols-[1fr_auto]"><form onSubmit={handleSubmit(submit)} className="rounded-2xl border border-sand bg-white p-6"><label className="field-label">Name<input required minLength={2} className="field-input" {...register('name')} /></label><label className="field-label mt-4">Email<input required type="email" className="field-input" {...register('email')} /></label><Notice error>{error}</Notice><Notice>{message}</Notice><button className="button-primary mt-5" disabled={busy}>{busy ? 'Saving…' : 'Save profile'} <ArrowRight size={15} /></button></form><aside className="flex flex-col gap-3"><Link to="/orders" className="rounded-xl border border-sand p-4 text-sm font-medium hover:border-moss">Your orders <ArrowRight size={14} className="ml-1 inline" /></Link><Link to="/projects" className="rounded-xl border border-sand p-4 text-sm font-medium hover:border-moss">Your projects <ArrowRight size={14} className="ml-1 inline" /></Link><Link to="/seller/dashboard" className="rounded-xl border border-sand p-4 text-sm font-medium hover:border-moss">Seller studio <ArrowRight size={14} className="ml-1 inline" /></Link><button className="rounded-xl border border-sand p-4 text-left text-sm text-stone-600 hover:border-clay hover:text-clay" onClick={logout}>Sign out</button></aside></div><p className="mt-4 text-xs leading-5 text-stone-500">Password changes, email verification, and saved address management are not enabled in this MVP. Enter delivery details at checkout.</p></div>;
}
