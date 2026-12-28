// Pilote Godot par le serveur godot-mcp (Coding-Solo, MIT) : node godot_mcp.mjs actions.json
// actions.json : [["outil", {arguments}], ...]   GODOT_MCP = build/index.js   GODOT_PATH = exécutable
// Une action ["attendre", {"secondes": 5}] laisse tourner le projet.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
const srv = spawn('node', [process.env.GODOT_MCP], { stdio: ['pipe', 'pipe', 'inherit'] });
const attente = new Map(); let id = 0;
createInterface({ input: srv.stdout }).on('line', l => { const m = JSON.parse(l); attente.get(m.id)?.(m); attente.delete(m.id); });
const appel = (method, params) => new Promise(ok => { attente.set(++id, ok); srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
await appel('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'phare', version: '1' } });
srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
for (const [nom, args] of JSON.parse(readFileSync(process.argv[2]))) {
	if (nom === 'attendre') { await new Promise(ok => setTimeout(ok, args.secondes * 1000)); continue; }
	const r = await appel('tools/call', { name: nom, arguments: args });
	console.log('>', nom, '\n' + (r.error?.message ?? r.result.content.map(c => c.text).join('\n')).slice(0, 1500));
}
srv.kill(); process.exit(0);
