import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import axios from 'axios';
import * as dotenv from 'dotenv';
import { resolve } from 'path';
import { createClient } from '@supabase/supabase-js';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function test() {
  try {
    const input = "Rajajinagar";
    console.log("Testing generateObject...");
    const { object } = await generateObject({
      model: google('gemini-flash-latest'),
      schema: z.object({
        neighborhood: z.string().describe('The core neighborhood, area, or street name extracted from the unstructured text. Should be cleaned and formatted for geocoding. (e.g. "HSR Layout Sector 2", "Koramangala 3rd Block")'),
        isBengaluru: z.boolean().describe('Whether the address appears to be located within Bengaluru/Bangalore.'),
      }),
      prompt: `Extract the specific neighborhood or area from this raw address string. It must be in Bengaluru. Address: "${input}"`
    });
    console.log("AI Result:", object);

    const parsedAddress = object.neighborhood;

    if (object.isBengaluru) {
      console.log("Testing Geocoding...");
      const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(parsedAddress + ', Bengaluru, India')}&format=json&limit=1`;
      const { data: geoData } = await axios.get(geoUrl, { headers: { 'User-Agent': 'JagrutaApp/1.0 (contact@jagruta.org)' } });
      
      if (geoData && geoData.length > 0) {
          const lat = parseFloat(geoData[0].lat);
          const lon = parseFloat(geoData[0].lon);
          console.log(`Found coordinates for ${parsedAddress}: ${lat}, ${lon}`);
          const pt = point([lon, lat]);
          
          let ward = null;
          let assembly = null;

          const { data: allConst } = await supabase.from('constituencies').select('id, name, level, geojson_ref');
          
          if (allConst) {
            console.log(`Checking ${allConst.length} constituencies for intersection...`);
            for (const c of allConst) {
              if (c.geojson_ref) {
                try {
                  let geom = typeof c.geojson_ref === 'string' ? JSON.parse(c.geojson_ref) : c.geojson_ref;
                  if (booleanPointInPolygon(pt, geom)) {
                    console.log(`✅ Intersects with: ${c.level} - ${c.name} (${c.id})`);
                    if (c.level === 'ward') ward = c;
                    if (c.level === 'assembly') assembly = c;
                  }
                } catch (e) {}
              }
            }
          }

          if (ward) {
              console.log(`Found ward: ${ward.name}`);
              const { data: reps } = await supabase.from('politicians').select('*').eq('constituency_id', ward.id);
              console.log(`Found ${reps?.length || 0} candidates for ward.`);
              if (reps && reps.length === 0 && assembly) {
                  console.log("No candidates for ward. Falling back to assembly...");
                  const { data: repsAssembly } = await supabase.from('politicians').select('*').eq('constituency_id', assembly.id);
                  console.log(`Found ${repsAssembly?.length || 0} candidates for assembly.`);
              }
          } else if (assembly) {
              console.log(`No ward found, but found assembly: ${assembly.name}`);
              const { data: repsAssembly } = await supabase.from('politicians').select('*').eq('constituency_id', assembly.id);
              console.log(`Found ${repsAssembly?.length || 0} candidates for assembly.`);
          } else {
              console.log("No intersecting wards or assemblies found.");
          }
      } else {
          console.log("Geocoding failed to find results.");
      }
    }
  } catch (err: any) {
    console.error("Test Error:", err.message);
  }
}

test();
