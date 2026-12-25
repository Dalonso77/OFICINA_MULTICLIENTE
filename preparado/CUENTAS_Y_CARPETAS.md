# Preparado, NO ejecutado: cuentas de Windows y carpetas cerradas

Nada de esto se hizo. Cambia la laptop y necesita el «Confirmo» de Diego, un paso a la vez.

## Por qué hace falta
La oficina ya separa lo que entrega cada servidor. Pero todo corre en la misma cuenta de Windows: un agente que trabaje en esta cuenta todavía podría abrir los archivos de otro cliente. Las claves de `datos/acceso` tampoco protegen de quien ya está dentro de esta cuenta.

**Mientras esto no esté hecho, no debe entrar un segundo cliente real.**

## Pasos propuestos
| Paso | Qué cambia | Cómo se vuelve atrás |
|---|---|---|
| 1. Crear dos cuentas de prueba sin permisos de administrador (Cliente A y B) | La laptop tiene dos cuentas más. Diego escribe las contraseñas | Se desactivan las cuentas |
| 2. Crear una carpeta ficticia por cuenta, fuera de las carpetas de NLURIN, y cerrarla | Solo esa cuenta y el administrador la abren | Antes se guarda una copia de los permisos |
| 3. Probar desde A: leer la carpeta de B, usar un acceso directo, y preguntar a Claude y a Codex por algo de B | Nada | — |
| 4. Si todo se niega, pasar NLURIN a su propia cuenta | Es lo más delicado: sesiones, memoria, rutas y Codex | Se decide aparte, después del lanzamiento o cuando Diego diga |

## Por comprobar antes
- Si usar la misma cuenta de Claude en dos clientes comparte sesiones o conectores. Si comparte, cada cliente necesitaría su cuenta, y eso tiene costo.
- Qué usuarios de Windows usa Codex para leer, para no quitarle el acceso.
- Base de datos: cada cliente nuevo iría con instalación, base y claves propias. El CRM no está probado para varios clientes.
