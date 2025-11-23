import { GoogleGenAI, Type } from "@google/genai";
import { Client } from "../types";

// Initialize Gemini
// Note: In a real production app, this should be proxied through a backend to protect the key.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeLoanRisk = async (
  amount: number,
  termMonths: number,
  interestRate: number,
  purpose: string,
  client: Client
) => {
  try {
    const monthlyPayment = (amount * (1 + interestRate / 100)) / termMonths; // Rough estimate for prompt context
    const debtToIncome = (monthlyPayment / client.income) * 100;

    const prompt = `
      Actúa como un experto analista de riesgos financieros para una cooperativa de préstamos.
      Evalúa la siguiente solicitud de préstamo y proporciona un análisis de riesgo en formato JSON.
      
      Datos del Cliente:
      - Nombre: ${client.name}
      - Ingreso Mensual: $${client.income}
      - Score Crediticio (simulado): ${client.creditScore || 'Desconocido'}
      
      Datos del Préstamo:
      - Monto Solicitado: $${amount}
      - Plazo: ${termMonths} meses
      - Tasa de Interés Anual: ${interestRate}%
      - Propósito: ${purpose}
      
      Contexto Adicional:
      - Relación Deuda/Ingreso estimada para este préstamo: ${debtToIncome.toFixed(2)}%
      
      Tu tarea es determinar el nivel de riesgo (Bajo, Medio, Alto), dar una puntuación de 0 a 100 (donde 100 es lo más seguro), y una breve explicación de 1 o 2 oraciones justificando tu decisión.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: {
              type: Type.STRING,
              enum: ["Bajo", "Medio", "Alto"],
              description: "Nivel de riesgo estimado"
            },
            score: {
              type: Type.NUMBER,
              description: "Puntuación de seguridad del 0 al 100"
            },
            explanation: {
              type: Type.STRING,
              description: "Justificación breve del análisis"
            }
          },
          required: ["riskLevel", "score", "explanation"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Error analyzing loan risk:", error);
    // Fallback in case of error
    return {
      riskLevel: "Medio",
      score: 50,
      explanation: "No se pudo realizar el análisis automático. Por favor revise manualmente."
    };
  }
};

export const analyzeClientCreditworthiness = async (
  client: Client,
  monthlyExpenses: number,
  employmentStatus: string,
  dependents: number
) => {
  try {
    const disposableIncome = client.income - monthlyExpenses;
    
    const prompt = `
      Realiza un análisis de pre-aprobación de crédito profundo para el siguiente perfil.
      
      Perfil:
      - Ingresos: $${client.income}
      - Gastos Mensuales Declarados: $${monthlyExpenses}
      - Ingreso Disponible Estimado: $${disposableIncome}
      - Situación Laboral: ${employmentStatus}
      - Dependientes: ${dependents}
      - Historial Crediticio (Score): ${client.creditScore || 'No disponible'}

      Calcula:
      1. Capacidad máxima de endeudamiento mensual prudente.
      2. Probabilidad de impago (estimada en %).
      3. Recomendaciones específicas para el oficial de crédito.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER, description: "Credit Score interno recalculado (0-100)" },
            riskLevel: { type: Type.STRING, enum: ["Bajo", "Medio", "Alto", "Crítico"] },
            maxApprovedAmount: { type: Type.NUMBER, description: "Monto máximo de préstamo recomendado" },
            probabilityOfDefault: { type: Type.NUMBER, description: "Probabilidad de impago en porcentaje (0-100)" },
            recommendations: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Lista de 3 recomendaciones clave" 
            }
          },
          required: ["score", "riskLevel", "maxApprovedAmount", "probabilityOfDefault", "recommendations"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);

  } catch (error) {
    console.error("Error analyzing creditworthiness:", error);
    return {
      score: 50,
      riskLevel: "Medio",
      maxApprovedAmount: 0,
      probabilityOfDefault: 0,
      recommendations: ["Error en servicio de IA. Realizar evaluación manual."]
    };
  }
};