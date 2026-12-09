import * as React from 'react';
import { useParams, Link } from 'react-router-dom';
import { trpc } from '../lib/trpc';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { ScoreRing } from '../components/ui/ScoreRing';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { User, Share2, ArrowLeftRight, ChevronRight, TrendingUp, AlertTriangle } from 'lucide-react';
import { CriminalSection, AISummaryBlock } from '../components/politician/ProfileSections';
import { AttendanceBar, AssetGrowthChart } from '../components/politician/PerformanceMetrics';
import { QuestionsSection, BillsVotedSection } from '../components/politician/LegislativeMetrics';
import { useAppStore } from '../store/app.store';
import { cn, getPartyColor } from '../lib/utils';
import { motion } from 'framer-motion';

const SECTION_IDS = [
  { id: 'ai-summary', label: 'AI Summary' },
  { id: 'criminal', label: 'Criminal Records' },
  { id: 'assets', label: 'Asset Growth' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'legislative', label: 'Legislative' },
  { id: 'manifesto', label: 'Manifesto' }
];

export default function PoliticianPage() {
  const { id } = useParams<{ id: string }>();
  const { setComparePoliticians, comparePoliticians } = useAppStore();
  
  const { data: politician, isLoading } = trpc.politician.getFullProfile.useQuery({ id: id! });

  const handleScrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const mainContainer = document.querySelector('main');
      if (mainContainer) {
        const offset = 80;
        const mainRect = mainContainer.getBoundingClientRect().top;
        const elementRect = el.getBoundingClientRect().top;
        const elementPosition = elementRect - mainRect;
        const offsetPosition = elementPosition + mainContainer.scrollTop - offset;

        mainContainer.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="page-enter mx-auto max-w-6xl space-y-12 py-8">
        <div className="skeleton h-[300px] rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="skeleton h-[400px] rounded-3xl" />
          <div className="skeleton h-[400px] rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!politician) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 text-center">
      <div className="p-6 rounded-full bg-status-bad/10 text-status-bad">
        <AlertTriangle size={48} />
      </div>
      <h2 className="text-3xl font-display font-bold">Politician Not Found</h2>
      <p className="text-text-secondary max-w-md">The profile you are looking for does not exist or has been removed.</p>
      <Button asChild variant="secondary">
        <Link to="/">Return to Home</Link>
      </Button>
    </div>
  );

  const partyColor = getPartyColor(politician.party);

  return (
    <div className="page-enter mx-auto max-w-6xl space-y-12 py-8 pb-32">
      {/* Profile Header */}
      <section className="glass-elevated p-8 md:p-12 relative overflow-hidden group">
        <div 
          className="absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-10 blur-3xl"
          style={{ background: partyColor }}
        />
        
        <div className="flex flex-col md:flex-row gap-10 items-start md:items-center relative z-10">
          <div className="politician-photo-ring w-32 h-32 md:w-48 md:h-48" style={{ '--party-colour': partyColor } as any}>
            <div className="absolute inset-0 rounded-full" style={{ boxShadow: `0 0 40px ${partyColor}33` }} />
            {politician.photo_url ? (
              <img src={politician.photo_url} alt={politician.name} className="politician-photo" />
            ) : (
              <div className="politician-photo flex items-center justify-center bg-bg-depth text-text-muted">
                <User size={64} />
              </div>
            )}
          </div>

          <div className="flex-1 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="level" level={politician.level as any}>{politician.level}</Badge>
              <Badge variant="party" party={politician.party as any}>{politician.party}</Badge>
              {politician.criminalRecords?.length === 0 && (
                <Badge className="bg-status-good/10 text-status-good border-status-good/20">Clean Record</Badge>
              )}
            </div>
            
            <div className="space-y-2">
              <h1 className="text-5xl md:text-6xl font-display font-bold text-text-primary tracking-tight leading-none">
                {politician.name}
              </h1>
              <p className="text-2xl font-body text-text-secondary uppercase tracking-[0.2em]">
                {politician.constituency}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <Button size="lg" className="gap-2" onClick={() => {
                const newCompare: [string, string] = comparePoliticians[0] === politician.id
                  ? comparePoliticians
                  : [politician.id, comparePoliticians[0] || ''];
                setComparePoliticians(newCompare);
              }}>
                <ArrowLeftRight size={18} /> {comparePoliticians.includes(politician.id) ? 'Added' : 'Add to Compare'}
              </Button>
              <Button variant="secondary" size="lg" className="gap-2" onClick={async () => {
                const shareData = { title: politician.name, url: window.location.href };
                if (navigator.share) {
                  try { await navigator.share(shareData); } catch {}
                } else {
                  navigator.clipboard.writeText(window.location.href);
                }
              }}>
                <Share2 size={18} /> Share Profile
              </Button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 bg-glass-1 rounded-3xl p-8 border border-glass-border shadow-2xl">
            <ScoreRing score={politician.performance_score || 50} size="lg" />
            <div className="text-center">
              <div className="text-[10px] font-bold text-text-muted uppercase tracking-[0.3em]">Performance</div>
              <div className="text-xl font-mono font-bold text-text-primary">Civic Score</div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Sub-Nav */}
      <nav className="sticky top-[76px] z-40 bg-bg-void/80 backdrop-blur-xl border border-glass-border rounded-2xl px-6 py-2 overflow-x-auto no-scrollbar">
        <ul className="flex gap-8 whitespace-nowrap">
          {SECTION_IDS.map((sid) => (
            <li key={sid.id}>
              <button 
                onClick={() => handleScrollTo(sid.id)}
                className="py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted transition-all hover:text-green-core hover:tracking-[0.3em]"
              >
                {sid.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Content Grid */}
      <div className="space-y-12">
        <section id="ai-summary" className="section-enter">
          <AISummaryBlock politicianId={politician.id} />
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section id="criminal" className="section-enter">
            <CriminalSection records={politician.criminalRecords || []} />
          </section>
          <section id="attendance" className="section-enter">
            <AttendanceBar 
              value={politician.attendanceStats ? Math.round((politician.attendanceStats.days_present / politician.attendanceStats.days_total) * 100) : 0} 
              average={76} 
            />
          </section>
        </div>

        <section id="assets" className="section-enter">
          <AssetGrowthChart data={(politician.assetHistory || []).map((a: any) => ({
            year: a.election_year,
            value: parseInt(a.total_assets.split('~')[0].replace(/[^0-9]/g, '')) || 0,
            raw: a.total_assets
          }))} />
        </section>

        <section id="legislative" className="grid grid-cols-1 md:grid-cols-2 gap-8 section-enter">
           <QuestionsSection 
            count={politician.questionsAsked?.length || 0}
            topics={['Water Scarcity', 'Public Transport', 'Smart City Projects', 'Waste Management', 'Police Reforms']} 
           />
           <BillsVotedSection 
            bills={(politician.billsVoted || []).map((b: any) => ({
              title: b.bill_name,
              session: b.session_date ? new Date(b.session_date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'N/A',
              vote: b.vote_cast,
            }))}
           />
        </section>
      </div>
    </div>
  );
}
