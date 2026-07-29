import { publicProcedure, router } from '../trpc';
import { z } from 'zod';


// @ts-ignore
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
// @ts-ignore
import { point } from '@turf/helpers';
import axios from 'axios';

export const constituencyRouter = router({
  searchByPincode: publicProcedure
    .input(z.object({ 
      pincode: z.string(),
      lat: z.number().optional(),
      lng: z.number().optional()
    }))
    .query(async ({ input, ctx }) => {
      let repIds: any[] = [];
      let ward: any = null;
      let assembly: any = null;
      let parliament: any = null;
      let parsedAddress = '';
      
      try {
        let finalLat = input.lat;
        let finalLon = input.lng;

        parsedAddress = `Pincode: ${input.pincode}`;

        if (!finalLat || !finalLon) {
            // Geocode the pincode
            const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(input.pincode + ', Bengaluru, India')}&format=json&limit=1`;
            const { data: geoData } = await axios.get(geoUrl, { headers: { 'User-Agent': 'JagrutaApp/1.0 (contact@jagruta.org)' } });
            
            if (geoData && geoData.length > 0) {
              finalLat = parseFloat(geoData[0].lat);
              finalLon = parseFloat(geoData[0].lon);
            }
        }

        if (finalLat && finalLon) {
          const pt = point([finalLon, finalLat]);
          
          // 3. Point in Polygon mapping
            const { data: allConst } = await ctx.supabase.from('constituencies').select('id, name, level, geojson_ref');
            
            if (allConst) {
              for (const c of allConst) {
                if (c.geojson_ref) {
                  try {
                    let geom = typeof c.geojson_ref === 'string' ? JSON.parse(c.geojson_ref) : c.geojson_ref;
                    if (booleanPointInPolygon(pt, geom)) {
                      if (c.level === 'ward') ward = c;
                      if (c.level === 'assembly') assembly = c;
                      if (c.level === 'parliament') parliament = c;
                      repIds.push(c.id);
                    }
                  } catch (e) {}
                }
              }
            }
          }
      } catch (error) {
        console.error("Geocoding pipeline failed", error);
        throw new Error("Failed to locate pincode.");
      }

      // 4. Fetch CURRENT winning representatives for the encompassing areas (Assembly/Parliament)
      // Since BBMP hasn't happened, we won't find ward reps, but we'll find Assembly/MP reps.
      let currentReps: any[] = [];
      if (repIds.length > 0) {
         const { data: reps } = await ctx.supabase
          .from('politicians')
          .select('*, affidavits(criminal_cases, total_assets)')
          .in('constituency_id', repIds)
          .eq('is_elected', true); // Only get the winners!
          
        currentReps = (reps || []).map((r: any) => {
          // Flatten affidavit data
          const aff = r.affidavits && r.affidavits.length > 0 ? r.affidavits[0] : null;
          // Delete to avoid huge payloads
          delete r.affidavits;
          
          return {
            ...r,
            criminalCases: aff?.criminal_cases || 0,
            assets: aff?.total_assets || 'N/A',
            photo: r.photo_url
          };
        });
      }

      return {
        originalQuery: input.pincode,
        parsedAddress,
        ward,
        assembly,
        parliament,
        candidates: currentReps
      };
    }),
    
  getReportCard: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      // 1. Fetch constituency details
      const { data: constituency, error: constError } = await ctx.supabase
        .from('constituencies')
        .select('*')
        .eq('id', input.id)
        .single();
        
      if (constError && constError.code !== 'PGRST116') {
        throw new Error(constError.message);
      }

      // 2. Fetch representatives for this constituency
      const { data: representatives, error: repsError } = await ctx.supabase
        .from('politicians')
        .select('id')
        .eq('constituency_id', input.id);
        
      if (repsError) throw new Error(repsError.message);
      
      const repIds = representatives?.map(r => r.id) || [];
      
      // 3. Fetch attendance records for representatives
      let totalAttendance = 80; // default
      if (repIds.length > 0) {
        const { data: attendance } = await ctx.supabase
          .from('attendance_records')
          .select('days_present, days_total')
          .in('politician_id', repIds);
          
        if (attendance && attendance.length > 0) {
          const totalPresent = attendance.reduce((sum, a) => sum + a.days_present, 0);
          const totalDays = attendance.reduce((sum, a) => sum + a.days_total, 0);
          if (totalDays > 0) {
             totalAttendance = Math.round((totalPresent / totalDays) * 100);
          }
        }
      }

      // 4. Fetch manifesto promises for related parties
      // In a real app we'd map this more closely. For now, fetch some general promises.
      const { data: promises } = await ctx.supabase
        .from('manifesto_promises')
        .select('*')
        .limit(20);
        
      let promisedCount = 10;
      let completedCount = 6;
      if (promises && promises.length > 0) {
        promisedCount = promises.length;
        completedCount = promises.filter(p => p.status === 'FULFILLED').length;
      }
      
      // Calculate overall score (simple weighting)
      const infraScore = (completedCount / Math.max(1, promisedCount)) * 100;
      const overallScore = Math.round((infraScore * 0.4) + (totalAttendance * 0.15) + (70 * 0.45)); // Adding dummy values for the rest of weights
      
      let grade = 'C';
      if (overallScore >= 90) grade = 'A';
      else if (overallScore >= 80) grade = 'B';
      else if (overallScore >= 60) grade = 'C';
      else if (overallScore >= 40) grade = 'D';
      else grade = 'F';

      return {
        constituencyId: input.id,
        grade,
        overallScore,
        sections: {
          infrastructure: { 
            promised: promisedCount, 
            completed: completedCount, 
            topProjects: [] 
          },
          schemes: { implemented: Math.round(overallScore / 10), total: 10, chips: [] },
          turnout: { history: [], trend: 'improving' },
          attendance: totalAttendance,
          news: []
        }
      };
    })
});
