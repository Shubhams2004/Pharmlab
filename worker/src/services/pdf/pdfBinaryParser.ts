/**
 * Pure Worker-compatible ISO-32000 PDF binary parser.
 * Designed for Cloudflare Workers V8 isolates with zero Node/DOM dependencies.
 * Preserves exact 1-based original PDF page order, decompresses FlateDecode/ASCIIHex/ASCII85
 * content streams via standard Web DecompressionStream, parses /Outlines,
 * /ToUnicode CMaps, font encodings, positioned text runs, and /Image XObjects.
 */

export interface PdfRef {
  objNum: number;
  genNum: number;
}

export interface PdfStreamObject {
  dict: Record<string, PdfValue>;
  rawData: Uint8Array;
}

export type PdfValue =
  | null
  | boolean
  | number
  | string
  | PdfRef
  | PdfValue[]
  | { [key: string]: PdfValue }
  | PdfStreamObject;

export interface PositionedTextRun {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontName: string;
}

export interface ExtractedPdfImageMeta {
  objectName: string;
  width: number;
  height: number;
  colorSpace: string | null;
  filterName: string | null;
  rawJpegBytes: Uint8Array | null;
  extractionNote: string;
}

export interface RawParsedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  runs: PositionedTextRun[];
  images: ExtractedPdfImageMeta[];
  warnings: string[];
}

export interface ParsedPdfOutlineItem {
  title: string;
  level: number;
  pageNumber: number | null;
}

export interface ParsedPdfDocumentResult {
  pdfVersion: string;
  pageCount: number;
  outlines: ParsedPdfOutlineItem[];
  pages: RawParsedPdfPage[];
  warnings: string[];
  info: {
    title?: string;
    author?: string;
    subject?: string;
  };
}

const MAX_DECOMPRESSED_STREAM_BYTES = 8 * 1024 * 1024; // 8 MB safety ceiling per stream
const MAX_XREF_TRAVERSAL = 16;

function isStreamObject(val: PdfValue | undefined): val is PdfStreamObject {
  return Boolean(
    val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      'rawData' in val &&
      (val as PdfStreamObject).rawData instanceof Uint8Array
  );
}

function isPdfRef(val: PdfValue | undefined): val is PdfRef {
  return Boolean(
    val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      'objNum' in val &&
      'genNum' in val &&
      !('rawData' in val)
  );
}

function isPdfDict(val: PdfValue | undefined): val is Record<string, PdfValue> {
  return Boolean(
    val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      !('objNum' in val) &&
      !('rawData' in val)
  );
}

function isWhitespace(b: number): boolean {
  return b === 0x00 || b === 0x09 || b === 0x0a || b === 0x0c || b === 0x0d || b === 0x20;
}

function isDelimiter(b: number): boolean {
  return (
    b === 0x28 || // (
    b === 0x29 || // )
    b === 0x3c || // <
    b === 0x3e || // >
    b === 0x5b || // [
    b === 0x5d || // ]
    b === 0x7b || // {
    b === 0x7d || // }
    b === 0x2f || // /
    b === 0x25 // %
  );
}

