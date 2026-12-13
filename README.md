# Planner Físico

Web para que un preparador físico planifique y gestione los entrenamientos de sus grupos y clientes.
Hecha con **React (Vite)** y **Firebase (Firestore + Authentication)**, en el plan gratuito *Spark*.

## Qué incluye

| Sección | Qué hace |
|---|---|
| **Semana** | Calendario de lunes a domingo con las sesiones de cada grupo: hora, objetivo, número de ejercicios y de personas, y aviso si hay alguien lesionado. Cada día tiene su botón «Añadir», y arriba están los botones para cambiar de semana y para copiar la semana anterior. |
| **Día** | Las sesiones del día con sus personas, las restricciones de quien esté lesionado y el plan de ejercicios en una tabla. El botón «Registrar asistencia» apunta la asistencia, el RPE y las notas de todo el grupo a la vez. |
| **Grupos** | Tabla con todos los grupos, sus personas, lesionados y la próxima sesión. Dentro de cada grupo se ven sus personas, las sesiones de esta semana y siguientes y el historial. Para sesiones individuales se crea un grupo con una sola persona. |
| **Ejercicios** | Biblioteca de ejercicios agrupada por categoría, con material, técnica, vídeo y series y repeticiones por defecto, que se rellenan solas al meterlos en una sesión. También se pueden crear desde el editor de sesiones. |
| **Clientes** | Ficha de cada jugador o cliente con sus lesiones (zona, diagnóstico, restricciones, estado y fechas), sus datos y el registro de entrenamientos con el resumen de los últimos 30 días. |

Las restricciones de una lesión activa aparecen al planificar la sesión y en la vista del día, para que no se pasen por alto.

## Probarla sin Firebase (modo demo)

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Si no hay archivo `.env`, la app arranca en **modo demo** con datos de ejemplo guardados en el navegador.

## Conectar Firestore (gratis)

1. Entra en https://console.firebase.google.com > **Crear proyecto** (puedes desactivar Google Analytics). No hace falta tarjeta: el proyecto queda en el plan gratuito *Spark*.
2. **Firestore Database > Crear base de datos** > edición *Standard*, ubicación `europe-southwest1 (Madrid)` o `eur3`, modo producción.
3. **Authentication > Comenzar > Email/contraseña > Habilitar**. En la pestaña *Users*, **Añadir usuario** con el email y la contraseña del entrenador. Copia su **User UID**.
4. **Configuración del proyecto > Tus apps > Web** > registra la app y copia el objeto `firebaseConfig`.
5. Copia `.env.example` como `.env` y pega ahí los valores.
6. En `firestore.rules`, sustituye `PEGA_AQUI_EL_UID_DEL_ENTRENADOR` por el UID del paso 3 y publica las reglas: o bien pégalas en **Firestore > Reglas**, o bien con la CLI (ver abajo).
7. `npm run dev` > ahora pide login y guarda todo en Firestore.

> La app usa caché offline: si en la pista no hay cobertura, se puede seguir consultando y editando y se sincroniza al volver la conexión.

## Publicarla en internet (Firebase Hosting, también gratis)

```bash
npm install -g firebase-tools
firebase login
firebase use --add            # elige tu proyecto
npm run build
firebase deploy               # sube la web y las reglas de Firestore
```

Te dará una URL tipo `https://tu-proyecto.web.app` que el entrenador puede abrir en el móvil o el ordenador (en el móvil: *Añadir a pantalla de inicio*).

## Publicarla en GitHub Pages

El proyecto ya trae el flujo de publicación en `.github/workflows/deploy.yml`.

1. Crea el repositorio en GitHub como **público** y vacío, sin marcar README, .gitignore ni licencia (el proyecto ya los tiene).
2. Sube el código a la rama `main`. El archivo `.env` no se sube, porque está en `.gitignore`.
3. En el repositorio, ve a **Settings > Pages** y en **Source** elige **GitHub Actions**.
4. En **Settings > Secrets and variables > Actions**, crea un secreto por cada línea de tu `.env` (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, etc.) con el mismo nombre y valor. Si no los creas, la web se publica en modo demo.
5. En la consola de Firebase, ve a **Authentication > Configuración > Dominios autorizados** y añade `tu-usuario.github.io`.
6. Cada vez que subas cambios a `main` se vuelve a publicar sola. La dirección será `https://tu-usuario.github.io/nombre-del-repo/`.

Las direcciones internas de la app llevan `#` (por ejemplo `.../#/semana`). Así se puede recargar cualquier página o compartir un enlace sin que GitHub Pages devuelva un error 404.

