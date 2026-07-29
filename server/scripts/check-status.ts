import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function checkStatus() {
  console.log('📊 Jagruta Database Status Check');
  console.log('================================');

  // Check Politicians
  const { count: polCount, error: polErr } = await supabase
    .from('politicians')
    .select('*', { count: 'exact', head: true });
  console.log(`Politicians (Target: ~5000+): ${polCount || 0}`);

  // Check Constituencies
  const { count: conCount } = await supabase
    .from('constituencies')
    .select('*', { count: 'exact', head: true });
  console.log(`Constituencies (Wards/Assemblies/Parliament): ${conCount || 0}`);

  // Check Affidavits (from MyNeta)
  const { count: affCount } = await supabase
    .from('affidavits')
    .select('*', { count: 'exact', head: true });
  console.log(`Affidavits (Assets/Criminal Cases): ${affCount || 0}`);

  // Check Attendance
  const { count: attCount } = await supabase
    .from('attendance_records')
    .select('*', { count: 'exact', head: true });
  console.log(`Attendance Records (from PRS/Vidhan Sabha): ${attCount || 0}`);

  // Check Manifesto Promises
  const { count: manCount } = await supabase
    .from('manifesto_promises')
    .select('*', { count: 'exact', head: true });
  console.log(`Manifesto Promises (from manifestos): ${manCount || 0}`);
  
  console.log('================================');
  console.log('Run this script (npx tsx server/scripts/check-status.ts) to verify data ingestion after running a scraper.');
}

checkStatus();