function readAsciiSlice(bytes: Uint8Array, start: number, end: number): string {
  let out = '';
  const clampedStart = Math.max(0, start);
  const clampedEnd = Math.min(bytes.length, end);
  for (let i = clampedStart; i < clampedEnd; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function indexOfAscii(bytes: Uint8Array, needle: string, fromIndex = 0): number {
  if (needle.length === 0) return fromIndex;
  const first = needle.charCodeAt(0);
  const limit = bytes.length - needle.length;
  for (let i = Math.max(0, fromIndex); i <= limit; i += 1) {
    if (bytes[i] !== first) continue;
    let matched = true;
    for (let j = 1; j < needle.length; j += 1) {
      if (bytes[i + j] !== needle.charCodeAt(j)) {
        matched = false;
        break;
      }
    }
    if (matched) return i;
  }
  return -1;
}

function lastIndexOfAscii(bytes: Uint8Array, needle: string, fromIndex?: number): number {
  const start = Math.min(bytes.length - needle.length, fromIndex ?? bytes.length - needle.length);
  const first = needle.charCodeAt(0);
  for (let i = start; i >= 0; i -= 1) {
    if (bytes[i] !== first) continue;
    let matched = true;
    for (let j = 1; j < needle.length; j += 1) {
      if (bytes[i + j] !== needle.charCodeAt(j)) {
        matched = false;
        break;
      }
    }
    if (matched) return i;
  }
  return -1;
}

class PdfTokenizer {
  public pos: number;
  public readonly bytes: Uint8Array;

  constructor(bytes: Uint8Array, startPos = 0) {
    this.bytes = bytes;
    this.pos = startPos;
  }

  public skipWhitespaceAndComments(): void {
    while (this.pos < this.bytes.length) {
      const b = this.bytes[this.pos];
      if (isWhitespace(b)) {
        this.pos += 1;
        continue;
      }
      if (b === 0x25) {
        // '%' comment until EOL
        while (
          this.pos < this.bytes.length &&
          this.bytes[this.pos] !== 0x0a &&
          this.bytes[this.pos] !== 0x0d
        ) {
          this.pos += 1;
        }
        continue;
      }
      break;
    }
  }

  public peekByte(): number {
    this.skipWhitespaceAndComments();
    return this.pos < this.bytes.length ? this.bytes[this.pos] : -1;
  }

  public readToken(): string | null {
    this.skipWhitespaceAndComments();
    if (this.pos >= this.bytes.length) return null;

    const b = this.bytes[this.pos];
    if (b === 0x3c && this.bytes[this.pos + 1] === 0x3c) {
      this.pos += 2;
      return '<<';
    }
    if (b === 0x3e && this.bytes[this.pos + 1] === 0x3e) {
      this.pos += 2;
      return '>>';
    }
    if (b === 0x5b || b === 0x5d || b === 0x7b || b === 0x7d) {
      this.pos += 1;
      return String.fromCharCode(b);
    }
    if (b === 0x2f) {
      this.pos += 1;
      let name = '/';
      while (this.pos < this.bytes.length) {
        const ch = this.bytes[this.pos];
        if (isWhitespace(ch) || isDelimiter(ch)) break;
        name += String.fromCharCode(ch);
        this.pos += 1;
      }
      return name;
    }

    const start = this.pos;
    while (this.pos < this.bytes.length) {
      const ch = this.bytes[this.pos];
      if (isWhitespace(ch) || isDelimiter(ch)) break;
      this.pos += 1;
    }
    return readAsciiSlice(this.bytes, start, this.pos);
  }

  public readLiteralStringBytes(): Uint8Array {
    // Assumes current byte is '('
    this.pos += 1;
    const out: number[] = [];
    let depth = 1;

    while (this.pos < this.bytes.length && depth > 0) {
      const b = this.bytes[this.pos];
      this.pos += 1;

      if (b === 0x5c) {
        // backslash escape
        if (this.pos >= this.bytes.length) break;
        const esc = this.bytes[this.pos];
        this.pos += 1;
        if (esc === 0x6e) out.push(0x0a); // \n
        else if (esc === 0x72) out.push(0x0d); // \r
        else if (esc === 0x74) out.push(0x09); // \t
        else if (esc === 0x62) out.push(0x08); // \b
        else if (esc === 0x66) out.push(0x0c); // \f
        else if (esc === 0x0d) {
          if (this.bytes[this.pos] === 0x0a) this.pos += 1;
        } else if (esc === 0x0a) {
          // line continuation
        } else if (esc >= 0x30 && esc <= 0x37) {
          // octal \ddd
          let oct = String.fromCharCode(esc);
          for (let i = 0; i < 2 && this.pos < this.bytes.length; i += 1) {
            const d = this.bytes[this.pos];
            if (d >= 0x30 && d <= 0x37) {
              oct += String.fromCharCode(d);
              this.pos += 1;
            } else {
              break;
            }
          }
          out.push(Number.parseInt(oct, 8) & 0xff);
        } else {
          out.push(esc);
        }
      } else if (b === 0x28) {
        depth += 1;
        out.push(b);
      } else if (b === 0x29) {
        depth -= 1;
        if (depth > 0) out.push(b);
      } else {
        out.push(b);
      }
    }

    return new Uint8Array(out);
  }

  public readHexStringBytes(): Uint8Array {
    // Assumes current byte is '<' (and NOT '<<')
    this.pos += 1;
    let hex = '';
    while (this.pos < this.bytes.length) {
      const b = this.bytes[this.pos];
      this.pos += 1;
      if (b === 0x3e) break; // '>'
      if (
        (b >= 0x30 && b <= 0x39) ||
        (b >= 0x41 && b <= 0x46) ||
        (b >= 0x61 && b <= 0x66)
      ) {
        hex += String.fromCharCode(b);
      }
    }
    if (hex.length % 2 === 1) {
      hex += '0';
    }
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i += 1) {
      out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  public parseValue(depth = 0): PdfValue {
    if (depth > 48) return null;
    this.skipWhitespaceAndComments();
    if (this.pos >= this.bytes.length) return null;

    const b = this.bytes[this.pos];

    // Literal string (...)
    if (b === 0x28) {
      return decodePdfTextBytes(this.readLiteralStringBytes());
    }

    // Dictionary << ... >> or Hex String <...>
    if (b === 0x3c) {
      if (this.bytes[this.pos + 1] === 0x3c) {
        this.pos += 2;
        const dict: Record<string, PdfValue> = {};
        while (this.pos < this.bytes.length) {
          this.skipWhitespaceAndComments();
          if (this.bytes[this.pos] === 0x3e && this.bytes[this.pos + 1] === 0x3e) {
            this.pos += 2;
            break;
          }
          const keyTok = this.readToken();
          if (!keyTok || keyTok === '>>') break;
          const key = keyTok.startsWith('/') ? decodePdfName(keyTok) : keyTok;
          const val = this.parseValue(depth + 1);
          dict[key] = val;
        }
        return dict;
      }
      return decodePdfTextBytes(this.readHexStringBytes());
    }

    // Array [ ... ]
    if (b === 0x5b) {
      this.pos += 1;
      const arr: PdfValue[] = [];
      while (this.pos < this.bytes.length) {
        this.skipWhitespaceAndComments();
        if (this.bytes[this.pos] === 0x5d) {
          this.pos += 1;
          break;
        }
        const savedPos = this.pos;
        const val = this.parseValue(depth + 1);
        if (this.pos === savedPos) {
          this.pos += 1;
          break;
        }
        arr.push(val);
      }
      return arr;
    }

    // Name /...
    if (b === 0x2f) {
      const tok = this.readToken() || '/';
      return decodePdfName(tok);
    }

    // Scalar token, keyword, number, or indirect reference 'n g R'
    const tok = this.readToken();
    if (tok === null) return null;
    if (tok === 'null') return null;
    if (tok === 'true') return true;
    if (tok === 'false') return false;

    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(tok)) {
      const num = Number(tok);
      // Look ahead for 'genNum R' if tok is non-negative integer
      if (Number.isInteger(num) && num >= 0 && !tok.includes('.')) {
        const saved = this.pos;
        const genTok = this.readToken();
        if (genTok && /^\d+$/.test(genTok)) {
          const rTok = this.readToken();
          if (rTok === 'R') {
            return { objNum: num, genNum: Number.parseInt(genTok, 10) };
          }
        }
        this.pos = saved;
      }
      return num;
    }

    return tok;
  }
}

function decodePdfName(raw: string): string {
  const body = raw.startsWith('/') ? raw.slice(1) : raw;
  return body.replace(/#([0-9a-fA-F]{2})/g, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16))
  );
}

function decodePdfTextBytes(bytes: Uint8Array): string {
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    // UTF-16BE
    let out = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      const code = (bytes[i] << 8) | bytes[i + 1];
      if (code !== 0) out += String.fromCharCode(code);
    }
    return out;
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += String.fromCharCode(WIN_ANSI_MAP[bytes[i]] ?? bytes[i]);
  }
  return out;
}

// WinAnsiEncoding 0x80..0x9F Unicode mapping (0x00..0x7F and 0xA0..0xFF match Latin-1)
const WIN_ANSI_MAP: Record<number, number> = {
  0x80: 0x20ac,
  0x82: 0x201a,
  0x83: 0x0192,
  0x84: 0x201e,
  0x85: 0x2026,
  0x86: 0x2020,
  0x87: 0x2021,
  0x88: 0x02c6,
  0x89: 0x2030,
  0x8a: 0x0160,
  0x8b: 0x2039,
  0x8c: 0x0152,
  0x8e: 0x017d,
  0x91: 0x2018,
  0x92: 0x2019,
  0x93: 0x201c,
  0x94: 0x201d,
  0x95: 0x2022,
  0x96: 0x2013,
  0x97: 0x2014,
  0x98: 0x02dc,
  0x99: 0x2122,
  0x9a: 0x0161,
  0x9b: 0x203a,
  0x9c: 0x0153,
  0x9e: 0x017e,
  0x9f: 0x0178,
};

