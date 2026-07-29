import { publicProcedure, router } from '../trpc';
import { z } from 'zod';

export const manifestoRouter = router({
  getPromises: publicProcedure
    .input(z.object({
      parties: z.array(z.string()).optional(),
      categories: z.array(z.string()).optional(),
    }))
    .query(async ({ input, ctx }) => {
      let query = ctx.supabase.from('manifesto_promises').select('*');
      
      if (input.parties && input.parties.length > 0) {
        query = query.in('party', input.parties);
      }
      
      if (input.categories && input.categories.length > 0) {
        query = query.in('category', input.categories);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      
      return data.map((p: any) => ({
        ...p,
        text: p.promise_text
      })) || [];
    }),
});
