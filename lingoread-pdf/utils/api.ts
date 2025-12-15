import { QuizQuestion } from "../types";
import { getApiKey, getTranslationModel, getQuizModel } from "./storage";

const SILICONFLOW_API_URL = "https://api.siliconflow.cn/v1/chat/completions";

// Helper for calling SiliconFlow API
async function callSiliconFlowAI(
  messages: { role: string; content: string }[],
  model: string,
  jsonMode: boolean = false,
  temperature: number = 0.3,
  maxTokens: number = 2048 // Added maxTokens parameter for speed optimization
) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key missing");

  const headers: Record<string, string> = {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json"
  };

  const body: any = {
    model: model,
    messages: messages,
    temperature: temperature,
    max_tokens: maxTokens,
    stream: false // Explicitly disable streaming for faster full-response parsing
  };

  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(SILICONFLOW_API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("SiliconFlow API Error:", err);
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || "";
}

// Helper to reliably extract JSON from markdown code blocks or raw text
function extractJSON(text: string) {
  try {
    // 1. Try direct parse
    return JSON.parse(text);
  } catch (e) {
    // 2. Try extracting from markdown ```json ... ```
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```([\s\S]*?)```/);
    if (jsonMatch && jsonMatch[1]) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch (e2) { /* continue */ }
    }
    
    // 3. Try finding first { and last }
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      try {
        return JSON.parse(text.substring(start, end + 1));
      } catch (e3) { /* continue */ }
    }

    // 4. Try finding first [ and last ] (for arrays)
    const startArr = text.indexOf('[');
    const endArr = text.lastIndexOf(']');
    if (startArr !== -1 && endArr !== -1) {
      try {
        return JSON.parse(text.substring(startArr, endArr + 1));
      } catch (e4) { /* continue */ }
    }
    
    return null;
  }
}

// --- Bilingual Word Explanation ---
export const explainWordWithGemini = async (word: string) => {
  const model = getTranslationModel();
  
  const systemPrompt = `You are a helpful English teacher. 
  Explain the user's word. Output JSON only.
  Fields: definition (English), translation (Simplified Chinese), example, phonetic, type.`;

  const userPrompt = `Explain: "${word}"`;

  try {
    const content = await callSiliconFlowAI(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      model,
      true, // Request JSON mode
      0.3,
      1024 // Reduced tokens for word lookup
    );

    const data = extractJSON(content);
    if (!data) return null;

    return {
      word: word,
      phonetic: data.phonetic || "",
      definition: data.definition || "",
      translation: data.translation || "",
      example: data.example || "",
      type: data.type || ""
    };
  } catch (error) {
    console.error("Explanation Error:", error);
    return null;
  }
};

// --- Sentence Translation (Optimized for Speed) ---
export const translateSentence = async (text: string) => {
  let model = getTranslationModel();
  
  // OPTIMIZATION: Force upgrade to 7B model if user is on 72B for better latency
  if (model === 'Qwen/Qwen2.5-72B-Instruct' || model === 'meta-llama/Meta-Llama-3.1-70B-Instruct') {
    model = 'Qwen/Qwen2.5-7B-Instruct';
  }
  
  // Concise prompt to save tokens and processing time
  const systemPrompt = `Translate to Simplified Chinese. No Pinyin.`;

  try {
    const content = await callSiliconFlowAI(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: text }
      ],
      model,
      false,
      0, // Temperature 0 for maximum speed/determinism
      512 // Optimization: Cap max tokens to 512 for sentences to return faster
    );
    return content.trim();
  } catch (error) {
    console.error("Translation Error:", error);
    return "Translation failed. Check API Key.";
  }
};

// --- Quiz Generation ---
export const generateQuizFromText = async (textContext: string): Promise<QuizQuestion[]> => {
  const model = getQuizModel();

  const systemPrompt = `Generate 3 multiple-choice questions based on the text.
  Return JSON Array.
  Format: { "id": number, "question": "string", "options": ["A","B","C","D"], "correctAnswer": 0-3, "explanation": "string" }`;

  try {
    const content = await callSiliconFlowAI(
      [
        { role: "system", content: systemPrompt },
        // Optimization: Limit context context size to prevent timeout
        { role: "user", content: `Text: "${textContext.substring(0, 2500)}"` }
      ],
      model,
      true, // JSON mode
      0.5,
      2048
    );

    const data = extractJSON(content);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Quiz Gen Error:", error);
    throw error;
  }
};

export const fetchDictionaryDefinition = async (word: string) => {
   return null; 
};