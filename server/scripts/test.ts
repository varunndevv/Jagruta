import axios from 'axios';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function test() {
  const pincode = '560001';
  console.log('Fetching coordinates for:', pincode);
  
  const geoUrl = `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=india&format=json`;
  const headers = { 'User-Agent': 'JagrutaApp/1.0 (contact@jagruta.org)' };
  
  const { data: geoData } = await axios.get(geoUrl, { headers });
  
  if (!geoData || geoData.length === 0) {
    console.log('No coordinates found');
    return;
  }
  
  const lat = parseFloat(geoData[0].lat);
  const lon = parseFloat(geoData[0].lon);
  console.log(`Found coordinates: ${lat}, ${lon}`);
  
  const pt = point([lon, lat]);
  
  const { data: constituencies } = await supabase.from('constituencies').select('id, name, level, geojson_ref');
  
  if (!constituencies) return;
  
  console.log(`Checking ${constituencies.length} constituencies...`);
  
  let matchCount = 0;
  for (const c of constituencies) {
    if (c.geojson_ref) {
      try {
        let geom = typeof c.geojson_ref === 'string' ? JSON.parse(c.geojson_ref) : c.geojson_ref;
        // turf requires a Feature or Geometry. geom is Geometry.
        if (booleanPointInPolygon(pt, geom)) {
          console.log(`✅ Point is in: ${c.level} - ${c.name}`);
          matchCount++;
        }
      } catch (e) {
        // console.error(e);
      }
    }
  }
  console.log(`Found ${matchCount} matches.`);
}

test();
