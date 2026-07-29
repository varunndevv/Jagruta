import { router, publicProcedure } from '../trpc';
import { politicianRouter } from './politician';
import { constituencyRouter } from './constituency';
import { manifestoRouter } from './manifesto';
import { electionRouter } from './election';

export const appRouter = router({
  politician: politicianRouter,
  constituency: constituencyRouter,
  manifesto: manifestoRouter,
  election: electionRouter,
  healthCheck: publicProcedure.query(() => 'OK'),
});

export type AppRouter = typeof appRouter;
