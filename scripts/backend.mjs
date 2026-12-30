// Runs a Maven goal for the backend with a suitable JDK.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findJavaHome } from './java-home.mjs';

const cwd = join(dirname(fileURLToPath(import.meta.url)), '..', 'backend');
const windows = process.platform === 'win32';
const goals = process.argv.slice(2);
const env = { ...process.env, JAVA_HOME: findJavaHome() };
// The profile cannot be set in backend/.env, because Spring chooses profiles before reading it.
if (goals.includes('spring-boot:run')) env.SPRING_PROFILES_ACTIVE ??= 'dev';

const child = spawn(windows ? '.\\mvnw.cmd' : './mvnw', ['-B', '-ntp', ...goals], {
  cwd,
  shell: windows,
  stdio: 'inherit',
  env,
});
child.on('exit', (code) => process.exit(code ?? 1));
