import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve, dirname } from 'path';

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Valid UUIDs for seed data
const CONSTITUENCY_1_ID = '11111111-1111-4111-8111-111111111111';
const CONSTITUENCY_2_ID = '22222222-2222-4222-8222-222222222222';
const CONSTITUENCY_3_ID = '33333333-3333-4333-8333-333333333333';

const POLITICIAN_1_ID = '44444444-4444-4444-8444-444444444444';
const POLITICIAN_2_ID = '55555555-5555-4555-8555-555555555555';
const POLITICIAN_3_ID = '66666666-6666-4666-8666-666666666666';

const constituencies = [
  { id: CONSTITUENCY_1_ID, name: 'Sarvagnanagar', level: 'assembly', pincode_ranges: ['560033'] },
  { id: CONSTITUENCY_2_ID, name: 'Jayanagar', level: 'assembly', pincode_ranges: ['560011'] },
  { id: CONSTITUENCY_3_ID, name: 'Bangalore South', level: 'parliament', pincode_ranges: ['560001', '560011'] },
];

const politicians = [
  {
    id: POLITICIAN_1_ID,
    name: 'Tejasvi Surya',
    level: 'parliament',
    constituency_id: CONSTITUENCY_3_ID,
    party: 'BJP',
    performance_score: 82,
  },
  {
    id: POLITICIAN_2_ID,
    name: 'K. J. George',
    level: 'assembly',
    constituency_id: CONSTITUENCY_1_ID,
    party: 'INC',
    performance_score: 74,
  },
  {
    id: POLITICIAN_3_ID,
    name: 'Sowmya Reddy',
    level: 'assembly',
    constituency_id: CONSTITUENCY_2_ID,
    party: 'INC',
    performance_score: 78,
  },
];

const affidavits = [
  { politician_id: POLITICIAN_1_ID, election_year: 2019, criminal_cases: 0, total_assets: '13.4 Cr' },
  { politician_id: POLITICIAN_2_ID, election_year: 2023, criminal_cases: 2, total_assets: '89.4 Cr' },
  { politician_id: POLITICIAN_3_ID, election_year: 2023, criminal_cases: 1, total_assets: '2.1 Cr' },
];

const attendance = [
  { politician_id: POLITICIAN_1_ID, session: 'Monsoon 2023', days_present: 92, days_total: 100 },
  { politician_id: POLITICIAN_2_ID, session: 'Monsoon 2023', days_present: 85, days_total: 100 },
  { politician_id: POLITICIAN_3_ID, session: 'Monsoon 2023', days_present: 88, days_total: 100 },
];

const manifesto_promises = [
  { party: 'BJP', promise_text: 'Completion of peripheral ring road.', category: 'Roads', status: 'in-progress' },
  { party: 'INC', promise_text: 'Free 200 units of electricity for every household.', category: 'Water', status: 'fulfilled' },
  { party: 'BJP', promise_text: 'Installation of 5000 new CCTV cameras.', category: 'Safety', status: 'fulfilled' },
  { party: 'INC', promise_text: 'Setting up of 10 new government schools in East Bengaluru.', category: 'Education', status: 'not-started' },
];

async function seed() {
  console.log('Seeding Database...');

  // 1. Insert Constituencies
  const { error: cError } = await supabase.from('constituencies').upsert(constituencies);
  if (cError) return console.error('Error seeding constituencies:', cError);
  console.log('✅ Constituencies seeded');

  // 2. Insert Politicians
  const { error: pError } = await supabase.from('politicians').upsert(politicians);
  if (pError) return console.error('Error seeding politicians:', pError);
  console.log('✅ Politicians seeded');

  // 3. Insert Affidavits
  const { error: aError } = await supabase.from('affidavits').insert(affidavits);
  if (aError) return console.error('Error seeding affidavits:', aError);
  console.log('✅ Affidavits seeded');

  // 4. Insert Attendance
  const { error: attError } = await supabase.from('attendance_records').insert(attendance);
  if (attError) return console.error('Error seeding attendance:', attError);
  console.log('✅ Attendance seeded');

  // 5. Insert Manifesto Promises
  const { error: mError } = await supabase.from('manifesto_promises').insert(manifesto_promises);
  if (mError) return console.error('Error seeding manifesto promises:', mError);
  console.log('✅ Manifesto Promises seeded');

  console.log('Database seeded successfully!');
}

seed().catch(console.error);
