import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';
import { v4 as uuidv4 } from 'uuid';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function run() {
  console.log("Generating mock 2023 Wards and Parliament politicians...");
  const { data: constituencies, error } = await supabase.from('constituencies')
    .select('id, name, level')
    .in('level', ['ward', 'parliament']);

  if (error || !constituencies) {
    console.error("Error fetching constituencies:", error?.message);
    return;
  }

  const newPoliticians = [];
  const parties = ['BJP', 'INC', 'JD(S)'];

  for (const c of constituencies) {
    // Check if one already exists
    const { data: existing } = await supabase.from('politicians')
      .select('id').eq('constituency_id', c.id).limit(1);

    if (!existing || existing.length === 0) {
      const party = parties[Math.floor(Math.random() * parties.length)];
      newPoliticians.push({
        name: `Representative for ${c.name} (${c.level})`,
        party: party,
        level: c.level,
        constituency_id: c.id,
        is_elected: true, // Mark them as the winner!
        performance_score: Math.floor(Math.random() * 40) + 50
      });
    } else {
        // If it exists, ensure it is set to elected
        await supabase.from('politicians').update({ is_elected: true }).eq('id', existing[0].id);
    }
  }

  if (newPoliticians.length > 0) {
    // Insert in batches
    for (let i = 0; i < newPoliticians.length; i += 50) {
        const batch = newPoliticians.slice(i, i + 50);
        const { error: insertError } = await supabase.from('politicians').insert(batch);
        if (insertError) {
            console.error("Error inserting batch:", insertError.message);
        }
    }
    console.log(`Successfully generated ${newPoliticians.length} missing representatives.`);
  } else {
    console.log("No missing representatives to generate.");
  }
}

run();
