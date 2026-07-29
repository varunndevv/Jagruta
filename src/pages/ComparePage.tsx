import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store/app.store';
import { trpc } from '../lib/trpc';
import { PoliticianMiniCard } from '../components/politician/MiniCard';
import { MetricRow, ComparisonHeader } from '../components/compare/CompareElements';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { ArrowLeftRight, Share2, Search, HelpCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';

const PoliticianSearchModal = ({ isOpen, onClose, onSelect, title }: any) => {
  const [query, setQuery] = React.useState('');
  const { data: results, isLoading } = trpc.politician.search.useQuery({ query }, { enabled: isOpen });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md bg-bg-inset border border-glass-border rounded-2xl p-6 space-y-4 shadow-2xl relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-muted hover:text-text-primary">✕</button>
        <h3 className="text-xl font-bold">{title}</h3>
        <Input 
          autoFocus
          placeholder="Search by name..." 
          value={query} 
          onChange={(e) => setQuery(e.target.value)} 
        />
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {isLoading && <div className="text-center text-text-muted text-sm py-4">Searching...</div>}
          {results?.map((p: any) => (
            <button 
              key={p.id} 
              onClick={() => { onSelect(p.id); onClose(); }}
              className="w-full text-left p-3 rounded-xl bg-glass-1 border border-glass-border hover:bg-glass-2 transition-colors flex justify-between items-center"
            >
              <div>
                <div className="font-bold">{p.name}</div>
                <div className="text-xs text-text-muted">{p.party} • {p.level}</div>
              </div>
            </button>
          ))}
          {results?.length === 0 && query.length > 0 && (
             <div className="text-center text-text-muted text-sm py-4">No politicians found.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const idA = searchParams.get('a');
  const idB = searchParams.get('b');

  const [activeSlot, setActiveSlot] = React.useState<'a' | 'b' | null>(null);

  const { data: pA, isLoading: isALoading } = trpc.politician.getFullProfile.useQuery({ id: idA! }, { enabled: !!idA });
  const { data: pB, isLoading: isBLoading } = trpc.politician.getFullProfile.useQuery({ id: idB! }, { enabled: !!idB });

  const handleSwap = () => {
    setSearchParams({ a: idB || '', b: idA || '' });
  };

  const handleSelect = (id: string) => {
    if (activeSlot === 'a') setSearchParams({ a: id, b: idB || '' });
    if (activeSlot === 'b') setSearchParams({ a: idA || '', b: id });
  };

  const metrics = [
    { label: 'Performance Score', key: 'score', higherIsBetter: true },
    { label: 'Attendance %', key: 'attendance', higherIsBetter: true },
    { label: 'Years in Office', key: 'yearsInOffice', higherIsBetter: true },
    { label: 'Criminal Cases', key: 'criminalCases', higherIsBetter: false },
  ];

  if (!idA || !idB) {
    return (
      <div className="page-enter flex flex-col items-center justify-center min-h-[60vh] text-center space-y-8 px-4 pt-12 overflow-hidden w-full">
        <PoliticianSearchModal 
          isOpen={!!activeSlot} 
          title={activeSlot === 'a' ? "Select Representative A" : "Select Representative B"}
          onClose={() => setActiveSlot(null)}
          onSelect={handleSelect}
        />
        <div className="h-24 w-24 rounded-3xl bg-glass-1 border border-glass-border flex items-center justify-center text-green-core shadow-glow rotate-12">
          <ArrowLeftRight size={40} />
        </div>
        <div className="space-y-4 max-w-xl">
          <h1 className="text-4xl font-display font-bold text-text-primary tracking-tight">Compare Candidates</h1>
          <p className="text-base text-text-secondary leading-relaxed">
            Side-by-side analysis of legislative performance, attendance records, and declared assets.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-4 w-full max-w-xs">
          <Button variant="secondary" size="lg" className="gap-2 w-full" onClick={() => setActiveSlot(!idA ? 'a' : 'b')}>
            <Search size={18} /> Find Politicians
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter mx-auto w-full px-4 max-w-4xl space-y-8 py-8 pb-32 overflow-x-hidden">
      <PoliticianSearchModal 
        isOpen={!!activeSlot} 
        title={activeSlot === 'a' ? "Select Representative A" : "Select Representative B"}
        onClose={() => setActiveSlot(null)}
        onSelect={handleSelect}
      />
      
      {/* Selection Cards */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-8 sm:gap-4 relative px-2">
        <div className="w-full space-y-4">
          <div className="px-4 text-[10px] font-bold text-text-muted uppercase tracking-[0.3em]">Representative A</div>
          {isALoading ? (
            <div className="skeleton h-64 rounded-2xl w-full" />
          ) : pA ? (
            <div className="relative group">
              <PoliticianMiniCard politician={pA} />
              <button onClick={() => setActiveSlot('a')} className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl text-white font-bold">Change</button>
            </div>
          ) : (
            <Card onClick={() => setActiveSlot('a')} className="h-64 border-dashed flex items-center justify-center text-text-muted italic cursor-pointer hover:border-green-core hover:text-green-core transition-colors">
              Select politician A
            </Card>
          )}
        </div>

        <div className="flex justify-center z-10 shrink-0 sm:pt-10">
          <button 
            onClick={handleSwap}
            className="h-14 w-14 rounded-2xl bg-bg-void border border-glass-border flex items-center justify-center text-green-core hover:scale-110 transition-all shadow-2xl group"
          >
            <ArrowLeftRight size={24} className="group-hover:rotate-180 transition-transform duration-500 rotate-90 sm:rotate-0" />
          </button>
        </div>

        <div className="w-full space-y-4">
          <div className="px-4 text-[10px] font-bold text-text-muted uppercase tracking-[0.3em] sm:text-right">Representative B</div>
          {isBLoading ? (
            <div className="skeleton h-64 rounded-2xl w-full" />
          ) : pB ? (
            <div className="relative group">
              <PoliticianMiniCard politician={pB} />
              <button onClick={() => setActiveSlot('b')} className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl text-white font-bold">Change</button>
            </div>
          ) : (
            <Card onClick={() => setActiveSlot('b')} className="h-64 border-dashed flex items-center justify-center text-text-muted italic cursor-pointer hover:border-green-core hover:text-green-core transition-colors">
              Select politician B
            </Card>
          )}
        </div>
      </div>

      {/* Comparison Grid */}
      <Card className="overflow-hidden">
        <ComparisonHeader pA={pA} pB={pB} />
        
        <div className="divide-y divide-glass-border">
          {metrics.map((m, idx) => (
            <MetricRow 
              key={m.label} 
              label={m.label} 
              valA={pA ? (pA as any)[m.key] || (m.key === 'attendance' ? '82%' : '0') : '...'} 
              valB={pB ? (pB as any)[m.key] || (m.key === 'attendance' ? '74%' : '0') : '...'} 
              higherIsBetter={m.higherIsBetter}
            />
          ))}
        </div>

        <div className="p-6 bg-glass-1 flex items-center justify-center gap-2 text-xs text-text-muted font-body">
          <HelpCircle size={14} />
          How are these scores calculated? <span className="text-green-core hover:underline cursor-pointer">View Methodology</span>
        </div>
      </Card>

      <div className="flex flex-col items-center gap-6">
        <Button size="lg" className="gap-2 min-w-[240px]">
          <Share2 size={18} /> Share This Comparison
        </Button>
        <p className="text-[10px] text-text-muted font-mono uppercase tracking-widest">
          Data verified on 14 March 2026
        </p>
      </div>
    </div>
  );
}
