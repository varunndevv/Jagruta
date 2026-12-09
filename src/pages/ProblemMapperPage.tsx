import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useChat } from 'ai/react';
import { Message } from 'ai';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PoliticianMiniCard } from '../components/politician/MiniCard';
import { trpc } from '../lib/trpc';
import { MessageSquare, Sparkles, Send, RefreshCw, AlertCircle, Info, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';

import { useAppStore } from '../store/app.store';

const EXAMPLE_PROBLEMS = [
  "No streetlights since 6 months",
  "Garbage not collected",
  "Pothole near school entrance"
];

export default function ProblemMapperPage() {
  const navigate = useNavigate();
  const { pincode } = useAppStore();
  const [responsiblePoliticianId, setResponsiblePoliticianId] = React.useState<string | null>(null);
  const [jurisdiction, setJurisdiction] = React.useState<string | null>(null);

  const { messages, input, handleInputChange, handleSubmit, isLoading, setInput, setMessages } = useChat({
    api: '/api/ai/problem-mapper',
    body: { pincode },
    onFinish: (message: Message) => {
      const jsonMatch = message.content.match(/```json\n([\s\S]*?)\n```/);
      if (jsonMatch) {
        try {
          const data = JSON.parse(jsonMatch[1]);
          setResponsiblePoliticianId(data.politicianId);
          setJurisdiction(data.level);
        } catch (e) {
          console.error("Failed to parse AI response JSON", e);
        }
      }
    }
  });

  const { data: politician } = trpc.politician.getFullProfile.useQuery(
    { id: responsiblePoliticianId! },
    { enabled: !!responsiblePoliticianId }
  );

  return (
    <div className="page-enter mx-auto max-w-7xl py-8 pb-32">
      <button onClick={() => navigate('/more')} className="mb-6 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-text-muted hover:text-text-primary transition-colors">
        <ChevronLeft size={16} /> Back to More
      </button>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Input Panel */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-core/10 border border-green-core/20 text-green-core text-[10px] font-bold uppercase tracking-widest">
              <Sparkles size={12} /> AI Jurisdiction Engine
            </div>
            <h1 className="text-5xl font-display font-bold tracking-tight text-text-primary leading-none">
              Problem <span className="text-green-core">Mapper</span>
            </h1>
            <p className="text-lg text-text-secondary leading-relaxed">
              Describe any local civic issue. Our AI identifies the level of government responsible and the specific representative you need to hold accountable.
            </p>
          </div>

          <Card className="overflow-hidden border-glass-border focus-within:border-green-core/50 focus-within:ring-4 focus-within:ring-green-core/5 transition-all">
            <textarea
              value={input}
              onChange={handleInputChange}
              placeholder={pincode ? "e.g. 'Streetlights on Indiranagar 100ft road are not working for 2 weeks...'" : "Please set your Pincode on the Home Page first"}
              disabled={!pincode}
              maxLength={300}
              className="w-full min-h-[200px] p-6 bg-glass-1 border-none focus:ring-0 text-text-primary text-lg font-body resize-none placeholder:text-text-muted"
            />
            <div className="flex items-center justify-between p-4 bg-glass-2 border-t border-glass-border">
              <div className="flex items-center gap-2 text-[10px] text-text-muted font-mono uppercase tracking-widest">
                <Info size={12} /> max 300 chars
              </div>
              <Button onClick={(e: any) => handleSubmit(e)} disabled={isLoading || !input || !pincode} size="lg" className="gap-2 shadow-glow">
                {isLoading ? 'Analysing...' : 'Find Representative'} <Send size={18} />
              </Button>
            </div>
          </Card>

          <div className="space-y-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted px-2">Example Scenarios</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROBLEMS.map((example) => (
                <button
                  key={example}
                  onClick={() => setInput(example)}
                  className="rounded-xl bg-glass-1 border border-glass-border px-4 py-2.5 text-xs font-bold text-text-secondary hover:text-green-core hover:border-green-core/40 hover:bg-glass-2 transition-all"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Response Panel */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {messages.length > 0 ? (
              <motion.div
                key="chat"
                initial={{ opacity: 0, x: 40, filter: 'blur(8px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0)' }}
                className="space-y-8"
              >
                <Card variant="green" className="p-8 relative group">
                  <div className="absolute top-0 right-0 p-6 opacity-10">
                    <MessageSquare size={80} />
                  </div>
                  
                  <div className="relative space-y-6">
                    <div className="flex items-center gap-2 text-green-core">
                      <Sparkles size={18} className="animate-pulse" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Responsibility Analysis</span>
                    </div>
                    <div className="text-text-primary font-body text-xl leading-relaxed">
                      {messages[messages.length - 1].content.split('```json')[0]}
                      {isLoading && <span className="inline-block w-1.5 h-6 ml-2 bg-green-core animate-pulse align-middle" />}
                    </div>
                  </div>
                </Card>

                {politician && (
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center gap-4 px-4">
                      <div className="h-px flex-1 bg-glass-border" />
                      <div className="flex items-center gap-2 text-[10px] font-bold text-text-muted uppercase tracking-[0.3em]">
                        Identified Authority
                      </div>
                      <div className="h-px flex-1 bg-glass-border" />
                    </div>

                    <PoliticianMiniCard politician={politician} />
                    
                    <div className="flex justify-center">
                      <Button variant="ghost" className="gap-2 text-text-muted hover:text-green-core" onClick={() => { setInput(''); setMessages([]); setResponsiblePoliticianId(null); }}>
                        <RefreshCw size={16} /> Describe Another Issue
                      </Button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-[500px] rounded-3xl border-2 border-dashed border-glass-border bg-glass-1 flex flex-col items-center justify-center text-center p-12 space-y-6"
              >
                <div className="h-20 w-20 rounded-full bg-glass-2 border border-glass-border flex items-center justify-center text-text-muted/30">
                  <MessageSquare size={40} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-display font-bold text-text-muted">Analysis Console Idle</h3>
                  <p className="text-sm text-text-muted/60 max-w-sm">
                    Enter a civic problem description in the left panel to trigger our jurisdiction analysis engine.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
