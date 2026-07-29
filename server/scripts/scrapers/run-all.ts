import { ingestGeoData } from './datameet';
import { ingestDataGov } from './data_gov_in';
import { scrapeLegislative } from './legislative';
import { scrapeEciResults } from './eci_results';
import { scrapePrsBills } from './prs_bills';
import { scrapeManifestos } from './manifestos';

// We import the check status just to show how you'd verify afterwards
// (We use execSync to run standalone scripts like myneta and check-status)
import { execSync } from 'child_process';

async function runAll() {
  console.log('🚀 Starting Full Bengaluru Data Ingestion Pipeline...');
  const isDryRun = process.argv.includes('--dry-run');
  
  if (isDryRun) {
    console.log('⚠️ RUNNING IN DRY-RUN MODE. No data will be written to Supabase.');
  }

  try {
    // 0. Run Database Reset
    if (!isDryRun && !process.argv.includes('--skip-reset')) {
       console.log('🧹 Running Database Reset...');
       execSync('npx tsx server/scripts/reset-db.ts', { stdio: 'inherit' });
    }

    // 1. Run Spatial Data Ingestion
    await ingestGeoData(isDryRun);
    
    // 2. Run Data.gov.in Scheme Ingestion
    await ingestDataGov(isDryRun);
    
    // 3. Run Legislative Attendance Scraper
    await scrapeLegislative(isDryRun);
    
    // 4. Run MyNeta Scraper (which is a standalone script)
    console.log('🕵️  Starting MyNeta Scraper...');
    const mynetaCmd = isDryRun ? 'npx tsx server/scripts/scrapers/myneta.ts --dry-run' : 'npx tsx server/scripts/scrapers/myneta.ts';
    execSync(mynetaCmd, { stdio: 'inherit' });

    // 5. Run Missing Data Scrapers
    await scrapeEciResults(isDryRun);
    await scrapePrsBills(isDryRun);
    await scrapeManifestos(isDryRun);

    // 6. Fill Gaps
    if (!isDryRun) {
       console.log('✨ Running Gap Filler...');
       execSync('npx tsx server/scripts/scrapers/fill-gaps.ts', { stdio: 'inherit' });
    }

    console.log('✨ All scraping tasks completed successfully!');
    
    // 6. Run the status checker
    console.log('\n--- Final Database Status ---');
    execSync('npx tsx server/scripts/check-status.ts', { stdio: 'inherit' });

  } catch (error) {
    console.error('❌ Pipeline failed:', error);
    process.exit(1);
  }
}

runAll();
