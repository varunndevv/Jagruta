import axios from 'axios';
import * as dotenv from 'dotenv';
dotenv.config();

async function listModels() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
  try {
    const res = await axios.get(url);
    console.log(res.data.models.map((m: any) => m.name));
  } catch (err: any) {
    console.error(err.response?.data || err.message);
  }
}
listModels();
