// Runs a private PostgreSQL server for local development.
// It uses installed PostgreSQL programs, but keeps its own data in .local/ and its
// own port, so any PostgreSQL service already on the computer is not touched.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const local = join(root, '.local');
const data = join(local, 'pgdata');
const envFile = join(root, 'backend', '.env');
const adminFile = join(local, 'db-admin-password');
const port = process.env.DEV_DB_PORT ?? '5440';
const exe = process.platform === 'win32' ? '.exe' : '';

function findBin() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const base = 'C:/Program Files/PostgreSQL';
  if (existsSync(base)) {
    const versions = readdirSync(base)
      .filter((v) => Number(v) >= 17 && existsSync(join(base, v, 'bin', `initdb${exe}`)))
      .sort((a, b) => Number(a) - Number(b));
    if (versions.length) return join(base, versions[0], 'bin');
  }
  return ''; // rely on PATH
}

const bin = findBin();
const program = (name) => (bin ? join(bin, name + exe) : name);

function run(name, args, options = {}) {
  const result = spawnSync(program(name), args, { encoding: 'utf8', ...options });
  if (result.error) {
    throw new Error(`Cannot run ${name}. Install PostgreSQL 17+ or set PG_BIN. ${result.error.message}`);
  }
  return result;
}

function must(name, args, options) {
  const result = run(name, args, options);
  if (result.status !== 0) throw new Error(`${name} failed:\n${result.stderr || result.stdout}`);
  return result;
}

const isRunning = () => existsSync(data) && run('pg_ctl', ['status', '-D', data]).status === 0;
const secret = () => randomBytes(24).toString('base64url');

function sql(database, statement) {
  const env = { ...process.env, PGPASSWORD: readFileSync(adminFile, 'utf8').trim() };
  const args = ['-h', '127.0.0.1', '-p', port, '-U', 'dev_admin', '-d', database];
  // The statement goes through standard input so passwords never appear in the process list.
  return must('psql', [...args, '-v', 'ON_ERROR_STOP=1', '-qAt'], { env, input: statement }).stdout.trim();
}

function initialise() {
  mkdirSync(local, { recursive: true });
  writeFileSync(adminFile, secret(), { mode: 0o600 });
  console.log('Creating the development database cluster...');
  try {
    must('initdb', ['-D', data, '-U', 'dev_admin', `--pwfile=${adminFile}`, '--auth=scram-sha-256',
      '--encoding=UTF8', '--locale=C', '--locale-provider=builtin', '--builtin-locale=C.UTF-8']);
  } catch (error) {
    rmSync(data, { recursive: true, force: true }); // only this script's own half-made folder
    throw error;
  }
}

function readEnv() {
  if (!existsSync(envFile)) return {};
  return Object.fromEntries(
    readFileSync(envFile, 'utf8').split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.startsWith('#'))
      .map((line) => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()]),
  );
}

/** Adds missing settings and keeps existing ones, including passwords. */
function ensureSettings() {
  const current = readEnv();
  const wanted = {
    APP_ENV: 'development',
    APP_SECRET: secret(),
    DEMO_MODE: 'true',
    DEMO_PASSWORD: secret(),
    DB_HOST: '127.0.0.1',
    DB_PORT: port,
    DB_NAME: 'unified_dev',
    DB_TEST_NAME: 'unified_test',
    DB_OWNER_USER: 'unified_owner',
    DB_OWNER_PASSWORD: secret(),
    DB_APP_USER: 'unified_app',
    DB_APP_PASSWORD: secret(),
  };
  const missing = Object.keys(wanted).filter((key) => !current[key]);
  if (missing.length === 0) return;
  const lines = Object.entries({ ...wanted, ...current }).map(([key, value]) => `${key}=${value}`);
  const header = '# Generated for this computer by scripts/dev-db.mjs. Never commit this file.';
  writeFileSync(envFile, [header, ...lines, ''].join('\n'), { mode: 0o600 });
  console.log(`Added local settings to backend/.env: ${missing.join(', ')}`);
}

function ensureDatabases() {
  const env = readEnv();
  const quote = (value) => `'${value.replaceAll("'", "''")}'`;
  for (const role of ['OWNER', 'APP']) {
    const name = env[`DB_${role}_USER`];
    const password = env[`DB_${role}_PASSWORD`];
    if (!/^[a-z_]+$/.test(name ?? '') || !password) throw new Error(`Check DB_${role}_* in backend/.env`);
    const verb = sql('postgres', `select 1 from pg_roles where rolname=${quote(name)}`) ? 'alter' : 'create';
    sql('postgres', `${verb} role ${name} login nosuperuser nocreatedb nocreaterole password ${quote(password)}`);
  }
  for (const database of ['unified_dev', 'unified_test']) {
    if (!sql('postgres', `select 1 from pg_database where datname='${database}'`)) {
      sql('postgres', `create database ${database} owner ${env.DB_OWNER_USER}`);
    }
    sql('postgres', `revoke all on database ${database} from public; grant connect on database ${database} to ${env.DB_APP_USER}`);
  }
}

function start() {
  if (!existsSync(join(data, 'PG_VERSION'))) initialise();
  if (!isRunning()) {
    must('pg_ctl', ['start', '-w', '-D', data, '-l', join(local, 'postgres.log'),
      '-o', `-p ${port} -c listen_addresses=127.0.0.1`], { stdio: 'ignore' });
  }
  ensureSettings();
  ensureDatabases();
  console.log(`Development database is ready on 127.0.0.1:${port}.`);
}

/** Deletes both local databases and creates them empty. */
function reset() {
  start();
  for (const database of ['unified_dev', 'unified_test']) {
    sql('postgres', `drop database if exists ${database} with (force)`);
  }
  ensureDatabases();
  console.log('Local databases are empty. Run "npm run db:migrate" next.');
}

const commands = {
  start,
  reset,
  stop() {
    if (isRunning()) must('pg_ctl', ['stop', '-w', '-m', 'fast', '-D', data], { stdio: 'ignore' });
    console.log('Development database is stopped. Its data is kept in .local/pgdata.');
  },
  status() {
    console.log(isRunning() ? `Running on port ${port}` : 'Stopped');
  },
};

const command = commands[process.argv[2]];
if (!command) {
  console.error('Usage: node scripts/dev-db.mjs start|stop|status|reset');
  process.exit(2);
}
try {
  command();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
