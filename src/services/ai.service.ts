import axios from 'axios';
import { z } from 'zod';
import { ChecklistAudit } from '../utils/mockData.js';

export interface RiskAnalysisResult {
  nivel_criticidade: "BAIXO" | "MEDIO" | "ALTO" | "CRITICO";
  impacto_score: number;
  probabilidade_score: number;
  analise_transversal: string;
  acao_preventiva_imediata: string;
  origem: 'groq' | 'fallback';
}

const analysisSchema = z.object({
  nivel_criticidade: z.enum(['BAIXO', 'MEDIO', 'ALTO', 'CRITICO']),
  impacto_score: z.number().int().min(1).max(5),
  probabilidade_score: z.number().int().min(1).max(5),
  analise_transversal: z.string().min(1).max(2000),
  acao_preventiva_imediata: z.string().min(1).max(2000),
});

const fallbackAnalysis: RiskAnalysisResult = {
  nivel_criticidade: 'ALTO',
  impacto_score: 4,
  probabilidade_score: 3,
  analise_transversal: 'Falhas simultâneas em TI/Logística e Compliance indicam fragilidade no controle de mudanças operacionais.',
  acao_preventiva_imediata: 'Bloquear atualizações de firmware em produção e revisar logs de aprovações financeiras manuais.',
  origem: 'fallback',
};

export class AIService {
  static async evaluateMetrics(audits: ChecklistAudit[]): Promise<RiskAnalysisResult> {
    const apiKey = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL || 'llama3-8b-8192';
    if (!apiKey) return fallbackAnalysis;
    const systemPrompt = `Você é um motor de análise de risco especialista em ISO 31000.
    Analise a lista de não-conformidades de auditoria e gere uma avaliação consolidada.
    Você DEVE responder estritamente com um objeto JSON válido, seguindo exatamente este esquema, sem nenhum texto extra antes ou depois:
    {
      "nivel_criticidade": "BAIXO" | "MEDIO" | "ALTO" | "CRITICO",
      "impacto_score": 1,
      "probabilidade_score": 1,
      "analise_transversal": "Texto conciso correlacionando os setores afetados",
      "acao_preventiva_imediata": "Ação imediata recomendada focado em governança"
    }`;

    try {
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model,
          response_format: { type: "json_object" },
          temperature: 0.2, // Baixa temperatura garante respostas objetivas e determinísticas
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: JSON.stringify(audits) }
          ]
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 7000
        }
      );

      const content = response.data?.choices?.[0]?.message?.content;
      const parsed = analysisSchema.safeParse(JSON.parse(content));
      if (!parsed.success) return fallbackAnalysis;
      return { ...parsed.data, origem: 'groq' };
    } catch (error) {
      // A origem é devolvida ao cliente para não apresentar o fallback como avaliação da IA.
      console.error('Falha ao obter análise da Groq:', axios.isAxiosError(error) ? error.message : 'resposta inválida');
      return fallbackAnalysis;
    }
  }
}
