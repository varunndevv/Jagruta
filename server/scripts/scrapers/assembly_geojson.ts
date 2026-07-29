import axios from 'axios';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';
import { kml } from '@tmcw/togeojson';
import { DOMParser } from '@xmldom/xmldom';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const KML_URL = 'https://data.opencity.in/dataset/f80a1ff2-a1f2-442a-aff0-f332acd14ae6/resource/4de072f1-8b5d-4242-b3f4-aec56cc88865/download/1e5b1f22-37c6-4652-aef8-8f783e246135.kml';

export async function ingestAssemblyGeoData(dryRun = false) {
  console.log('🌍 Starting Assembly GeoSpatial Data Ingestion...');
  
  try {
    console.log(`Downloading KML from ${KML_URL}...`);
    const { data: kmlText } = await axios.get(KML_URL);
    
    console.log('Parsing KML to GeoJSON...');
    const dom = new DOMParser().parseFromString(kmlText, 'text/xml');
    const geojson = kml(dom);
    
    if (!geojson || !geojson.features) {
      throw new Error("Failed to parse KML into GeoJSON features.");
    }
    
    console.log(`Found ${geojson.features.length} assembly constituencies in KML.`);
    
    if (dryRun) {
      console.log('[DRY RUN] Example data properties:', geojson.features[0].properties);
      return;
    }

    console.log('Upserting spatial data to Supabase...');
    for (const feature of geojson.features) {
      // The property name depends on the KML structure. Usually it's AC_NAME, Name, or similar.
      const acName = feature.properties?.KGISConstituencyName || feature.properties?.AC_NAME || feature.properties?.name || 'Unknown AC';
      
      console.log(`Upserting boundaries for: ${acName}`);
      
      // Match against the database constituencies which were created by myneta.ts
      // Note: myneta.ts might have stored names slightly differently, we use ilike.
      const { data: existing, error: findErr } = await supabase
        .from('constituencies')
        .select('id')
        .ilike('name', acName.trim())
        .eq('level', 'assembly')
        .maybeSingle();
        
      if (existing) {
        const { error } = await supabase.from('constituencies').update({
          geojson_ref: JSON.stringify(feature.geometry)
        }).eq('id', existing.id);
        if (error) console.error(`❌ Update Error for ${acName}:`, error.message);
        else console.log(`✅ Updated ${acName}`);
      } else {
        // If myneta didn't scrape this constituency (e.g. outside Bangalore), we insert it anyway.
        const { error } = await supabase.from('constituencies').insert({
          name: acName.trim(),
          level: 'assembly',
          geojson_ref: JSON.stringify(feature.geometry)
        });
        if (error) console.error(`❌ Insert Error for ${acName}:`, error.message);
        else console.log(`✅ Inserted ${acName}`);
      }
    }
    
    console.log('🎉 Assembly GeoSpatial Data Ingestion Complete.');
  } catch (err) {
    console.error('Error fetching/parsing KML:', err);
  }
}

if (process.argv[1] && process.argv[1].endsWith('assembly_geojson.ts')) {
  ingestAssemblyGeoData(process.argv.includes('--dry-run')).then(() => process.exit(0));
}
