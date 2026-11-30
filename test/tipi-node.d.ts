// Dichiarazioni minime dei moduli di Node usati dai test (evita la dipendenza da @types/node).
declare module 'node:test' {
  export function test(nome: string, prova: () => void | Promise<void>): void;
}
declare module 'node:assert/strict' {
  const assert: {
    equal(reale: unknown, atteso: unknown, messaggio?: string): void;
    ok(valore: unknown, messaggio?: string): void;
  };
  export default assert;
}
