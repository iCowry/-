import { Injectable, inject } from '@angular/core';
import { GoogleGenAI, GenerateContentResponse, Type } from '@google/genai';
import { Debt, CollectionLog } from '../models';
import { LanguageService } from './language.service';

@Injectable({
  providedIn: 'root',
})
export class AiService {
  private languageService = inject(LanguageService);
  private ai: GoogleGenAI | null = null;
  private readonly MODEL = 'gemini-2.5-flash';

  constructor() {
    // IMPORTANT: This uses a placeholder for the API key.
    // In a real Applet environment, process.env.API_KEY would be available.
    const apiKey = process.env.API_KEY;
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
    } else {
      console.warn('API_KEY environment variable not set. AI features will be disabled.');
    }
  }

  isConfigured(): boolean {
    return this.ai !== null;
  }

  private async generateContent(prompt: string, systemInstruction?: string): Promise<string> {
    if (!this.ai) {
      return 'AI service is not configured. Please set the API_KEY.';
    }
    try {
      const response = await this.ai.models.generateContent({
        model: this.MODEL,
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
        }
      });
      return response.text;
    } catch (error) {
      console.error('Error calling Gemini API:', error);
      return 'An error occurred while communicating with the AI service.';
    }
  }

  async analyzeCompliance(log: CollectionLog): Promise<string> {
    const lang = this.languageService.currentLang();
    const systemInstruction = lang === 'zh'
      ? `你是一名精通中国债务催收法规（如《商业银行信用卡业务监督管理办法》）的专家。你的任务是分析一段债务催收互动的描述，并识别任何潜在的不合规行为。回答应简洁明了。如果没有明显违规，请直接说明。`
      : `You are an expert in Chinese debt collection regulations, such as the 'Administrative Measures for the Supervision of Credit Card Business of Commercial Banks'. Your task is to analyze a description of a debt collection interaction and identify any potential non-compliant behaviors. Be concise and clear. If there are no obvious violations, state that.`;
    
    const prompt = lang === 'zh'
      ? `根据中国法律，分析以下催收记录是否存在潜在的不合规行为。
      - 方式: ${log.method}
      - 催收员态度: ${log.collectorAttitude}
      - 沟通摘要: ${log.summary}
      - 我的回应: ${log.myResponse}

      请识别具体违规行为，如威胁、骚扰无关第三方，或在不当时间（如早8点前晚9点后）催收。`
      : `Analyze the following collection record for potential non-compliance based on Chinese law.
      - Method: ${log.method}
      - Collector's Attitude: ${log.collectorAttitude}
      - Summary of conversation: ${log.summary}
      - My Response: ${log.myResponse}

      Identify specific violations like threats, harassment of third parties, or calling at inappropriate times (e.g., outside 8 AM - 9 PM).`;
      
    return this.generateContent(prompt, systemInstruction);
  }

  async getRepaymentAdvice(debts: Debt[]): Promise<string> {
    const lang = this.languageService.currentLang();
    const systemInstruction = lang === 'zh'
      ? `你是一位友好且思路清晰的财务顾问。你的目标是解释债务偿还的“雪球法”和“雪崩法”，并根据用户的债务状况推荐一种方法。重点关注心理效益与数学效益的对比。请使用markdown格式化你的回答以保证清晰度。`
      : `You are a friendly and clear-headed financial advisor. Your goal is to explain the Snowball and Avalanche debt repayment methods and recommend one based on the user's debt profile. Focus on the psychological vs. mathematical benefits. Format your response in markdown for clarity.`;
    
    const prompt = lang === 'zh'
      ? `这是我的债务清单:
      ${JSON.stringify(debts.map(d => ({ 债权人: d.creditor, 剩余金额: d.remainingAmount, 年利率: d.apr })), null, 2)}
      
      请解释“雪球法”（优先偿还最小金额的债务）和“雪崩法”（优先偿还最高利率的债务）。根据我的具体债务，你推荐哪种方法，为什么？请为推荐的策略提供一个分步计划。`
      : `Here is a list of my debts:
      ${JSON.stringify(debts.map(d => ({ creditor: d.creditor, remaining: d.remainingAmount, apr: d.apr })), null, 2)}
      
      Please explain the Snowball (paying smallest balance first) and Avalanche (paying highest APR first) methods. Based on my specific debts, which method do you recommend and why? Provide a step-by-step plan for the recommended strategy.`;
      
    return this.generateContent(prompt, systemInstruction);
  }

  async assessLitigationRisk(debt: Debt): Promise<{ risk: 'Low' | 'Medium' | 'High'; analysis: string }> {
     if (!this.ai) {
      return { risk: 'Low', analysis: 'AI service is not configured.' };
    }
    
    const lang = this.languageService.currentLang();
    const systemInstruction = lang === 'zh'
        ? `你是中国消费债务领域的风险评估分析师。根据所提供的数据，评估诉讼的可能性。您的回复必须是 JSON 对象，包含两个键：“risk”（“Low”、“Medium”或“High”的字符串值）和“analysis”（简要说明）。`
        : `You are a risk assessment analyst specializing in consumer debt in China. Based on the provided data, evaluate the probability of litigation. Your response MUST be a JSON object with two keys: "risk" (string value of "Low", "Medium", or "High") and "analysis" (a brief justification).`;

    const prompt = lang === 'zh'
        ? `评估以下债务的诉讼风险：
          - 债权人类型：${debt.type}
          - 剩余金额：${debt.remainingAmount} 元
          - 年利率：${debt.apr}%
          - 催收记录数：${debt.collectionLogs.length}
          - 协商记录数：${debt.negotiationLogs.length}
          - 近期催收摘要：${debt.collectionLogs.slice(-2).map(l => l.summary).join('; ')}
          - 近期协商摘要：${debt.negotiationLogs.slice(-2).map(l => l.outcome).join('; ')}

          请分析这些因素并提供您的评估。例如，银行对较大金额的债务起诉的可能性更大，频繁收到律师函会增加风险，但积极协商可以降低风险。`
        : `Assess the litigation risk for the following debt:
          - Creditor Type: ${debt.type}
          - Remaining Amount: ${debt.remainingAmount} CNY
          - APR: ${debt.apr}%
          - Collection Logs Count: ${debt.collectionLogs.length}
          - Negotiation Logs Count: ${debt.negotiationLogs.length}
          - Summary of recent collections: ${debt.collectionLogs.slice(-2).map(l => l.summary).join('; ')}
          - Summary of recent negotiations: ${debt.negotiationLogs.slice(-2).map(l => l.outcome).join('; ')}

          Analyze these factors and provide your assessment. For example, banks are more likely to sue for larger amounts, frequent lawyer letters increase risk, but active negotiation can lower it.`;
    
    try {
        const response = await this.ai.models.generateContent({
            model: this.MODEL,
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        risk: { type: Type.STRING, description: 'The risk level, either "Low", "Medium", or "High".' },
                        analysis: { type: Type.STRING, description: 'A brief justification for the risk assessment.' }
                    },
                },
            }
        });

        const jsonStr = response.text.trim();
        const result = JSON.parse(jsonStr);

        if (['Low', 'Medium', 'High'].includes(result.risk)) {
            return result as { risk: 'Low' | 'Medium' | 'High'; analysis: string };
        }
        throw new Error("Invalid risk value from AI");

    } catch (error) {
      console.error('Error parsing AI risk assessment:', error);
      return { risk: 'Low', analysis: 'Could not determine risk due to an AI service error.' };
    }
  }

  async categorizeAndExtract(
    text: string, 
    existingDebts: {id: string; creditor: string}[]
  ): Promise<{ category: 'debt' | 'collection' | 'negotiation' | 'unclassified'; analysis: string; data: any; }> {
    if (!this.ai) {
      throw new Error('AI service is not configured.');
    }

    const lang = this.languageService.currentLang();
    const systemInstruction = lang === 'zh'
      ? `你是一个智能数据录入助手。分析用户文本，将其分类为'debt'（新债务）、'collection'（催收记录）或'negotiation'（协商记录），并提取关键信息。必须根据提供的债务列表将记录与现有的debtId关联。如果输入不清楚或无法分类，将类别设置为'unclassified'。你的回复必须是JSON格式。`
      : `You are an intelligent data entry assistant. Analyze user text, classify it as 'debt' (a new debt), 'collection' (a collection log), or 'negotiation' (a negotiation log), and extract key info. You must associate logs with an existing debtId from the provided list. If the input is unclear or cannot be classified, set the category to 'unclassified'. Your response MUST be a JSON object.`;

    const prompt = lang === 'zh'
      ? `分析以下文本，并根据现有债务列表将其分类并提取数据。现有债务：${JSON.stringify(existingDebts)}\n\n用户输入：“${text}”`
      : `Analyze the following text, classify it, and extract data based on the existing debts list. Existing debts: ${JSON.stringify(existingDebts)}\n\nUser input: "${text}"`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: "Category: 'debt', 'collection', 'negotiation', or 'unclassified'."
        },
        analysis: {
          type: Type.STRING,
          description: "A brief, one-sentence summary of the action taken or why it was unclassified."
        },
        data: {
          type: Type.OBJECT,
          description: "Extracted data. For 'collection' or 'negotiation', debtId MUST be populated from the existing debts list.",
          properties: {
            // Common
            debtId: { type: Type.STRING, description: "ID of the associated existing debt. Required for collection/negotiation." },
            creditor: { type: Type.STRING },
            date: { type: Type.STRING, description: "ISO 8601 format" },
            // Debt specific
            totalAmount: { type: Type.NUMBER },
            remainingAmount: { type: Type.NUMBER },
            apr: { type: Type.NUMBER },
            minPayment: { type: Type.NUMBER },
            dueDate: { type: Type.INTEGER },
            type: { type: Type.STRING, description: "e.g., 'Credit Card', 'Personal Loan'" },
            // Collection specific
            method: { type: Type.STRING, description: "'Phone', 'SMS', 'In-Person', 'Letter'" },
            summary: { type: Type.STRING },
            collectorAttitude: { type: Type.STRING },
            myResponse: { type: Type.STRING },
            collectorId: { type: Type.STRING },
            // Negotiation specific
            myRequest: { type: Type.STRING },
            creditorResponse: { type: Type.STRING },
            outcome: { type: Type.STRING },
            representative: { type: Type.STRING }
          }
        }
      }
    };

    try {
      const response = await this.ai.models.generateContent({
        model: this.MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
        }
      });
      const jsonStr = response.text.trim();
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error('Error in categorizeAndExtract:', error);
      throw new Error('Failed to parse and categorize the input via AI.');
    }
  }
}