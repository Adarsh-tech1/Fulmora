import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useAuth } from './AuthProvider.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { getApiError } from '../../services/api.js';

const credentials = z.object({ email: z.string().email(), password: z.string().min(10, 'Use at least 10 characters.') });
const registration = credentials.extend({ name: z.string().min(2, 'Enter your name.') });
export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [success, setSuccess] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(isRegister ? registration : credentials) });
  const submit = async (values) => {
    setError('');
    setSuccess('');
    try {
      await login(isRegister ? 'register' : 'login', values);
      setSuccess(isRegister ? 'Account created successfully.' : 'Signed in successfully.');
      window.setTimeout(() => navigate('/'), 300);
    }
    catch (issue) { setError(getApiError(issue)); }
  };
  return <div className="page-shell max-w-lg py-16"><div className="rounded-3xl border border-sand bg-white p-7 md:p-9"><p className="eyebrow"><LockKeyhole size={14} /> Your FULMORA account</p><h1 className="mt-4 font-display text-4xl">{isRegister ? 'Make yourself at home.' : 'Welcome back.'}</h1><p className="mt-2 text-sm text-stone-500">{isRegister ? 'Save your projects and make a shopping list that fits.' : 'Sign in to pick up where you left off.'}</p><form noValidate className="mt-7 space-y-4" onSubmit={handleSubmit(submit)}>
    {isRegister && <label className="field-label">Your name<input className="field-input" autoComplete="name" {...register('name')} />{errors.name && <span className="field-error">{errors.name.message}</span>}</label>}
    <label className="field-label">Email address<input className="field-input" type="email" autoComplete="email" {...register('email')} />{errors.email && <span className="field-error">{errors.email.message}</span>}</label>
    <div><label className="field-label" htmlFor="auth-password">Password</label><div className="relative"><input id="auth-password" className="field-input pr-12" type={passwordVisible ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} {...register('password')} /><button type="button" className="icon-button absolute right-1 top-[0.35rem]" aria-label={passwordVisible ? 'Hide password' : 'Show password'} onClick={() => setPasswordVisible((visible) => !visible)}>{passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{errors.password && <span className="field-error">{errors.password.message}</span>}{isRegister && <span className="mt-1 block text-xs text-stone-500">At least 10 characters.</span>}</div>
    <Notice error>{error}</Notice><Notice>{success}</Notice><button className="button-primary w-full" disabled={isSubmitting} aria-busy={isSubmitting}>{isSubmitting ? 'One moment…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
  </form><p className="mt-5 text-center text-sm text-stone-500">{isRegister ? 'Already have an account?' : 'New to FULMORA?'} <Link className="font-semibold text-moss underline underline-offset-2" to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p></div><p className="mt-4 text-center text-xs leading-5 text-stone-500">Email verification, password reset and production payment integrations are not enabled in this MVP.</p></div>;
}
