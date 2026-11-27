// node tests/calc.test.js
global.window = {}; require("../raity/assets/config.js"); const cfg = window.RAITY_CONFIG;
const C = require("../raity/assets/calc.js"); const assert = require("assert");
const base = { provincia: "Córdoba", primeraVivienda: true, edades: [35, 33], ingresos: [{ tipo: "dependencia", antig: ">2", neto: 1500000 }, { tipo: "dependencia", antig: ">2", neto: 1000000 }], cuentaSueldo: "bancor", ahorrosPesos: 0, ahorrosUSD: 30000, deudasCuotas: 0, atrasos: "no", tipoPropiedad: "usada" };
let r = C.evaluar(base, cfg);
assert.strictEqual(r.mejor.id, "bancor"); assert.strictEqual(r.mejor.tasa.tna, 0.075);
assert(Math.abs(r.mejor.cuotaMax - 625000) < 1);
assert(Math.abs(r.mejor.prestamoMax - 77.57e6) < 0.1e6, r.mejor.prestamoMax);
assert(Math.abs(r.mejor.valorMax - 118.88e6) < 0.2e6, r.mejor.valorMax);
assert.strictEqual(r.veredicto, "llega");
// propiedad de US$ 90.000: no llega, faltan ~US$ 15.000
r = C.evaluar({ ...base, valorPropiedad: 90000 * 1575 }, cfg);
assert.strictEqual(r.veredicto, "camino");
// Bancor excluye 60 años
r = C.evaluar({ ...base, edades: [60] }, cfg);
assert.strictEqual(r.bancos.find(b => b.id === "bancor").estado, "no_aplica");
// informal no computa
r = C.evaluar({ ...base, ingresos: [{ tipo: "informal", neto: 2000000 }] }, cfg);
assert.strictEqual(r.ingresoFormal, 0); assert.strictEqual(r.veredicto, "camino");
// tope Bancor 72.000 UVA con ingresos altos
r = C.evaluar({ ...base, ingresos: [{ tipo: "dependencia", antig: ">2", neto: 6000000 }], ahorrosUSD: 200000 }, cfg);
const bc = r.bancos.find(b => b.id === "bancor"); assert(bc.prestamoMax <= 72000 * cfg.parametros.uva + 1);
console.log("OK · todos los casos pasan");
