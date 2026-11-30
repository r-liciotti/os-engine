// Aiuti condivisi dai test (non fanno parte del motore).
import { execFileSync } from 'node:child_process';
import path from 'node:path';

// Processi la cui riga di comando contiene `testo` (es. la cartella di un profilo Chrome).
// Mac: `ps`; Windows: `Get-CimInstance Win32_Process` via PowerShell. Restituisce [{ pid, comando }].
export function processiAttivi(testo) {
  if (process.platform === 'win32') {
    const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const cercato = testo.replaceAll("'", "''");
    const script =
      `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Contains('${cercato}') } | ` +
      `ForEach-Object { "$($_.ProcessId)\`t$($_.CommandLine)" }`;
    const out = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', windowsHide: true });
    return righe(out);
  }
  const out = execFileSync('/bin/ps', ['-axww', '-o', 'pid=', '-o', 'command='], { encoding: 'utf8' });
  return out
    .split('\n')
    .map((r) => r.trim().match(/^(\d+)\s+(.*)$/))
    .filter((m) => m && m[2].includes(testo))
    .map((m) => ({ pid: Number(m[1]), comando: m[2] }));
}

function righe(out) {
  return out
    .split(/\r?\n/)
    .filter(Boolean)
    .map((r) => {
      const [pid, ...resto] = r.split('\t');
      return { pid: Number(pid), comando: resto.join('\t') };
    });
}

export const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// Ripete `prova` finché restituisce un valore vero o scade il tempo; restituisce l'ultimo valore.
export async function attendi(prova, ms = 10000, passo = 200) {
  const fine = Date.now() + ms;
  let v = await prova();
  while (!v && Date.now() < fine) {
    await pausa(passo);
    v = await prova();
  }
  return v;
}
