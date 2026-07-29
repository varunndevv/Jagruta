import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import axios from 'axios';
import * as dotenv from 'dotenv';
dotenv.config();

async function test() {
  try {
    const input = "Near forum mall, koramangla";
    console.log("Testing generateObject...");
    const { object } = await generateObject({
      model: google('gemini-flash-latest'),
      schema: z.object({
        neighborhood: z.string().describe('The core neighborhood, area, or street name extracted from the unstructured text. Should be cleaned and formatted for geocoding. (e.g. "HSR Layout Sector 2", "Koramangala 3rd Block")'),
        isBengaluru: z.boolean().describe('Whether the address appears to be located within Bengaluru/Bangalore.'),
      }),
      prompt: `Extract the specific neighborhood or area from this raw address string. It must be in Bengaluru. Address: "${input}"`
    });
    console.log("AI Result:", object);

    const parsedAddress = object.neighborhood;

    if (object.isBengaluru) {
      console.log("Testing Geocoding...");
      const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(parsedAddress + ', Bengaluru, India')}&format=json&limit=1`;
      console.log("GeoUrl:", geoUrl);
      const { data: geoData } = await axios.get(geoUrl, { headers: { 'User-Agent': 'JagrutaApp/1.0 (contact@jagruta.org)' } });
      console.log("GeoData:", geoData);
    }
  } catch (err: any) {
    console.error("Test Error:", err.message);
  }
}

test();
