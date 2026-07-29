import * as React from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAppStore } from '../store/app.store';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ChevronRight, ChevronLeft, Sparkles, RefreshCw, Star, Info, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { CandidateRankCard } from '../components/ai/VotingGuideElements';
import { trpc } from '../lib/trpc';

const QUESTIONS = [
  { id: 'infrastructure', label: 'Infrastructure', sub: 'Roads, Water, Electricity, Public Transport' },
  { id: 'employment', label: 'Employment', sub: 'Jobs, Industry Growth, Skill Development' },
  { id: 'education', label: 'Education', sub: 'Schools, Colleges, Educational Infrastructure' },
  { id: 'safety', label: 'Public Safety', sub: 'Crime Prevention, Police Reforms, Urban Lighting' },
  { id: 'healthcare', label: 'Healthcare', sub: 'Hospitals, Clinics, Public Health Initiatives' },
];

const OPTIONS = [
  { label: 'Not important', value: 1 },
  { label: 'Somewhat important', value: 2 },
  { label: 'Very important', value: 3 },
  { label: 'Top priority', value: 4 },
];

export default function VotingGuidePage() {
  const [step, setStep] = React.useState(0);
  const timeoutRef = React.useRef<NodeJS.Timeout>();
  const [priorities, setPriorities] = React.useState<Record<string, number>>({});
  const [shouldFetch, setShouldFetch] = React.useState(false);
  const { pincode } = useAppStore();

  const { data: matchedCandidates, isLoading } = trpc.politician.getRankedCandidates.useQuery(
    { pincode: pincode || '', priorities },
    { enabled: shouldFetch }
  );

  const handleSelect = (value: number) => {
    setPriorities(prev => ({ ...prev, [QUESTIONS[step].id]: value }));
    
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    
    timeoutRef.current = setTimeout(() => {
      setStep(prev => {
        if (prev < QUESTIONS.length - 1) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return prev + 1;
        } else {
          setShouldFetch(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return QUESTIONS.length;
        }
      });
    }, 350);
  };

  const reset = () => {
    setStep(0);
    setPriorities({});
    setShouldFetch(false);
  };

  return (
    <div className="page-enter mx-auto max-w-4xl py-12 px-4 pb-32">
      <AnimatePresence mode="wait">
        {step < QUESTIONS.length ? (
          <motion.div
            key={`wizard-step-${step}`} // Force re-animation on step change
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="space-y-8"
          >
            <div className="space-y-4 text-center mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-core/10 border border-green-core/20 text-green-core text-[10px] font-bold uppercase tracking-widest">
                <Star size={12} fill="currentColor" /> Personal Voting Compass
              </div>
            </div>

            <div className="flex justify-center gap-2 mb-8">
              {QUESTIONS.map((_, i) => (
                <div 
                  key={i} 
                  className={cn(
                    "h-1.5 w-12 rounded-full transition-all duration-500", 
                    i < step ? "bg-green-core" : i === step ? "bg-green-core shadow-glow" : "bg-glass-2"
                  )} 
                />
              ))}
            </div>

            <Card className="p-8 md:p-12 space-y-10 relative overflow-hidden group shadow-lg">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-core/30 to-transparent opacity-50" />
              
              <div className="space-y-4 text-center">
                <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-green-core block">Question {step + 1} of {QUESTIONS.length}</span>
                <h2 className="text-3xl md:text-5xl font-display font-bold text-text-primary tracking-tight leading-tight">
                  How important is <span className="text-green-core">{QUESTIONS[step].label}</span>?
                </h2>
                <p className="text-lg text-text-secondary bg-glass-1 inline-block px-4 py-1.5 rounded-full border border-glass-border">
                  {QUESTIONS[step].sub}
                </p>
              </div>

              <div className="flex flex-col gap-3 max-w-2xl mx-auto mt-8">
                {OPTIONS.map((opt) => {
                  const isSelected = priorities[QUESTIONS[step].id] === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleSelect(opt.value)}
                      className={cn(
                        "flex items-center justify-between p-5 rounded-xl border transition-all text-left group/opt",
                        isSelected
                          ? "bg-green-core/10 border-green-core shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-green-core"
                          : "bg-glass-1 border-glass-border hover:border-glass-border-bright hover:bg-glass-2 hover:translate-x-1"
                      )}
                    >
                      <span className={cn(
                        "font-bold uppercase tracking-widest text-sm",
                        isSelected ? "text-green-core" : "text-text-primary"
                      )}>{opt.label}</span>
                      <div className={cn(
                        "h-6 w-6 rounded-full flex items-center justify-center transition-all duration-300", 
                        isSelected ? "text-green-core scale-110" : "text-transparent border-2 border-glass-border group-hover/opt:border-glass-border-bright"
                      )}>
                         {isSelected && <CheckCircle2 size={24} className="animate-in zoom-in duration-200" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            <div className="flex justify-start items-center px-4 max-w-2xl mx-auto">
              <button 
                disabled={step === 0} 
                onClick={() => setStep(step - 1)}
                className="flex shrink-0 items-center gap-2 text-xs font-bold uppercase tracking-widest text-text-muted hover:text-text-primary disabled:opacity-0 transition-opacity"
              >
                <ChevronLeft size={16} /> Back
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-12"
          >
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-40 space-y-8">
                <div className="relative">
                   <div className="h-24 w-24 animate-spin rounded-full border-2 border-green-core border-b-transparent shadow-glow" />
                   <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-green-core" size={32} />
                </div>
                <div className="text-center space-y-3">
                   <p className="font-mono text-sm uppercase tracking-[0.3em] text-green-core animate-pulse">Calculating Alignment Scores...</p>
                   <p className="text-[10px] text-text-muted uppercase tracking-widest">Cross-referencing 847 verified data points</p>
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-green-core text-[10px] font-bold uppercase tracking-widest">
                      <ShieldCheck size={14} /> Analysis Complete
                    </div>
                    <h2 className="text-4xl font-display font-bold tracking-tight text-text-primary">Your Ranked <span className="text-green-core">Guide</span></h2>
                    <p className="text-sm text-text-muted font-bold uppercase tracking-widest">Optimized for Pincode {pincode}</p>
                  </div>
                  <Button variant="secondary" size="md" onClick={reset} className="gap-2">
                    <RefreshCw size={14} /> Restart Analysis
                  </Button>
                </div>

                <div className="space-y-6">
                  {matchedCandidates?.map((c: any, i: number) => (
                    <CandidateRankCard 
                      key={c.id} 
                      rank={i + 1} 
                      candidate={c} 
                      matchScore={c.matchScore} 
                      reasoning={c.reasoning}
                    />
                  ))}
                </div>

                <Card variant="green" className="p-8 text-center space-y-4">
                  <div className="flex justify-center text-green-core mb-2">
                    <Info size={32} />
                  </div>
                  <h3 className="text-xl font-display font-bold text-text-primary">Understanding these results</h3>
                  <p className="text-sm text-text-secondary leading-relaxed max-w-lg mx-auto">
                    This guide is based on verified data from ADR, legislative archives, and official attendance records. It does not reflect personal endorsements.
                  </p>
                </Card>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
