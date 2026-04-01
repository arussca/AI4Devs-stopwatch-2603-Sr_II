# ✍️ Ejercicio Stopwatch 🔴 prompt empleados

---

- **Desarrollador humano**: Anthony Russo Cabrera
- **Copiloto**: Claude Code v2.1.89
- **Modelo**: Sonnet 4.6 High effort
- **Tiempo aproximado consumido en total por el copiloto**: 45 minutos.
- **Resultado**:

  ![Resultado](./result.gif)


- [✍️ Ejercicio Stopwatch 🔴 prompt empleados](#️-ejercicio-stopwatch--prompt-empleados)
  - [Iteración 1: Definición de un plan de acción y su ejecución para resolver el ejercicio](#iteración-1-definición-de-un-plan-de-acción-y-su-ejecución-para-resolver-el-ejercicio)
  - [Iteración 2: Refactorización a formato IIFE y eliminación de módulos ES6](#iteración-2-refactorización-a-formato-iife-y-eliminación-de-módulos-es6)
  - [Iteración 3: Ajustes visuales y de diseño responsivo](#iteración-3-ajustes-visuales-y-de-diseño-responsivo)
  - [Iteración final necesaria.](#iteración-final-necesaria)


---

## Iteración 1: Definición de un plan de acción y su ejecución para resolver el ejercicio

Definir el prompt inicial, intentando aplicar las técnicas conocidas de Prompt Engineering a este ejercicio
con la finalidad de minimizar las interacciones y maximizar el potencial dirigido del copiloto.

**Prompt utilizado:**

># ✍️ Ejercicio Stopwatch 🔴
>
>## Rol
>
>Eres un experto con amplia experiencia en el diseño de arquitecturas software y desarrollo de aplicaciones web.
>Aplicas adecuadamente un diseño arquitectónico basado en las reglas de negocio (Domain-Driven Design o DDD).
>Sigues buenas prácticas de codificación (Clean Code) y empleas técnicas de modelado, como C4 o las vistas 4+1,
>para definir la arquitectura del sistema con precisión, apoyándonos en diagramas UML. Planificas con un exhaustividad
>en las primeras etapas del ciclo de vida de un producto software, antes de iniciar la fase de implementación, de modo
>que se aporte el máximo valor posible y se evite el rework.
>
>## Contexto
>
>Existe un repositorio, llamado `AI4Devs-stopwatch-2603-Sr_II`, que consiste en proponer un ejercicio práctico para implementar:
>en una aplicación web las siguientes funciones:
>
>- un cronómetro (stopwatch).
>- un temporizador (countdown).
>
>El usuario sólo podrá ejecutar una de ellas a la vez.
>
>En el siguiente (enlace)[https://www.online-stopwatch.com/html5/timers/online-stopwatch0812f/vector/?v=190326134331&c=1.8]
>se puede encontrar la aplicación sobre la que se basa este ejercicio.
>
>### Estructura
>
>La estructura del repositorio y su finalidad son las siguientes:
>
>```sh
>AI4Devs-stopwatch-2603-Sr_II # Directorio raíz del repositorio.
>├── package-lock.json        # Fichero JSON que registra las versiones exactas de todas las dependencias del proyecto.
>├── README.md                # Fichero Markdown que describe el reto de manera resumida. Lo hace en inglés y español.
>├── res                      # Directorio empleado para ejemplificar el resultado esperado.
>│   └── stopwatch.png        # Imagen que ejemplifica parcialmente la apariencia y funcionalidad del reto a resolver.
>├── stopwatch-ARC            # Directorio que contendrá la solución, basándose en la plantilla impuesta por el diretorio `template`.
>│   ├── index.html           # Fichero HTML principal en el que implementar la solución de la web estática con los requisitos exigidos.
>│   ├── script.js            # Fichero JavaScript que contendrá toda la funcionalidad de nuestra solución para superar con éxito el reto.
>│   ├── prompts.md           # Fichero Markdown que debe contener toda la interacción con la IA para resolver el reto.
>│   └── ai-specs             # Directorio que contendrá información relevante para abordar la solución con ayuda de la IA.
>└── template                 # Directorio read-only que ejemplifica el contenido mínimo que debe tener la solución.
>    ├── index.html           # Fichero HTML de ejemplo de web estática que incorpora el script.js para dar solución al problema planteado.
>    └── script.js            # Fichero JavaScript vacío para indicar que allí debe estar el código fuente que implemente la solución del reto.
>
>5 directories, 19 files
>```
>
>### Stack tecnológico
>
>- HTML estático.
>- JavaScript Vanilla.
>- CSS
>
>### Requisitos funcionales
>
>El funcionamiento de la aplicación debe seguir la siguiente máquina de estados finita:
>
>```mermaid
>stateDiagram-v2
>    direction LR
>    Main --> Stopwatch: stopwatch
>    state Stopwatch {
>        direction TB
>        A_Ready: ⏱️ Ready
>        A_Running: ▶️ Running
>        A_Paused: ⏸️ Paused
>        A_Finished: 🚨🔔 Finished
>        [*] --> A_Ready: (implicit Clear)
>        A_Ready --> A_Running: Start
>        A_Running --> A_Paused: Pause
>        A_Paused --> A_Running: Continue
>        A_Paused --> A_Ready: Clear
>        A_Running --> A_Ready: Clear
>        A_Running --> A_Finished: time max. reached
>        A_Finished --> A_Ready: Clear
>    }
>    Stopwatch --> Main: Back
>
>    Main --> Countdown: countdown
>    state Countdown {
>        direction TB
>        B_Setup: ⚙️ Setup
>        B_Ready: ⏱️ Ready
>        B_Running: ▶️ Running
>        B_Paused: ⏸️ Paused
>        B_Finished: 🚨🔔 Finished
>        [*] --> B_Setup
>        B_Setup --> B_Ready: Set
>        B_Setup --> B_Setup: Clear
>        B_Ready --> B_Running: Start
>        B_Running --> B_Paused: Pause
>        B_Paused --> B_Running: Continue
>        B_Running --> B_Finished: time left is min.
>        B_Finished --> B_Ready: Clear
>        B_Paused --> B_Ready: Clear
>        B_Running --> B_Ready: Clear
>    }
>    Countdown --> Main: Back
>```
>
>#### Requisitos generales
>
>- Al iniciar la aplicación o recargar la aplicación se presentará al usuario la capacidad de elegir ejecutar entre:
>   - El cronómetro (stopwatch).
>   - El temporizador (countdown).
>- No será posible ejecutar simultáneamente el cronómetro y el temporizador, pues ambas son mutuamente excluyentes.
>- Se debe permitir deshacer esta elección, en cuyo caso se volverá a ofrecer la posibilidad de volver a elegir.
>- El cronómetro es un contador de tiempo incremental.
>- El temporizador cuenta el tiempo de forma decreciente.
>- El tiempo se puede definir con el siguiente formato `HHH:MM:SS`, donde:
>  - `HHH` representan las horas.
>  - `MM` representan los minutos.
>  - `SS` representan los segundos.
>- Tanto para cronómetro como para el temporizador el rango de tiempo está comprendido entre:
>  - El tiempo máximo permitido es de 999 horas, 59 minutos, 59 segundos y 999 milisegundos.
>  - El tiempo mínimo permitido es de 0 horas, 0 minutos, 0 segundos y 0 milisegundos.
>- No está permitido el tiempo con valores en negativo.
>- Los minutos y segundos siguen el sistema sexagesimal; es decir, sus valores permitidos están limitados por el rango [0-59].
>- El rango permitido de los milisegundos es [0-999].
>- La velocidad de actualización de mayor a menor de los contadores de tiempo (creciente o decrecientes) son las siguientes:
>  - Milisegundos
>  - Segundos
>  - Minutos
>  - Horas
>
>- En estado `Ready` se hará lo siguiente:
>  - El contador de tiempo no se actualizará.
>  - La acciones permitidas y visibles deben ser:
>    - `Start`.
>    - `Clear`.
>  - El color fondo del contador de tiempo será transparente.
>  - No se emitirá una alarma sonora.
>
>- En estado `Running` se hará lo siguiente:
>  - Los contadores de tiempo se deberá actualizar acorde a la frecuencia de cada unidad y de forma sincronizada con el resto de unidades.
>  - La acciones permitidas y visibles deben ser:
>    - `Pause`.
>    - `Clear`.
>  - El color fondo del contador de tiempo será transparente.
>  - No se emitirá una alarma sonora.
>
>- En estado `Paused` se hará lo siguiente:
>  - El contador de tiempo no se actualizará.
>  - La acciones permitidas y visibles deben ser:
>    - `Continue`.
>    - `Clear`.
>  - El color fondo del contador de tiempo será transparente.
>  - No se emitirá una alarma sonora.
>
>- Sólo mientras el estado sea `Finished` se hará lo siguiente:
>  - Mostrará acción `Clear` solamente.
>  - Emitirá una alarma sonora durante 10 segundos desde que se alcance el estado.
>  - Hará que el color fondo del contador de tiempo cambie en un parpadeo entre el fondo rojo y transparente.
>
>#### Requisitos del cronómetro
>
>- La acción `Clear`, a parte de la transición de estado descrita en el diagrama, debe fijar el tiempo al mínimo,
>  reiniciando la cuenta. Es decir, debe fijar el contador de tiempo a 0 horas, 0 minutos, 0 segundos y 0 milisegundos.
>
>#### Temporizador
>
>- En estado `Setup` se hará lo siguiente:
>  - Se definirá el contador de tiempo.
>  - No está permitido que el usuario defina milisegundos.
>  - Cada dígito indicado por el usuario (pulsado o con clic de ratón) se transferirá a la unidad de segundos, desplazando
>    el resto de dígitos con anterioridad a la ordenes de magnitud superiores. Ejemplos:
>    - Si el usuario indica sólamente un 3, entonces representa 3 segundos.
>    - Si el usuario indica 45, entonces representa 45 segundos.
>    - Si el usuario indica 123845, entonces representa 12 horas, 38 minutos y 45 segundos.
>  - Debe hacerse las transformaciones necesarias para que el tiempo indicado respete los límites máximos y el sistema sexagesimal.
>    Ejemplos:
>    - Si el usuario indica 90, entonces representa sería equivalente a 90 segundos, siendo 1 minuto y 30 segundos equivalentes.
>    - Si el usuario indica 999999, entonces representa sería equivalente a 100 horas, 40 minutos y 39 segundos.
>  - La acciones permitidas y visibles deben ser:
>    - `Set`. Determina la cantidad tiempo del temporizador. Si el tiempo indicado es 0 o ninguno, entonces
>      se fija a 10 segundos como tiempo elegido.
>    - `Clear`. Permite borrar cualquier elección del usuario; es decir, el contado vuelve tiempo 0.
>
>- La acción `Clear` en cualquier otro estado que no sea `Setup`, a parte de la transición de estado descrita en el diagrama,
>  debe fijar el tiempo a la elección del usuario en estado `Setup`. Algunos ejemplos.
>  - El usuario eligió 1 hora, entonces la acción `Clear` cuando no se está en `Setup` fija el contador a 1 hora.
>  - El usuario eligió 30 segundos, entonces la acción `Clear` cuando no se está en `Setup` fija el contador a 1 hora.
>
>### Requisitos de diseño
>
>En el directorio `AI4Devs-stopwatch-2603-Sr_II/stopwatch-ARC/ai-specs` se encuentran una colección de imágenes PNG que
>determinarán la distribución de los elementos en cada estado, los estilos, animaciones, la paleta de colores, etc.
>Se debe respectar al máximo todos estos aspectos.
>
>La correspondencia entre las imágenes y los estados listados anteriormente son los siguientes:
>
>- Para el estado `Main` se corresponde la imágen `00-main-menu.png`.
>- Para el estado `Stopwatch`.`Ready` se corresponde la imágen `A-stopwatch-01-ready.png`.
>- Para el estado `Stopwatch`.`Running` se corresponde la imágen `A-stopwatch-02-running.png`.
>- Para el estado `Stopwatch`.`Paused` se corresponde la imágen `A-stopwatch-03-paused.png`.
>- Para el estado `Stopwatch`.`Finished` se corresponde la imágen `A-stopwatch-04-finished.png`.
>- Para el estado `Countdown`.`Setup` se corresponde la imágen `B-countdown-01-setup.png`.
>- Para el estado `Countdown`.`Ready` se corresponde la imágen `B-countdown-02-ready.png`.
>- Para el estado `Countdown`.`Running` se corresponde la imágen `B-countdown-03-running.png`.
>- Para el estado `Countdown`.`Paused` se corresponde la imágen `B-countdown-04-paused.png`.
>- Para el estado `Countdown`.`Finished` se corresponde la imágen `B-countdown-05-finished.png`.
>
>Salvo algunas excepciones que luego se abordarán, la mayoría de capturas reflejan la existencia de elementos comunes,
>tales como:
>- **Contador de tiempo**. Con marco centrado en borde negro con la representación del tiempo en formato `HH:MM:SS`; además,
>  se milisegundos debajo de los segundos.
>- **Botón `Clear`**.
>- **Botón cambiante dependiendo del estado**. Puede tratarse de las acciones `Start`, `Pause` y `Continue`.
>
>Una de las execpciones es el estado `Main`, en el que se ve grafica con flechas de colores las funciones:
>- Cronómetro. En la mitad vertical a la izquierda con flecha verde apuntando hacia arriba.
>- Temporizador. En la mitad vertical a la derecha con flecha rojo apuntando hacia abajo.
>
>La otra excepción es el estado `Countdown`.`Setup`, en el que debe existir una dos filas de botones con los números del
>0 a 9 más los botones para las acciones `Set` y `Clear.
>
>## Instrucciones y formato
>
>Debes elaborar un plan de acción detallado y exhaustivo para la dirigir bien la fase de implementación, la cual será
>ejecutada por un copiloto de inteligencia artificial.
>
>A continuación, enumero una lista de MUST (no negociables) que debe contemplar el plan y la implementación:
>
>- Introducir el problema planteado con un alto nivel de detalle.
>- Respetar todas las reglas de negocio definidas.
>- Seguir pricipios de codificación SOLID, Clean Architecture, y DDD en el diseño de la arquitectura.
>- Generar documentación Markdown con diagramas mermaid que guíe el desarrollo de la funcionalidad: modelo C4 o vistas 4 +1.
>- Definir etapas incrementales en la implementación de nuestra solución, incluyendo validaciones.
>  Es crucial que las definiciones de estas etapas apliquen la que cada una de ellas se desarrolle de manera independiente y aislada. A modo de ejemplo, te sugiero estas etapas:
>   1. Extraer y definir la guía de estilos en el fichero `styles.ccs` a partir de las imágenes.
>      Puedes emplear el (enlace)[https://www.online-stopwatch.com/html5/timers/online-stopwatch0812f/vector/?v=190326134331&c=1.8]
>      a la aplicación web exclusivamente para extraer la guía de estilos.
>   2. Añadir los elementos del DOM en fichero JavaScript `script.js`, incluyendo un elemento `link` para los estilos.
>   3. Codificar clases para la gestión de máquina de estados.
>   4. Codificar clases para gestionar las funciones `Stopwatch` y `Countdown` con idepedencia de los botones.
>   5. Codificar la asociación entre elementos del DOM, las clases y los eventos.
>   7. Aplicar estilos.
>   8. Documentar el código fuente.
>   9. Generar tests funcionales.
>   10. Generar manual de usuario.
>   11. etc.
>- Generar tests unitarios en un fichero JavaScript aparte del código funcional.
>- Las tareas a parte de estar incluidas en el plan deben listarse en un fichero Markdown, llamado `task.md`,
>  ubicado dentro del directorio `AI4Devs-stopwatch-2603-Sr_II/stopwatch-ARC/ai-specs`.
>  El formato esperado es el siguiente:
>
>  ```
>  ## 1. <Purpose of the task #1>
>
>  - [x] 1.1 <Task action #1>
>  - [ ] 1.2 <Task action #2>
>
>  ## 2. <Purpose of the task #2>
>
>  - [ ] 2.1 <Task action #1>
>  - [ ] 2.2 <Task action #2>
>
>  ```
>  Este se deberá actualizar, marcando como hecho cada vez que se complete una tarea por la IA.
>- Emplear el idioma inglés en la codificación, documentación, tareas, plan y manuales de usuario que se puedan generar.
>- Genera manual básico de usuario sobre nuestra solución en formato Markdown.
>- El plan debe generarse en un fichero Markdown, llamado `plan.md`, ubicado dentro del directorio `AI4Devs-stopwatch-2603-Sr_II/stopwatch-ARC/ai-specs`.
>
>## Refinamiento dirigido por humano
>
>Antes de elaborar el plan, consúltame si necesitas información adicional.
>
>Consúltame antes de tomar alguna decisión sobre la dirección o línea de trabajo del plan.
> 

**Respuesta resumida del copiloto:**

El copiloto necesita resolver algunos asuntos antes de elaborar el plan detallado.

- Elección entre codificación en múltiples o simple fichero JavaScripts. Elijo múltiples ficheros JavaScript.
- Elección entre el modelo C4 vs 4+1 para la documentación de la arquitectura. Elijo el modelo C4.
- Elección entre distintas soluciones para los tests unitarios. Elijo sin depedencias externas.

---

## Iteración 2: Refactorización a formato IIFE y eliminación de módulos ES6

Adaptar la arquitectura del código para eliminar la dependencia de módulos ES6 (`import`/`export`), utilizando el patrón IIFE (Immediately Invoked Function Expression). Esto permite ejecutar la aplicación de forma local sin requerir un servidor HTTP.

**Prompt utilizado:**

> Refactoriza para que no sea necesaria la sentencia `python3 --m http.server 8080` para ejecutar la aplicación.
> Aplica el patrón IIFE/namespace.

**Respuesta resumida del copiloto:**

El copiloto modificó todos los archivos fuente (`stopwatch.js`, `countdown.js`, `audio-manager.js`, `ui-controller.js`, `script.js` y `tests.js`) eliminando las sentencias `import` y `export`. En su lugar, encapsuló las clases en funciones autoejecutables (IIFE) y expuso los símbolos a través del espacio de nombres global `TimerApp`. Además, actualizó `index.html` y `tests.html` con las etiquetas `<script>` correspondientes en orden. Finalizó verificando que no quedaran rastros de módulos ES6 y confirmando que los archivos HTML ya se pueden abrir directamente en el navegador.

---

## Iteración 3: Ajustes visuales y de diseño responsivo

Corregir el desbordamiento del texto del cronómetro que ocultaba los segundos, hacer que la aplicación ocupe toda la pantalla de forma responsiva y actualizar el texto del encabezado.

**Prompt utilizado:**

> Genial. Tengo algunas peticiones:
> 1. Es necesario corregir el aspecto, ya que no se visualizan los segundos.
> 2. La aplicación debe abarcar toda el área disponible y permitir que se adapte a múltiples tamaños de dispositivos (diseño responsive).
> 3. El texto "www.online-stopwatch.com" debe ser reemplazado por "AI4Devs stopwatch/countdown exercise"

**Respuesta resumida del copiloto:**

El copiloto identificó y solucionó los tres problemas indicados. Modificó `styles.css` aplicando la función `clamp()` al tamaño de la fuente principal (`--fs-display`) para que los caracteres encajen siempre en el ancho disponible. También ajustó el contenedor principal (`.app-shell`) a `width: 100%; min-height: 100dvh` para ocupar toda la pantalla y adaptó los paddings/márgenes laterales. En `ui-controller.js`, cambió el texto del encabezado según lo solicitado. Al terminar, presentó un resumen detallado de los ajustes aplicados para garantizar que el diseño sea adaptable a cualquier dispositivo.

---

## Iteración final necesaria

Teniendo en cuenta que se inició el proceso con un 45% de cuota diaria consumida, se alcanza la cuota máxima de consumo diario.

Sería necesario realizar un último ajuste final, sobre todo en lo que respecta a la documentación y manual de usuario, que ha quedado obsoleto después
de los cambios introducidos en la [iteración 2](#iteración-2-refactorización-a-formato-iife-y-eliminación-de-módulos-es6)
