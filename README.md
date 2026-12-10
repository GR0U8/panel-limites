# panel-limites

Un mod para Claude Code que muestra en un panel cuánto te queda de tus límites de uso de Claude: el **límite de 5 horas** (⏳) y el **límite semanal** (📅).

![Panel con los anillos del límite de 5 horas y del semanal](docs/captura.png)

*Vista de ejemplo, con valores de muestra.*

En la app de escritorio los dibuja como anillos concéntricos, al estilo de los anillos de actividad: cada anillo está lleno con lo que te **queda**. Al lado verás el porcentaje libre y cuánto falta para que se reinicie cada límite. En la terminal se muestra solo el texto.

- Se actualiza solo tras cada respuesta de Claude, y la cuenta atrás avanza cada minuto.
- Se abre al empezar cada sesión; también con el comando `/limites`.
- No hace peticiones por su cuenta: usa los datos de uso que Claude Code ya recibe con cada respuesta.
- Necesita un plan de suscripción (Pro, Max…). Con una clave de API no hay límites que mostrar.

## Instalación

En la línea de comandos de una sesión de Claude Code en la terminal:

```
/plugin install panel-limites --marketplace GR0U8/panel-limites
```

Responde `y` para añadir el marketplace y elige el ámbito con Enter.

Desde una consola:

```
claude plugin install panel-limites --marketplace GR0U8/panel-limites
```

En la app de escritorio, donde `/plugin` no funciona: pulsa **+** junto al cuadro de mensajes, luego **Plugins**, **Add marketplace** con `GR0U8/panel-limites` y después **Add plugin**.

## Licencia

MIT
