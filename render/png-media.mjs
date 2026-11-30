// PROVA — media di più PNG della stessa dimensione (campioni del mosso da otturatore).
// Decodifica e codifica PNG con il solo zlib di Node: 8 bit per canale, RGB o RGBA, non interlacciati
// (è il formato degli screenshot di Chrome). La media è fatta sui valori sRGB, esattamente come la somma
// "plus-lighter" con opacità 1/N che il mosso farebbe dentro il browser.
import zlib from 'node:zlib';

const FIRMA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const paeth = (a, b, c) => {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

export const decodificaPng = (buf) => {
  if (!buf.subarray(0, 8).equals(FIRMA)) throw new Error('non è un PNG');
  let pos = 8, w, h, canali; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), tipo = buf.toString('latin1', pos + 4, pos + 8), dati = buf.subarray(pos + 8, pos + 8 + len);
    if (tipo === 'IHDR') {
      w = dati.readUInt32BE(0); h = dati.readUInt32BE(4);
      const prof = dati[8], colore = dati[9], interl = dati[12];
      if (prof !== 8 || interl !== 0 || (colore !== 2 && colore !== 6)) throw new Error(`PNG non supportato (profondità ${prof}, colore ${colore}, interlacciato ${interl})`);
      canali = colore === 6 ? 4 : 3;
    } else if (tipo === 'IDAT') idat.push(dati);
    else if (tipo === 'IEND') break;
    pos += 12 + len;
  }
  const grezzo = zlib.inflateSync(Buffer.concat(idat));
  const riga = w * canali, px = Buffer.alloc(riga * h);
  for (let y = 0; y < h; y++) {
    const filtro = grezzo[y * (riga + 1)], src = y * (riga + 1) + 1, dst = y * riga, su = dst - riga;
    for (let x = 0; x < riga; x++) {
      const v = grezzo[src + x];
      const a = x >= canali ? px[dst + x - canali] : 0, b = y > 0 ? px[su + x] : 0, c = x >= canali && y > 0 ? px[su + x - canali] : 0;
      px[dst + x] = filtro === 0 ? v : filtro === 1 ? v + a : filtro === 2 ? v + b : filtro === 3 ? v + ((a + b) >> 1) : v + paeth(a, b, c);
    }
  }
  return { w, h, canali, px };
};

const chunk = (tipo, dati) => {
  const t = Buffer.from(tipo, 'latin1'), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(dati.length); crc.writeUInt32BE(zlib.crc32(Buffer.concat([t, dati])));
  return Buffer.concat([len, t, dati, crc]);
};

export const codificaPng = ({ w, h, canali, px }) => {
  const riga = w * canali, grezzo = Buffer.alloc((riga + 1) * h);
  for (let y = 0; y < h; y++) { // filtro "Sub" su ogni riga: comprime bene e costa poco
    const o = y * (riga + 1), s = y * riga;
    grezzo[o] = 1;
    for (let x = 0; x < riga; x++) grezzo[o + 1 + x] = px[s + x] - (x >= canali ? px[s + x - canali] : 0);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = canali === 4 ? 6 : 2;
  return Buffer.concat([FIRMA, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(grezzo, { level: 1 })), chunk('IEND', Buffer.alloc(0))]);
};

// Accumulatore: si aggiungono i PNG uno alla volta (così non restano tutti in memoria) e alla fine
// si ottiene il PNG medio, arrotondato al valore più vicino.
export const creaMedia = () => {
  let somma = null, forma = null, n = 0;
  return {
    aggiungi(buf) {
      const img = decodificaPng(buf);
      if (!somma) { forma = img; somma = new Uint32Array(img.px.length); }
      else if (img.w !== forma.w || img.h !== forma.h || img.canali !== forma.canali) throw new Error('campioni di dimensioni diverse');
      for (let i = 0; i < img.px.length; i++) somma[i] += img.px[i];
      n++;
    },
    png() {
      const px = Buffer.alloc(somma.length), meta = n >> 1;
      for (let i = 0; i < somma.length; i++) px[i] = Math.floor((somma[i] + meta) / n);
      return codificaPng({ ...forma, px });
    },
  };
};
