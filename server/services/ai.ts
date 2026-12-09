import { google } from '@ai-sdk/google';
import { streamText, embed } from 'ai';
import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
import { supabase } from '../trpc';
import axios from 'axios';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';

const AI_MODEL = 'gemini-3.8-flash';
const EMBEDDING_MODEL = 'gemini-embedding-2';

// --- RAG Helper ---
// Performs a semantic similarity search against the documents table in Supabase
async function getRagContext(query: string): Promise<string> {
  try {
    // 1. Embed the user's query using the Google embedding model
    const { embedding } = await embed({
      model: google.textEmbeddingModel(EMBEDDING_MODEL),
      value: query,
    });

    // 2. Call Supabase's match_documents RPC (pgvector similarity search)
    const { data: docs, error } = await supabase.rpc('match_documents', {
      query_embedding: embedding,
      match_threshold: 0.75,
      match_count: 5,
    });

    if (error || !docs || docs.length === 0) return '';

    // 3. Format the retrieved chunks as context for the LLM
    return docs.map((d: any) => d.content).join('\n\n---\n\n');
  } catch (e) {
    console.error('RAG context fetch failed:', e);
    return '';
  }
}

export const getVectorStore = (embeddingsModel: any) => {
  return new SupabaseVectorStore(embeddingsModel, {
    client: supabase,
    tableName: 'documents',
    queryName: 'match_documents',
  });
};

export async function askPoliticianQuestion(messages: any[]) {
  // Retrieve relevant context from the vector store (RAG)
  const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';
  const ragContext = await getRagContext(lastUserMessage);

  const systemPrompt = ragContext
    ? `You are Jagruta's AI voting assistant. Use the following verified data from the Jagruta database to answer accurately. Be neutral and objective.\n\nRelevant context from database:\n${ragContext}`
    : "You are Jagruta's AI voting assistant. Provide factual data about politicians, their criminal records, and assets based on verified data. Be neutral and objective.";

  const result = await streamText({
    model: google(AI_MODEL),
    messages,
    system: systemPrompt,
  });

  return result;
}

export async function analyzeProblemMapper(messages: any[], pincode?: string) {
  let mpId: string | null = null;
  let mlaId: string | null = null;
  let wardId: string | null = null;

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
  if (!mpId) {
    const { data: fallback } = await supabase.from('politicians').select('id').eq('level', 'parliament').limit(1);
    if (fallback && fallback.length > 0) mpId = fallback[0].id;
  }
  if (!mlaId) {
    const { data: fallback } = await supabase.from('politicians').select('id').eq('level', 'assembly').limit(1);
    if (fallback && fallback.length > 0) mlaId = fallback[0].id;
  }
  if (!wardId) {
    const { data: fallback } = await supabase.from('politicians').select('id').eq('level', 'ward').limit(1);
    if (fallback && fallback.length > 0) wardId = fallback[0].id;
  }

  const idLines = [
    mpId   ? `- Parliament: "${mpId}"` : null,
    mlaId  ? `- Assembly: "${mlaId}"` : null,
    wardId ? `- Ward/BBMP: "${wardId}"` : null,
  ].filter(Boolean).join('\n');

  const exampleId = mlaId || mpId || wardId || 'unknown';

  const result = await streamText({
    model: google(AI_MODEL),
    messages,
    system: `You are an AI civic jurisdiction expert for Bengaluru, India.
Your job is to analyze a civic problem described by the user and determine the correct level of government responsible (Ward, Assembly, or Parliament).
You MUST respond with ONLY a markdown JSON block containing the explanation, the identified level, and the politicianId.
Do not include any text before or after the JSON block.

Use one of these valid database IDs for the politicianId based on the level:
${idLines}

Format your response exactly like this:
\`\`\`json
{
  "explanation": "Brief explanation of why this issue falls under this jurisdiction...",
  "level": "Assembly",
  "politicianId": "${exampleId}"
}
\`\`\`
`,
  });
  
  return result;
}

export async function generatePoliticianSummary(politicianId: string) {
  const { data: p } = await supabase.from('politicians').select('*, constituencies(name)').eq('id', politicianId).single();
  const { data: c } = await supabase.from('criminal_cases').select('*').eq('politician_id', politicianId);
  const { data: a } = await supabase.from('attendance_records').select('*').eq('politician_id', politicianId).maybeSingle();

  const constituencyName = (p as any)?.constituencies?.name || 'their constituency';
  const attendancePct = a && a.days_total > 0 ? Math.round((a.days_present / a.days_total) * 100) : 'N/A';

  const prompt = `Summarize the performance of ${p?.name}, a ${p?.party} politician serving as ${p?.level} for ${constituencyName}. Criminal Cases: ${c?.length ?? 0}. Attendance: ${attendancePct}%. Write a 3-sentence objective performance summary.`;
  
  return streamText({
    model: google(AI_MODEL),
    prompt,
    system: 'You are an objective political analyst. Do not use markdown. Write a clear, factual, 3-sentence paragraph.'
  });
}