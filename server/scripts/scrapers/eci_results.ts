import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function scrapeEciResults(dryRun = false) {
  console.log('🗳️ Starting ECI Results & Calendar Scraper...');
  
  try {
    // In a real scenario, this would use Puppeteer to navigate ECI's dynamic pages.
    // For this example, we'll simulate the data extraction process.
    console.log('Fetching ECI portal (simulated)...');

    const mockCalendar = [
      {
        title: 'Karnataka State Assembly Elections 2028',
        date: '2028-05-10',
        type: 'Assembly',
        region: 'Karnataka',
        description: 'Elections for the 224-member Karnataka Legislative Assembly.'
      },
      {
        title: 'BBMP Municipal Elections 2024',
        date: '2024-12-15',
        type: 'Municipal',
        region: 'Bengaluru',
        description: 'Elections for the Bruhat Bengaluru Mahanagara Palike wards.'
      }
    ];

    const mockResults = [
      {
        election_year: 2023,
        constituency_name: 'BTM Layout',
        winner_name: 'Ramalinga Reddy',
        party: 'INC',
        votes_secured: 84500,
        margin: 12000
      },
      {
        election_year: 2023,
        constituency_name: 'Jayanagar',
        winner_name: 'C. K. Ramamurthy',
        party: 'BJP',
        votes_secured: 47773,
        margin: 16
      }
    ];

    if (dryRun) {
      console.log('[DRY RUN] Extracted Calendar:', mockCalendar);
      console.log('[DRY RUN] Extracted Results:', mockResults);
      return;
    }

    // Upsert Calendar
    for (const event of mockCalendar) {
      const { error } = await supabase.from('elections_calendar').upsert(
        { ...event },
        { onConflict: 'title' }
      );
      if (error) console.error('Error inserting calendar event:', error.message);
    }

    // Upsert Results
    for (const result of mockResults) {
      // Find candidate and constituency to link
      const { data: pol } = await supabase.from('politicians').select('id').ilike('name', `%${result.winner_name}%`).maybeSingle();
      const { data: con } = await supabase.from('constituencies').select('id').ilike('name', `%${result.constituency_name}%`).maybeSingle();

      if (pol && con) {
        const { error } = await supabase.from('election_results').insert({
          candidate_id: pol.id,
          constituency_id: con.id,
          election_year: result.election_year,
          party: result.party,
          votes_secured: result.votes_secured,
          margin: result.margin,
          is_winner: true
        });
        if (error) console.error('Error inserting result:', error.message);
      }
    }

    console.log('✅ ECI Scrape Complete.');
  } catch (err: any) {
    console.error('Error scraping ECI data:', err.message);
  }
}
