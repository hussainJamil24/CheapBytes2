import { useState } from 'react';
import {
  X,
  Leaf,
  ShoppingBag,
  Store,
  User,
  Mail,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowRight,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BRAND_LOGO_URL } from '../../data/media';
import { evaluatePasswordStrength, validateCyprusPhone } from '../../utils/commerce';
import { SafeImage } from './SafeImage';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccessToast: (msg: string) => void;
}

export function AuthModal({ open, onClose, onSuccessToast }: AuthModalProps) {
  const {
    profile,
    isAuthenticated,
    isSigningIn,
    authError,
    signInWithGoogle,
    logOut,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<'register' | 'login'>('login');
  const [accountRole, setAccountRole] = useState<'customer' | 'merchant'>('customer');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Nicosia');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  if (!open) return null;

  const strength = evaluatePasswordStrength(password);

  const handleGoogle = async () => {
    setFormNotice(null);
    const ok = await signInWithGoogle(
      mode === 'register'
        ? {
            fullName: fullName.trim() || undefined,
            phone: phone.trim() ? `+357 ${phone.trim()}` : undefined,
            city,
            requestedRole: accountRole,
          }
        : undefined,
    );
    if (ok) {
      onSuccessToast('Signed in with Google. Your Cyprus rescue activity now syncs automatically.');
      onClose();
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setFormNotice(null);

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setFormNotice('Please enter your full name.');
        return;
      }
      if (!validateCyprusPhone(phone)) {
        setFormNotice('Enter a valid 8-digit Cyprus number (e.g. 99 123456).');
        return;
      }
      if (!email.includes('@')) {
        setFormNotice('Enter a valid email address.');
        return;
      }
      if (strength.score < 2) {
        setFormNotice('Use at least 8 characters with a number or symbol.');
        return;
      }
      if (!agreed) {
        setFormNotice('Please agree to the Terms of Service and Privacy Policy.');
        return;
      }
    }

    // Google Sign-In is the active OAuth provider configured for CheapBytes
    setFormNotice('Complete secure sign-in using Google below to verify your Cyprus profile.');
    await handleGoogle();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-surface w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl surface-card-lifted">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur-md px-5 py-4 border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary-container/30 flex items-center justify-center text-primary">
              <Leaf className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-widest uppercase text-secondary">
                CHEAPBYTES
              </p>
              <h2 id="auth-modal-title" className="text-base font-bold text-on-surface leading-tight">
                {isAuthenticated
                  ? 'Your Account'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Welcome Back'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {isAuthenticated ? (
            <div className="space-y-4">
              <div className="surface-card rounded-2xl p-4 flex items-center gap-3.5">
                <SafeImage
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  variant="avatar"
                  className="w-14 h-14 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-on-surface truncate">{profile.fullName}</p>
                  <p className="text-xs text-on-surface-variant truncate">{profile.email}</p>
                  <span className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-container">
                    <CheckCircle2 className="w-3 h-3" />
                    {profile.role.toUpperCase()} • {profile.city}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logOut();
                  onSuccessToast('Signed out of CheapBytes Cyprus.');
                  onClose();
                }}
                className="w-full min-h-[48px] rounded-full border border-error/30 bg-error-container/40 text-error font-bold text-sm flex items-center justify-center gap-2 hover:bg-error-container transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center text-center">
                <div className="relative w-18 h-18 rounded-2xl bg-logo-cream p-1.5 shadow-sm border border-outline-variant/30 mb-3">
                  <SafeImage
                    src={BRAND_LOGO_URL}
                    alt="CheapBytes Cyprus"
                    variant="logo"
                    className="w-full h-full object-contain rounded-xl"
                    eager
                  />
                  <span className="w-3.5 h-3.5 rounded-full bg-secondary border-2 border-surface absolute -bottom-1 -right-1" />
                </div>
                <h3 className="text-2xl font-extrabold text-on-surface tracking-tight">
                  {mode === 'register' ? 'Create CheapBytes Account' : 'Save Cyprus Surplus Daily'}
                </h3>
                <p className="text-sm text-on-surface-variant mt-1 max-w-xs">
                  Rescue delicious food from local Cypriot bakeries &amp; taverns at up to 75% off.
                </p>
                <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-primary-fixed/70 text-on-primary-container text-xs font-bold">
                  <Leaf className="w-3.5 h-3.5" />
                  Join 8,400+ food rescuers across Cyprus
                </span>
              </div>

              {/* Role selector */}
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-surface-container">
                <button
                  type="button"
                  onClick={() => setAccountRole('customer')}
                  className={`min-h-[44px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap px-3 ${
                    accountRole === 'customer'
                      ? 'bg-white text-secondary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  Customer / Rescuer
                </button>
                <button
                  type="button"
                  onClick={() => setAccountRole('merchant')}
                  className={`min-h-[44px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap px-3 ${
                    accountRole === 'merchant'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Store className="w-4 h-4 shrink-0" />
                  Merchant / Baker
                </button>
              </div>

              {/* Primary Google OAuth button */}
              <button
                type="button"
                disabled={isSigningIn}
                onClick={handleGoogle}
                className="w-full min-h-[50px] rounded-full bg-white border border-outline-variant/70 hover:bg-surface-container-low text-on-surface font-bold text-sm flex items-center justify-center gap-3 shadow-sm transition-colors disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11C3.25 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.28A7.19 7.19 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.11z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.27 6.61l4 3.11C6.22 6.86 8.87 4.75 12 4.75z"
                  />
                </svg>
                {isSigningIn ? 'Connecting Google...' : 'Continue with Google'}
              </button>

              {(authError || formNotice) && (
                <div
                  role="alert"
                  className="rounded-xl bg-secondary-fixed/60 border border-secondary/20 px-3.5 py-2.5 text-xs font-medium text-on-secondary-fixed"
                >
                  {authError || formNotice}
                </div>
              )}

              <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-outline">
                <span className="flex-1 h-px bg-outline-variant/50" />
                <span>{mode === 'register' ? 'Or pre-fill Cyprus profile' : 'Account details'}</span>
                <span className="flex-1 h-px bg-outline-variant/50" />
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label htmlFor="reg-name" className="font-bold text-on-surface">
                          Full Name
                        </label>
                        <span className="text-secondary font-semibold">Required</span>
                      </div>
                      <div className="relative">
                        <User className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="reg-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Elena Michaelides"
                          className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-white border border-outline-variant/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label htmlFor="reg-phone" className="font-bold text-on-surface">
                          Cyprus Mobile Number
                        </label>
                        <span className="text-outline">For SMS pickup alerts</span>
                      </div>
                      <div className="flex gap-2">
                        <div className="min-h-[46px] px-3 rounded-2xl bg-white border border-outline-variant/60 flex items-center gap-1.5 text-sm font-bold text-on-surface shrink-0">
                          <span aria-hidden="true">🇨🇾</span>
                          <span>+357</span>
                        </div>
                        <input
                          id="reg-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="99 123456"
                          className="w-full min-h-[46px] px-4 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label htmlFor="reg-city" className="font-bold text-on-surface">
                          Primary Rescue City
                        </label>
                        <span className="text-primary font-semibold">Local offers first</span>
                      </div>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <select
                          id="reg-city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-white border border-outline-variant/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                        >
                          <option value="Nicosia">Nicosia (Lefkosia)</option>
                          <option value="Limassol">Limassol (Lemesos)</option>
                          <option value="Larnaca">Larnaca</option>
                          <option value="Paphos">Paphos</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-bold text-on-surface mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="elena@example.cy"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-white border border-outline-variant/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>
                </div>

                {mode === 'register' && (
                  <>
                    <div>
                      <label htmlFor="auth-pass" className="block text-xs font-bold text-on-surface mb-1">
                        Create Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="auth-pass"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 8 characters"
                          className="w-full min-h-[46px] pl-10 pr-12 rounded-2xl bg-white border border-outline-variant/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="min-w-[44px] min-h-[44px] absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center text-outline"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <div className="mt-2 bg-surface-container-low rounded-xl p-2.5">
                        <div className="grid grid-cols-3 gap-1.5 mb-1.5">
                          <span className={`h-1.5 rounded-full ${strength.score >= 1 ? 'bg-secondary' : 'bg-surface-dim'}`} />
                          <span className={`h-1.5 rounded-full ${strength.score >= 2 ? 'bg-tertiary' : 'bg-surface-dim'}`} />
                          <span className={`h-1.5 rounded-full ${strength.score >= 3 ? 'bg-primary' : 'bg-surface-dim'}`} />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                          <span className={strength.hasLength ? 'text-primary font-semibold' : ''}>
                            {strength.hasLength ? '✓' : '○'} 8+ chars
                          </span>
                          <span className={strength.hasNumber ? 'text-primary font-semibold' : ''}>
                            {strength.hasNumber ? '✓' : '○'} Numbers
                          </span>
                          <span className={strength.hasSymbol ? 'text-primary font-semibold' : ''}>
                            {strength.hasSymbol ? '✓' : '○'} Symbols
                          </span>
                        </div>
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-on-surface-variant cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-primary rounded"
                      />
                      <span>
                        I agree to the Cyprus Surplus Terms of Service and Privacy Policy, helping reduce local food waste.
                      </span>
                    </label>
                  </>
                )}

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full min-h-[48px] rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60"
                >
                  {mode === 'register' ? 'Save & Continue with Google' : 'Continue with Google'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="text-center text-xs text-on-surface-variant">
                {mode === 'register' ? 'Already have an account?' : 'New to CheapBytes Cyprus?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode((m) => (m === 'register' ? 'login' : 'register'));
                    setFormNotice(null);
                    clearAuthError();
                  }}
                  className="font-bold text-secondary hover:underline"
                >
                  {mode === 'register' ? 'Sign In →' : 'Create Account →'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
