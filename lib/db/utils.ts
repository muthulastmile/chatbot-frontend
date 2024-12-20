import { generateId } from 'ai';
import { genSaltSync, hashSync } from 'bcrypt-ts';

// Only use bcrypt-ts on the server side
const isServer = typeof window === 'undefined';

export function generateHashedPassword(password: string) {
  if (!isServer) {
    throw new Error('Password hashing is only available on the server');
  }
  
  const salt = genSaltSync(10);
  const hash = hashSync(password, salt);

  return hash;
}

export function generateDummyPassword() {
  if (!isServer) {
    throw new Error('Password generation is only available on the server');
  }

  const password = generateId(12);
  const hashedPassword = generateHashedPassword(password);

  return hashedPassword;
}
