import { Request, Response } from 'express';
import { AIService } from '../services/ai.service.js';
import { mockAudits } from '../utils/mockData.js';
import { z } from 'zod';

const requestSchema = z.object({ id_auditoria: z.string().trim().min(1).max(40) });

export class IncidentController {
  static async analyzeSingle(req: Request, res: Response) {
    try {
      const parsed = requestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Informe um id_auditoria válido.' });
      }
      const { id_auditoria } = parsed.data;
      
      // Busca o item dentro do array atualizado de auditorias
      const auditItem = mockAudits.find(item => item.id_auditoria === id_auditoria);

      if (!auditItem) {
        return res.status(404).json({ error: 'Registro de auditoria não localizado.' });
      }

      // Passa o item dentro de um array, pois o evaluateMetrics espera uma lista
      const aiAnalysis = await AIService.evaluateMetrics([auditItem]);
      
      return res.status(200).json({
        dados_origem: auditItem,
        matriz_risco: {
          criticidade: aiAnalysis.nivel_criticidade,
          score_final: aiAnalysis.impacto_score * aiAnalysis.probabilidade_score,
          detalhes: aiAnalysis,
          origem: aiAnalysis.origem
        }
      });
    } catch (error) {
      return res.status(500).json({ error: 'Falha no processamento da Matriz de Risco.' });
    }
  }
}
