function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return out;
}

/**
 * Generates a spec-compliant 1x1 RGBA PNG Data URL with optional uncompressed `tEXt` padding
 * so unit tests can exercise both tiny valid PNGs and heavy (>50 KB) PNG attachments.
 */
export function makeValidTestPngDataUrl(extraPaddingBytes = 0, label = 'scholaros'): string {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = new Uint8Array([
    0, 0, 0, 1, // width = 1
    0, 0, 0, 1, // height = 1
    8, // bit depth
    6, // color type RGBA
    0, // compression
    0, // filter
    0, // interlace
  ]);
  const ihdr = makePngChunk('IHDR', ihdrData);

  const chunks: Uint8Array[] = [signature, ihdr];

  const cleanLabel = label.replace(/[^\x20-\x7e]/g, 'x') || 'scholaros';
  if (extraPaddingBytes > 0 || cleanLabel !== 'scholaros') {
    const keyBytes = Buffer.from('Comment\0', 'ascii');
    const padLen = Math.max(cleanLabel.length, extraPaddingBytes);
    const valBytes = Buffer.alloc(padLen, 'A'.charCodeAt(0));
    Buffer.from(cleanLabel, 'ascii').copy(valBytes, 0, 0, Math.min(cleanLabel.length, padLen));
    const textData = new Uint8Array(keyBytes.length + valBytes.length);
    textData.set(keyBytes, 0);
    textData.set(valBytes, keyBytes.length);
    chunks.push(makePngChunk('tEXt', textData));
  }

  // Valid zlib uncompressed deflate stream for filter=0 + 4 RGBA bytes (255, 0, 128, 255)
  const rawScanline = [0x00, 0xff, 0x00, 0x80, 0xff];
  let s1 = 1;
  let s2 = 0;
  for (const b of rawScanline) {
    s1 = (s1 + b) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  const adler = ((s2 << 16) | s1) >>> 0;
  const zlibPayload = new Uint8Array([
    0x78, 0x01, // zlib CMF/FLG
    0x01, // BFINAL=1, BTYPE=00 (uncompressed)
    0x05, 0x00, // LEN=5
    0xfa, 0xff, // NLEN=~5
    ...rawScanline,
    (adler >>> 24) & 0xff,
    (adler >>> 16) & 0xff,
    (adler >>> 8) & 0xff,
    adler & 0xff,
  ]);
  const idat = makePngChunk('IDAT', zlibPayload);
  const iend = makePngChunk('IEND', new Uint8Array(0));
  chunks.push(idat, iend);

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const pngBytes = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    pngBytes.set(c, pos);
    pos += c.length;
  }

  return `data:image/png;base64,${Buffer.from(pngBytes).toString('base64')}`;
}
