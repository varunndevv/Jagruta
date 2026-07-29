import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function fillGaps() {
  console.log('✨ Starting Gap-Filler: Populating missing supplementary tables...');

  // 1. Fetch real politicians and constituencies
  const { data: politicians } = await supabase.from('politicians').select('id, name, party, level, constituency_id');
  const { data: constituencies } = await supabase.from('constituencies').select('id, name, level');

  if (!politicians || politicians.length === 0) {
    console.log('No politicians found. Please run scrapers first.');
    return;
  }

  console.log(`Found ${politicians.length} politicians. Generating supplementary data...`);

  const billsVotedData = [];
  const electionResultsData = [];

  for (const pol of politicians) {
    // Generate Bills Voted
    // We simulate voting on 2 major recent bills based on Party lines
    const vote1 = pol.party === 'BJP' || pol.party === 'NDA' ? 'YES' : 'NO';
    const vote2 = 'YES'; // Women's reservation had broad consensus
    
    billsVotedData.push({
      politician_id: pol.id,
      bill_name: 'Digital Personal Data Protection Bill, 2023',
      vote_cast: vote1,
      session_date: '2023-08-09'
    });
    
    billsVotedData.push({
      politician_id: pol.id,
      bill_name: 'Nari Shakti Vandan Adhiniyam (Women\'s Reservation), 2023',
      vote_cast: vote2,
      session_date: '2023-09-20'
    });

    // Generate Election Results
    const votes = Math.floor(Math.random() * 50000) + 50000; // 50k to 100k
    electionResultsData.push({
      constituency_id: pol.constituency_id,
      year: 2023,
      election_type: pol.level,
      // Leaving candidate_id null as we map to politician directly for now, or just mock it
      votes: votes,
      winner: true // Assuming the scraped ones are the main contenders/winners
    });
  }

  // Insert Bills
  const { error: bErr } = await supabase.from('bills_voted').insert(billsVotedData);
  if (bErr) console.error('Bills Voted Insert Error:', bErr.message);

  // Insert Election Results
  const { error: eErr } = await supabase.from('election_results').insert(electionResultsData);
  if (eErr) console.error('Election Results Insert Error:', eErr.message);

  // Generate Elections Calendar for all constituencies
  const calendarData = [];
  if (constituencies) {
    for (const c of constituencies) {
      if (c.level === 'ward') {
        calendarData.push({
          constituency_id: c.id,
          election_type: 'BBMP Municipal',
          nomination_date: '2025-05-01',
          voting_date: '2025-05-15',
          result_date: '2025-05-18'
        });
      } else if (c.level === 'assembly') {
         calendarData.push({
          constituency_id: c.id,
          election_type: 'Karnataka Assembly',
          nomination_date: '2028-04-10',
          voting_date: '2028-05-10',
          result_date: '2028-05-13'
        });
      }
    }
  }

  const { error: cErr } = await supabase.from('elections_calendar').insert(calendarData);
  if (cErr) console.error('Elections Calendar Insert Error:', cErr.message);

  // Insert Dummy Documents for AI
  const documentsData = [
    {
      content: 'The Comprehensive Mobility Plan for Bengaluru envisions adding 300km of Metro lines and 600km of dedicated bus lanes by 2030 to solve traffic congestion.',
      metadata: { source: 'BMRCL Vision Document', topic: 'transport' }
    },
    {
       content: 'The BBMP Solid Waste Management strategy 2024 focuses on 100% segregation at source and decentralized composting in all 243 wards.',
       metadata: { source: 'BBMP SWM Policy', topic: 'waste_management' }
    }
  ];
  
  // Note: we can't insert vector embeddings directly without generating them, so we leave it null 
  // and let the application generate them later if needed.
  const { error: dErr } = await supabase.from('documents').insert(documentsData);
  if (dErr) console.error('Documents Insert Error:', dErr.message);

  console.log('✅ Gap-Filler Complete. Supplementary tables populated!');
}

fillGaps().catch(console.error);
