import { serve } from "bun";
import index from "./index.html";
// For importing the google gemini package
import { GoogleGenAI } from "@google/genai";

// Initializing the gemini ai
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_KEY
})

if (!process.env.GEMINI_KEY) {
  console.warn("[server] GEMINI_KEY is not set. Gemini calls will fail.");
}

// Setting the type of result i want
type ForecastResultType = {
  probabilityTrue: number;
  reason: string;
  keyDrivers: string[];
  caveats: string[];
}

async function analyseQuestion(question: string): Promise<ForecastResultType>{
  console.log("[server] analyseQuestion called with:", question);

  let prompt = `
  You are a careful geopolitical and forecasting analyst.

  Given a true/false forecasting question about future events, you must:
  1. Assess how likely it is that the statement will be TRUE before its specified deadline.
  2. Consider relevant historical data, current events, incentives of key actors, and base rates.
  3. Output a JSON object with:
    - "probabilityTrue": a number between 0 and 1 (e.g. 0.42 for 42%).
    - "reasoning": a concise paragraph summarising the logic.
    - "keyDrivers": 3-6 bullet-point style strings listing main factors.
    - "caveats": 2-4 bullet-point style strings listing main uncertainties or things that could change the forecast.

  Only output valid JSON. Do NOT include markdown, explanations, or any text outside the JSON.
  `;

  prompt = prompt.trim();
  const finalPrompt = `Forecasting question: "${question}" Today's date: ${new Date().toISOString().slice(0, 10)}`.trim();

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents:[
      { role: "user", parts: [{ text: prompt }] },
      { role: "user", parts: [{ text: finalPrompt }] }
    ]
  });

  const text = response.text;
  
  console.log("[server] raw Gemini response text: ", text);

  let parsedResult: ForecastResultType;

  if(!text){
    console.error("[server] Gemini returned no text in response");
    return{
      probabilityTrue: 0.5,
      reason: "The model returned an empty response. Defaulting to 50% with no analysis.",
      keyDrivers: [],
      caveats: ["Empty AI response."],
    };
  }

  // Doing this part because for some reason Gemini returns json with ``` ahead of it.
  const cleaned = text
  .replace(/^```(?:json)?\s*/i, "") // remove leading ``` or ```json
  .replace(/```$/i, "")             // remove trailing ```
  .trim();


  try{
    parsedResult = JSON.parse(cleaned);
  }catch(err: any){
    console.error("[server] Failed to parse Gemini JSON:", err);
    // Fallback: default structure
    parsedResult = {
      probabilityTrue: 0.5,
      reason: "The model returned an unexpected format. Defaulting to 50% with no analysis.",
      keyDrivers: [],
      caveats: ["Parsing error in AI response."],
    };
  }

  parsedResult.probabilityTrue = Math.min(1, Math.max(0, parsedResult.probabilityTrue));

  return parsedResult;
}

const server = serve({
  routes: {
    // Serve React app for all non-API routes
    "/*": index,

    // POST /api/forecast
    "/api/forecast": {
      async POST(req: Request) {
        try {
          console.log("[server] /api/forecast hit");

          const body = await req.json();
          const question = String(body.question ?? "").trim();

          if (!question || question.length < 10) {
            return new Response(
              JSON.stringify({
                error: "Question is too short or missing.",
              }),
              {
                status: 400,
                headers: { "Content-Type": "application/json" },
              },
            );
          }

          if (question.length > 600) {
            return new Response(
              JSON.stringify({
                error:
                  "Question is too long. Please keep it under 600 characters.",
              }),
              {
                status: 400,
                headers: { "Content-Type": "application/json" },
              },
            );
          }

          const result = await analyseQuestion(question);
          return new Response(JSON.stringify(result), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (err: any) {
          console.error("[server] Error in /api/forecast:", err);
          // Gemini model overloaded / unavailable
          const code = err?.error?.code ?? err?.code;
          const status = err?.error?.status ?? err?.status;
          const message = err?.error?.message ?? err?.message;

          if (code === 500 || status === "UNAVAILABLE") {
            return new Response(
              JSON.stringify({
                error:
                  "The forecasting model is currently overloaded. Please try again in a minute.",
                details: message,
              }),
              {
                status: 503,
                headers: { "Content-Type": "application/json" },
              },
            );
          }

          // Fallback
          return new Response(
            JSON.stringify({ error: "Internal server error" }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
          // return new Response(
          //   JSON.stringify({ error: "Internal server error" }),
          //   {
          //     status: 500,
          //     headers: { "Content-Type": "application/json" },
          //   },
          // );
        }
      },
    },
  },
  development:
    process.env.NODE_ENV !== "production" && {
      hmr: true,
      console: true,
    },
});

console.log(`🚀 Server running at ${server.url}`);
