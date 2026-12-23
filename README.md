# Imprimí tus fotos: demo de rediseño

Demo estática (HTML, CSS y JS, sin backend) para mostrarle al cliente cómo quedaría la web.
Todo el estado (carrito, sesión, datos) se guarda en el navegador con localStorage.

## Cómo abrirla
- Doble clic en `index.html`, o con XAMPP: http://localhost/webs/imprimitusfotos/

## Vistas
- `revelado.html`, `albumes.html`, `portarretratos.html`, `varios.html`: listados por categoría con orden, cantidad por página, paginación y vista grilla o lista. Datos, fotos y orden de popularidad y fecha tomados de la web actual (`assets/js/catalogo.js`).
| Archivo | Qué muestra |
|---|---|
| index.html | Inicio: tamaños más pedidos, comparador a escala, descuentos, envíos, reseñas, FAQ |
| revelar.html | Subir fotos, elegir tamaño, papel y borde, precio con descuento (`?t=15x21`) |
| producto.html | Álbumes, portarretratos y varios (`?p=<slug>`): galería, color o tamaño, fotos propias si el producto las lleva, cantidad y agregar al carrito. Datos en `assets/js/producto-data.js` |
| envios.html | Costos de envío por zona (CABA y GBA fijos, Andreani según código postal), retiro urgente, puntos de retiro con horarios y mapa, tiempos de producción y qué hacer si algo llega mal. Costos y direcciones salen de `SHIPPING` en `assets/js/app.js` |
| ayuda.html | Cómo pedir, otras formas de mandar fotos (WhatsApp HD con pasos para iPhone y Android, Dropbox, WeTransfer, Google Drive, iCloud), tabla de tamaño según resolución y preguntas frecuentes con buscador y filtro por tema. Textos tomados de las páginas de ayuda, preguntas frecuentes, resolución y papel de la web actual |
| contacto.html | WhatsApp, teléfono, mail y redes, formulario de consulta (pide el número de pedido solo si la consulta es sobre un pedido, y también se puede mandar por WhatsApp con lo escrito) y los dos locales con mapa. La web actual no tiene página de contacto: los datos salen del inicio, el pie y la ayuda. En la demo la consulta queda guardada en el navegador; en la versión final tiene que llegar por mail |
| carrito.html | Detalle de productos, compra mínima, cupón, envíos y total. El envío se elige con el código postal: retiro en el Centro o Saavedra siempre; tarifa fija de CABA o GBA si el código postal es de esa zona; Andreani a domicilio o a sucursal cotizado para todo el país. El retiro urgente (3 hs, $ 9.000) solo se ofrece con retiro en Bolívar 238, como en la web actual |
| datos.html | Datos del comprador. Con envío, la dirección es obligatoria (calle con número, localidad, código postal y provincia, que se completa sola para CABA y GBA); con retiro en el local no se pide |
| pago.html | Transferencia, efectivo al retirar o Mercado Pago. El botón muestra el total. La confirmación dice qué sigue según el pago (con transferencia: alias y CBU para copiar y botón para mandar el comprobante por WhatsApp), dónde se retira o a dónde se envía, en cuánto está listo y el detalle del pedido |
| cuenta.html | Mi cuenta (solo con sesión iniciada; si no, manda a ingresar). Pedidos hechos con el correo de la cuenta, con estado, qué hacer según el estado (transferir, retirar, etc.), detalle y "Repetir pedido", que los vuelve a cargar al carrito. Datos editables, que también completan el checkout. Los estados son simulados: transferencia queda en "Esperando el pago", efectivo y Mercado Pago pasan a "En producción". En la versión final los cambia el local desde el panel |
| ingresar.html / registro.html | Inicio de sesión y registro (simulados: cualquier dato válido funciona). Ingresar tiene recuperación de contraseña (`#recuperar`), aviso de mayúsculas, vista de "Ya ingresaste" con cierre de sesión, y vuelve a la página desde la que se entró (`?volver=`). Registro tiene lo mismo, más nivel de seguridad de la contraseña en texto y, si el correo ya tiene cuenta en el navegador, ofrece ingresar o recuperar la contraseña. Al crear la cuenta vuelve a la página de origen con un aviso. |

