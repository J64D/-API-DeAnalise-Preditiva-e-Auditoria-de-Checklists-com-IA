import assert from 'node:assert/strict';
import test from 'node:test';
import { renderDashboard } from '../src/views/dashboard.template.js';
import { AIService } from '../src/services/ai.service.js';
import { riskAnalysisInput } from '../src/validation/risk-analysis.input.js';

test('risk analysis request requires a bounded audit id', () => {
  assert.deepEqual(riskAnalysisInput.parse({ id_auditoria: ' AUD-2026-001 ' }), { id_auditoria: 'AUD-2026-001' });
  assert.equal(riskAnalysisInput.safeParse({}).success, false);
  assert.equal(riskAnalysisInput.safeParse({ id_auditoria: 'x'.repeat(41) }).success, false);
});

test('AI service returns an explicit deterministic fallback without a key', async () => {
  const originalKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  try {
    const result = await AIService.evaluateMetrics([]);
    assert.equal(result.origem, 'fallback');
    assert.ok(result.impacto_score >= 1 && result.impacto_score <= 5);
    assert.ok(result.probabilidade_score >= 1 && result.probabilidade_score <= 5);
  } finally {
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  }
});

test('dashboard escapes interpolated audit and analysis text', () => {
  const assessment = {
    nivel_criticidade: 'ALTO' as const,
    impacto_score: 4,
    probabilidade_score: 3,
    analise_transversal: '<script>alert(1)</script>',
    acao_preventiva_imediata: 'Ação & revisão',
    origem: 'groq' as const,
  };
  const html = renderDashboard({
    metodologia: '<img src=x>',
    data_analise: '2026-12-08',
    total_nao_conformidades_analisadas: 1,
    criticidade: 'ALTO',
    score_final: 12,
    assessment,
    dados_origem: [{
      id_auditoria: '<script>',
      setor: 'COMPLIANCE',
      item_controle: '<svg onload=alert(1)>',
      evidencia_descrita: 'Falha & teste',
      status: 'NAO_CONFORME',
    }],
  });

  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('Falha &amp; teste'));
});
