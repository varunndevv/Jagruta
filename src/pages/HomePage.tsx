import * as React from 'react';
import { useAppStore } from '../store/app.store';
import { PincodeSearch, LocationButton } from '../components/home/PincodeControls';
import { ConstituencyResultsRow } from '../components/politician/MiniCard';
import { trpc } from '../lib/trpc';
import { motion, AnimatePresence } from 'framer-motion';
import { SaveButton } from '../components/ui/SaveButton';

import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const { t } = useTranslation();
  const { pincode, setPincode, setConstituencyIds } = useAppStore();
  const [inputValue, setInputValue] = React.useState(pincode || '');
  const [hasSubmitted, setHasSubmitted] = React.useState(!!pincode);
  const resultsRef = React.useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const [coords, setCoords] = React.useState<{ lat: number; lng: number } | null>(null);

  const { data, isLoading, error, refetch } = trpc.constituency.searchByPincode.useQuery(
    { pincode: inputValue, lat: coords?.lat, lng: coords?.lng },
    { enabled: false }
  );

  const handleSubmit = async (valueOverride?: string) => {
    const val = valueOverride ?? inputValue;
    if (val.length >= 1) {
      setPincode(val);
      setHasSubmitted(true);
      const { data: results } = await refetch();
      if (results) {
        // Save constituency IDs and names globally so other pages can use them
        setConstituencyIds(
          results.assembly?.id ?? null,
          results.parliament?.id ?? null,
          results.assembly?.name ?? null,
          results.parliament?.name ?? null,
        );
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 300);
      }
    }
  };

  return (
    <div className="page-enter flex flex-col items-center justify-center min-h-[calc(100vh-60px)]">
      {/* Hero Section */}
      <section className="hero-section text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="max-w-4xl space-y-12"
        >
          <div className="space-y-6">
            <h1 className="flex flex-col items-center gap-1">
              <span className="text-[clamp(28px,9vw,96px)] font-display tracking-[0.15em] text-text-primary leading-[0.9] drop-shadow-md whitespace-nowrap">
                JAGRUTA
              </span>
              <span className="text-[clamp(16px,6vw,42px)] font-sans text-text-secondary tracking-[0.15em] opacity-80 leading-none whitespace-nowrap -mt-1">
                ಜಾಗೃತ
              </span>
            </h1>
            <p className="font-mono text-[clamp(10px,2.5vw,16px)] tracking-[0.25em] uppercase text-text-muted mt-6 max-w-[90vw] mx-auto leading-relaxed text-center">
              {t('tagline')}
            </p>
          </div>

          <div className="space-y-6 tour-pincode-input">
            <PincodeSearch
              value={inputValue}
              onChange={setInputValue}
              onSubmit={handleSubmit}
              loading={isLoading}
              error={error ? "Could not find a valid ward for this pincode. Please try another." : null}
            />
            
            <div className="flex flex-col items-center gap-4">
              <LocationButton
                onDetect={(geo) => {
                  setInputValue(geo.address);
                  setPincode(geo.address);
                  setCoords({ lat: geo.lat, lng: geo.lng });
                  handleSubmit(geo.address);
                }}
              />
              
              {hasSubmitted && (
                <button 
                  onClick={() => {
                    setHasSubmitted(false);
                    setInputValue('');
                    setPincode(null);
                    setCoords(null);
                  }} 
                  className="text-[10px] font-bold text-text-muted hover:text-green-core uppercase tracking-[0.2em] transition-colors"
                >
                  — {t('change_pincode')} —
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Results Section */}
      <AnimatePresence>
        {hasSubmitted && (
          <motion.section
            ref={resultsRef}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            className="results-section py-24"
          >
            <div className="flex flex-col gap-16">
              {/* Current Representatives Section */}
              <div className="space-y-8 relative">
                <div className="absolute inset-0 top-12 bg-gradient-to-b from-bg-depth/20 to-transparent -z-10 rounded-3xl" />
                
                <div className="text-center">
                  <h2 className="text-2xl font-display font-bold text-text-primary tracking-wide mb-2">
                    Your Current Active Representatives
                  </h2>
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-xs font-mono font-bold uppercase tracking-widest">
                    {data?.ward && (
                       <span className="border border-green-core/30 bg-green-core/5 text-green-core px-3 py-1 rounded-full">
                         Ward: {data.ward.name}
                       </span>
                    )}
                    {data?.assembly && (
                       <span className="border border-glass-border bg-bg-depth text-text-secondary px-3 py-1 rounded-full">
                         Assembly: {data.assembly.name}
                       </span>
                    )}
                    {data?.parliament && (
                       <span className="border border-glass-border bg-bg-depth text-text-secondary px-3 py-1 rounded-full">
                         Parliament: {data.parliament.name}
                       </span>
                    )}
                  </div>
                </div>

                <ConstituencyResultsRow 
                  politicians={data?.candidates || []} 
                  loading={isLoading} 
                />
              </div>
            </div>
            
            <div className="mt-16 flex justify-center">
              <SaveButton 
                text={{ idle: "Download Constituency Report Card", saving: "Opening...", saved: "Opened!" }}
                className="font-medium px-8"
                onSave={() => {
                  const targetId = data?.assembly?.id || data?.ward?.id || data?.parliament?.id;
                  if (targetId) {
                    navigate(`/report/${targetId}`);
                  }
                }}
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
