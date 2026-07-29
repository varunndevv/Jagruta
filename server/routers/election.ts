import { publicProcedure, router } from '../trpc';
import { z } from 'zod';

export const electionRouter = router({
  getResults: publicProcedure
    .input(z.object({
      constituencyId: z.string().optional(),
      years: z.array(z.number()).optional(),
      type: z.string().optional(),
    }))
    .query(async ({ input, ctx }) => {
      let query = ctx.supabase.from('election_results').select('*');
      
      if (input.constituencyId) {
        query = query.eq('constituency_id', input.constituencyId);
      }
      
      if (input.years && input.years.length > 0) {
        query = query.in('election_year', input.years);
      }

      if (input.type) {
        query = query.eq('election_type', input.type);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      
      return data || [];
    }),
});
