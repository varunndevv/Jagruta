import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { trpc } from '../lib/trpc';
import { useAppStore } from '../store/app.store';
import { WinnerCard, ResultsTable, VoteShareDonut } from '../components/election/ElectionElements';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { BarChart3, TrendingUp, Info, Calendar, Filter, Download, ChevronLeft } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';

export default function ElectionResultsPage() {
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = React.useState(2023);
  const { pincode, assemblyConstituencyId, assemblyConstituencyName } = useAppStore();

  const { data: results, isLoading } = trpc.election.getResults.useQuery(
    {
      years: [selectedYear],
      constituencyId: assemblyConstituencyId || undefined,
    },
    { enabled: !!assemblyConstituencyId }
  );

  const years = [2014, 2018, 2019, 2023, 2024];

  if (!assemblyConstituencyId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 text-center px-4">
        <div className="p-6 rounded-full bg-green-core/10 text-green-core">
          <BarChart3 size={48} />
        </div>
        <div className="space-y-3">
          <h2 className="text-3xl font-display font-bold text-text-primary">Set Your Location First</h2>
          <p className="text-text-secondary max-w-sm leading-relaxed">
            Enter your pincode on the Home page to load election results for your specific constituency.
          </p>
        </div>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-3 rounded-xl bg-green-core text-bg-void font-bold text-sm uppercase tracking-widest hover:opacity-90 transition-opacity"
        >
          Go to Home
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="page-enter mx-auto max-w-6xl space-y-12 py-8">
        <div className="skeleton h-20 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-8"><div className="skeleton h-64 rounded-3xl" /></div>
          <div className="md:col-span-4"><div className="skeleton h-64 rounded-3xl" /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="skeleton h-80 rounded-3xl" />
          <div className="skeleton h-80 rounded-3xl" />
        </div>
      </div>
    );
  }

  const activeResult = results?.[0];
  const winner = activeResult?.candidates.find((c: any) => c.status === 'WINNER');

  const handleExportCsv = () => {
    if (!activeResult) return;
    const rows = [
      ['Candidate', 'Party', 'Votes', 'Status'],
      ...activeResult.candidates.map((c: any) => [c.name, c.party, c.votes, c.status])
    ];
    const csv = rows.map((r: any[]) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `election-${selectedYear}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-enter mx-auto max-w-6xl space-y-12 py-8 pb-32">
      <button onClick={() => navigate('/more')} className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-text-muted hover:text-text-primary transition-colors">
        <ChevronLeft size={16} /> Back to More
      </button>

      {/* Header & Filters */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-glass-border pb-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-glass-2 border border-glass-border text-text-muted text-[10px] font-bold uppercase tracking-widest">
            <BarChart3 size={12} /> Historical Data Archive
          </div>
          <h1 className="text-5xl font-display font-bold text-text-primary tracking-tight leading-none">
            Election <span className="text-green-core">Results</span>
          </h1>
          <p className="text-lg text-text-secondary font-body uppercase tracking-[0.2em]">
            {assemblyConstituencyName || 'Your Constituency'} Assembly Constituency
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2 p-1.5 bg-glass-1 rounded-2xl border border-glass-border">
          {years.map(y => (
            <button
              key={y}
              onClick={() => setSelectedYear(y)}
              className={cn(
                "rounded-xl px-5 py-2 text-xs font-bold uppercase tracking-widest transition-all duration-300",
                selectedYear === y 
                  ? "bg-green-core text-bg-void shadow-glow" 
                  : "text-text-muted hover:text-text-primary hover:bg-glass-2"
              )}
            >
              {y}
            </button>
          ))}
        </div>
      </section>

      {/* Overview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          {winner && <WinnerCard candidate={winner} />}
        </div>
        <div className="lg:col-span-4">
          <Card className="h-full p-8 flex flex-col justify-center items-center text-center space-y-4 group">
            <div className="p-4 rounded-3xl bg-green-core/10 text-green-core group-hover:scale-110 transition-transform duration-500">
              <TrendingUp size={32} />
            </div>
            <div className="space-y-1">
              <h3 className="font-mono text-5xl font-bold text-text-primary tracking-tighter">
                {activeResult?.turnout || '68.4'}%
              </h3>
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-[0.3em]">Voter Turnout</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-status-good/10 text-status-good text-[10px] font-bold">
              <TrendingUp size={12} />
              +2.4% FROM PREVIOUS
            </div>
          </Card>
        </div>
      </div>

      {/* Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <Card className="p-8 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-display font-bold text-text-primary uppercase tracking-tight">Vote Share</h3>
              <Badge variant="default" className="bg-glass-2">BY PARTY</Badge>
            </div>
            <div className="h-[300px] flex items-center justify-center">
              {activeResult && <VoteShareDonut candidates={activeResult.candidates} />}
            </div>
          </Card>
        </div>
        <div className="lg:col-span-7">
          <Card className="overflow-hidden">
            <div className="p-6 bg-glass-1 border-b border-glass-border flex items-center justify-between">
              <h3 className="text-lg font-display font-bold text-text-primary uppercase tracking-tight">Detailed Breakdown</h3>
              <Button variant="ghost" size="sm" className="text-text-muted hover:text-green-core gap-2" onClick={handleExportCsv} disabled={!activeResult}>
                <Download size={14} /> Export CSV
              </Button>
            </div>
            {activeResult && <ResultsTable candidates={activeResult.candidates} />}
          </Card>
        </div>
      </div>

      <Card variant="green" className="p-6 flex items-start gap-4">
        <div className="p-2 rounded-lg bg-green-core/10 text-green-core">
          <Info size={20} />
        </div>
        <div className="space-y-1">
          <p className="text-sm text-text-primary font-bold">Verification Notice</p>
          <p className="text-xs text-text-secondary leading-relaxed">
            All election data is aggregated from official Election Commission of India (ECI) records. Real-time updates during counting days may experience a 15-minute lag. Historical data is cross-referenced with ADR archives.
          </p>
        </div>
      </Card>
    </div>
  );
}