## Límites del plan gratuito

Firestore Spark: 1 GiB de datos, 50.000 lecturas, 20.000 escrituras y 20.000 borrados al día. Para un entrenador con varios grupos es más que suficiente.

## Estructura de datos (Firestore)

```
exercises/{id}     name, category, material, description, videoUrl, defaultSets, defaultReps
clients/{id}       name, phone, email, birthDate, level, notes, active,
                   injuries: [{ id, zone, description, restrictions, startDate, endDate, status }]
groups/{id}        name, color, description, memberIds: [clientId]
sessions/{id}      date 'YYYY-MM-DD', start, end, groupId, focus, notes,
                   exercises: [{ exerciseId, sets, reps, load, rest, notes }]
trainingLogs/{id}  clientId, date, sessionId, groupId, focus, attended, rpe, notes
users/{uid}        name, email, role, clientId   (nombre, tipo de cuenta y, en jugadores, su ficha)
wellness/{clientId}_{fecha}               descanso de la mañana y seenBy.entrenador
afterTraining/{clientId}_{fecha}_{tipo}   después de entrenar (tenis o fisico) y seen
dayPlans           date, time, objectives, content, recipientIds, authorId, authorRole
```

No hace falta crear índices compuestos: todas las consultas usan un único campo.

## Código

```
src/
  firebase.js          inicialización (o modo demo si no hay .env)
  data/db.js           capa de datos: Firestore o localStorage con la misma API
  data/hooks.jsx       suscripciones a los datos y datos maestros compartidos
  data/seed.js         datos de ejemplo del modo demo
  pages/               Semana, Día, Grupos, Grupo, Ejercicios, Clientes, Cliente
  components/          editor de sesión, registro de asistencia, formularios, UI
  constants.js         nombre de la app, categorías de ejercicios, colores
```

La barra lateral saluda a quien ha entrado con su nombre («Buenas tardes, Miriam»). El nombre se guarda en `users/{uid}`: la app lo pide la primera vez que alguien entra sin nombre y se puede cambiar desde el menú de la cuenta. También se puede poner a mano en la consola de Firebase (**Firestore Database > Datos > colección `users`**, documento con el UID de la cuenta y un campo `name`).

### Tipos de cuenta

Cada cuenta tiene un rol en `users/{uid}.role`:

- **preparador**: acceso completo. La cuenta principal (UID fijo en `firestore.rules` y en `src/constants.js`) lo tiene siempre, aunque su ficha no tenga rol. Crea fichas de jugador de tenis y de cliente de solo físico. En **Seguimiento** lee el descanso de todos y el cuestionario de después del físico, los marca como leídos y envía planes del día.
- **entrenador** (de tenis): en **Hoy** lee el cuestionario de descanso de sus jugadores y lo marca como leído, envía el plan del día y revisa el cuestionario después del entrenamiento de tenis. En **Jugadores** crea y edita fichas de jugador.
- **jugador**: lo usan jugadores y clientes. Cada mañana responde cómo ha descansado, ve las instrucciones del día y después de entrenar cuenta cómo le ha ido. Su ficha lleva `clientId`, el id de su documento en `clients`. Cuando el entrenador o el preparador marcan algo como leído, el jugador ve «Leído por» y el nombre de quien lo ha leído (el campo `name` de su ficha en `users`).

Las fichas tienen `kind`: `jugador` (tenis y físico) o `cliente` (solo físico). Las fichas antiguas sin tipo pasan a `jugador` la primera vez que entra el preparador.

Para dar acceso a la app basta con poner el email al crear la ficha: le llega un correo para elegir su contraseña. A una ficha que ya existe se le da acceso desde **Editar datos > Acceso a la app**.

Las cuentas de entrenador de tenis se crean a mano:

1. En **Authentication > Users > Add user**, con su email y una contraseña provisional. Copia el **User UID**.
2. En **Firestore Database > Datos > colección `users`**, crea un documento cuyo ID sea ese UID, con los campos `name` (texto), `email` (texto) y `role` (texto, valor `entrenador`).
3. Desde la pantalla de entrada, la persona puede usar «He olvidado la contraseña» para poner la suya.

Una cuenta sin rol puede entrar pero solo ve un aviso de que aún no tiene acceso.

En modo demo se puede probar cada rol desde la consola del navegador con `localStorage.setItem('planner-demo-role', 'entrenador')` (o `jugador`, o `preparador`) y recargando. Con `planner-demo-client` se elige qué ficha usa el jugador (por defecto `c1`).

`APP_NAME` en `src/constants.js` es el nombre que aparece en la pantalla de inicio de sesión.
