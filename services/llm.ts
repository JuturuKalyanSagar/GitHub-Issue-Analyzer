import { GoogleGenAI } from "@google/genai";
import { GitHubIssue } from "../types";

// Initialize Gemini client
// Note: In a real backend, process.env.API_KEY would be server-side.
// Here we assume the environment injects it for the client demo.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeIssuesWithLLM = async (
  repo: string,
  issues: GitHubIssue[],
  userPrompt: string
): Promise<string> => {
  try {
    // Construct a context-rich prompt
    // We truncate body text slightly to save context window if necessary, 
    // though Gemini 3 Flash has a massive window.
    const issuesContext = issues.map(i => 
      `Issue #${i.number}: ${i.title}\nCreated: ${i.created_at}\nBody: ${i.body ? i.body.substring(0, 500) : '(No body)'}`
    ).join('\n---\n');

    const systemInstruction = `You are an expert software engineering assistant. 
    You are analyzing open issues for the GitHub repository: ${repo}.
    Your goal is to provide actionable insights, identify themes, and prioritize fixes based on the provided issues list.
    Do not just list the issues; synthesize them.`;

    const fullPrompt = `
    Here is the data for the ${issues.length} most recent open issues:
    
    ${issuesContext}
    
    User Analysis Request: "${userPrompt}"
    
    Please provide the analysis in Markdown format.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: fullPrompt,
      config: {
        systemInstruction: systemInstruction,
      },
    });

    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("LLM Error:", error);
    throw new Error("Failed to generate analysis from LLM.");
  }
};