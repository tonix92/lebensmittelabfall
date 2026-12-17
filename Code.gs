/**
 * Lebensmittelabfall-Erfassung – Backend für Google Sheets.
 * Einrichtung: siehe README.md im Repository.
 *
 * WICHTIG: Ändere die PIN unten, bevor du die Web-App bereitstellst.
 */
const PIN = 'BITTE-AENDERN';

const SHEET_ENTRIES = 'Einträge';
const SHEET_PRODUCTS = 'Produkte';
const PHOTO_FOLDER = 'Lebensmittelabfall Fotos';

const ENTRY_COLS = ['id', 'ts', 'Zeit', 'barcode', 'product', 'category', 'qty', 'unit', 'reason', 'cost', 'loc', 'who', 'note'];
const ENTRY_HEAD = ['ID', 'Zeitstempel', 'Datum/Zeit', 'Barcode', 'Produkt', 'Kategorie', 'Menge', 'Einheit', 'Grund', 'Kosten (€)', 'Ort', 'Erfasst von', 'Notiz'];
const PROD_COLS = ['id', 'barcode', 'name', 'category', 'unit', 'price', 'img'];
const PROD_HEAD = ['ID', 'Barcode', 'Name', 'Kategorie', 'Einheit', 'Preis (€)', 'Foto'];

/** Einmal im Editor ausführen: legt die Tabellenblätter und die ersten Produkte an. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const e = ss.getSheetByName(SHEET_ENTRIES) || ss.insertSheet(SHEET_ENTRIES);
  if (e.getLastRow() === 0) { e.appendRow(ENTRY_HEAD); e.setFrozenRows(1); e.hideColumns(1, 2); }
  const p = ss.getSheetByName(SHEET_PRODUCTS) || ss.insertSheet(SHEET_PRODUCTS);
  if (p.getLastRow() === 0) {
    p.appendRow(PROD_HEAD); p.setFrozenRows(1);
    p.getRange('A:B').setNumberFormat('@');
    [
      ['p-bagelpastrami', '', 'Bagel Pastrami', 'Zubereitete Speisen', 'Stück', '', ''],
      ['p-bageltriplecheese', '', 'Bagel Triple Cheese', 'Zubereitete Speisen', 'Stück', '', ''],
      ['p-ciabattacaesar', '', 'Ciabatta Caesar', 'Zubereitete Speisen', 'Stück', '', ''],
    ].forEach(r => p.appendRow(r));
  }
}

function doGet() {
  return ContentService.createTextOutput('Lebensmittelabfall-Backend läuft.');
}

function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents);
    if (String(req.pin || '') !== PIN || PIN === 'BITTE-AENDERN') throw new Error('Falsche PIN');
    out = handle(req);
  } catch (err) {
    out = { error: String(err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle(req) {
  switch (req.action) {
    case 'list': return { entries: readRows(SHEET_ENTRIES, ENTRY_COLS).slice(-2000), products: readRows(SHEET_PRODUCTS, PROD_COLS) };
    case 'addEntry': return locked(() => addEntry(req.entry));
    case 'delEntry': return locked(() => delRow(SHEET_ENTRIES, req.id));
    case 'saveProduct': return locked(() => saveProduct(req.id, req.product));
    case 'delProduct': return locked(() => delRow(SHEET_PRODUCTS, req.id));
    case 'importProducts': return locked(() => { (req.items || []).forEach(p => saveProduct(p.id, p)); return { ok: true }; });
    case 'uploadPhoto': return uploadPhoto(req.id, req.data, req.mime);
    default: throw new Error('Unbekannte Aktion');
  }
}

function locked(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function sheet(name) {
  const s = SpreadsheetApp.getActive().getSheetByName(name);
  if (!s) throw new Error('Tabellenblatt "' + name + '" fehlt – setup() ausführen');
  return s;
}

function readRows(name, cols) {
  const s = sheet(name);
  const n = s.getLastRow() - 1;
  if (n < 1) return [];
  return s.getRange(2, 1, n, cols.length).getValues()
    .filter(r => r[0] !== '')
    .map(r => Object.fromEntries(cols.map((c, i) => [c, r[i] instanceof Date ? r[i].toISOString() : r[i]])));
}

function findRow(s, id) {
  const n = s.getLastRow() - 1;
  if (n < 1) return -1;
  const ids = s.getRange(2, 1, n, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) if (ids[i][0] === String(id)) return i + 2;
  return -1;
}

const txt = v => (v == null ? '' : String(v)).slice(0, 500);

function addEntry(r) {
  if (!r || !r.id || !r.product) throw new Error('Unvollständiger Eintrag');
  const s = sheet(SHEET_ENTRIES);
  const ts = Number(r.ts) || Date.now();
  const row = [txt(r.id), ts, new Date(ts), txt(r.barcode), txt(r.product), txt(r.category), Number(r.qty) || 0,
    txt(r.unit), txt(r.reason), r.cost == null || r.cost === '' ? '' : Number(r.cost), txt(r.loc), txt(r.who), txt(r.note)];
  s.appendRow(row);
  s.getRange(s.getLastRow(), 4).setNumberFormat('@').setValue(txt(r.barcode));
  return { ok: true };
}

function delRow(name, id) {
  const s = sheet(name);
  const r = findRow(s, id);
  if (r > 0) s.deleteRow(r);
  return { ok: true };
}

function saveProduct(id, p) {
  id = String(id || '').replace(/[^0-9A-Za-z_-]/g, '').slice(0, 64);
  if (!id || !p || !p.name) throw new Error('Produkt braucht ID und Name');
  const s = sheet(SHEET_PRODUCTS);
  const r = findRow(s, id);
  const old = r > 0 ? s.getRange(r, 1, 1, PROD_COLS.length).getValues()[0] : [];
  const row = [id, txt(p.barcode), txt(p.name), txt(p.category), txt(p.unit),
    p.price == null || p.price === '' ? '' : Number(p.price), p.img ? txt(p.img) : (old[6] || '')];
  if (r > 0) s.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row.map(String)]);
  else { s.appendRow(row); s.getRange(s.getLastRow(), 1, 1, 2).setNumberFormat('@').setValues([[row[0], row[1]]]); }
  if (row[5] !== '') s.getRange(r > 0 ? r : s.getLastRow(), 6).setNumberFormat('0.00').setValue(row[5]);
  return { ok: true };
}

function uploadPhoto(id, data, mime) {
  if (!data) throw new Error('Kein Foto');
  const bytes = Utilities.base64Decode(data);
  if (bytes.length > 3 * 1024 * 1024) throw new Error('Foto zu groß');
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER);
  const file = folder.createFile(Utilities.newBlob(bytes, mime || 'image/jpeg', String(id) + '.jpg'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const url = 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w600';
  return locked(() => {
    const s = sheet(SHEET_PRODUCTS);
    const r = findRow(s, id);
    if (r < 0) throw new Error('Produkt nicht gefunden');
    s.getRange(r, 7).setValue(url);
    return { ok: true, url };
  });
}
