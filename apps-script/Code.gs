/**
 * RAITY · Recepción de casos en Google Sheets (opcional)
 * 1) Creá una planilla "Casos Raity" con la cuenta de Raity.
 * 2) Extensiones → Apps Script → pegá este archivo.
 * 3) Completá AVISO_EMAIL, guardá y ejecutá "probar" una vez (acepta los permisos).
 * 4) Implementar → Nueva implementación → Aplicación web.
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario.
 * 5) Copiá la URL /exec en raity/assets/config.js → appsScriptUrl.
 */
var AVISO_EMAIL = "equipo@raity.com.ar"; // ⚠️ cambiar
var HOJA = "Casos";
var COLS = ["caso","fecha","nombre","whatsapp","email","provincia","ciudad","primera_vivienda","compra","edades",
  "ingreso_formal","ahorros_ars","cuotas_actuales","atrasos","valor_buscado","veredicto","mejor_banco","tasa",
  "prestamo_max","casa_hasta_ars","casa_hasta_usd","consent_privacidad","consent_contacto","consent_avisos",
  "ahorros_origen","estado","asesor","notas","json"];

function hoja_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(HOJA) || ss.insertSheet(HOJA);
  if (sh.getLastRow() === 0) { sh.appendRow(COLS); sh.setFrozenRows(1); sh.getRange(1,1,1,COLS.length).setFontWeight("bold"); }
  return sh;
}
function filaDe_(sh, id) {
  var n = sh.getLastRow(); if (n < 2) return -1;
  var ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (ids[i][0] === id) return i + 2;
  return -1;
}
function doPost(e) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var body = JSON.parse(e.postData.contents), d = body.data || {}, sh = hoja_();
    if (body.tipo === "ahorros") {
      var f = filaDe_(sh, d.id), txt = JSON.stringify((d.ahorros || {}).resumen || d.ahorros);
      if (f > 0) sh.getRange(f, COLS.indexOf("ahorros_origen") + 1).setValue(txt);
      else { var r = COLS.map(function(){return "";}); r[0]=d.id; r[1]=new Date(); r[2]=d.nombre; r[3]=d.tel; r[COLS.indexOf("ahorros_origen")]=txt; r[COLS.indexOf("estado")]="Nuevo"; sh.appendRow(r); }
      aviso_("Ahorros y origen de fondos · " + d.id + " · " + d.nombre, txt);
      return ok_();
    }
    var p = d.perfil || {}, s = d.resumen || {}, k = d.consentimientos || {};
    var fila = [d.id, new Date(d.fecha || Date.now()), d.nombre, d.tel, d.email, p.provincia, p.ciudad, p.primeraVivienda ? "sí" : "no",
      p.compra, (p.edades || []).join("/"), s.ingresoFormal, Math.round(s.ahorros || 0), p.deudasCuotas, p.atrasos, p.valorPropiedad || "",
      s.veredicto, s.mejorBanco, s.tasa, s.prestamoMax, s.valorMax, s.valorMaxUSD, k.privacidad, k.contacto, k.avisosPropiedades,
      "", "Nuevo", "", "", JSON.stringify(d)];
    var f2 = filaDe_(sh, d.id);
    if (f2 > 0) sh.getRange(f2, 1, 1, 25).setValues([fila.slice(0, 25)]); else sh.appendRow(fila);
    aviso_("Nuevo caso Raity · " + d.id + " · " + d.nombre,
      d.nombre + " (" + d.tel + ")\n" + [p.ciudad, p.provincia].join(", ") + "\nVeredicto: " + s.veredicto +
      "\nMejor banco: " + s.mejorBanco + " · casa hasta $" + s.valorMax + " (US$" + s.valorMaxUSD + ")\n\nAbrí la planilla para seguir el caso.");
    return ok_();
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally { lock.releaseLock(); }
}
function aviso_(asunto, texto) { if (AVISO_EMAIL && AVISO_EMAIL.indexOf("@") > 0) MailApp.sendEmail(AVISO_EMAIL, asunto, texto); }
function ok_() { return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return ContentService.createTextOutput("Raity: el endpoint funciona. Los casos llegan por POST."); }
function probar() {
  doPost({ postData: { contents: JSON.stringify({ tipo: "precalificacion", data: { id: "RA-PRUEBA", fecha: new Date().toISOString(), nombre: "Prueba", tel: "351 000 0000",
    perfil: { provincia: "Córdoba", ciudad: "Córdoba", primeraVivienda: true, compra: "solo", edades: [35] }, resumen: { veredicto: "llega", mejorBanco: "Bancor" }, consentimientos: { privacidad: true, contacto: true } } }) } });
}
