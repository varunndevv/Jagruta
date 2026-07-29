import * as React from 'react';
import { MapPin, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { SaveButton } from '../ui/SaveButton';
import { useTranslation } from 'react-i18next';

interface PincodeSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  loading?: boolean;
  loadingStatus?: string | null;
  error?: string | null;
}

export const PincodeSearch = ({ value, onChange, onSubmit, loading, loadingStatus, error }: PincodeSearchProps) => {
  const { t } = useTranslation();
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && value.length === 6) {
      onSubmit();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers and max 6 length
    const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
    onChange(val);
  };

  return (
    <div className="w-full max-w-xl mx-auto relative flex flex-col gap-3">
      <div className="w-full relative overflow-hidden rounded-2xl bg-glass-1 border border-glass-border shadow-[0_4px_24px_-4px_rgba(0,0,0,0.3)] backdrop-blur-md focus-within:border-green-core/50 focus-within:ring-4 focus-within:ring-green-core/10 transition-all flex items-center px-4">
        <Search size={20} className="text-text-muted shrink-0 ml-2" />
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          placeholder="e.g. 560001"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={loading}
          className="h-[64px] w-full bg-transparent px-4 text-[16px] md:text-lg font-medium text-text-primary outline-none placeholder:text-text-muted/50 tracking-[0.2em]"
        />
      </div>
      
      {loading && loadingStatus && (
        <motion.p 
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full text-center text-xs font-mono text-green-core uppercase tracking-widest mt-1 animate-pulse"
        >
          {loadingStatus}
        </motion.p>
      )}

      {error && !loading && (
        <motion.p 
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full text-center text-[10px] font-bold text-status-bad uppercase tracking-widest mt-1"
        >
          {error}
        </motion.p>
      )}

      <div className="mt-2 w-full max-w-xs mx-auto">
        <SaveButton
          onSave={onSubmit}
          disabled={loading || value.length !== 6}
          text={{ idle: 'Find Electoral Ward', saving: 'Locating...', saved: 'Found!' }}
          className="w-full"
        />
      </div>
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
          // Use OpenStreetMap Nominatim API for free reverse geocoding with English preference
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`);
          const data = await response.json();
          
          // Prefer a clean, short neighborhood name instead of the massive full address string
          const detectedPincode = data?.address?.postcode;

          if (detectedPincode && detectedPincode.length === 6) {
            onDetect({ address: detectedPincode, lat: latitude, lng: longitude });
          } else {
            alert('Could not determine a valid 6-digit Pincode from your location. Please enter manually.');
          }
        } catch (error) {
          console.error('Error fetching pincode:', error);
          alert('Error determining location. Please try again or enter manually.');
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        alert('Please allow location access to use this feature.');
        setLoading(false);
      }
    );
  };

  return (
    <button
      onClick={handleDetect}
      disabled={loading}
      className="detect-location-btn group"
    >
      <MapPin size={14} className={cn("icon", loading && "animate-spin")} />
      <span>{loading ? 'Detecting...' : 'Use my current location'}</span>
    </button>
  );
};