async function decompressWithWebStream(
  data: Uint8Array,
  format: 'deflate' | 'deflate-raw'
): Promise<Uint8Array> {
  const ds = new DecompressionStream(format);
  const writer = ds.writable.getWriter();
  writer.write(data as BufferSource).catch(() => undefined);
  writer.close().catch(() => undefined);

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > MAX_DECOMPRESSED_STREAM_BYTES) {
      await reader.cancel().catch(() => undefined);
      throw new Error('Decompressed PDF stream exceeded maximum allowed size.');
    }
    chunks.push(value);
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

async function decodeFlateStream(raw: Uint8Array): Promise<Uint8Array> {
  try {
    return await decompressWithWebStream(raw, 'deflate');
  } catch {
    return await decompressWithWebStream(raw, 'deflate-raw');
  }
}

function decodeAsciiHex(raw: Uint8Array): Uint8Array {
  let hex = '';
  for (let i = 0; i < raw.length; i += 1) {
    const b = raw[i];
    if (b === 0x3e) break; // '>'
    if (
      (b >= 0x30 && b <= 0x39) ||
      (b >= 0x41 && b <= 0x46) ||
      (b >= 0x61 && b <= 0x66)
    ) {
      hex += String.fromCharCode(b);
    }
  }
  if (hex.length % 2 === 1) hex += '0';
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function decodeAscii85(raw: Uint8Array): Uint8Array {
  const out: number[] = [];
  const tuple: number[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (isWhitespace(ch)) continue;
    if (ch === 0x7e && raw[i + 1] === 0x3e) break; // ~>
    if (ch === 0x7a && tuple.length === 0) {
      out.push(0, 0, 0, 0);
      continue;
    }
    if (ch >= 0x21 && ch <= 0x75) {
      tuple.push(ch - 33);
      if (tuple.length === 5) {
        let val = 0;
        for (let k = 0; k < 5; k += 1) {
          val = val * 85 + tuple[k];
        }
        out.push((val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff);
        tuple.length = 0;
      }
    }
  }
  if (tuple.length > 1) {
    const count = tuple.length;
    while (tuple.length < 5) tuple.push(84);
    let val = 0;
    for (let k = 0; k < 5; k += 1) val = val * 85 + tuple[k];
    const bytes = [(val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff];
    for (let k = 0; k < count - 1; k += 1) out.push(bytes[k]);
  }
  return new Uint8Array(out);
}

function applyPngPredictor(data: Uint8Array, columns: number, colors = 1, bitsPerComp = 8): Uint8Array {
  const bpp = Math.max(1, Math.ceil((colors * bitsPerComp) / 8));
  const rowBytes = Math.ceil((columns * colors * bitsPerComp) / 8);
  const stride = rowBytes + 1;
  if (stride <= 1 || data.length < stride) return data;

  const numRows = Math.floor(data.length / stride);
  const out = new Uint8Array(numRows * rowBytes);

  for (let r = 0; r < numRows; r += 1) {
    const filter = data[r * stride];
    const srcOffset = r * stride + 1;
    const dstOffset = r * rowBytes;

    for (let x = 0; x < rowBytes; x += 1) {
      const raw = data[srcOffset + x];
      const left = x >= bpp ? out[dstOffset + x - bpp] : 0;
      const up = r > 0 ? out[dstOffset - rowBytes + x] : 0;
      const upLeft = r > 0 && x >= bpp ? out[dstOffset - rowBytes + x - bpp] : 0;

      let recon = raw;
      if (filter === 1) recon = (raw + left) & 0xff;
      else if (filter === 2) recon = (raw + up) & 0xff;
      else if (filter === 3) recon = (raw + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        const pr = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        recon = (raw + pr) & 0xff;
      }
      out[dstOffset + x] = recon;
    }
  }
  return out;
}

class PdfObjectResolver {
  private readonly bytes: Uint8Array;
  private readonly offsets = new Map<number, number>();
  private readonly objStreamLocations = new Map<number, { streamObjNum: number; index: number }>();
  private readonly objectCache = new Map<number, PdfValue>();
  private readonly objStmCache = new Map<number, Map<number, PdfValue>>();
  public readonly trailer: Record<string, PdfValue>;
  public readonly warnings: string[] = [];

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.trailer = {};
  }

  public async initialize(): Promise<void> {
    const tailWindowStart = Math.max(0, this.bytes.length - 4096);
    const tailText = readAsciiSlice(this.bytes, tailWindowStart, this.bytes.length);
    const startXrefMatch = /startxref\s+(\d+)/g;
    let lastMatch: RegExpExecArray | null = null;
    let m: RegExpExecArray | null;
    while ((m = startXrefMatch.exec(tailText)) !== null) {
      lastMatch = m;
    }

    if (lastMatch) {
      let xrefOffset = Number.parseInt(lastMatch[1], 10);
      let steps = 0;
      const visited = new Set<number>();

      while (
        Number.isFinite(xrefOffset) &&
        xrefOffset >= 0 &&
        xrefOffset < this.bytes.length &&
        !visited.has(xrefOffset) &&
        steps < MAX_XREF_TRAVERSAL
      ) {
        visited.add(xrefOffset);
        steps += 1;
        const nextPrev = await this.parseXrefAt(xrefOffset);
        if (nextPrev === null) break;
        xrefOffset = nextPrev;
      }
    }

    // Always supplement via regex scan if trailer Root isn't resolved yet (handles linear/repaired PDFs)
    if (!this.trailer.Root || this.offsets.size === 0) {
      this.scanIndirectObjectsFallback();
    }
  }

  private async parseXrefAt(offset: number): Promise<number | null> {
    const tok = new PdfTokenizer(this.bytes, offset);
    tok.skipWhitespaceAndComments();
    const head = readAsciiSlice(this.bytes, tok.pos, tok.pos + 4);

    if (head === 'xref') {
      tok.pos += 4;
      while (tok.pos < this.bytes.length) {
        tok.skipWhitespaceAndComments();
        const peek = readAsciiSlice(this.bytes, tok.pos, tok.pos + 7);
        if (peek.startsWith('trailer')) {
          tok.pos += 7;
          const tr = tok.parseValue();
          if (isPdfDict(tr)) {
            this.mergeTrailer(tr);
            return typeof tr.Prev === 'number' ? tr.Prev : null;
          }
          return null;
        }

        const startTok = tok.readToken();
        const countTok = tok.readToken();
        if (!startTok || !countTok || !/^\d+$/.test(startTok) || !/^\d+$/.test(countTok)) {
          break;
        }
        const startObj = Number.parseInt(startTok, 10);
        const count = Number.parseInt(countTok, 10);

        for (let i = 0; i < count; i += 1) {
          tok.skipWhitespaceAndComments();
          const offTok = tok.readToken();
          const genTok = tok.readToken();
          const flagTok = tok.readToken();
          if (!offTok || !genTok || !flagTok) break;
          if (flagTok === 'n') {
            const objNum = startObj + i;
            if (!this.offsets.has(objNum)) {
              this.offsets.set(objNum, Number.parseInt(offTok, 10));
            }
          }
        }
      }
      return null;
    }

    // PDF 1.5+ Cross-Reference Stream
    const xrefStreamObj = await this.readObjectAtOffset(offset);
    if (isStreamObject(xrefStreamObj) && xrefStreamObj.dict.Type === 'XRef') {
      this.mergeTrailer(xrefStreamObj.dict);
      const decoded = await this.decodeStreamBytes(xrefStreamObj);
      const wArr = Array.isArray(xrefStreamObj.dict.W) ? xrefStreamObj.dict.W : [];
      if (wArr.length >= 3) {
        const w0 = Number(wArr[0]) || 0;
        const w1 = Number(wArr[1]) || 0;
        const w2 = Number(wArr[2]) || 0;
        const entryLen = w0 + w1 + w2;
        const size = typeof xrefStreamObj.dict.Size === 'number' ? xrefStreamObj.dict.Size : 0;
        const indexArr = Array.isArray(xrefStreamObj.dict.Index)
          ? xrefStreamObj.dict.Index.map((n) => Number(n))
          : [0, size];

        let cursor = 0;
        for (let p = 0; p + 1 < indexArr.length; p += 2) {
          const firstObj = indexArr[p];
          const count = indexArr[p + 1];
          for (let k = 0; k < count && cursor + entryLen <= decoded.length; k += 1) {
            const type = w0 === 0 ? 1 : readBigEndianUint(decoded, cursor, w0);
            const f1 = readBigEndianUint(decoded, cursor + w0, w1);
            const f2 = readBigEndianUint(decoded, cursor + w0 + w1, w2);
            const objNum = firstObj + k;
            if (type === 1 && !this.offsets.has(objNum)) {
              this.offsets.set(objNum, f1);
            } else if (type === 2 && !this.objStreamLocations.has(objNum)) {
              this.objStreamLocations.set(objNum, { streamObjNum: f1, index: f2 });
            }
            cursor += entryLen;
          }
        }
      }
      return typeof xrefStreamObj.dict.Prev === 'number' ? xrefStreamObj.dict.Prev : null;
    }

    return null;
  }

  private mergeTrailer(tr: Record<string, PdfValue>): void {
    if (!this.trailer.Root && tr.Root) this.trailer.Root = tr.Root;
    if (!this.trailer.Info && tr.Info) this.trailer.Info = tr.Info;
    if (!this.trailer.Encrypt && tr.Encrypt) this.trailer.Encrypt = tr.Encrypt;
  }

  private scanIndirectObjectsFallback(): void {
    // Scan for "n g obj" markers cleanly
    const text = readAsciiSlice(this.bytes, 0, Math.min(this.bytes.length, 16 * 1024 * 1024));
    const objRegex = /(?:^|[\r\n])\s*(\d+)\s+(\d+)\s+obj\b/g;
    let m: RegExpExecArray | null;
    while ((m = objRegex.exec(text)) !== null) {
      const objNum = Number.parseInt(m[1], 10);
      const startOffset = m.index + (m[0][0] === '\r' || m[0][0] === '\n' ? 1 : 0);
      if (!this.offsets.has(objNum)) {
        this.offsets.set(objNum, startOffset);
      }
    }

    if (!this.trailer.Root) {
      const rootMatch = text.match(/\/Root\s+(\d+)\s+(\d+)\s+R/);
      if (rootMatch) {
        this.trailer.Root = {
          objNum: Number.parseInt(rootMatch[1], 10),
          genNum: Number.parseInt(rootMatch[2], 10),
        };
      }
    }
    if (!this.trailer.Encrypt && /\/Encrypt\s+\d+\s+\d+\s+R/.test(text)) {
      this.trailer.Encrypt = true;
    }
  }

  public async getObject(val: PdfValue | undefined): Promise<PdfValue | undefined> {
    if (!isPdfRef(val)) return val;
    return this.resolveObjNum(val.objNum);
  }

  public async resolveObjNum(objNum: number): Promise<PdfValue | undefined> {
    if (this.objectCache.has(objNum)) {
      return this.objectCache.get(objNum);
    }

    const offset = this.offsets.get(objNum);
    if (offset !== undefined) {
      const parsed = await this.readObjectAtOffset(offset);
      this.objectCache.set(objNum, parsed ?? null);
      return parsed;
    }

    const stmLoc = this.objStreamLocations.get(objNum);
    if (stmLoc) {
      const loaded = await this.loadObjectStream(stmLoc.streamObjNum);
      const item = loaded.get(objNum);
      if (item !== undefined) {
        this.objectCache.set(objNum, item);
        return item;
      }
    }

    return undefined;
  }

  private async loadObjectStream(streamObjNum: number): Promise<Map<number, PdfValue>> {
    const existing = this.objStmCache.get(streamObjNum);
    if (existing) return existing;

    const map = new Map<number, PdfValue>();
    this.objStmCache.set(streamObjNum, map);

    const stmObj = await this.resolveObjNum(streamObjNum);
    if (!isStreamObject(stmObj) || stmObj.dict.Type !== 'ObjStm') {
      return map;
    }

    const decoded = await this.decodeStreamBytes(stmObj);
    const n = typeof stmObj.dict.N === 'number' ? stmObj.dict.N : 0;
    const first = typeof stmObj.dict.First === 'number' ? stmObj.dict.First : 0;
    if (n <= 0 || first <= 0 || first >= decoded.length) return map;

    const headerTok = new PdfTokenizer(decoded.subarray(0, first), 0);
    const pairs: Array<{ objNum: number; relOffset: number }> = [];
    for (let i = 0; i < n; i += 1) {
      const oTok = headerTok.readToken();
      const offTok = headerTok.readToken();
      if (!oTok || !offTok) break;
      pairs.push({
        objNum: Number.parseInt(oTok, 10),
        relOffset: Number.parseInt(offTok, 10),
      });
    }

    for (const pair of pairs) {
      const itemStart = first + pair.relOffset;
      if (itemStart >= 0 && itemStart < decoded.length) {
        const valTok = new PdfTokenizer(decoded, itemStart);
        map.set(pair.objNum, valTok.parseValue());
      }
    }
    return map;
  }

  private async readObjectAtOffset(offset: number): Promise<PdfValue | undefined> {
    const tok = new PdfTokenizer(this.bytes, offset);
    const numTok = tok.readToken();
    const genTok = tok.readToken();
    const objKw = tok.readToken();
    if (!numTok || !genTok || objKw !== 'obj') {
      return undefined;
    }

    const val = tok.parseValue();
    const saved = tok.pos;
    const nextTok = tok.readToken();
    if (nextTok === 'stream' && isPdfDict(val)) {
      // Advance past single EOL after 'stream'
      let streamStart = tok.pos;
      if (this.bytes[streamStart] === 0x0d && this.bytes[streamStart + 1] === 0x0a) {
        streamStart += 2;
      } else if (this.bytes[streamStart] === 0x0a || this.bytes[streamStart] === 0x0d) {
        streamStart += 1;
      }

      let declaredLength: number | null = null;
      if (typeof val.Length === 'number') {
        declaredLength = val.Length;
      } else if (isPdfRef(val.Length)) {
        const resolvedLen = await this.resolveObjNum(val.Length.objNum);
        if (typeof resolvedLen === 'number') declaredLength = resolvedLen;
      }

      let streamEnd =
        declaredLength !== null &&
        declaredLength >= 0 &&
        streamStart + declaredLength <= this.bytes.length
          ? streamStart + declaredLength
          : -1;

      if (streamEnd < 0) {
        const endIdx = indexOfAscii(this.bytes, 'endstream', streamStart);
        streamEnd = endIdx >= 0 ? endIdx : streamStart;
      }

      // Trim trailing newline if fallback scanned
      while (
        declaredLength === null &&
        streamEnd > streamStart &&
        (this.bytes[streamEnd - 1] === 0x0a || this.bytes[streamEnd - 1] === 0x0d)
      ) {
        streamEnd -= 1;
      }

      return {
        dict: val,
        rawData: this.bytes.subarray(streamStart, streamEnd),
      };
    }

    tok.pos = saved;
    return val;
  }

  public async decodeStreamBytes(stream: PdfStreamObject): Promise<Uint8Array> {
    const rawFilter = stream.dict.Filter;
    const filters: string[] = Array.isArray(rawFilter)
      ? rawFilter.filter((f): f is string => typeof f === 'string')
      : typeof rawFilter === 'string'
        ? [rawFilter]
        : [];

    let data = stream.rawData;
    for (const filter of filters) {
      if (filter === 'FlateDecode' || filter === 'Fl') {
        data = await decodeFlateStream(data);
        const dp = await this.getObject(stream.dict.DecodeParms);
        const parms = isPdfDict(dp)
          ? dp
          : Array.isArray(dp) && isPdfDict(dp[0])
            ? dp[0]
            : null;
        if (parms && typeof parms.Predictor === 'number' && parms.Predictor >= 10) {
          const cols = typeof parms.Columns === 'number' ? parms.Columns : 1;
          const colors = typeof parms.Colors === 'number' ? parms.Colors : 1;
          const bpc = typeof parms.BitsPerComponent === 'number' ? parms.BitsPerComponent : 8;
          data = applyPngPredictor(data, cols, colors, bpc);
        }
      } else if (filter === 'ASCIIHexDecode' || filter === 'AHx') {
        data = decodeAsciiHex(data);
      } else if (filter === 'ASCII85Decode' || filter === 'A85') {
        data = decodeAscii85(data);
      } else if (filter === 'DCTDecode') {
        // JPEG binary payload; do not try to text-decode as compressed text stream
        return data;
      } else {
        throw new Error(`Unsupported stream compression filter '${filter}'.`);
      }
    }
    return data;
  }
}

function readBigEndianUint(bytes: Uint8Array, offset: number, width: number): number {
  let val = 0;
  for (let i = 0; i < width; i += 1) {
    val = val * 256 + bytes[offset + i];
  }
  return val;
}

interface FontDecoder {
  mapBytes: (raw: Uint8Array) => string;
}

function parseToUnicodeCMap(cmapText: string): Map<number, string> {
  const map = new Map<number, string>();

  const bfCharRegex = /beginbfchar([\s\S]*?)endbfchar/g;
  let m: RegExpExecArray | null;
  while ((m = bfCharRegex.exec(cmapText)) !== null) {
    const pairRegex = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g;
    let p: RegExpExecArray | null;
    while ((p = pairRegex.exec(m[1])) !== null) {
      const code = Number.parseInt(p[1], 16);
      const uni = hexToUtf16String(p[2]);
      map.set(code, uni);
    }
  }

  const bfRangeRegex = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((m = bfRangeRegex.exec(cmapText)) !== null) {
    const lineRegex = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(?:<([0-9a-fA-F]+)>|\[([^\]]+)\])/g;
    let r: RegExpExecArray | null;
    while ((r = lineRegex.exec(m[1])) !== null) {
      const start = Number.parseInt(r[1], 16);
      const end = Number.parseInt(r[2], 16);
      if (end - start > 512) continue;
      if (r[3]) {
        const baseUni = Number.parseInt(r[3], 16);
        for (let code = start; code <= end; code += 1) {
          map.set(code, String.fromCodePoint(baseUni + (code - start)));
        }
      } else if (r[4]) {
        const items = r[4].match(/<([0-9a-fA-F]+)>/g) || [];
        items.forEach((hexItem, idx) => {
          const clean = hexItem.slice(1, -1);
          if (start + idx <= end) {
            map.set(start + idx, hexToUtf16String(clean));
          }
        });
      }
    }
  }

  return map;
}

function hexToUtf16String(hex: string): string {
  let out = '';
  for (let i = 0; i + 3 < hex.length; i += 4) {
    const code = Number.parseInt(hex.slice(i, i + 4), 16);
    if (code !== 0) out += String.fromCharCode(code);
  }
  if (out.length === 0 && hex.length >= 2) {
    out = String.fromCharCode(Number.parseInt(hex, 16));
  }
  return out;
}

async function buildFontDecoders(
  resolver: PdfObjectResolver,
  fontsDict: Record<string, PdfValue> | null
): Promise<Map<string, FontDecoder>> {
  const decoders = new Map<string, FontDecoder>();
  if (!fontsDict) return decoders;

  for (const [fontName, fontRef] of Object.entries(fontsDict)) {
    const fontObj = await resolver.getObject(fontRef);
    if (!isPdfDict(fontObj)) continue;

    let toUnicodeMap: Map<number, string> | null = null;
    if (fontObj.ToUnicode) {
      try {
        const cmapStream = await resolver.getObject(fontObj.ToUnicode);
        if (isStreamObject(cmapStream)) {
          const decoded = await resolver.decodeStreamBytes(cmapStream);
          const cmapText = new TextDecoder('latin1').decode(decoded);
          toUnicodeMap = parseToUnicodeCMap(cmapText);
        }
      } catch {
        // fallback cleanly to encoding map
      }
    }

    const isIdentityTwoByte =
      fontObj.Encoding === 'Identity-H' ||
      fontObj.Encoding === 'Identity-V' ||
      fontObj.Subtype === 'Type0';

    const customDiffs = new Map<number, string>();
    const encObj = await resolver.getObject(fontObj.Encoding);
    if (isPdfDict(encObj) && Array.isArray(encObj.Differences)) {
      let codeCursor = 0;
      for (const entry of encObj.Differences) {
        if (typeof entry === 'number') {
          codeCursor = entry;
        } else if (typeof entry === 'string') {
          const glyphChar = GLYPH_NAME_TO_CHAR[entry];
          if (glyphChar) {
            customDiffs.set(codeCursor, glyphChar);
          }
          codeCursor += 1;
        }
      }
    }

    decoders.set(fontName, {
      mapBytes(raw: Uint8Array): string {
        if (toUnicodeMap && toUnicodeMap.size > 0) {
          if (isIdentityTwoByte && raw.length % 2 === 0) {
            let out = '';
            for (let i = 0; i < raw.length; i += 2) {
              const code = (raw[i] << 8) | raw[i + 1];
              out += toUnicodeMap.get(code) ?? (code >= 32 ? String.fromCharCode(code) : '');
            }
            return out;
          }
          let out = '';
          for (let i = 0; i < raw.length; i += 1) {
            const b = raw[i];
            out += toUnicodeMap.get(b) ?? String.fromCharCode(WIN_ANSI_MAP[b] ?? b);
          }
          return out;
        }

        let out = '';
        for (let i = 0; i < raw.length; i += 1) {
          const b = raw[i];
          out += customDiffs.get(b) ?? String.fromCharCode(WIN_ANSI_MAP[b] ?? b);
        }
        return out;
      },
    });
  }

  return decoders;
}

const GLYPH_NAME_TO_CHAR: Record<string, string> = {
  space: ' ',
  hyphen: '-',
  endash: '–',
  emdash: '—',
  bullet: '•',
  periodcentered: '·',
  degree: '°',
  plusminus: '±',
  multiply: '×',
  divide: '÷',
  mu: 'µ',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  quotesingle: "'",
  quotedblleft: '“',
  quotedblright: '”',
  quoteleft: '‘',
  quoteright: '’',
  fi: 'fi',
  fl: 'fl',
};

type ContentOperand =
  | { kind: 'num'; value: number }
  | { kind: 'name'; value: string }
  | { kind: 'bytes'; value: Uint8Array }
  | { kind: 'array'; value: ContentOperand[] };

function parseContentStreamTextRuns(
  streamBytes: Uint8Array,
  fontDecoders: Map<string, FontDecoder>
): PositionedTextRun[] {
  const runs: PositionedTextRun[] = [];
  const stack: ContentOperand[] = [];
  const tok = new PdfTokenizer(streamBytes, 0);

  let inTextObject = false;
  let tmE = 0; // current text x
  let tmF = 0; // current text y
  let lineE = 0; // text line start x
  let lineF = 0; // text line start y
  let leading = 0;
  let fontSize = 11;
  let fontName = 'F1';
  let textMatrixScale = 1;

  const decodeOperandBytes = (raw: Uint8Array): string => {
    const decoder = fontDecoders.get(fontName);
    if (decoder) return decoder.mapBytes(raw);
    return decodePdfTextBytes(raw);
  };

  const emitText = (text: string) => {
    const cleaned = text.replace(/\u0000/g, '');
    if (!cleaned.trim() && cleaned !== ' ') return;
    const effectiveSize = Math.abs(fontSize * textMatrixScale) || fontSize || 11;
    runs.push({
      text: cleaned,
      x: tmE,
      y: tmF,
      fontSize: Number(effectiveSize.toFixed(2)),
      fontName,
    });
    // Advance estimated X cursor based on glyph count
    tmE += cleaned.length * effectiveSize * 0.48;
  };

  const popNum = (fallback = 0): number => {
    const item = stack.pop();
    return item && item.kind === 'num' ? item.value : fallback;
  };

  while (tok.pos < streamBytes.length) {
    const b = tok.peekByte();
    if (b === -1) break;

    if (b === 0x28) {
      stack.push({ kind: 'bytes', value: tok.readLiteralStringBytes() });
      continue;
    }

    if (b === 0x3c && streamBytes[tok.pos + 1] !== 0x3c) {
      stack.push({ kind: 'bytes', value: tok.readHexStringBytes() });
      continue;
    }

    if (b === 0x5b) {
      tok.pos += 1;
      const arr: ContentOperand[] = [];
      while (tok.pos < streamBytes.length) {
        const innerByte = tok.peekByte();
        if (innerByte === -1) break;
        if (innerByte === 0x5d) {
          tok.pos += 1;
          break;
        }
        if (innerByte === 0x28) {
          arr.push({ kind: 'bytes', value: tok.readLiteralStringBytes() });
        } else if (innerByte === 0x3c && streamBytes[tok.pos + 1] !== 0x3c) {
          arr.push({ kind: 'bytes', value: tok.readHexStringBytes() });
        } else {
          const innerTok = tok.readToken();
          if (innerTok && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(innerTok)) {
            arr.push({ kind: 'num', value: Number(innerTok) });
          } else if (innerTok === null) {
            break;
          }
        }
      }
      stack.push({ kind: 'array', value: arr });
      continue;
    }

    if (b === 0x3c && streamBytes[tok.pos + 1] === 0x3c) {
      // Inline dictionary (skip gracefully)
      tok.parseValue();
      continue;
    }

    const token = tok.readToken();
    if (token === null) break;

    if (token.startsWith('/')) {
      stack.push({ kind: 'name', value: decodePdfName(token) });
      continue;
    }

    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(token)) {
      stack.push({ kind: 'num', value: Number(token) });
      continue;
    }

    // Operator execution
    switch (token) {
      case 'BT':
        inTextObject = true;
        tmE = 0;
        tmF = 0;
        lineE = 0;
        lineF = 0;
        textMatrixScale = 1;
        stack.length = 0;
        break;
      case 'ET':
        inTextObject = false;
        stack.length = 0;
        break;
      case 'Tf': {
        const sz = popNum(11);
        const fOp = stack.pop();
        if (fOp && fOp.kind === 'name') fontName = fOp.value;
        if (sz > 0) fontSize = sz;
        stack.length = 0;
        break;
      }
      case 'TL': {
        leading = popNum(0);
        stack.length = 0;
        break;
      }
      case 'Tm': {
        const f = popNum(0);
        const e = popNum(0);
        const d = popNum(1);
        const c = popNum(0);
        const _b = popNum(0);
        const a = popNum(1);
        tmE = e;
        tmF = f;
        lineE = e;
        lineF = f;
        textMatrixScale = Math.max(Math.hypot(a, _b), Math.hypot(c, d)) || 1;
        stack.length = 0;
        break;
      }
      case 'TD': {
        const ty = popNum(0);
        const tx = popNum(0);
        leading = -ty;
        lineE += tx;
        lineF += ty;
        tmE = lineE;
        tmF = lineF;
        stack.length = 0;
        break;
      }
      case 'Td': {
        const ty = popNum(0);
        const tx = popNum(0);
        lineE += tx;
        lineF += ty;
        tmE = lineE;
        tmF = lineF;
        stack.length = 0;
        break;
      }
      case 'T*': {
        lineF -= leading || fontSize * 1.2;
        tmE = lineE;
        tmF = lineF;
        stack.length = 0;
        break;
      }
      case 'Tj': {
        const op = stack.pop();
        if (inTextObject && op && op.kind === 'bytes') {
          emitText(decodeOperandBytes(op.value));
        }
        stack.length = 0;
        break;
      }
      case "'": {
        const op = stack.pop();
        lineF -= leading || fontSize * 1.2;
        tmE = lineE;
        tmF = lineF;
        if (inTextObject && op && op.kind === 'bytes') {
          emitText(decodeOperandBytes(op.value));
        }
        stack.length = 0;
        break;
      }
      case '"': {
        const op = stack.pop();
        popNum(0);
        popNum(0);
        lineF -= leading || fontSize * 1.2;
        tmE = lineE;
        tmF = lineF;
        if (inTextObject && op && op.kind === 'bytes') {
          emitText(decodeOperandBytes(op.value));
        }
        stack.length = 0;
        break;
      }
      case 'TJ': {
        const op = stack.pop();
        if (inTextObject && op && op.kind === 'array') {
          let segment = '';
          for (const item of op.value) {
            if (item.kind === 'bytes') {
              segment += decodeOperandBytes(item.value);
            } else if (item.kind === 'num' && item.value < -180) {
              // Kerning gap wide enough to represent word space
              if (segment && !segment.endsWith(' ')) {
                segment += ' ';
              }
            }
          }
          if (segment.length > 0) emitText(segment);
        }
        stack.length = 0;
        break;
      }
      default:
        stack.length = 0;
        break;
    }
  }

  return runs;
}

