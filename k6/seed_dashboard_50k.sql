-- Dataset de volumen para HU-S4-04. SOLO base efímera o local de pruebas.
-- Genera hasta 50 000 ventas con un detalle cada una. No ejecuta la lógica de negocio;
-- su propósito es preparar volumen para endpoints de lectura, no validar ventas.
INSERT IGNORE INTO ventas
    (numero_comprobante, cliente_id, usuario_id, subtotal, igv, total,
     tipo_pago, estado, tipo_comprobante, created_at)
SELECT
    CONCAT('PERF-DASH-', LPAD(n, 5, '0')),
    NULL, 1, 15.00, 0.00, 15.00,
    'Efectivo', 'Completada', 'Boleta',
    DATE_SUB(NOW(), INTERVAL MOD(n, 365) DAY)
FROM (
    SELECT d0.d + d1.d * 10 + d2.d * 100 + d3.d * 1000 + d4.d * 10000 + 1 AS n
    FROM
      (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) d0
    CROSS JOIN
      (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) d1
    CROSS JOIN
      (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) d2
    CROSS JOIN
      (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) d3
    CROSS JOIN
      (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) d4
) numeros
WHERE n <= 50000;

-- Completa detalles de las ventas del dataset, sin duplicarlos si se vuelve a ejecutar.
INSERT INTO detalle_venta (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT v.id, 1, 1, 15.00, 15.00
FROM ventas v
WHERE v.numero_comprobante LIKE 'PERF-DASH-%'
  AND NOT EXISTS (
      SELECT 1 FROM detalle_venta dv WHERE dv.venta_id = v.id
  );

SELECT COUNT(*) AS ventas_perf_dashboard
FROM ventas
WHERE numero_comprobante LIKE 'PERF-DASH-%';
