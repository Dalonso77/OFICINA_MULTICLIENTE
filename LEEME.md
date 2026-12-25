# Oficina multicliente

Una sola oficina, con una sala por cliente. Al tocar la sala de NLURIN se abre su espacio, que guarda sus datos aparte. **Solo lee**: no crea agentes, no cambia el CRM ni NLURIN, y lo único que envía es la conversación (ver abajo). La oficina original (`OFICINA_NLURIN`) sigue aparte.

## Usarla
- **Oficina de la empresa:** doble clic en `Abrir Oficina Multicliente.cmd`.
- **Sala de NLURIN:** tócala en la sección «Marcas para comercializar». Muestra solo el proyecto. «← Volver a la oficina» te regresa. También abre sola con `Abrir Espacio NLURIN.cmd`.
- **Cerrar todo:** `Cerrar Oficina Multicliente.cmd` y luego cierra las ventanas.
- Ábrelas siempre con esos archivos: llevan la clave de entrada. Escribir solo la dirección pide la clave la primera vez.

## Qué se ve
| | Empresa (4848) | NLURIN (4849) |
|---|---|---|
| Oficina y Esquema | 9 áreas, con toda la gente | No: la gente está una sola vez, en la empresa |
| Propio | Cartera, carga de trabajo, costo, comisión y ganancia («sin datos») | Avance, pendientes, piezas y qué agente lleva cada cosa |
| Cómo trabajamos | Lo tomado de Accenture, Globant y BCP; separación; equipos | Recorrido de un pedido |

## Cómo se separan los datos
1. Cada oficina es un programa aparte, con su puerto y su clave. `Abrir Oficina Multicliente.cmd` entrega a tu ventana su clave y la de cada cliente, para que entres tocando la sala; el servidor de la empresa no entrega la del cliente. Quien use esa ventana puede entrar a todos los espacios. Las claves quedan guardadas en el navegador aunque cierres la oficina, y al abrirla otro programa de esta misma cuenta de Windows podría verlas.
2. El espacio de un cliente lee su ficha, su archivo de órdenes y sus sesiones de Claude. A su pantalla solo llegan su proyecto, el nombre del agente que lleva cada cosa y «Quién decide qué»; no llegan puestos ni estados de la gente. Una ruta fuera de su carpeta se rechaza.
3. La empresa ve su tarjeta (nombre, proyecto, servicios, responsable) y un resumen: estados, cantidades y horas. Si la ficha del cliente lo permite, también el nombre corto de sus tareas en curso y de las que esperan la decisión de Diego. Ningún texto de órdenes ni conversaciones.
4. A un cliente nunca se le envía dinero, cartera, ni las áreas B2B, Administración y Legal, aunque su ficha las pida.

**Cuidado al escribir una ficha:** el nombre, el proyecto, los servicios y el responsable los ve la empresa. No poner ahí datos privados: el programa rechaza textos largos, pero no puede saber si uno corto es privado.

**Límite:** todo corre en la misma cuenta de Windows. Un agente de esta cuenta aún podría abrir archivos de otro cliente. Hasta resolverlo, no debe entrar un segundo cliente real. Está preparado en `preparado/CUENTAS_Y_CARPETAS.md`.

## De dónde salen los estados
- CRM, MARCA, AURA y subagentes: de sus sesiones en esta laptop.
- Codex: solo si uno de los tres agentes lo consulta en ese momento.
- Coordinador, personas y dinero: «sin datos».
- Tareas: la columna del kanban de cada «Orden N» (base `C:\data\kanban`, solo lectura). La ficha dice en `kanban` qué tableros son del cliente; los nombres también se eligen en la ficha. «Aprobado» sale como «pendiente»: Dalonso está de acuerdo, pero falta hacerlo.