async function resolvePageTree(
  resolver: PdfObjectResolver,
  nodeVal: PdfValue | undefined,
  inheritedResources: Record<string, PdfValue> | null,
  inheritedMediaBox: number[] | null,
  pagesOut: Array<{
    objNum: number | null;
    dict: Record<string, PdfValue>;
    resources: Record<string, PdfValue> | null;
    mediaBox: number[];
  }>,
  pageNumByObjNum: Map<number, number>
): Promise<void> {
  const refObjNum = isPdfRef(nodeVal) ? nodeVal.objNum : null;
  const node = await resolver.getObject(nodeVal);
  if (!isPdfDict(node)) return;

  const resObj = await resolver.getObject(node.Resources);
  const effectiveResources = isPdfDict(resObj) ? resObj : inheritedResources;

  let mediaBox = inheritedMediaBox || [0, 0, 612, 792];
  const mbVal = await resolver.getObject(node.MediaBox);
  if (Array.isArray(mbVal) && mbVal.length >= 4) {
    mediaBox = mbVal.slice(0, 4).map((v) => (typeof v === 'number' ? v : 0));
  }

  if (node.Type === 'Page' || (!node.Kids && node.Contents !== undefined)) {
    const pageNumber = pagesOut.length + 1;
    pagesOut.push({
      objNum: refObjNum,
      dict: node,
      resources: effectiveResources,
      mediaBox,
    });
    if (refObjNum !== null) {
      pageNumByObjNum.set(refObjNum, pageNumber);
    }
    return;
  }

  const kidsVal = await resolver.getObject(node.Kids);
  if (Array.isArray(kidsVal)) {
    for (const kid of kidsVal) {
      await resolvePageTree(
        resolver,
        kid,
        effectiveResources,
        mediaBox,
        pagesOut,
        pageNumByObjNum
      );
      if (pagesOut.length >= 1500) break; // guard against malformed cyclic Trees
    }
  }
}

