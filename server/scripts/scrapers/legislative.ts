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

// Example URLs for legislative data
const PRS_LOK_SABHA_URL = 'https://prsindia.org/mptrack/17th-lok-sabha';
// Vidhan Sabha is often dynamic/PDF based, requiring OCR or Puppeteer in advanced setups
// For this script, we'll demonstrate scraping PRS for MP attendance

export async function scrapeLegislative(dryRun = false) {
  console.log('🏛️ Starting Legislative Scraper (PRS/Vidhan Sabha)...');
  
  try {
    // 1. Fetch the HTML
    const response = await axios.get(PRS_LOK_SABHA_URL);
    const $ = cheerio.load(response.data);
    
    // 2. Parse the table
    const attendanceRecords: any[] = [];
    
    // Hypothetical selectors for PRS India's MP Track table
    $('table.mp-track-table tbody tr').each((i, element) => {
      const cols = $(element).find('td');
      if (cols.length >= 5) {
        const name = $(cols[0]).text().trim();
        const state = $(cols[1]).text().trim();
        const constituency = $(cols[2]).text().trim();
        const attendanceStr = $(cols[3]).text().trim(); // E.g., "85%"
        
        // Filter for Karnataka / Bangalore MPs
        if (state.toLowerCase().includes('karnataka') && 
           (constituency.toLowerCase().includes('bangalore') || constituency.toLowerCase().includes('bengaluru'))) {
           
           const attendancePct = parseInt(attendanceStr.replace('%', ''));
           
           attendanceRecords.push({
             name,
             constituency,
             attendancePct
           });
        }
      }
    });

    console.log(`Extracted ${attendanceRecords.length} Bangalore MP attendance records.`);
    
    if (attendanceRecords.length === 0) {
      console.log('Selectors might be outdated or page structure changed. (Using mock data for demonstration if dry run)');
      if (dryRun) {
        attendanceRecords.push(
          { name: 'Tejasvi Surya', constituency: 'Bangalore South', attendancePct: 82 },
          { name: 'P.C. Mohan', constituency: 'Bangalore Central', attendancePct: 76 }
        );
      } else {
        return;
      }
    }

    if (dryRun) {
      console.log('[DRY RUN] Example Attendance:', attendanceRecords[0]);
      return;
    }

    // 3. Upsert to Supabase
    console.log('Upserting attendance data to Supabase...');
    for (const record of attendanceRecords) {
      console.log(`Processing: ${record.name} (${record.constituency})`);
      
      const { data: pol } = await supabase.from('politicians').select('id').ilike('name', `%${record.name}%`).maybeSingle();
      if (pol) {
        const { data: existingAtt } = await supabase
          .from('attendance_records')
          .select('id')
          .eq('politician_id', pol.id)
          .eq('session', '17th Lok Sabha')
          .maybeSingle();

        if (existingAtt) {
          const { error } = await supabase.from('attendance_records').update({
            days_present: record.attendancePct, // Using % as a proxy for days for this example
            days_total: 100 
          }).eq('id', existingAtt.id);
          if (error) console.error('Attendance Update Error:', error.message);
        } else {
          const { error } = await supabase.from('attendance_records').insert({
            politician_id: pol.id,
            session: '17th Lok Sabha',
            days_present: record.attendancePct, // Using % as a proxy for days for this example
            days_total: 100 
          });
          if (error) console.error('Attendance Insert Error:', error.message);
        }
      }
    }
    
    console.log('✅ Legislative Scrape Complete.');
  } catch (err: any) {
    console.error('Error scraping legislative data:', err.message);
  }
}


