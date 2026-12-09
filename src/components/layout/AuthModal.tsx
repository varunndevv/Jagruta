import * as React from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../lib/auth';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, LogIn, UserPlus, LogOut, User, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

// ---- Auth Modal ----
export function AuthModal({ onClose }: { onClose: () => void }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = React.useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = React.useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');

    const fn = mode === 'signin' ? signIn : signUp;
    const { error } = await fn(email, password);

    if (error) {
      setStatus('error');
      setErrorMsg(error);
    } else {
      setStatus('success');
      setTimeout(onClose, 1200);
    }
  };

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="w-full max-w-md bg-bg-void border border-glass-border rounded-3xl overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="relative p-8 pb-6 border-b border-glass-border bg-glass-1">
          <div className="absolute inset-0 bg-gradient-to-br from-green-core/5 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-text-muted hover:text-text-primary hover:bg-glass-2 transition-all"
          >
            <X size={18} />
          </button>
          <div className="flex items-center gap-3 relative z-10">
            <div className="p-2 rounded-xl bg-green-core/10 text-green-core">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-text-primary">
                {mode === 'signin' ? 'Sign In to Jagruta' : 'Create Account'}
              </h2>
              <p className="text-[11px] font-mono uppercase tracking-widest text-text-muted mt-0.5">
                {mode === 'signin' ? 'Access your saved data & alerts' : 'Track promises. Hold leaders accountable.'}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {/* Mode toggle */}
          <div className="flex rounded-xl bg-glass-1 border border-glass-border p-1">
            <button
              type="button"
              onClick={() => setMode('signin')}
              className={cn(
                'flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all',
                mode === 'signin'
                  ? 'bg-green-core text-bg-void shadow-glow'
                  : 'text-text-muted hover:text-text-primary'
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={cn(
                'flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all',
                mode === 'signup'
                  ? 'bg-green-core text-bg-void shadow-glow'
                  : 'text-text-muted hover:text-text-primary'
              )}
            >
              Sign Up
            </button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-widest text-text-muted pl-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                  <Mail size={16} />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-bg-depth border border-glass-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary focus:outline-none focus:border-green-core focus:ring-1 focus:ring-green-core transition-all placeholder:text-text-muted/50"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-widest text-text-muted pl-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                  <Lock size={16} />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-bg-depth border border-glass-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary focus:outline-none focus:border-green-core focus:ring-1 focus:ring-green-core transition-all placeholder:text-text-muted/50"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          {/* Error */}
          <AnimatePresence mode="wait">
            {status === 'error' && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex items-center gap-2 p-3 rounded-xl bg-status-bad/10 border border-status-bad/20 text-status-bad text-sm"
              >
                <AlertCircle size={16} className="shrink-0" />
                <p className="leading-tight">{errorMsg}</p>
              </motion.div>
            )}
            {status === 'success' && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 p-3 rounded-xl bg-status-good/10 border border-status-good/20 text-status-good text-sm"
              >
                <CheckCircle2 size={16} />
                {mode === 'signin' ? 'Signed in successfully!' : 'Account created! Check your email.'}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit */}
          <button
            id="auth-submit-btn"
            type="submit"
            disabled={status === 'loading' || status === 'success'}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-green-core text-bg-void font-bold text-sm uppercase tracking-widest hover:opacity-90 disabled:opacity-60 transition-all shadow-glow"
          >
            {status === 'loading' ? (
              <span className="h-5 w-5 border-2 border-bg-void border-b-transparent rounded-full animate-spin" />
            ) : mode === 'signin' ? (
              <><LogIn size={16} /> Sign In</>
            ) : (
              <><UserPlus size={16} /> Create Account</>
            )}
          </button>
        </form>
      </motion.div>
    </motion.div>,
    document.body
  );
}

// ---- Auth Button (for the nav) ----
export function AuthButton() {
  const { user, signOut } = useAuth();
  const [showModal, setShowModal] = React.useState(false);
  const [showMenu, setShowMenu] = React.useState(false);

  if (user) {
    return (
      <div className="relative">
        <button
          id="auth-user-menu-btn"
          onClick={() => setShowMenu((v) => !v)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-green-core/10 border border-green-core/20 text-green-core text-[10px] font-bold uppercase tracking-widest hover:bg-green-core/20 transition-all"
        >
          <User size={14} />
          {user.email?.split('@')[0]}
        </button>
        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              className="absolute right-0 top-10 z-50 min-w-[160px] rounded-2xl bg-bg-void border border-glass-border shadow-2xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-glass-border">
                <p className="text-[10px] text-text-muted font-mono">{user.email}</p>
              </div>
              <button
                id="auth-sign-out-btn"
                onClick={async () => { await signOut(); setShowMenu(false); }}
                className="w-full flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-widest text-status-bad hover:bg-status-bad/10 transition-colors"
              >
                <LogOut size={14} /> Sign Out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showModal && <AuthModal onClose={() => setShowModal(false)} />}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <>
      <button
        id="auth-sign-in-btn"
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-glass-1 border border-glass-border text-text-muted text-[10px] font-bold uppercase tracking-widest hover:text-green-core hover:border-green-core/30 transition-all"
      >
        <LogIn size={14} /> Sign In
      </button>
      <AnimatePresence>
        {showModal && <AuthModal onClose={() => setShowModal(false)} />}
      </AnimatePresence>
    </>
  );
}
