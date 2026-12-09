import { publicProcedure, router } from '../trpc';
import { z } from 'zod';

export const politicianRouter = router({
  getByLayer: publicProcedure
    .input(z.object({ layer: z.enum(['ward', 'assembly', 'parliament', 'all']) }))
    .query(async ({ input, ctx }) => {
      let query = ctx.supabase
        .from('politicians')
        .select('*, constituencies(name, geojson_ref), affidavits(criminal_cases)')
        .eq('is_elected', true); // Map ONLY shows active winners
        
      if (input.layer !== 'all') {
        query = query.eq('level', input.layer);
      }
      
      const { data, error } = await query;
      if (error) throw new Error(error.message);

      // Unique fixed coordinates across Bengaluru neighborhoods for real leaders
      const LEADER_COORDS: Record<string, [number, number]> = {
        'tejasvi surya':           [12.9141, 77.5959], // Bangalore South MP
        'p. c. mohan':             [12.9784, 77.6046], // Bangalore Central MP
        'shobha karandlaje':       [13.0359, 77.5970], // Bangalore North MP
        'dr. c. n. manjunath':     [12.8250, 77.5000], // Bangalore Rural MP
        'dr. c. n. ashwath narayan': [13.0031, 77.5643], // Malleshwaram MLA
        'd. k. shivakumar':        [12.9776, 77.5926], // Vidhana Soudha / Kanakapura MLA
        'siddaramaiah':            [12.9796, 77.5906], // Vidhana Soudha / Varuna MLA
        'k. j. george':            [13.0102, 77.6256], // Sarvagnanagar MLA
        'ramalinga reddy':         [12.9166, 77.6101], // BTM Layout MLA
        'sowmya reddy':            [12.9299, 77.5824], // Jayanagar MLA
        'b. zameer ahmed khan':    [12.9566, 77.5619], // Chamarajpet MLA
        'n. a. haris':             [12.9592, 77.6006], // Shantinagar MLA
        's. suresh kumar':         [12.9982, 77.5530], // Rajajinagar MLA
        'dinesh gundu rao':        [12.9788, 77.5750], // Gandhinagar MLA
        'rizwan arshad':           [12.9857, 77.6057], // Shivajinagar MLA
        'krishna byre gowda':      [13.0645, 77.5946], // Byatarayanapura MLA
        'm. krishnappa':           [12.9705, 77.5367], // Vijayanagar MLA
        'priya krishna':           [12.9739, 77.5255], // Govindraj Nagar MLA
        's. r. vishwanath':        [13.1007, 77.5963]  // Yelahanka MLA
      };

      const KNOWN_COORDS: Record<string, [number, number]> = {
        'bangalore south': [12.9141, 77.5959],
        'bangalore central': [12.9784, 77.6046],
        'bangalore north': [13.0359, 77.5970],
        'bangalore rural': [12.8250, 77.5000],
        'malleshwaram': [13.0031, 77.5643],
        'sarvagnanagar': [13.0102, 77.6256],
        'btm layout': [12.9166, 77.6101],
        'jayanagar': [12.9299, 77.5824],
        'chamarajpet': [12.9566, 77.5619],
        'shanti nagar': [12.9592, 77.6006],
        'shanthinagar': [12.9592, 77.6006],
        'rajajinagar': [12.9982, 77.5530],
        'gandhi nagar': [12.9788, 77.5750],
        'gandhinagar': [12.9788, 77.5750],
        'shivajinagar': [12.9857, 77.6057],
        'byatarayanapura': [13.0645, 77.5946],
        'vijayanagar': [12.9705, 77.5367],
        'govindraj nagar': [12.9739, 77.5255],
        'yelahanka': [13.1007, 77.5963],
        'hebbal': [13.0358, 77.5970],
        'kanakapura': [12.5486, 77.4208],
        'varuna': [12.2415, 76.7025]
      };
      
      const usedCoords = new Set<string>();

      return (data || []).map((p: any) => {
        let lat = 12.9716;
        let lng = 77.5946;
        let geojson = null;
        let constituencyName = p.constituencies?.name || '';

        const nameKey = p.name ? p.name.toLowerCase().trim() : '';
        const constKey = constituencyName.toLowerCase().trim();

        if (LEADER_COORDS[nameKey]) {
          [lat, lng] = LEADER_COORDS[nameKey];
        } else if (KNOWN_COORDS[constKey]) {
          [lat, lng] = KNOWN_COORDS[constKey];
        }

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
          } catch(e) { console.error('GeoJSON parse error for politician boundary:', e); }
        }

        // Slight micro-offset if two politicians map to the exact same lat/lng pair
        const coordKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
        if (usedCoords.has(coordKey)) {
          lat += (Math.random() - 0.5) * 0.015;
          lng += (Math.random() - 0.5) * 0.015;
        }
        usedCoords.add(`${lat.toFixed(4)},${lng.toFixed(4)}`);

        let criminalCases = 0;
        if (p.affidavits && p.affidavits.length > 0) {
          criminalCases = p.affidavits[0].criminal_cases || 0;
        }

        // Cleanup response to prevent massive payload sizes
        delete p.constituencies;
        delete p.affidavits;

        // Polygon Logic: Only attach boundary if it's a ward (when layer is 'all')
        if (input.layer === 'all' && p.level !== 'ward') {
           geojson = null;
        }

        if (geojson) {
           geojson.properties = { ...geojson.properties, party: p.party };
        }

        return {
           ...p,
           photo: p.photo_url,
           score: p.performance_score || 50,
           criminalCases,
           constituencyName,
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
      constituencyIds: z.array(z.string()).optional(),
      priorities: z.record(z.number())
    }))
    .query(async ({ input, ctx }) => {
      // 1. Fetch politicians filtered by constituency when IDs are known (F6)
      let politicianQuery = ctx.supabase.from('politicians').select('*');
      if (input.constituencyIds && input.constituencyIds.length > 0) {
        politicianQuery = politicianQuery.in('constituency_id', input.constituencyIds);
      } else {
        politicianQuery = politicianQuery.limit(50);
      }
      const { data: politicians, error } = await politicianQuery;
      if (error) throw new Error(error.message);

      const politicianIds = (politicians || []).map((p: any) => p.id);

      // 2. Fetch attendance and affidavits only for matched politicians (F6)
      const [{ data: attendance }, { data: affidavits }] = await Promise.all([
        ctx.supabase.from('attendance_records').select('*').in('politician_id', politicianIds),
        ctx.supabase.from('affidavits').select('*').in('politician_id', politicianIds),
      ]);

      // 3. Compute score based on priorities
      const ranked = (politicians || []).map((p: any) => {
        const att = attendance?.find((a: any) => a.politician_id === p.id);
        const aff = affidavits?.find((a: any) => a.politician_id === p.id);

        let score = p.performance_score || 50;

        // Penalize for criminal cases if safety is high priority
        if (input.priorities['safety'] > 2 && aff?.criminal_cases > 0) {
          score -= 10 * aff.criminal_cases;
        }

        // Boost for good attendance (B11: guard against days_total === 0)
        if (att && att.days_total > 0 && att.days_present / att.days_total > 0.8) {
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
