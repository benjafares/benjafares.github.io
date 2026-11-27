# Conectar la planilla (opcional, 10 minutos)

El sitio ya funciona sin esto: cada caso se guarda en el dispositivo de la familia y se envía por WhatsApp.
Si además querés que cada caso llegue a una planilla de Google y un email al equipo:

1. Con la cuenta de Gmail de Raity, creá una planilla nueva llamada **Casos Raity**.
2. En la planilla: **Extensiones → Apps Script**. Borrá lo que haya y pegá `Code.gs`.
3. Cambiá `AVISO_EMAIL` por el email que recibe los avisos. Guardá.
4. Elegí la función `probar` y tocá **Ejecutar**. Aceptá los permisos (si no aparece la ventana, permití ventanas emergentes para script.google.com). Tiene que aparecer una fila "RA-PRUEBA".
5. **Implementar → Nueva implementación → Tipo: Aplicación web**. Ejecutar como: *Yo*. Acceso: *Cualquier usuario*. Copiá la URL que termina en `/exec`.
6. Pegala en `raity/assets/config.js`, en `appsScriptUrl`, y publicá el cambio.

Seguridad: la planilla compartila solo con el equipo, con verificación en dos pasos. La URL del script solo permite agregar filas, no leerlas.
