import * as React from 'react';
import { MapPin, Search, ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface PincodeSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  loading?: boolean;
  loadingStatus?: string | null;
  error?: string | null;
}

export const PincodeSearch = ({ value, onChange, onSubmit, loading, loadingStatus, error }: PincodeSearchProps) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') onSubmit();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
    onChange(val);
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="relative flex items-center rounded-2xl bg-glass-1 border border-glass-border shadow-[0_8px_32px_-8px_rgba(0,0,0,0.5)] focus-within:border-green-core/40 focus-within:shadow-[0_8px_32px_-8px_rgba(16,185,129,0.12)] transition-all duration-300">
        <Search size={17} className="absolute left-5 text-text-muted pointer-events-none shrink-0" />
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          placeholder="560001"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={loading}
          className="h-[60px] w-full bg-transparent pl-12 pr-14 text-xl font-medium text-text-primary outline-none placeholder:text-text-muted/30 tracking-[0.3em]"
        />
        <button
          onClick={onSubmit}
          disabled={loading || value.length < 1}
          aria-label="Search"
          className="absolute right-3 h-10 w-10 flex items-center justify-center rounded-xl bg-green-core text-bg-void disabled:opacity-20 disabled:cursor-not-allowed transition-all hover:bg-green-dim active:scale-95"
        >
          {loading
            ? <Loader2 size={16} className="animate-spin" />
            : <ArrowRight size={16} />
          }
        </button>
      </div>

      {loadingStatus && loading && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center text-[11px] font-mono text-green-core uppercase tracking-widest mt-3 animate-pulse"
        >
          {loadingStatus}
        </motion.p>
      )}

      {error && !loading && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center text-[11px] font-mono text-status-bad uppercase tracking-widest mt-3"
        >
          {error}
        </motion.p>
      )}
    </div>
  );
};

interface LocationButtonProps {
  onDetect: (data: { address: string; lat: number; lng: number }) => void;
}

export const LocationButton = ({ onDetect }: LocationButtonProps) => {
  const [loading, setLoading] = React.useState(false);

  const handleDetect = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`
          );
          const data = await response.json();
          const detectedPincode = data?.address?.postcode;

          if (detectedPincode && detectedPincode.length === 6) {
            onDetect({ address: detectedPincode, lat: latitude, lng: longitude });
          } else {
            alert('Could not detect a valid 6-digit pincode. Please enter manually.');
          }
        } catch {
          alert('Error determining location. Please try again or enter manually.');
        } finally {
          setLoading(false);
        }
      },
      () => {
        alert('Please allow location access to use this feature.');
        setLoading(false);
      }
    );
  };

  return (
    <button
      onClick={handleDetect}
      disabled={loading}
      className={cn(
        "flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest transition-colors",
        loading ? "text-green-core animate-pulse" : "text-text-muted hover:text-text-secondary"
      )}
    >
      <MapPin size={12} className={loading ? 'animate-spin' : ''} />
      {loading ? 'Detecting…' : 'Use my location'}
    </button>
  );
};
