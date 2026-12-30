import { lookup } from 'node:dns';
import http, { type IncomingMessage } from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';
import { InputError } from './validate.ts';

/**
 * Holt eine Adresse, die ein Nutzer eingegeben hat. Der Server steht im Heimnetz, deshalb sind
 * alle privaten Adressen gesperrt. Geprüft wird die Adresse, zu der wirklich verbunden wird,
 * sonst liesse sich die Sperre mit wechselnden DNS-Antworten umgehen.
 */
const blocked = new BlockList();
for (const [net, bits] of [
	['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
	['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]
] as const) blocked.addSubnet(net, bits, 'ipv4');
const globalV6 = new BlockList();
globalV6.addSubnet('2000::', 3, 'ipv6');
// Übergangsnetze können private IPv4-Adressen enthalten
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16]] as const) blocked.addSubnet(net, bits, 'ipv6');

export function isPublic(ip: string): boolean {
	const kind = isIP(ip);
	if (kind === 4) return !blocked.check(ip, 'ipv4');
	return kind === 6 && globalV6.check(ip, 'ipv6') && !blocked.check(ip, 'ipv6');
}

const safeLookup: LookupFunction = (host, options, done) => {
	lookup(host, { ...options, all: true }, (err, list) => {
		if (err) return done(err, '', 0);
		const ok = list.filter((a) => isPublic(a.address));
		if (!ok.length) return done(Object.assign(new Error('Private Adresse'), { code: 'EPRIVATE' }), '', 0);
		if (options.all) return done(null, ok);
		done(null, ok[0]!.address, ok[0]!.family);
	});
};

const TIMEOUT = 10_000;
export interface Fetched { url: string; type: string; body: Buffer }

function once(url: URL, max: number, accept: string, signal: AbortSignal): Promise<{ res: IncomingMessage; body: Buffer }> {
	return new Promise((resolve, reject) => {
		const req = (url.protocol === 'https:' ? https : http).get(url, {
			lookup: safeLookup, signal, agent: false,
			headers: { accept, 'accept-encoding': 'gzip, br', 'accept-language': 'de-CH,de;q=0.9,en;q=0.5', 'user-agent': 'Mozilla/5.0 (compatible; Linkvorschau)' }
		}, (res) => {
			const chunks: Buffer[] = [];
			let size = 0;
			res.on('data', (c: Buffer) => {
				size += c.length;
				if (size > max) req.destroy(new InputError('Die Seite ist zu gross.'));
				else chunks.push(c);
			});
			res.on('end', () => resolve({ res, body: Buffer.concat(chunks) }));
			res.on('error', reject);
		});
		req.on('error', reject);
	});
}

function unpack(body: Buffer, encoding: string | undefined, max: number) {
	const o = { maxOutputLength: max * 4 };
	if (encoding === 'gzip') return gunzipSync(body, o);
	if (encoding === 'br') return brotliDecompressSync(body, o);
	if (encoding === 'deflate') return inflateSync(body, o);
	return body;
}

export async function fetchPublic(address: string, { max = 3_000_000, accept = 'text/html,application/xhtml+xml' } = {}): Promise<Fetched> {
	const signal = AbortSignal.timeout(TIMEOUT);
	try {
		let url = new URL(address);
		for (let hop = 0; hop < 5; hop++) {
			const host = url.hostname.replace(/^\[|\]$/g, '');
			const port = url.port || (url.protocol === 'https:' ? '443' : '80');
			if (!/^https?:$/.test(url.protocol) || url.username || !['80', '443'].includes(port) || (isIP(host) && !isPublic(host))) throw new InputError('Diese Adresse ist nicht erlaubt.');
			const { res, body } = await once(url, max, accept, signal);
			const status = res.statusCode ?? 0;
			if (status >= 300 && status < 400 && res.headers.location) {
				url = new URL(res.headers.location, url);
				continue;
			}
			if (status !== 200) throw new InputError(status === 404 ? 'Unter dieser Adresse gibt es nichts.' : `Der Shop hat die Anfrage abgelehnt (${status}).`);
			return { url: url.href, type: res.headers['content-type'] ?? '', body: unpack(body, res.headers['content-encoding'], max) };
		}
		throw new InputError('Der Shop leitet zu oft weiter.');
	} catch (e) {
		if (e instanceof InputError) throw e;
		const code = (e as NodeJS.ErrnoException).code;
		if (code === 'EPRIVATE') throw new InputError('Diese Adresse ist nicht erlaubt.');
		if (signal.aborted) throw new InputError('Der Shop antwortet nicht. Versuche es später nochmal.');
		throw new InputError(code === 'ENOTFOUND' || code === 'ERR_INVALID_URL' ? 'Diese Adresse gibt es nicht.' : 'Die Seite konnte nicht geladen werden.');
	}
}