async function resolveDestPageNumber(
  resolver: PdfObjectResolver,
  destVal: PdfValue | undefined,
  namedDests: Record<string, PdfValue> | null,
  pageNumByObjNum: Map<number, number>
): Promise<number | null> {
  let dest = await resolver.getObject(destVal);
  if (typeof dest === 'string' && namedDests && namedDests[dest]) {
    dest = await resolver.getObject(namedDests[dest]);
    if (isPdfDict(dest) && dest.D) {
      dest = await resolver.getObject(dest.D);
    }
  }
  if (Array.isArray(dest) && dest.length > 0) {
    const first = dest[0];
    if (isPdfRef(first) && pageNumByObjNum.has(first.objNum)) {
      return pageNumByObjNum.get(first.objNum)!;
    }
  }
  return null;
}

async function parseOutlineTree(
  resolver: PdfObjectResolver,
  rootOutlineRef: PdfValue | undefined,
  namedDests: Record<string, PdfValue> | null,
  pageNumByObjNum: Map<number, number>,
  level = 1,
  out: ParsedPdfOutlineItem[] = [],
  visited = new Set<number>()
): Promise<void> {
  if (level > 4 || out.length >= 300) return;

  let currentRef = rootOutlineRef;
  while (currentRef && out.length < 300) {
    if (isPdfRef(currentRef)) {
      if (visited.has(currentRef.objNum)) break;
      visited.add(currentRef.objNum);
    }
    const item = await resolver.getObject(currentRef);
    if (!isPdfDict(item)) break;

    if (typeof item.Title === 'string' && item.Title.trim().length > 0) {
      let destCandidate = item.Dest;
      if (!destCandidate && item.A) {
        const action = await resolver.getObject(item.A);
        if (isPdfDict(action) && action.S === 'GoTo' && action.D) {
          destCandidate = action.D;
        }
      }
      const pageNumber = await resolveDestPageNumber(
        resolver,
        destCandidate,
        namedDests,
        pageNumByObjNum
      );
      out.push({
        title: item.Title.replace(/\s+/g, ' ').trim().slice(0, 180),
        level,
        pageNumber,
      });
    }

    if (item.First) {
      await parseOutlineTree(
        resolver,
        item.First,
        namedDests,
        pageNumByObjNum,
        level + 1,
        out,
        visited
      );
    }

    currentRef = item.Next;
  }
}

