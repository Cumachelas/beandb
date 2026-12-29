// Von der App und von scripts/user.js gemeinsam genutzt.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = /** @type {(pw: string, salt: Buffer, len: number, opts: import('node:crypto').ScryptOptions) => Promise<Buffer>} */ (
	promisify(scrypt)
);
const OPTS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export const MIN_PASSWORD = 8;

/** @param {string} password */
export async function hashPassword(password) {
	const salt = randomBytes(16);
	return `${salt.toString('hex')}:${(await derive(password, salt, 32, OPTS)).toString('hex')}`;
}

/** @param {string} password @param {string} stored */
export async function verifyPassword(password, stored) {
	const [salt, hash] = stored.split(':');
	return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex'), 32, OPTS), Buffer.from(hash, 'hex'));
}
