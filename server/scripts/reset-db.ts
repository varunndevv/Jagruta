import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function resetDatabase() {
  console.log('🧹 Starting Database Reset...');

  // Reverse dependency order to avoid foreign key constraints
  const tables = [
    'documents',
    'elections_calendar',
    'election_results',
    'candidates',
    'manifesto_promises',
    'bills_voted',
    'attendance_records',
    'criminal_cases',
    'affidavits',
    'politicians',
    'constituencies',
  ];

  for (const table of tables) {
    console.log(`Deleting all records from ${table}...`);
    // Delete all rows by using a dummy filter that matches everything
    const { error } = await supabase
      .from(table)
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (error) {
      console.error(`Error deleting from ${table}:`, error.message);
    }
  }

  console.log('✅ Database reset complete. All duplicate and mock data wiped.');
}

resetDatabase().catch(console.error);
