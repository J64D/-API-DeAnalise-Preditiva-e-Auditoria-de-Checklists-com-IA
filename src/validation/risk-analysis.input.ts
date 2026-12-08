import { z } from 'zod';

export const riskAnalysisInput = z.object({
  id_auditoria: z.string().trim().min(1).max(40),
});
