import axios from 'axios';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';
import * as crypto from 'crypto';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// We use the open DataMeet repo for Bangalore Wards
const BBMP_WARDS_GEOJSON_URL = 'https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Bangalore/BBMP.geojson';

export async function ingestGeoData(dryRun = false) {
  console.log('🌍 Starting GeoSpatial Data Ingestion (Datameet)...');
  
  try {
    const { data: geojson } = await axios.get(BBMP_WARDS_GEOJSON_URL);
    const features = geojson.features;
    
    console.log(`Found ${features.length} wards in GeoJSON.`);
    
    if (dryRun) {
      console.log('[DRY RUN] Example ward data:', features[0].properties);
      return;
    }

    // In a real scenario, you'd iterate and upsert based on KGI_ID or Ward_Name
    console.log('Upserting spatial data to Supabase (Mocked)...');
    for (const feature of features) {
      const wardName = feature.properties?.KGISWardName || feature.properties?.WARD_NAME || 'Unknown Ward';
      console.log(`Upserting boundaries for: ${wardName}`);
      
      // Upsert logic here
      // 1. Check if constituency exists
      const { data: existing } = await supabase
        .from('constituencies')
        .select('id')
        .ilike('name', wardName)
        .eq('level', 'ward')
        .maybeSingle();
        
      if (existing) {
        // Update existing
        const { error } = await supabase.from('constituencies').update({
          geojson_ref: JSON.stringify(feature.geometry)
        }).eq('id', existing.id);
        if (error) console.error('GeoJSON Update Error:', error.message);
      } else {
        // Insert new
        const { error } = await supabase.from('constituencies').insert({
          name: wardName,
          level: 'ward',
          geojson_ref: JSON.stringify(feature.geometry)
        });
        if (error) console.error('GeoJSON Insert Error:', error.message);
      }
    }
    
    console.log('✅ GeoSpatial Data Ingestion Complete.');
  } catch (err) {
    console.error('Error fetching GeoJSON:', err);
  }
}


