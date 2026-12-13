import pg from 'pg';
import { hashPassword, verifyPassword } from './password.js';
import type { Role } from './jwt.js';
import { log } from '../utils/logger.js';

export interface User {
  id: string;
  email: string;
  role: Role;
}

interface StoredUser extends User {
  passwordHash: string;
}

/**
 * Usuários e RBAC.
 * Com DATABASE_URL: tabela users no PostgreSQL, semeada com os usuários demo.
 * Sem banco: os mesmos usuários demo em memória (dev/testes).
 * Senhas demo documentadas no README — troque em produção via variáveis de ambiente.
 */
const DEMO_USERS: Array<{ email: string; password: string; role: Role }> = [
  { email: process.env.ADMIN_EMAIL ?? 'admin@demo.local', password: process.env.ADMIN_PASSWORD ?? 'admin1234', role: 'admin' },
  { email: 'auditor@demo.local', password: 'auditor1234', role: 'auditor' },
  { email: 'viewer@demo.local', password: 'viewer1234', role: 'viewer' },
];

class UsersRepository {
  private pool: pg.Pool | null = null;
  private ready: Promise<void> | null = null;
  private memory: StoredUser[] = DEMO_USERS.map((u, i) => ({
    id: `demo-${i + 1}`,
    email: u.email,
    role: u.role,
    passwordHash: hashPassword(u.password),
  }));

  private init(): Promise<void> {
    if (!process.env.DATABASE_URL) return Promise.resolve();
    if (!this.ready) {
      this.pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
      this.ready = (async () => {
        await this.pool!.query(`
          CREATE TABLE IF NOT EXISTS users (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            email text NOT NULL UNIQUE,
            password_hash text NOT NULL,
            role text NOT NULL CHECK (role IN ('admin','auditor','viewer')),
            created_at timestamptz NOT NULL DEFAULT now()
          )`);
        for (const user of DEMO_USERS) {
          await this.pool!.query(
            `INSERT INTO users (email, password_hash, role) VALUES ($1,$2,$3)
             ON CONFLICT (email) DO NOTHING`,
            [user.email, hashPassword(user.password), user.role],
          );
        }
        log('info', 'users repository: PostgreSQL conectado e semeado');
      })();
    }
    return this.ready;
  }

  async authenticate(email: string, password: string): Promise<User | null> {
    await this.init();
    let stored: StoredUser | undefined;
    if (!this.pool) {
      stored = this.memory.find((u) => u.email === email);
    } else {
      const { rows } = await this.pool.query(
        'SELECT id, email, role, password_hash FROM users WHERE email = $1',
        [email],
      );
      if (rows[0]) {
        stored = { id: rows[0].id, email: rows[0].email, role: rows[0].role, passwordHash: rows[0].password_hash };
      }
    }
    if (!stored || !verifyPassword(password, stored.passwordHash)) return null;
    return { id: stored.id, email: stored.email, role: stored.role };
  }
}

export const usersRepository = new UsersRepository();
