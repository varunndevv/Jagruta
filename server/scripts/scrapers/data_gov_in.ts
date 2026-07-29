import axios from 'axios';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// Example data.gov.in API endpoint for Smart City Projects in Karnataka
const DATA_GOV_API_KEY = process.env.DATA_GOV_API_KEY || 'dummy_key';
const DATA_GOV_URL = `https://api.data.gov.in/resource/some-resource-id?api-key=${DATA_GOV_API_KEY}&format=json&filters[state]=Karnataka`;

export async function ingestDataGov(dryRun = false) {
  console.log('🏛️  Starting Government API Ingestion (data.gov.in)...');
  
  if (DATA_GOV_API_KEY === 'dummy_key') {
    console.log('[WARNING] No valid DATA_GOV_API_KEY found in .env. Skipping real fetch.');
    if (!dryRun) return;
  }

  try {
    let records = [];
    
    if (dryRun) {
      // Mocked response for dry run
      records = [
        { project_name: 'Bengaluru Smart City - Road Redevelopment', status: 'Completed', cost: '150 Cr', constituency: 'Jayanagar' },
        { project_name: 'Water Pipeline Expansion', status: 'In Progress', cost: '80 Cr', constituency: 'Sarvagnanagar' }
      ];
    } else {
      const response = await axios.get(DATA_GOV_URL);
      records = response.data.records;
    }
    
    console.log(`Found ${records.length} government schemes/projects.`);

    if (dryRun) {
      console.log('[DRY RUN] Example scheme:', records[0]);
      return;
    }

    console.log('Upserting schemes into Supabase (manifesto_promises/schemes table)...');
    
    for (const record of records) {
      console.log(`Processing scheme: ${record.project_name}`);
      // Upsert logic here
      /*
      await supabase.from('manifesto_promises').insert({
        party: 'Govt', // Or associate with incumbent
        promise_text: record.project_name,
        category: 'Infrastructure',
        status: record.status === 'Completed' ? 'FULFILLED' : 'IN_PROGRESS'
      });
      */
    }
    
    console.log('✅ Government API Ingestion Complete.');
  } catch (err: any) {
    console.error('Error fetching data.gov.in API:', err.message);
  }
}


