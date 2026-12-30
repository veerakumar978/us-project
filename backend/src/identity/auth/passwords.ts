import { hash, verify } from '@node-rs/argon2';

// Argon2id with the memory, time and parallelism recommended by OWASP.
const OPTIONS = { algorithm: 2, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (password: string) => hash(password, OPTIONS);

let decoy: Promise<string> | undefined;

/** Takes the same time for an unknown account, so that timing does not reveal who is registered. */
export async function checkPassword(stored: string | undefined, password: string) {
  decoy ??= hashPassword('no account uses this value');
  const matches = await verify(stored ?? (await decoy), password);
  return stored !== undefined && matches;
}

const COMMON = [
  '123456789012',
  '1234567890123',
  '12345678901234',
  '123456123456',
  '123123123123',
  'qwertyuiop12',
  'qwertyuiop123',
  'qwertyqwerty',
  'password1234',
  'password12345',
  'password123456',
  'passwordpassword',
  'iloveyou1234',
  'letmeinletmein',
  'welcome12345',
  'welcome123456',
  'administrator',
  'adminadminadmin',
  'changemechangeme',
  'abcdefghijkl',
  'abcdefghijklm',
  'abc123abc123',
  'correcthorsebatterystaple',
];

/** Explains why a password is easy to guess, or returns null. Length is checked separately. */
export function weakness(password: string, person: { email: string; displayName: string }) {
  const plain = password.toLowerCase().replaceAll(/\s/g, '');
  if (COMMON.includes(plain) || new Set(plain).size < 4) {
    return 'This password is easy to guess. Choose a different one.';
  }
  const [mailbox = ''] = person.email.split('@');
  const own = [person.email, mailbox, person.displayName.toLowerCase().replaceAll(/\s/g, '')];
  if (own.some((text) => text.length >= 4 && plain.replaceAll(text, '').length < 6)) {
    return 'Do not base the password on your name or email.';
  }
  return null;
}
