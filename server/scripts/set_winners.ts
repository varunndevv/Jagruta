import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function setWinners() {
  console.log("Setting mock winners for all constituencies...");
  
  // Get all constituencies
  const { data: constituencies } = await supabase.from('constituencies').select('id, name, level');
  
  if (!constituencies) return;

  for (const c of constituencies) {
    // Get politicians for this constituency
    const { data: politicians } = await supabase.from('politicians').select('id').eq('constituency_id', c.id).limit(1);
    
    if (politicians && politicians.length > 0) {
      const winnerId = politicians[0].id;
      const { error } = await supabase.from('politicians').update({ is_elected: true }).eq('id', winnerId);
      if (error) {
        console.error(`Error setting winner for ${c.name} (${c.level}):`, error.message);
      } else {
        console.log(`Set winner for ${c.name} (${c.level})`);
      }
    }
  }
  
  console.log("Done setting winners.");
}

setWinners();
