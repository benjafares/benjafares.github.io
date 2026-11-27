/* ============================================================
   RAITY · Configuración editable
   Todo lo que cambia seguido está acá: tasas, UVA, dólar,
   WhatsApp del equipo y el endpoint opcional de Google Sheets.
   ============================================================ */
window.RAITY_CONFIG = {
  // ⚠️ PLACEHOLDER: poné el WhatsApp de Raity en formato internacional, sin "+" ni espacios.
  // Ej.: "5493511234567". Mientras quede vacío, el botón abre WhatsApp para elegir el contacto.
  whatsappNumero: "",
  whatsappVisible: "[WhatsApp de Raity]",

  // Opcional: URL del Apps Script (ver apps-script/LEEME.md). Vacío = no se envía a la planilla.
  appsScriptUrl: "",

  // PIN del panel del equipo (demo local, NO es seguridad real)
  panelPin: "4826",

  // Parámetros de mercado (editables también desde el simulador)
  parametros: {
    uva: 2216.40,
    uvaFecha: "27/11/2026",
    uvaFuente: "BCRA, Com. B 13256",
    dolar: 1575,
    dolarFecha: "26/11/2026",
    dolarFuente: "Banco Nación, dólar comprador",
    smvm: 398800,
    smvmFecha: "noviembre 2026",
    gastosEscritura: 0.05,     // escritura, impuestos y tasación (~5%)
    edadMaxFinCredito: 75,     // supuesto general: edad al terminar de pagar
    plazoMinimoAnios: 5,
    inflacionAnualSupuesta: 0.25,
    salariosAnualSupuesto: 0.20
  },

  fechaRelevamiento: "26/11/2026",

  /* Líneas relevadas. Cada banco define cómo se elige la tasa según el perfil.
     tasa(perfil) devuelve { tna, etiqueta } o null si no aplica. */
  bancos: [
    {
      id: "nacion", nombre: "Banco Nación", corto: "Nación",
      plazoMax: 30, financiacion: 0.75, cuotaIngreso: 0.25, cuotaFuente: "regla del banco",
      provincias: "todas",
      topes: { tasaPreferencialHastaUVA: 210000 },
      tasas: [
        { tna: 0.067, etiqueta: "6,7% con sueldo en BNA (vivienda única ≤ 210.000 UVA)", requiere: { cuentaSueldo: "nacion", primeraVivienda: true, valorMaxUVA: 210000 } },
        { tna: 0.12, etiqueta: "12% resto de los clientes", requiere: {} }
      ],
      nota: "La tasa de 6,7% es para vivienda única de hasta 210.000 UVA y sueldo en el banco."
    },
    {
      id: "bancor", nombre: "Bancor", corto: "Bancor",
      plazoMax: 20, financiacion: 0.75, cuotaIngreso: 0.25, cuotaFuente: "regla del banco",
      provincias: ["Córdoba"],
      reglasCordoba: { edadMin: 18, edadMax: 59, smvmMin: 4, topeUVA: 72000, tasacionMaxUVA: 250000, unicaPropiedad: true },
      tasas: [
        { tna: 0.075, etiqueta: "7,5% con sueldo en Bancor", requiere: { cuentaSueldo: "bancor" } },
        { tna: 0.12, etiqueta: "12% resto", requiere: {} }
      ],
      nota: "Pide edad de 18 a 59, ingreso mínimo de 4 SMVM, domicilio e inmueble en Córdoba, no tener otra propiedad y paquete Mundo Bancor. Tope 72.000 UVA, tasación hasta 250.000 UVA. Financia 100% en construcción."
    },
    {
      id: "bbva", nombre: "BBVA", corto: "BBVA",
      plazoMax: 30, financiacion: 0.80, cuotaIngreso: 0.25, cuotaFuente: "supuesto Raity (el banco lo define según análisis)",
      provincias: "todas",
      tasas: [
        { tna: 0.075, etiqueta: "7,5% con sueldo en BBVA", requiere: { cuentaSueldo: "bbva" } },
        { tna: 0.095, etiqueta: "9,5% clientes", requiere: { cliente: "bbva" } },
        { tna: 0.115, etiqueta: "11,5% sin vínculo", requiere: {} }
      ],
      nota: "Tasa según vínculo. La relación cuota/ingreso la define el banco en su análisis."
    },
    {
      id: "santander", nombre: "Santander", corto: "Santander",
      plazoMax: 20, financiacion: 0.70, cuotaIngreso: 0.25, cuotaFuente: "supuesto Raity (según análisis del banco)",
      provincias: "todas",
      tasas: [
        { tna: 0.075, etiqueta: "7,5% primera vivienda", requiere: { primeraVivienda: true } },
        { tna: 0.095, etiqueta: "9,5% resto", requiere: {} }
      ],
      nota: "Financia hasta 70% del valor."
    },
    {
      id: "macro", nombre: "Banco Macro", corto: "Macro",
      plazoMax: 20, financiacion: 0.75, cuotaIngreso: 0.25, cuotaFuente: "supuesto Raity (sin dato oficial)",
      provincias: "todas",
      tasas: [ { tna: 0.075, etiqueta: "7,5% (según prensa)", requiere: {} } ],
      nota: "Tasa según prensa; financia entre 50% y 75% según el caso (acá usamos 75%)."
    },
    {
      id: "ciudad", nombre: "Banco Ciudad", corto: "Ciudad",
      plazoMax: 25, financiacion: 0.75, cuotaIngreso: 0.25, cuotaFuente: "regla del banco (22% desde el pozo)",
      provincias: ["CABA", "Buenos Aires"],
      tasas: [
        { tna: 0.065, etiqueta: "6,5% primera vivienda en CABA", requiere: { primeraVivienda: true, provincia: "CABA" } },
        { tna: 0.095, etiqueta: "9,5% desde el pozo", requiere: { tipo: "pozo" } },
        { tna: 0.115, etiqueta: "11,5% resto / 2.ª vivienda", requiere: {} }
      ],
      nota: "Pensado para CABA y AMBA. Desde el pozo la cuota no puede pasar el 22% del ingreso."
    },
    {
      id: "corrientes", nombre: "Banco de Corrientes", corto: "Corrientes",
      plazoMax: 15, financiacion: 0.75, cuotaIngreso: 0.25, cuotaFuente: "regla del banco",
      provincias: ["Corrientes"],
      tasas: [
        { tna: 0.12, etiqueta: "12% con cuenta sueldo", requiere: { cuentaSueldo: "corrientes" } },
        { tna: 0.13, etiqueta: "13% resto", requiere: {} }
      ],
      nota: "Banco provincial: para quienes viven y compran en Corrientes."
    },
    {
      id: "iaf", nombre: "IAF (Fuerzas Armadas)", corto: "IAF",
      soloInformativo: true, requiereFFAA: true,
      plazoMax: null, financiacion: null, cuotaIngreso: null,
      provincias: "todas",
      tasas: [ { tna: 0.055, etiqueta: "CFT 4% a 7%", requiere: {} } ],
      nota: "Solo para personal de las Fuerzas Armadas. Pide ingreso disponible mayor al 40% del bruto. No estimamos monto: hay que consultarlo directo."
    }
  ],

  provincias: ["Córdoba","CABA","Buenos Aires","Santa Fe","Mendoza","Tucumán","Corrientes","Entre Ríos","Salta","Jujuy","Chaco","Misiones","Santiago del Estero","San Juan","San Luis","La Rioja","Catamarca","La Pampa","Neuquén","Río Negro","Chubut","Santa Cruz","Tierra del Fuego","Formosa"]
};
