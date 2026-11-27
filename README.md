# Raity · sitio de precalificación hipotecaria

Sitio estático (HTML + CSS + JS, sin build). Publicado en **https://benjafares.github.io/raity/**

| Página | URL |
|---|---|
| Inicio | `/raity/` |
| Simulador de precalificación | `/raity/simulador/` |
| Ahorros y origen de fondos | `/raity/ahorros/` |
| Resumen imprimible del caso | `/raity/caso/?id=RA-…` |
| Panel del equipo (demo) | `/raity/panel/` · **PIN 4826** |
| Política de privacidad (borrador) | `/raity/privacidad/` |

## Qué editar
Todo está en **`raity/assets/config.js`**:
- `whatsappNumero`: ⚠️ **placeholder vacío**. Poné el número de Raity (ej. `5493511234567`). Mientras esté vacío, el botón de WhatsApp abre la app para elegir a quién mandarlo.
- `appsScriptUrl`: opcional, para que los casos lleguen a Google Sheets (ver `apps-script/LEEME.md`).
- `parametros`: valor UVA (2.216,40 al 27/11/2026, BCRA), dólar (1.575, BNA comprador 26/11/2026), SMVM (398.800, nov-2026), gastos de escritura (5%).
- `bancos`: tasas, plazos, % de financiación, cuota/ingreso y reglas (Bancor Córdoba: 18–59 años, 4 SMVM, tope 72.000 UVA, tasación ≤ 250.000 UVA).
- `panelPin`: PIN del panel demo.

## Cómo calcula (raity/assets/calc.js)
1. Ingreso computable = ingresos netos registrados (los informales no cuentan y se avisa).
2. Cuota máxima = 25% del ingreso (22% Ciudad desde el pozo) − cuotas actuales.
3. Préstamo máximo = valor presente de esa cuota, sistema francés, TNA de la línea según perfil (cuenta sueldo, primera vivienda, provincia), plazo = mín(plazo del banco, 75 − edad mayor).
4. Topes: % de financiación, tope en UVA (Bancor 72.000 UVA), tasación máxima.
5. Casa máxima = mín((ahorros + préstamo)/(1+5%), ahorros/(1+5%−financiación)).
6. Si hay propiedad buscada: préstamo necesario, ahorro faltante, ingreso faltante y alternativa.
7. Escenario UVA: relación cuota/ingreso a 10 años según inflación y suba de sueldos.

Probar el motor: `node tests/calc.test.js`.

## Datos y privacidad
- No se pide DNI, claves ni fotos. Los consentimientos son separados.
- Los casos quedan en `localStorage` del dispositivo; se envían por WhatsApp y, si se configura, a la planilla.
- El panel es una **demo local** (ve solo los casos de ese navegador). El PIN no es seguridad real: para un panel multiusuario usar la planilla.
- La política de privacidad es un **borrador**: completar los datos entre corchetes y revisarla con un abogado.

Tasas relevadas el 26/11/2026; cambian seguido. Ninguna estimación es una aprobación.
