export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'API de Análise Preditiva e Auditoria de Checklists com IA',
    version: '1.0.0',
    description: 'Análise de risco corporativo (ISO 31000) a partir de auditorias de checklist, com IA e fallback local.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': {
      get: { summary: 'Health check', responses: { '200': { description: 'API no ar' } } },
    },
    '/risk/analyze': {
      post: {
        summary: 'Analisa o risco de uma auditoria',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['id_auditoria'],
                properties: { id_auditoria: { type: 'string', example: 'AUD-001' } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Matriz de risco calculada' },
          '400': { description: 'id_auditoria inválido' },
          '404': { description: 'Auditoria não localizada' },
        },
      },
    },
    '/board/executive-summary': {
      get: { summary: 'Resumo executivo do board', responses: { '200': { description: 'Visão consolidada' } } },
    },
  },
};

export const swaggerHtml = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>API de Análise Preditiva — Docs</title>
<link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head>
<body><div id="swagger-ui"></div>
<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: '/api/v1/openapi.json', dom_id: '#swagger-ui' });</script>
</body></html>`;
