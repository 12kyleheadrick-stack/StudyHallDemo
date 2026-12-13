// Builds small real PDF, DOCX and PPTX files for the tests (no dependencies).
const zlib = require('zlib');
const crcTable = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files, deflate = true) {
  const parts = [], central = []; let off = 0;
  Object.entries(files).forEach(([name, text]) => {
    const raw = Buffer.from(text, 'utf8'), data = deflate ? zlib.deflateRawSync(raw) : raw, nb = Buffer.from(name), crc = crc32(raw);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(deflate ? 8 : 0, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nb.length, 26);
    parts.push(lh, nb, data);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(deflate ? 8 : 0, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    central.push(ch, nb); off += 30 + nb.length + data.length;
  });
  const cd = Buffer.concat(central); const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}
const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* paras: [{t, style?}] */
function docx(paras) {
  const body = paras.map(p => '<w:p>' + (p.style ? '<w:pPr><w:pStyle w:val="' + p.style + '"/></w:pPr>' : '') + '<w:r><w:t xml:space="preserve">' + x(p.t) + '</w:t></w:r></w:p>').join('');
  return zip({ '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>', 'word/document.xml': '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '</w:body></w:document>' });
}
/* slides: [{title, body:[...]}] */
function pptx(slides) {
  const f = {}; slides.forEach((s, i) => { f['ppt/slides/slide' + (i + 1) + '.xml'] = '<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree>'
    + '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>' + x(s.title) + '</a:t></a:r></a:p></p:txBody></p:sp>'
    + '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Body"/><p:cNvSpPr/><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr><p:txBody>' + (s.body || []).map(b => '<a:p><a:r><a:t>' + x(b) + '</a:t></a:r></a:p>').join('') + '</p:txBody></p:sp></p:spTree></p:cSld></p:sld>'; });
  return zip(f);
}
/* pages: [[{t, size}]]  -> a real text PDF using Helvetica */
function pdf(pages) {
  const objs = []; const add = s => { objs.push(s); return objs.length; };
  const cat = add(''), pgs = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); const kids = [];
  pages.forEach(lines => {
    let y = 740; const ops = lines.map(l => { const sz = l.size || 11; y -= sz * 1.9; return 'BT /F1 ' + sz + ' Tf 56 ' + y.toFixed(1) + ' Td (' + String(l.t).replace(/[\\()]/g, m => '\\' + m).replace(/[^\x20-\x7e]/g, '?') + ') Tj ET'; }).join('\n');
    const c = add('<< /Length ' + Buffer.byteLength(ops) + ' >>\nstream\n' + ops + '\nendstream'); const p = add('<< /Type /Page /Parent ' + pgs + ' 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ' + font + ' 0 R >> >> /Contents ' + c + ' 0 R >>'); kids.push(p);
  });
  objs[cat - 1] = '<< /Type /Catalog /Pages ' + pgs + ' 0 R >>'; objs[pgs - 1] = '<< /Type /Pages /Count ' + kids.length + ' /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] >>';
  let out = '%PDF-1.4\n'; const offs = []; objs.forEach((o, i) => { offs.push(Buffer.byteLength(out)); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xr = Buffer.byteLength(out); out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + cat + ' 0 R >>\nstartxref\n' + xr + '\n%%EOF';
  return Buffer.from(out, 'latin1');
}
module.exports = { zip, docx, pptx, pdf };

/* A "scanned" PDF: every page is only a picture (JPEG bytes), with no text layer. pages = [{jpeg:Buffer, w, h}] */
function scannedPdf(pages) {
  const parts = []; let len = 0; const push = b => { const bb = Buffer.isBuffer(b) ? b : Buffer.from(b, 'latin1'); parts.push(bb); len += bb.length; return bb.length; };
  const offs = []; const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n'); push(body); push('\nendobj\n'); };
  push('%PDF-1.4\n'); const np = pages.length; const kids = pages.map((_, i) => (3 + i * 3) + ' 0 R').join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Count ' + np + ' /Kids [' + kids + '] >>');
  pages.forEach((pg, i) => {
    const pn = 3 + i * 3, im = pn + 1, ct = pn + 2; const ops = 'q 612 0 0 792 0 0 cm /Im1 Do Q';
    obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im1 ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>');
    offs[im] = len; push(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.jpeg.length + ' >>\nstream\n'); push(pg.jpeg); push('\nendstream\nendobj\n');
    obj(ct, '<< /Length ' + ops.length + ' >>\nstream\n' + ops + '\nendstream');
  });
  const total = 3 + np * 3; const xr = len; let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n'; for (let n = 1; n < total; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
  push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
  return Buffer.concat(parts);
}
module.exports.scannedPdf = scannedPdf;
