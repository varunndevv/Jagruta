import * as React from 'react';
import { useAppStore } from '../store/app.store';
import { PincodeSearch, LocationButton } from '../components/home/PincodeControls';
import { ConstituencyResultsRow } from '../components/politician/MiniCard';
import { trpc } from '../lib/trpc';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';

const ConstPill = ({ label, name, accent }: { label: string; name: string; accent?: boolean }) => (
  <div className={cn(
    'flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono',
    accent
      ? 'border-green-core/30 bg-green-core/5 text-green-core'
      : 'border-glass-border bg-glass-1 text-text-secondary'
  )}>
    <span className="opacity-50 uppercase tracking-widest text-[9px]">{label}</span>
    <span className="font-medium tracking-wide">{name}</span>
  </div>
);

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
        setConstituencyIds(
          results.assembly?.id ?? null,
          results.parliament?.id ?? null,
          results.assembly?.name ?? null,
          results.parliament?.name ?? null,
        );
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 300);
      }
    }
  };

  const handleClear = () => {
    setHasSubmitted(false);
    setInputValue('');
    setPincode(null);
    setCoords(null);
  };

  const reportId = data?.assembly?.id || data?.ward?.id || data?.parliament?.id;

  return (
    <div className="relative flex flex-col min-h-[calc(100vh-60px)]">

      {/* Ambient radial glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-0">
        <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[700px] h-[500px] rounded-full bg-green-core/5 blur-[140px]" />
      </div>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center justify-center flex-1 px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
          className="w-full max-w-sm space-y-10"
        >
          {/* Wordmark */}
          <div className="space-y-1 select-none">
            <h1 className="font-display text-[clamp(52px,18vw,108px)] tracking-[0.18em] text-text-primary leading-[0.85]">
              JAGRUTA
            </h1>
            <p className="font-sans text-[clamp(18px,5.5vw,34px)] tracking-[0.4em] text-green-core/55 leading-none">
              ಜಾಗೃತ
            </p>
            <p className="font-mono text-[11px] tracking-[0.3em] uppercase text-text-muted mt-5 leading-relaxed">
              {t('tagline')}
            </p>
          </div>

          {/* Search block */}
          <div className="space-y-4">
            <PincodeSearch
              value={inputValue}
              onChange={(v) => {
                setInputValue(v);
                if (v.length === 6) handleSubmit(v);
              }}
              onSubmit={() => handleSubmit()}
              loading={isLoading}
              error={error ? 'No constituency found — try another pincode.' : null}
            />

            <div className="flex items-center justify-center gap-5">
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
                  onClick={handleClear}
                  className="text-[11px] font-mono text-text-muted hover:text-text-secondary uppercase tracking-widest transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Results */}
      <AnimatePresence>
        {hasSubmitted && (
          <motion.section
            ref={resultsRef}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            className="relative z-10 px-4 pb-12 space-y-6"
          >
            {/* Constituency pills */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {data?.ward && <ConstPill label="Ward" name={data.ward.name} accent />}
              {data?.assembly && <ConstPill label="Assembly" name={data.assembly.name} />}
              {data?.parliament && <ConstPill label="Parliament" name={data.parliament.name} />}
            </div>

            {/* Politician cards */}
            <ConstituencyResultsRow
              politicians={data?.candidates || []}
              loading={isLoading}
            />

            {/* Minimal report link */}
            {reportId && (
              <div className="flex justify-center pt-2">
                <button
                  onClick={() => navigate(`/report/${reportId}`)}
                  className="group flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-text-muted hover:text-green-core transition-colors"
                >
                  View constituency report
                  <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
