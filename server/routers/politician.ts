import { publicProcedure, router } from '../trpc';
import { z } from 'zod';

export const politicianRouter = router({
  getByLayer: publicProcedure
    .input(z.object({ layer: z.enum(['ward', 'assembly', 'parliament', 'all']) }))
    .query(async ({ input, ctx }) => {
      let query = ctx.supabase
        .from('politicians')
        .select('*, constituencies(geojson_ref)')
        .eq('is_elected', true); // Map ONLY shows active winners
        
      if (input.layer !== 'all') {
        query = query.eq('level', input.layer);
      }
      
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      
      return (data || []).map((p: any) => {
        let lat = 12.9716;
        let lng = 77.5946;
        let geojson = null;

        if (p.constituencies && p.constituencies.geojson_ref) {
          try {
            geojson = JSON.parse(p.constituencies.geojson_ref);
            if (geojson.coordinates && geojson.coordinates[0] && geojson.coordinates[0][0]) {
               let firstCoord = geojson.coordinates[0][0];
               if (Array.isArray(firstCoord[0])) {
                  firstCoord = firstCoord[0];
               }
               if (typeof firstCoord[0] === 'number') {
                  lng = firstCoord[0];
                  lat = firstCoord[1];
               }
            }
          } catch(e) {}
        }
        // Cleanup response to prevent massive payload sizes for irrelevant relations
        delete p.constituencies;

        // Polygon Logic: Only attach boundary if it's a ward (when layer is 'all')
        if (input.layer === 'all' && p.level !== 'ward') {
           geojson = null;
        }

        // SCATTER LOGIC: Apply a slight random jitter to prevent markers from perfectly overlapping.
        // This is especially critical for Assembly and Parliament politicians who lack specific ward GeoJSON boundaries
        // and fall back to the central Bengaluru coordinate.
        const jitterAmount = geojson ? 0.001 : 0.08; // Small jitter for wards, large jitter (8km radius) for city-wide fallbacks
        lat += (Math.random() - 0.5) * jitterAmount;
        lng += (Math.random() - 0.5) * jitterAmount;

        if (geojson) {
           geojson.properties = { ...geojson.properties, party: p.party };
        }

        return {
           ...p,
           photo: p.photo_url,
           lat,
           lng,
           boundary: geojson
        };
      });
    }),

  getFullProfile: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const { data: politician, error: polError } = await ctx.supabase
        .from('politicians')
        .select('*')
        .eq('id', input.id)
        .single();
      if (polError) throw new Error(polError.message);

      // Fetch related data in parallel
      const [affidavits, criminalCases, attendance, bills] = await Promise.all([
        ctx.supabase.from('affidavits').select('*').eq('politician_id', input.id),
        ctx.supabase.from('criminal_cases').select('*').eq('politician_id', input.id),
        ctx.supabase.from('attendance_records').select('*').eq('politician_id', input.id).maybeSingle(),
        ctx.supabase.from('bills_voted').select('*').eq('politician_id', input.id)
      ]);

      // Fetch party promises
      const { data: promises } = await ctx.supabase
        .from('manifesto_promises')
        .select('*')
        .eq('party', politician.party);

      return {
        ...politician,
        photo: politician.photo_url,
        criminalRecords: criminalCases.data || [],
        assetHistory: affidavits.data || [],
        attendanceStats: attendance.data || null,
        billsVoted: bills.data || [],
        promises: promises || [],
      };
    }),

  search: publicProcedure
    .input(z.object({ query: z.string() }))
    .query(async ({ input, ctx }) => {
      const { data, error } = await ctx.supabase
        .from('politicians')
        .select('*')
        .ilike('name', `%${input.query}%`)
        .limit(10);
      if (error) throw new Error(error.message);
      return data || [];
    }),

  getRankedCandidates: publicProcedure
    .input(z.object({ 
      pincode: z.string().optional(),
      priorities: z.record(z.number())
    }))
    .query(async ({ input, ctx }) => {
      // 1. Fetch politicians, ideally filtered by constituency linked to pincode
      // For now, we'll fetch all and rank them, simulating the AI/backend logic
      const { data: politicians, error } = await ctx.supabase
        .from('politicians')
        .select('*');
        
      if (error) throw new Error(error.message);
      
      // 2. Fetch attendance and affidavits to calculate score
      const { data: attendance } = await ctx.supabase.from('attendance_records').select('*');
      const { data: affidavits } = await ctx.supabase.from('affidavits').select('*');

      // 3. Compute simple mock backend score based on priorities
      // In a real scenario, this would cross-reference priorities with specific politician stats
      const ranked = (politicians || []).map((p: any) => {
        const att = attendance?.find(a => a.politician_id === p.id);
        const aff = affidavits?.find(a => a.politician_id === p.id);
        
        let score = p.performance_score || 50;
        
        // Add some dynamic scoring based on priorities
        const totalPriority = Object.values(input.priorities).reduce((a, b) => a + b, 0);
        
        // Penalize for criminal cases if safety is high priority
        if (input.priorities['safety'] > 2 && aff?.criminal_cases > 0) {
           score -= 10 * aff.criminal_cases;
        }
        
        // Boost for good attendance
        if (att && att.days_present / att.days_total > 0.8) {
           score += 5;
        }

        return {
          ...p,
          id: p.id,
          name: p.name,
          party: p.party,
          photo: p.photo_url,
          score: Math.min(100, Math.max(0, score)),
          matchScore: Math.min(100, Math.max(0, score)),
          attendance: att ? Math.round((att.days_present / att.days_total) * 100) : 0,
          criminalCases: aff?.criminal_cases || 0,
          assets: aff?.total_assets || 'N/A',
          reasoning: `Based on your priorities, ${p.name} scored ${score} points.`
        };
      });

      return ranked.sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);
    }),
});
