import { google } from '@ai-sdk/google';
import { streamText } from 'ai';
import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
import { supabase } from '../trpc';
import axios from 'axios';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';

// Note: For embeddings, you will need to choose a provider (e.g. OpenAIEmbeddings)
// and pass it here when you are ready to index your PDFs/text.
export const getVectorStore = (embeddingsModel: any) => {
  return new SupabaseVectorStore(embeddingsModel, {
    client: supabase,
    tableName: "documents",
    queryName: "match_documents",
  });
};

export async function askPoliticianQuestion(messages: any[]) {
  // In production, you would perform a vector search first:
  // const vectorStore = getVectorStore(new OpenAIEmbeddings());
  // const context = await vectorStore.similaritySearch(messages[messages.length - 1].content, 3);
  
  const result = await streamText({
    model: google('gemini-3.1-flash-lite'),
    messages,
    system: "You are Jagruta's AI voting assistant. Provide factual data about politicians, their criminal records, and assets based on verified data. Be neutral and objective.",
  });
  
  return result;
}

export async function analyzeProblemMapper(messages: any[], pincode?: string) {
  let mpId = '00000000-0000-0000-0000-000000000000';
  let mlaId = '00000000-0000-0000-0000-000000000000';
  let wardId = '00000000-0000-0000-0000-000000000000';

  if (pincode) {
    try {
      const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(pincode + ', Bengaluru, India')}&format=json&limit=1`;
      const { data: geoData } = await axios.get(geoUrl, { headers: { 'User-Agent': 'JagrutaApp/1.0' } });
      
      if (geoData && geoData.length > 0) {
        const pt = point([parseFloat(geoData[0].lon), parseFloat(geoData[0].lat)]);
        const { data: allConst } = await supabase.from('constituencies').select('id, level, geojson_ref');
        
        let repIds: any[] = [];
        if (allConst) {
          for (const c of allConst) {
            if (c.geojson_ref) {
              try {
                let geom = typeof c.geojson_ref === 'string' ? JSON.parse(c.geojson_ref) : c.geojson_ref;
                if (booleanPointInPolygon(pt, geom)) {
                  repIds.push(c.id);
                }
              } catch (e) {}
            }
          }
        }

        if (repIds.length > 0) {
          const { data: reps } = await supabase.from('politicians').select('id, level').in('constituency_id', repIds).eq('is_elected', true);
          if (reps) {
            for (const r of reps) {
              if (r.level === 'parliament') mpId = r.id;
              if (r.level === 'assembly') mlaId = r.id;
              if (r.level === 'ward') wardId = r.id;
            }
          }
        }
      }
    } catch (e) {
      console.error("AI Geocoding Error:", e);
    }
  }

  // Fallbacks if location lookup failed (or no pincode)
  if (mpId === '00000000-0000-0000-0000-000000000000') {
    const { data: fallback } = await supabase.from('politicians').select('id').eq('level', 'parliament').limit(1);
    if (fallback && fallback.length > 0) mpId = fallback[0].id;
  }
  if (mlaId === '00000000-0000-0000-0000-000000000000') {
    const { data: fallback } = await supabase.from('politicians').select('id').eq('level', 'assembly').limit(1);
    if (fallback && fallback.length > 0) mlaId = fallback[0].id;
  }
  if (wardId === '00000000-0000-0000-0000-000000000000') {
    const { data: fallback } = await supabase.from('politicians').select('id').eq('level', 'ward').limit(1);
    if (fallback && fallback.length > 0) wardId = fallback[0].id;
  }

  const result = await streamText({
    model: google('gemini-3.1-flash-lite'),
    messages,
    system: `You are an AI civic jurisdiction expert for Bengaluru, India.
Your job is to analyze a civic problem described by the user and determine the correct level of government responsible (Ward, Assembly, or Parliament).
You MUST respond with ONLY a markdown JSON block containing the explanation, the identified level, and a mock politicianId.
Do not include any text before or after the JSON block.

Use one of these valid database IDs for the politicianId based on the level:
- Parliament: "${mpId}"
- Assembly: "${mlaId}"
- Ward/BBMP: "${wardId}"

Format your response exactly like this:
\`\`\`json
{
  "explanation": "Brief explanation of why this issue falls under this jurisdiction...",
  "level": "Assembly",
  "politicianId": "${mlaId}"
}
\`\`\`
`,
  });
  
  return result;
}
