import pg from 'pg';
import { seedAudits, type ChecklistAudit } from '../utils/seedData.js';
import { log } from '../utils/logger.js';

/**
 * Persistência das auditorias.
 * Com DATABASE_URL: PostgreSQL (tabela criada e semeada na inicialização).
 * Sem DATABASE_URL: dados de exemplo em memória (dev/testes).
 */
class AuditsRepository {
  private pool: pg.Pool | null = null;
  private ready: Promise<void> | null = null;
  private memory: ChecklistAudit[] = [...seedAudits];

  private init(): Promise<void> {
    if (!process.env.DATABASE_URL) return Promise.resolve();
    if (!this.ready) {
      this.pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
      this.ready = (async () => {
        await this.pool!.query(`
          CREATE TABLE IF NOT EXISTS audits (
            id_auditoria text PRIMARY KEY,
            setor text NOT NULL CHECK (setor IN ('LOGISTICA','SEGURANCA','COMPLIANCE')),
            item_controle text NOT NULL,
            status text NOT NULL CHECK (status IN ('CONFORME','NAO_CONFORME')),
            evidencia_descrita text NOT NULL,
            data_auditoria date NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now()
          )`);
        for (const audit of seedAudits) {
          await this.pool!.query(
            `INSERT INTO audits (id_auditoria, setor, item_controle, status, evidencia_descrita, data_auditoria)
             VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id_auditoria) DO NOTHING`,
            [audit.id_auditoria, audit.setor, audit.item_controle, audit.status, audit.evidencia_descrita, audit.data_auditoria],
          );
        }
        log('info', 'audits repository: PostgreSQL conectado e semeado');
      })();
    }
    return this.ready;
  }

  async listNonConformities(): Promise<ChecklistAudit[]> {
    await this.init();
    if (!this.pool) return this.memory.filter((a) => a.status === 'NAO_CONFORME');
    const { rows } = await this.pool.query(
      `SELECT id_auditoria, setor, item_controle, status, evidencia_descrita,
              to_char(data_auditoria, 'YYYY-MM-DD') AS data_auditoria
         FROM audits WHERE status = 'NAO_CONFORME' ORDER BY data_auditoria, id_auditoria`,
    );
    return rows as ChecklistAudit[];
  }

  async findById(id: string): Promise<ChecklistAudit | null> {
    await this.init();
    if (!this.pool) return this.memory.find((a) => a.id_auditoria === id) ?? null;
    const { rows } = await this.pool.query(
      `SELECT id_auditoria, setor, item_controle, status, evidencia_descrita,
              to_char(data_auditoria, 'YYYY-MM-DD') AS data_auditoria
         FROM audits WHERE id_auditoria = $1`,
      [id],
    );
    return (rows[0] as ChecklistAudit) ?? null;
  }

  async create(audit: ChecklistAudit): Promise<ChecklistAudit> {
    await this.init();
    if (!this.pool) {
      this.memory.push(audit);
      return audit;
    }
    const { rows } = await this.pool.query(
      `INSERT INTO audits (id_auditoria, setor, item_controle, status, evidencia_descrita, data_auditoria)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id_auditoria, setor, item_controle, status, evidencia_descrita,
                 to_char(data_auditoria, 'YYYY-MM-DD') AS data_auditoria`,
      [audit.id_auditoria, audit.setor, audit.item_controle, audit.status, audit.evidencia_descrita, audit.data_auditoria],
    );
    return rows[0] as ChecklistAudit;
  }

  get persistent(): boolean {
    return Boolean(process.env.DATABASE_URL);
  }
}

export const auditsRepository = new AuditsRepository();
