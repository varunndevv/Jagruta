import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function scrapeWikiPhotos(dryRun = false) {
  console.log('🚀 Starting Wikipedia Photo Scraper...');

  const { data: politicians } = await supabase.from('politicians').select('id, name, party, level');
  
  if (!politicians) {
    console.log('No politicians found.');
    return;
  }

  let updatedCount = 0;

  for (const pol of politicians) {
    try {
      // Query Wikipedia API
      // We append party or 'Karnataka' or 'Bangalore' to improve search accuracy
      let searchQuery = pol.name;
      if (pol.level === 'parliament' || pol.level === 'assembly') {
         searchQuery += ' politician';
      }

      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchQuery)}&utf8=&format=json&srlimit=1`;
      const headers = { 'User-Agent': 'JagrutaScraper/1.0 (contact@jagruta.org)' };
      const searchRes = await axios.get(searchUrl, { headers });
      const searchResults = searchRes.data?.query?.search;

      if (searchResults && searchResults.length > 0) {
        const title = searchResults[0].title;
        
        // Now get the page image
        const imgUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&format=json&pithumbsize=400`;
        const imgRes = await axios.get(imgUrl, { headers });
        const pages = imgRes.data?.query?.pages;
        
        if (pages) {
          const pageId = Object.keys(pages)[0];
          const page = pages[pageId];
          
          if (page.thumbnail && page.thumbnail.source) {
            const photoUrl = page.thumbnail.source;
            console.log(`📸 Found photo for ${pol.name}: ${photoUrl}`);
            
            if (!dryRun) {
              await supabase.from('politicians').update({ photo_url: photoUrl }).eq('id', pol.id);
              updatedCount++;
            }
          } else {
            console.log(`❌ No photo found for ${pol.name} on their wiki page.`);
          }
        }
      } else {
        console.log(`❌ No wikipedia page found for ${pol.name}.`);
      }
      
      // Delay to respect API rate limits
      await new Promise(r => setTimeout(r, 500));
      
    } catch (err: any) {
      console.error(`Error fetching photo for ${pol.name}:`, err.message);
    }
  }

  console.log(`✨ Photo Scraping Complete! Updated ${updatedCount} politicians.`);
}

const isDryRun = process.argv.includes('--dry-run');
scrapeWikiPhotos(isDryRun).catch(console.error);