## Atajos para presentar
- `carrito.html?demo=pedido`: carrito cargado que supera el mínimo y tiene descuento.
- `carrito.html?demo=minimo`: pedido de $ 1.300, muestra el aviso de compra mínima.
- `pago.html?demo=pago`: salta directo al pago con datos cargados.
- `cuenta.html?demo=cuenta`: sesión iniciada con tres pedidos en distintos estados.
- `?theme=dark` o `?theme=light` en cualquier página fuerza el modo.
- Cupones de prueba: `BIENVENIDA10`, `VERANO15`.

## Estilo

Para que no se vea como una plantilla, el papel (copias y notas) va apenas torcido, con cinta y esquinas de 2 a 4 px; la interfaz (botones, tarjetas, campos) queda derecha, con esquinas de 10 y 16 px. La letra manuscrita (Caveat, licencia OFL, en assets/fonts/) se usa solo en anotaciones cortas: las etiquetas del antes/después y los títulos de las notas. El marcador amarillo (clase marker) va en dos títulos como máximo por página.

## Pendiente de definir con el cliente
- Comisión de Mercado Pago: hoy es 6% de ejemplo (`MP_FEE_PCT` en `assets/js/app.js`).
- Qué tamaños tienen descuento por cantidad: se aplicó de 9×13 a 15×21, como muestra la web actual.
- Datos bancarios reales para transferencia.
- Fotos reales: dejarlas en `fotos-cliente/`.
- Reseñas: son 5 reseñas reales copiadas a mano, no se actualizan solas. En la versión final se pueden conectar con un widget (Trustindex, que ya usan hoy) o con la API de Google Places.
- Año de inicio: la demo dice 2004. La web actual dice 2005; confirmar con el cliente.
- **Retiro en Saavedra:** Roque Pérez 4854, de lunes a viernes de 11 a 17. Está activo en el checkout de la web actual aunque no figura en el inicio; se volvió a sumar a la demo. Confirmar el horario con la dueña.
- **Cotización de Andreani simulada:** la web actual cotiza en vivo con un plugin de Andreani (método `andreani_flexipaas`). La demo lo imita en `quoteAndreani` (`assets/js/app.js`): tarifa base por región más un recargo por kilo, calibrado con cotizaciones reales de 12/2026. El peso sale de `packageKg`. Las zonas por código postal (`cpArea`) son aproximadas: 1000-1499 CABA, 1500-1999 GBA.

## Para la versión final (si se avanza)
- **Cotizador de envíos:** el local ya tiene cuenta con Andreani. Con esas credenciales, el backend (PHP o Node) llama a la API de Andreani desde el servidor, nunca desde el navegador. Guardar las respuestas un rato por código postal y peso, usar una tabla fija si la API no responde, y recalcular el precio al confirmar el pedido. Para el peso hace falta una tabla real de cada tamaño y producto.
- **SEO: una página por medida.** Cada medida con su propia URL (`/revelado-10x15/`, `/fotos-polaroid/`, `/ampliacion-40x50/`), con título, H1, descripción, precio, usos, resolución mínima y preguntas frecuentes propios. Abajo va el mismo configurador, con esa medida ya elegida. La demo usa `revelar.html?t=`, que no posiciona.
  - Priorizar 10×15, polaroid y las ampliaciones (30×45, 40×50). Las medidas sin contenido propio suficiente se pueden agrupar.
  - Confirmar con datos de búsqueda reales (Search Console o el planificador de palabras clave) antes de definir cuántas páginas.
  - En WooCommerce, cada medida puede ser un producto con su propia página.
- **Avisos de compra por email y WhatsApp.** Al confirmar un pedido, mandarle al cliente un mensaje por los dos canales, distinto según cómo pagó:
  - Mercado Pago: confirmación de que la compra se hizo y el pago quedó aprobado.
  - Transferencia: aviso de que tiene que transferir, con el alias, el CBU, el monto y el número de pedido.
  - Efectivo al retirar: aviso de que paga en el local al retirar, con la dirección y el horario.
- **Páginas de producto:** cada producto tiene su página en `producto.html?p=<slug>` (álbumes, portarretratos, varios y los revelados que no entran en el configurador: 40×60 a 60×90, 4×4 e instantáneos). La descripción está copiada de la web actual, con los errores de tipeo corregidos; solo se sacaron los códigos internos (BDA.4, PF14060...). En la versión final conviene una URL limpia por producto (`/porta-retrato-10x15-marco-fino/`) y revisar los textos con el cliente. Las muestras de color del selector son aproximadas y la galería no cambia según el color.

Precios, envíos y reseñas tomados de imprimitusfotos.com (12/2026).
