import axios from 'axios';
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// Example: Scraping Karnataka 2023 Candidates from MyNeta
const BASE_URL = 'https://myneta.info/Karnataka2023/index.php?action=summary&subAction=candidates_analyzed&sort=candidate&page=';

export async function scrapeMyNeta(dryRun = false) {
  console.log(`Starting MyNeta scraper...`);
  
  // MyNeta Karnataka 2023 has about 130 pages
  // We'll scrape the first 130 pages sequentially to avoid overwhelming their server
  let totalCandidates = 0;
  for (let pageNum = 1; pageNum <= 130; pageNum++) {
    const pageUrl = `${BASE_URL}${pageNum}`;
    // console.log(`Scraping page ${pageNum}/130: ${pageUrl}`); // Commented to reduce noise
    
    try {
      const response = await axios.get(pageUrl);
      const $ = cheerio.load(response.data);
      
      const candidates: any[] = [];
      
      $('table tr').each((i, element) => {
        if (i === 0) return; // Skip header
        
        const cols = $(element).find('td');
        if (cols.length >= 6) {
          const name = $(cols[1]).text().trim();
          const constituency = $(cols[2]).text().trim();
          const party = $(cols[3]).text().trim();
          const criminalCases = parseInt($(cols[4]).text().trim() || '0');
          const assets = $(cols[6]).text().trim();
          
          const BLR_CONSTITUENCIES = [
            'yelahanka', 'k. r. puram', 'k.r. puram', 'k.r.puram', 'byatarayanapura', 'yeshvanthapura', 'yeshwanthpur',
            'rajarajeshwarinagar', 'dasarahalli', 'mahalakshmi layout', 'malleshwaram', 'malleswaram', 'hebbal',
            'pulakeshinagar', 'pulakeshinagar (sc)', 'sarvagnanagar', 'c. v. raman nagar', 'c.v. raman nagar',
            'shivajinagar', 'shanti nagar', 'shanthinagar', 'gandhi nagar', 'gandhinagar', 'rajaji nagar', 'rajajinagar',
            'govindraj nagar', 'govindarajanagar', 'vijay nagar', 'vijayanagar', 'chamrajpet', 'chamarajpet', 'chickpet',
            'basavanagudi', 'padmanabhanagar', 'b.t.m layout', 'b.t.m. layout', 'jayanagar', 'mahadevapura', 'mahadevapura (sc)',
            'bommanahalli', 'bangalore south', 'anekal', 'anekal (sc)'
          ];
          
          const isBangalore = constituency.toLowerCase().includes('bangalore') || 
                              constituency.toLowerCase().includes('bengaluru') ||
                              BLR_CONSTITUENCIES.includes(constituency.toLowerCase());
          
          if (isBangalore) {
            candidates.push({ name, constituency, party, criminalCases, assets });
          }
        }
      });
      
      if (candidates.length > 0) {
        totalCandidates += candidates.length;
        console.log(`Found ${candidates.length} Bangalore candidates on page ${pageNum}`);
        if (!dryRun) {
          for (const cand of candidates) {
            // Step A: Find or Create Constituency
            let actualConstituencyId = null;
            const { data: existingConst } = await supabase
              .from('constituencies')
              .select('id')
              .ilike('name', cand.constituency)
              .maybeSingle();

            if (existingConst) {
              actualConstituencyId = existingConst.id;
            } else {
              const { data: newConst, error: constErr } = await supabase
                .from('constituencies')
                .insert({ name: cand.constituency, level: 'assembly' })
                .select('id')
                .single();
              if (!constErr && newConst) {
                actualConstituencyId = newConst.id;
              }
            }

            // Step B: Find or Create Politician (Idempotency)
            let politicianId = null;
            const { data: existingPol } = await supabase
              .from('politicians')
              .select('id')
              .ilike('name', cand.name)
              .eq('constituency_id', actualConstituencyId)
              .maybeSingle();
              
            if (existingPol) {
               politicianId = existingPol.id;
               // Optional: Update party or level here
               await supabase.from('politicians').update({ party: cand.party }).eq('id', politicianId);
            } else {
              const { data: polData, error: polErr } = await supabase
                .from('politicians')
                .insert({
                   name: cand.name,
                   party: cand.party,
                   level: 'assembly',
                   constituency_id: actualConstituencyId
                })
                .select()
                .single();
                
              if (polErr) console.error('Politician Insert Error:', polErr);
              if (polData) politicianId = polData.id;
            }
              
            // Step C: Update or Insert Affidavits
            if (politicianId) {
               const { data: existingAff } = await supabase.from('affidavits').select('id').eq('politician_id', politicianId).eq('election_year', 2023).maybeSingle();
               if (existingAff) {
                 await supabase.from('affidavits').update({
                   criminal_cases: cand.criminalCases,
                   total_assets: cand.assets
                 }).eq('id', existingAff.id);
               } else {
                 const { error: affErr } = await supabase.from('affidavits').insert({
                   politician_id: politicianId,
                   election_year: 2023,
                   criminal_cases: cand.criminalCases,
                   total_assets: cand.assets
                 });
                 if (affErr) console.error('Affidavit Insert Error:', affErr);
               }
            }
          }
        } else {
            console.log(`[DRY RUN] Would insert candidates from page ${pageNum}`);
        }
      }
    } catch (error: any) {
      console.error(`Error scraping page ${pageNum}:`, error.message);
    }
  }
  
  console.log(`✅ Scrape and Sync complete. Extracted a total of ${totalCandidates} candidates.`);
}

scrapeMyNeta();
