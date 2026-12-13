# ADR 0001 — Arquitetura e decisões principais

Status: aceito · Data: 2026-12-13

## Contexto

API de auditoria preditiva (ISO 31000) que precisa ser demonstrável publicamente,
persistir dados de verdade e evidenciar práticas de nível pleno: autenticação,
autorização, validação, logs, testes e deploy reproduzível.

## Decisões

1. **PostgreSQL como fonte de verdade, memória como fallback.**
   Com `DATABASE_URL`, auditorias e usuários vivem em tabelas criadas e semeadas
   na inicialização (idempotente, `ON CONFLICT DO NOTHING`). Sem banco, os mesmos
   dados de exemplo rodam em memória — dev e testes sem infraestrutura.
   *Trade-off:* seed em código em vez de ferramenta de migrations; aceitável no
   tamanho atual, migrar para migrations versionadas quando o schema crescer.

2. **JWT HS256 + RBAC por papel mínimo.**
   Login emite JWT (1h) assinado com `JWT_SECRET`; papéis `viewer < auditor < admin`
   protegem rotas por `requireRole`. Senhas com scrypt + salt, comparação em
   tempo constante. `x-api-key` legado continua aceito como admin para integrações.
   *Trade-off:* JWT sem refresh/revogação; expiração curta mitiga.

3. **IA com fallback determinístico.**
   Com `GROQ_API_KEY`, análise via LLM com saída validada por schema (Zod);
   sem chave ou em falha, resposta de fallback explícita (`origem: "fallback"`).
   A API nunca depende da IA para responder.

4. **Validação na borda, erro padronizado.**
   Toda entrada passa por Zod; erros retornam JSON com código estável
   (`validation`, `unauthorized`, `forbidden`, `slot_taken`...), logs JSON
   estruturados e handler central sem vazar stack.

5. **Deploy reproduzível.**
   Dockerfile multi-stage (usuário sem privilégios, healthcheck),
   `docker-compose.yml` com Postgres e healthcheck, CI no GitHub Actions
   (testes + build) e blueprint Render (`render.yaml`) para a demo pública.

## Diagrama (C4 — contêineres)

```mermaid
flowchart LR
  Cliente[Cliente / Swagger] -->|HTTPS + JWT| API[API Express + TypeScript]
  API -->|pg| DB[(PostgreSQL)]
  API -->|opcional| Groq[Groq LLM]
  API -.->|sem chave| Fallback[Fallback determinístico]
```

## Limitações conhecidas

- Usuários demo semeados com senhas públicas (documentadas); em produção,
  defina `ADMIN_EMAIL`/`ADMIN_PASSWORD`/`JWT_SECRET` e remova os demais.
- Sem refresh token nem revogação de JWT.
- Demo no Render free hiberna (primeira requisição ~50s).
- Seed automático em vez de migrations versionadas (ver decisão 1).