## Cambiarla
- `organigrama.json`: áreas y puestos (general). `"apartado": true` pone un área en el apartado de ventas. `empresa.json`: solo de la empresa; en `secciones` se dice a cuál va cada cliente. `clientes/<cliente>/ficha.json`: solo de ese cliente.
- Pantalla: `web/src-nuevo/` (empresa) y `web/src/` (sala de cada cliente); después, `node construir.mjs`. Si cambia `servidor/`, cerrar y abrir.
- Pruebas: `node --test pruebas/aislamiento.test.mjs`, `organigrama.test.mjs` y `estado.test.mjs`.
- `datos/` guarda claves y resúmenes: no compartir.
- Quedaron de la copia y no se usan: `agentes.json`, `web/src/chat.jsx`, `compartido.jsx`, `lanzamiento.jsx`, `pendientes.jsx`, `reunion.jsx`, `servidor/buzon.mjs` y `web/publico/logo-nlurin.svg`.

## Diseño nuevo y diseño anterior (24/12)

Diego aprobó el diseño nuevo: es el que se abre en la oficina de la empresa. Su código está en `web/src-nuevo` y `web/publico/nuevo.*`.

El anterior no se borró. Con la oficina encendida se ve en `http://localhost:4848/anterior`, y hay una copia de su pantalla y su servidor en `respaldo/diseno-anterior-2026-12-24`. `web/src` sigue en uso: arma la sala de cada cliente.

## Conversar en la oficina (24/12)

Lo que escribes en «Conversa en la oficina» lo contesta Claude Code, el que ya está en la laptop, con tu plan. No usa claves nuevas.
- **Qué recibe:** tu mensaje, lo último que se dijo y los estados que ya muestra la pantalla de la empresa. No recibe textos de trabajo de un cliente, no abre archivos y no tiene herramientas.
- **Qué no hace:** no es una orden, no llega a las sesiones y no se guarda en la laptop. La oficina recuerda en memoria las tres últimas conversaciones, por diez minutos. Los avatares no son los agentes: Claude habla por ellos con lo que ve la oficina.
- **Quién contesta:** de uno a tres. Si falta un dato, lo dicen. Un filtro descarta casi todas las cifras y los avances que no salen de los datos, pero no es perfecto: ante algo importante, pregunta en la sesión.
- **Si no se puede:** dice por qué (sin cupo, sin cuenta, tardó mucho). No vuelve a las frases fijas.
- **Gasto:** cada mensaje anota segundos y cantidades, sin texto, en `datos/gasto-conversacion.jsonl`.
- **Solo en la empresa:** la sala de un cliente no conversa. Las reglas están en `servidor/conversa.mjs`; sus pruebas, en `pruebas/conversa.test.mjs`.

- Los agentes de área, el coordinador y Codex le dicen «Diego»; los subagentes, «jefe».
- Cada agente puede decir qué tareas tiene en curso y cuáles esperan la decisión de Diego. Del cliente solo sale el número de la tarea; el nombre es el de su ficha (`tareas`). Pasa solo si la ficha dice `"empresaVeTareas": true`. Una orden nueva que no esté en la ficha no se conoce: el avatar lo dice. `con` sirve para una tarea de dos áreas.

## Radio del café (24/12)

- Un clic en el aparato de la zona de café (o en su letrero «Radio») la prende; otro clic la apaga. Siempre empieza apagada.
- La primera vez pone el playlist que eligió Diego el 24/12. Con «Cambiar playlist» se pega el enlace de otro, que sea público. El enlace y el volumen quedan guardados solo en ese navegador.
- Usa el reproductor oficial de YouTube, a la vista en el panel derecho. Puede traer anuncios. No descarga música ni usa cuentas o claves.
- El reproductor vive en una página aparte (`/radio`, `web/publico/radio.js`) que se abre con el otro nombre de la misma laptop (`127.0.0.1` o `localhost`). Así YouTube no puede ver las claves ni los datos de la oficina. No juntar esa página con la principal.
- YouTube sí recibe lo normal de cualquier video: la dirección de internet de la laptop y qué se escucha.
- Sigue sonando al cambiar de vista y al entrar o salir de la sala de un cliente, hasta que se apaga. Dentro de una sala también se puede prender. Se corta si se cierra la pestaña o se recarga la página.
- Para eso, la sala del cliente se abre en un marco dentro de la oficina. Sigue siendo otro programa, con su puerto y su clave; el navegador no deja que la oficina lea la sala ni al revés. Solo la oficina de la empresa puede mostrar una sala así.
- Con la radio prendida, una versión nueva de la oficina espera a que se apague para recargar la página.
