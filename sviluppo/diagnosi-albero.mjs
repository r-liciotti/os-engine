// TEMPORANEO: cosa restituisce l'albero dei processi se il pid di un processo di Chrome è il pid (riusato) di un padre
// morto di processi di sistema: il ParentProcessId di wininit/csrss (smss, uscito subito dopo l'avvio).
// Confronto tra l'algoritmo di prima (solo ppid) e alberoProcessi (ppid e orario di avvio).
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { alberoProcessi } from '../test/aiuto.mjs';

const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const ps = (script) => execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8' }).trim();
const tutti = ps('Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId)`t$($_.ParentProcessId)`t$($_.Name)" }')
  .split(/\r?\n/).map((r) => { const [p, pp, n] = r.split('\t'); return { pid: Number(p), ppid: Number(pp), nome: n }; });
const vecchio = (pid) => {
  const albero = new Set([pid]);
  for (let c = true; c;) { c = false; for (const p of tutti) if (albero.has(p.ppid) && !albero.has(p.pid)) { albero.add(p.pid); c = true; } }
  return tutti.filter((p) => albero.has(p.pid));
};
const padri = [...new Set(tutti.filter((p) => ['wininit.exe', 'csrss.exe'].includes(p.nome)).map((p) => p.ppid))];
for (const morto of padri) {
  const chi = tutti.find((p) => p.pid === morto);
  console.log(`pid ${morto} (padre di csrss/wininit): oggi ${chi ? `è ${chi.nome}` : 'libero'}`);
  console.log(`  algoritmo di prima: ${vecchio(morto).length} processi (${vecchio(morto).slice(0, 6).map((p) => p.nome).join(', ')}, …)`);
  console.log(`  alberoProcessi:     ${alberoProcessi(morto).length} processi`);
}
