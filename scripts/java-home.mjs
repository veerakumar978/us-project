// Finds a JDK that Spring Boot can use, without changing any computer settings.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const MINIMUM = 21;
const javac = process.platform === 'win32' ? 'javac.exe' : 'javac';

function version(home) {
  if (!home || !existsSync(join(home, 'bin', javac)) || !existsSync(join(home, 'release'))) return 0;
  const match = /JAVA_VERSION="(\d+)/.exec(readFileSync(join(home, 'release'), 'utf8'));
  return match ? Number(match[1]) : 0;
}

const children = (dir) => (existsSync(dir) ? readdirSync(dir).map((name) => join(dir, name)) : []);

export function findJavaHome() {
  const candidates = [
    process.env.JAVA_HOME,
    ...children('C:/Program Files/Eclipse Adoptium'),
    ...children('C:/Program Files/Java'),
    ...children('C:/Program Files/Microsoft'),
    ...children(join(homedir(), '.jdks')),
    // The Java extension for VS Code based editors includes a full JDK.
    ...['.antigravity', '.vscode'].flatMap((editor) =>
      children(join(homedir(), editor, 'extensions'))
        .filter((path) => path.includes('redhat.java-'))
        .flatMap((path) => children(join(path, 'jre'))),
    ),
  ];
  const home = candidates.find((path) => version(path) >= MINIMUM);
  if (!home) throw new Error(`No JDK ${MINIMUM} or newer was found. Install one and set JAVA_HOME.`);
  return home;
}
