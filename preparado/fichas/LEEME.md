# Preparado, NO creado: modelo de ficha para subagentes

Son borradores. No están en `.claude/agents`, así que ningún agente los usa.

**La idea:** una ficha se parte en dos. El **método** es igual para todos los clientes. Los **datos del cliente** viven en la carpeta de ese cliente.

| Parte | Quién la ve | Qué lleva |
|---|---|---|
| Método | Todos | Qué hace, cómo trabaja, qué no hace, cómo se revisa |
| Datos del cliente | Solo ese cliente | Rutas, marca, reglas, permisos |

Aquí están los dos puestos por crear: `custodio.md` y `pauta.md`. Las 10 fichas reales no se tocaron: hoy mezclan método y datos de NLURIN, y habría que partirlas igual antes de atender a otro cliente.
