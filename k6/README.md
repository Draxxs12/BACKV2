# Pruebas de rendimiento (Sprint 4)

Escenarios k6 para Sprint 4. Los umbrales son criterios propuestos y deben aprobarse con el Product Owner. La configuración de GitHub Actions prepara datos en una base MySQL efímera; eso no equivale a una ejecución de rendimiento en producción.

| Archivo | Propósito | Historia |
|---|---|---|
| `humo.js` | 3 VUs durante 30 s; health y productos | todas |
| `login_carga.js` | 30 intentos de login por minuto con MFA simulado | HU-S4-01 |
| `venta_pico.js` | Línea base, pico de 100 VUs, meseta y recuperación | HU-S4-02 |
| `stock_concurrente.js` | 100 solicitudes concurrentes contra stock 50 | HU-S4-03 |
| `dashboard_volumen.js` | Lecturas con 50 000 ventas y 5 000 productos preparados | HU-S4-04 |
| `busqueda_productos.js` | Búsqueda con 50 VUs y 20 000 productos | HU-S4-05 |
| `reportes_volumen.js` | Libro Mayor y Auditoría de Stock; p95 propuesto < 2 s | HU-S4-06 |
| `estres.js` | Escalones de carga y medición de recuperación | HU-S4-06, 08 |
| `resistencia.js` | Tasa constante durante 8 h; RATE = 40 % de capacidad medida | HU-S4-07 |
| `generar_token.py` | JWT de administrador para escenarios de carga | todas |

## Seguridad y token

Las rutas de negocio están restringidas por rol. Usa un administrador de una base aislada de pruebas. No uses tokens ni contraseñas de producción y no guardes el token en el repositorio.

Para generar un token local con la misma clave Base64 que usa el backend:

```powershell
$env:JWT_SECRET = "<jwt.secret Base64 de la base de pruebas>"
$env:EMAIL      = "<correo del administrador de pruebas>"
$env:HORAS      = "9"  # necesario para una prueba de 8 h
$env:TOKEN      = python k6\generar_token.py
```

El token de la aplicación normalmente dura 8 h; el generador usa 4 h por defecto. Para resistencia usa al menos 9 h o renueva el token antes de que expire.

## Preparar y ejecutar localmente (PowerShell)

1. Inicia MySQL y el backend con el perfil apropiado. Para login, usa `SPRING_PROFILES_ACTIVE=test` para simular la entrega MFA sin Gmail.
2. Instala k6: `winget install k6`.
3. Para búsqueda de 20 000 productos, ejecuta en una BD de pruebas:
   `mysql -u root -p tienda_db < k6\seed_busqueda_20k.sql`.
4. Para dashboard, ejecuta `k6\seed_dashboard_5k_productos.sql` y `k6\seed_dashboard_50k.sql` en la misma BD de pruebas.
5. Configura `BASE_URL`, `TOKEN`, `PRODUCTO_ID`, `CLIENTE_ID` y `USUARIO_ID` según los registros de esa base.

Ejemplo de venta pico:

```powershell
$env:BASE_URL = "http://localhost:8080"
$env:TOKEN = "<token de pruebas>"
$env:PRODUCTO_ID = "1"
$env:CLIENTE_ID = "1"
$env:USUARIO_ID = "1"
k6 run k6\venta_pico.js
```

Los escenarios `venta_pico.js`, `estres.js` y `resistencia.js` consumen stock del producto configurado. Usa un producto aislado con stock suficiente para la duración prevista. La base de CI es efímera y el workflow prepara el stock automáticamente.

## GitHub Actions

En **Actions → Rendimiento → Run workflow**, selecciona el escenario. El workflow activa el perfil `test`, crea un administrador efímero con contraseña de CI, genera un JWT de prueba y simula el envío MFA. No contacta Gmail. El usuario y la base se eliminan al terminar el job.

- `carga`: inserta y valida al menos 20 000 productos.
- `dashboard`: inserta y valida al menos 5 000 productos y 50 000 ventas.
- `concurrencia`: fija stock 50, ejecuta 100 solicitudes y valida stock 0, 50 detalles nuevos y 50 movimientos de salida.
- `login`: mide la respuesta de login y la emisión del challenge; no valida la entrega real del correo.

## HU-S4-03: verificación SQL de concurrencia

Antes de una ejecución local, deja el producto con stock **exactamente 50**:

```sql
UPDATE productos SET stock = 50 WHERE id = 1;
```

Después de la prueba:

```sql
SELECT stock FROM productos WHERE id = 1;                                  -- esperado: 0
SELECT COUNT(*) FROM detalle_venta WHERE producto_id = 1;                  -- debe coincidir con la línea base + 50
SELECT COUNT(*) FROM inventario WHERE producto_id = 1 AND tipo = 'Salida'; -- línea base + 50
```

El controller convierte RuntimeException en HTTP 400. El escenario cuenta solo 400 como rechazo de negocio; 5xx y otros códigos (401/403/404/429, 3xx o fallo de transporte) hacen fallar los umbrales. Aun así, un 400 puede deberse a comprobante duplicado o timeout, no necesariamente a stock insuficiente; las invariantes SQL y el log del backend determinan si la prueba pasó realmente.

## Resistencia de 8 horas

GitHub-hosted runners tienen límite de ejecución inferior a 8 h; ejecuta este escenario en una máquina dedicada. Mide primero la capacidad máxima en estrés y calcula `RATE = 0.4 × iteraciones/segundo máximas`. Pasa RATE explícitamente:

```powershell
$env:RATE = "4"       # ejemplo solamente: reemplazar por el 40 % medido
$env:DURACION = "8h"
$env:VUS = "20"
$env:MAX_VUS = "100"
k6 run k6\resistencia.js
```

El valor `4` es ilustrativo, no una capacidad ya medida. Si k6 informa que faltan VUs, aumenta `MAX_VUS`; no cambies RATE sin documentar el criterio.

## HU-S4-08: dependencias externas

Para probar respuestas lentas o errores de Groq, configura `ia.api.url` hacia WireMock (`http://localhost:8089/openai/v1/chat/completions`) y usa los mappings de `wiremock/mappings/`. No se debe medir una dependencia externa real si el objetivo es aislar el rendimiento del backend.

