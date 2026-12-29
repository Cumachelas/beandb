// Nutzer verwalten: npm run user -- add <name> | passwort <name> | liste | entfernen <name>
import { createInterface } from 'node:readline';
import { openDb } from './open-db.js';
import { hashPassword, MIN_PASSWORD } from './password.js';

const [cmd, rawName] = process.argv.slice(2);
const name = rawName?.trim().toLowerCase();

/** @param {string} text @returns {never} */
function fail(text) {
	console.error(text);
	process.exit(1);
}

/** @param {string} prompt @returns {Promise<string>} */
function ask(prompt, hidden = false) {
	const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
	return new Promise((done) => {
		rl.question(prompt, (answer) => {
			rl.close();
			if (hidden && process.stdin.isTTY) process.stdout.write('\n');
			done(answer);
		});
		// Eingabe nicht anzeigen
		if (hidden && process.stdin.isTTY) /** @type {any} */ (rl)._writeToOutput = () => {};
	});
}

async function newPassword() {
	const pw = await ask(`Passwort (mind. ${MIN_PASSWORD} Zeichen): `, true);
	if (pw.length < MIN_PASSWORD) fail('Das Passwort ist zu kurz.');
	return hashPassword(pw);
}

const db = openDb();
const find = () => /** @type {{ id: number } | undefined} */ (db.prepare('SELECT id FROM users WHERE name = ?').get(name));

if (cmd === 'liste') {
	for (const u of /** @type {{ name: string }[]} */ (db.prepare('SELECT name FROM users ORDER BY name').all())) console.log(u.name);
} else if (!name || !['add', 'passwort', 'entfernen'].includes(cmd)) {
	fail('Befehle: add <name> | passwort <name> | liste | entfernen <name>');
} else if (cmd === 'add') {
	if (find()) fail(`„${name}“ gibt es schon.`);
	const hash = await newPassword();
	// Der erste Nutzer verwaltet die anderen in der App
	db.prepare('INSERT INTO users (name, passwordHash, createdAt, isAdmin) SELECT ?, ?, ?, NOT EXISTS (SELECT 1 FROM users)').run(name, hash, Date.now());
	console.log(`Nutzer „${name}“ angelegt.`);
} else {
	const user = find();
	if (!user) fail(`„${name}“ gibt es nicht.`);
	if (cmd === 'passwort') {
		db.prepare('UPDATE users SET passwordHash = ? WHERE id = ?').run(await newPassword(), user.id);
		db.prepare('DELETE FROM sessions WHERE userId = ?').run(user.id);
		console.log('Passwort geändert, alle Geräte abgemeldet.');
	} else {
		const { n } = /** @type {{ n: number }} */ (db.prepare('SELECT count(*) n FROM brews WHERE userId = ?').get(user.id));
		const ok = await ask(`„${name}“ und ${n} Brühungen endgültig löschen? Zum Bestätigen Namen eingeben: `);
		if (ok.trim().toLowerCase() !== name) fail('Abgebrochen.');
		// Fotos an gemeinsamen Kaffees und Herstellern behalten
		db.prepare('UPDATE photos SET userId = (SELECT min(id) FROM users WHERE id <> ?) WHERE userId = ? AND (productId IS NOT NULL OR roasterId IS NOT NULL) AND EXISTS (SELECT 1 FROM users WHERE id <> ?)').run(user.id, user.id, user.id);
		db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
		// Ohne Verwalter könnte niemand mehr Nutzer anlegen
		db.prepare('UPDATE users SET isAdmin = 1 WHERE id = (SELECT min(id) FROM users) AND NOT EXISTS (SELECT 1 FROM users WHERE isAdmin = 1)').run();
		console.log('Gelöscht.');
	}
}
db.close();
