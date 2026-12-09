import { publicProcedure, router } from '../trpc';
import { z } from 'zod';

const PROMISE_STATUSES = ['fulfilled', 'in-progress', 'broken', 'not-started'] as const;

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

  updatePromiseStatus: publicProcedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.enum(PROMISE_STATUSES),
      evidence_url: z.string().url().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // B3: Auth guard — only authenticated users may update promise status
      const authHeader = ctx.req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
      if (!token) throw new Error('Unauthorized');
      const { data: { user }, error: authError } = await ctx.supabase.auth.getUser(token);
      if (authError || !user) throw new Error('Unauthorized');

      const { data, error } = await ctx.supabase
        .from('manifesto_promises')
        .update({ 
          status: input.status,
          ...(input.evidence_url ? { evidence_url: input.evidence_url } : {})
        })
        .eq('id', input.id)
        .select()
        .single();
      
      if (error) throw new Error(error.message);
      return data;
    }),
});

