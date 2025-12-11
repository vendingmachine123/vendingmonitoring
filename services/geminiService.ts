import { GoogleGenAI } from "@google/genai";
import { Product, SalesLog } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateInventoryInsights = async (
  products: Product[],
  logs: SalesLog[]
): Promise<string> => {
  if (!process.env.API_KEY) {
    return "API Key is missing. Please provide a valid API_KEY in the environment to generate AI insights.";
  }

  try {
    const lowStockItems = products.filter(p => p.stock < p.maxStock * 0.3);
    const recentLogs = logs.slice(-20); // Last 20 sales
    
    const prompt = `
      You are an intelligent inventory management assistant for a smart vending machine system.
      Analyze the following current inventory status and recent sales logs.
      
      Current Date: ${new Date().toLocaleString()}

      Inventory Data:
      ${JSON.stringify(products.map(p => ({ name: p.name, stock: p.stock, max: p.maxStock, slot: p.slot })))}

      Recent Sales (Last 20 transactions):
      ${JSON.stringify(recentLogs.map(l => ({ item: l.productName, time: new Date(l.timestamp).toLocaleTimeString() })))}

      Please provide a concise, bulleted report covering:
      1. **Critical Restock Alerts**: Which items are critically low?
      2. **Sales Trends**: What seems to be selling well recently?
      3. **Actionable Recommendation**: Suggest a specific action for the operator (e.g., "Refill slot A1 immediately" or "Consider increasing price of Cola").
      
      Keep the tone professional and efficient.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "No insights available at this time.";
  } catch (error) {
    console.error("Error generating insights:", error);
    return "Failed to generate AI insights. Please try again later.";
  }
};