export async function parsePdfBinaryDocument(pdfBytes: Uint8Array): Promise<ParsedPdfDocumentResult> {
  if (pdfBytes.byteLength < 32) {
    throw new Error('PDF binary payload is too small to be a valid PDF document.');
  }

  const headerText = readAsciiSlice(pdfBytes, 0, Math.min(32, pdfBytes.byteLength));
  const versionMatch = headerText.match(/^%PDF-(\d\.\d)/);
  if (!versionMatch) {
    throw new Error('Missing %PDF- header signature. File is not a valid PDF document.');
  }
  const pdfVersion = versionMatch[1];

  const eofIndex = lastIndexOfAscii(pdfBytes, '%%EOF');
  if (eofIndex < 0) {
    throw new Error('Corrupted or truncated PDF: missing %%EOF marker.');
  }

  const resolver = new PdfObjectResolver(pdfBytes);
  await resolver.initialize();

  if (resolver.trailer.Encrypt) {
    throw new Error(
      'Encrypted or password-protected PDFs cannot be extracted automatically on the server.'
    );
  }

  const rootCatalog = await resolver.getObject(resolver.trailer.Root);
  if (!isPdfDict(rootCatalog)) {
    throw new Error('Invalid PDF structure: missing /Root catalog dictionary.');
  }

  const pagesDictRef = rootCatalog.Pages;
  if (!pagesDictRef) {
    throw new Error('Invalid PDF structure: /Root catalog does not reference a /Pages tree.');
  }

  const pageNodes: Array<{
    objNum: number | null;
    dict: Record<string, PdfValue>;
    resources: Record<string, PdfValue> | null;
    mediaBox: number[];
  }> = [];
  const pageNumByObjNum = new Map<number, number>();
  await resolvePageTree(resolver, pagesDictRef, null, null, pageNodes, pageNumByObjNum);

  if (pageNodes.length === 0) {
    throw new Error('PDF contains zero readable /Page objects.');
  }

  // Optional document Info
  const info: ParsedPdfDocumentResult['info'] = {};
  const infoDict = await resolver.getObject(resolver.trailer.Info);
  if (isPdfDict(infoDict)) {
    if (typeof infoDict.Title === 'string' && infoDict.Title.trim()) info.title = infoDict.Title.trim();
    if (typeof infoDict.Author === 'string' && infoDict.Author.trim()) info.author = infoDict.Author.trim();
    if (typeof infoDict.Subject === 'string' && infoDict.Subject.trim()) info.subject = infoDict.Subject.trim();
  }

  // Parse Outlines / Bookmarks
  const namedDestsObj = await resolver.getObject(rootCatalog.Dests);
  const namedDests = isPdfDict(namedDestsObj) ? namedDestsObj : null;
  const outlines: ParsedPdfOutlineItem[] = [];
  if (rootCatalog.Outlines) {
    const outlinesRoot = await resolver.getObject(rootCatalog.Outlines);
    if (isPdfDict(outlinesRoot) && outlinesRoot.First) {
      await parseOutlineTree(resolver, outlinesRoot.First, namedDests, pageNumByObjNum, 1, outlines);
    }
  }

  // Process each page sequentially preserving exact 1-based page numbers
  const pages: RawParsedPdfPage[] = [];
  const docWarnings: string[] = [...resolver.warnings];

  for (let i = 0; i < pageNodes.length; i += 1) {
    const node = pageNodes[i];
    const pageNumber = i + 1;
    const width = Math.abs((node.mediaBox[2] ?? 612) - (node.mediaBox[0] ?? 0)) || 612;
    const height = Math.abs((node.mediaBox[3] ?? 792) - (node.mediaBox[1] ?? 0)) || 792;
    const pageWarnings: string[] = [];

    // Font decoders
    const rawFonts = node.resources ? await resolver.getObject(node.resources.Font) : null;
    const fontDecoders = await buildFontDecoders(resolver, isPdfDict(rawFonts) ? rawFonts : null);

    // Embedded Image XObjects
    const images: ExtractedPdfImageMeta[] = [];
    const rawXObjects = node.resources ? await resolver.getObject(node.resources.XObject) : null;
    if (isPdfDict(rawXObjects)) {
      for (const [xName, xRef] of Object.entries(rawXObjects)) {
        const xObj = await resolver.getObject(xRef);
        if (isStreamObject(xObj) && xObj.dict.Subtype === 'Image') {
          const imgWidth = typeof xObj.dict.Width === 'number' ? xObj.dict.Width : 0;
          const imgHeight = typeof xObj.dict.Height === 'number' ? xObj.dict.Height : 0;
          const cs =
            typeof xObj.dict.ColorSpace === 'string'
              ? xObj.dict.ColorSpace
              : Array.isArray(xObj.dict.ColorSpace) && typeof xObj.dict.ColorSpace[0] === 'string'
                ? xObj.dict.ColorSpace[0]
                : null;
          const filterName =
            typeof xObj.dict.Filter === 'string'
              ? xObj.dict.Filter
              : Array.isArray(xObj.dict.Filter) && typeof xObj.dict.Filter[0] === 'string'
                ? xObj.dict.Filter[0]
                : null;

          const isJpeg =
            filterName === 'DCTDecode' &&
            xObj.rawData.byteLength >= 3 &&
            xObj.rawData[0] === 0xff &&
            xObj.rawData[1] === 0xd8 &&
            xObj.rawData[2] === 0xff;

          images.push({
            objectName: xName,
            width: imgWidth,
            height: imgHeight,
            colorSpace: cs,
            filterName,
            rawJpegBytes: isJpeg ? xObj.rawData : null,
            extractionNote: isJpeg
              ? 'JPEG image stream extracted directly from PDF XObject.'
              : `Embedded PDF image (${filterName || 'uncompressed'} / ${cs || 'unknown color space'}); inspect original PDF page for full-fidelity figure.`,
          });
        }
      }
    }

    // Content streams
    const runs: PositionedTextRun[] = [];
    const contentsVal = await resolver.getObject(node.dict.Contents);
    const contentItems: PdfValue[] = Array.isArray(contentsVal) ? contentsVal : contentsVal ? [contentsVal] : [];

    for (const item of contentItems) {
      try {
        const streamObj = await resolver.getObject(item);
        if (!isStreamObject(streamObj)) continue;
        const decodedStream = await resolver.decodeStreamBytes(streamObj);
        const streamRuns = parseContentStreamTextRuns(decodedStream, fontDecoders);
        runs.push(...streamRuns);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to decode page content stream.';
        pageWarnings.push(`Page ${pageNumber}: ${msg}`);
      }
    }

    pages.push({
      pageNumber,
      width,
      height,
      runs,
      images,
      warnings: pageWarnings,
    });
  }

  return {
    pdfVersion,
    pageCount: pages.length,
    outlines,
    pages,
    warnings: docWarnings,
    info,
  };
}
