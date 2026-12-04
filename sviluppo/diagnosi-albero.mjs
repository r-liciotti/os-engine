// TEMPORANEO: cosa restituisce alberoProcessi se il pid di un processo di Chrome è il pid (riusato) di un padre morto
// di processi di sistema. Si prende il ParentProcessId di wininit/csrss (smss, uscito subito dopo l'avvio).
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { alberoProcessi, prioritaGrezza } from '../test/aiuto.mjs';

const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const out = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command',
  'Get-CimInstance Win32_Process | Where-Object { $_.Name -in "wininit.exe","csrss.exe" } | ForEach-Object { "$($_.ProcessId)`t$($_.ParentProcessId)`t$($_.Name)" }'], { encoding: 'utf8' });
const padri = [...new Set(out.trim().split(/\r?\n/).map((r) => Number(r.split('\t')[1])))];
console.log(out.trim());
for (const morto of padri) {
  const albero = alberoProcessi(morto).filter((p) => p.pid !== morto);
  console.log(`\nalberoProcessi(${morto}) (padre morto) → ${albero.length} processi; primi 12 con priorità:`);
  for (const p of albero.slice(0, 12)) console.log(`  ${p.pid} priorità ${prioritaGrezza(p.pid)} ${p.comando.slice(0, 80)}`);
}
