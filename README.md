# Prod.Gived Vault

Catálogo privado y profesional para administrar tus **beats** (Detroit, Detroit Sample, Chill Detroit y español) y tu **biblioteca de samples**, en dos secciones independientes con navegación lateral.
Interfaz oscura tipo estudio de producción, con buscador instantáneo, filtros combinables, estadísticas propias por sección y título de YouTube listo para copiar.

- **Frontend:** HTML5 + CSS3 + JavaScript moderno (sin frameworks, sin build).
- **Backend:** Vercel Functions con Node.js.
- **Base de datos:** UN solo Google Sheet con DOS pestañas (`Beats` y `Samples`), mediante la **Google Sheets API v4** (librería oficial `@googleapis/sheets`).
- **Login privado:** Google Identity Services; el backend verifica el token y solo admite tu cuenta.
- **Prohibido Apps Script:** este proyecto no lo usa ni lo necesita.

```
Navegador (HTML/CSS/JS)  ->  /api/* (Vercel Functions)  ->  Google Sheets API v4  ->  Pestañas "Beats" y "Samples"
```

Endpoints del backend:

| Endpoint           | Métodos     | Qué hace                          |
| ------------------ | ----------- | --------------------------------- |
| `/api/config`      | GET         | Estado de configuración (público) |
| `/api/beats`       | GET, POST   | Listar y crear beats              |
| `/api/beats/:id`   | PUT, DELETE | Editar y eliminar un beat         |
| `/api/samples`     | GET, POST   | Listar y crear samples            |
| `/api/samples/:id` | PUT, DELETE | Editar y eliminar un sample       |

Cada sección lee y escribe **únicamente** en su pestaña: los beats nunca se mezclan con los samples.

---

## 1. Requisitos

- Node.js 20 o superior (https://nodejs.org).
- Una cuenta de Google para tu hoja y el login.

## 2. Instalación y modo demo (sin credenciales)

```bash
npm install
npm start
```

Abrí http://localhost:3000. Sin credenciales configuradas, la app arranca en **Modo Local / Demo**:

- Precarga 4 beats y 4 samples de ejemplo en `localStorage` (se borran si limpiás los datos del navegador).
- Podés crear, ver, editar, eliminar y cambiar estados en ambas secciones, además de filtrar, buscar y ver estadísticas.
- Nada se sube a internet: todo queda en tu navegador.

Otros comandos:

| Comando          | Qué hace                                         |
| ---------------- | ------------------------------------------------ |
| `npm start`      | Servidor local simple (solo frontend, modo demo) |
| `npm test`       | Pruebas del modelo, filtros, estadísticas y API  |
| `npm run lint`   | Chequeo de formato con Prettier                  |
| `npm run format` | Formatea todo el proyecto con Prettier           |

## 3. Estructura del proyecto

```
prodgived-vault/
├─ public/                  # Frontend estático (se sirve tal cual)
│  ├─ index.html            # Layout completo: navegación lateral + 2 secciones + modales
│  ├─ styles.css            # Tema Dark Studio / DAW
│  ├─ favicon.svg
│  └─ js/
│     ├─ app.js             # Arranque, secciones y conexión de eventos
│     ├─ state.js           # Estado global simple con suscripciones
│     ├─ render.js          # Render de la sección Beats (stats, tabla, tarjetas)
│     ├─ render-samples.js  # Render de la sección Samples
│     ├─ modal.js           # Modal Nuevo / Editar / Ver beat
│     ├─ sample-modal.js    # Modal Nuevo / Editar / Ver sample
│     ├─ dialogs.js         # Confirmación de borrado y configuración
│     ├─ login.js           # Pantalla de acceso con Google
│     ├─ beats.js           # Servicio de beats: localStorage o Google Sheets
│     ├─ samples.js         # Servicio de samples: localStorage o Google Sheets
│     ├─ samples-model.js   # Validación, filtros y estadísticas de samples
│     ├─ model.js           # Validación, filtros y estadísticas de beats
│     ├─ auth.js            # Google Identity Services + token de sesión
│     ├─ api.js             # Cliente HTTP hacia /api/*
│     ├─ toasts.js          # Notificaciones
│     ├─ icons.js           # Iconos SVG inline
│     └─ utils.js           # Escape seguro, portapapeles, fechas
├─ api/                     # Vercel Functions (Node.js)
│  ├─ config.js             # GET /api/config
│  ├─ beats.js              # GET y POST /api/beats
│  ├─ beats/[id].js         # PUT y DELETE /api/beats/:id
│  ├─ samples.js            # GET y POST /api/samples
│  ├─ samples/[id].js       # PUT y DELETE /api/samples/:id
│  └─ _lib/                 # http, env, auth (login) y sheets (repositorio por pestaña)
├─ shared/
│  ├─ beat-model.js         # Modelo de beats: validación estricta + mapeo de filas
│  └─ sample-model.js       # Modelo de samples: validación estricta + mapeo de filas
├─ scripts/
│  ├─ dev-server.mjs        # Servidor de desarrollo local
│  └─ test.mjs              # Pruebas automatizadas (npm test)
├─ vercel.json              # Output `public/` + rewrites SPA sin tocar /api
└─ .env.example             # Variables de entorno de ejemplo (sin secretos)
```

## 4. El modelo de datos (columnas de la hoja)

Cada beat usa exactamente estas columnas en la pestaña **`Beats`**:

```
id | nombre_trabajo | nombre_final | canal | estilo | bpm | key | estado |
tiene_sample | detalle_sample | fecha | link_beatstars | link_youtube | link_archivos | notas
```

- `canal`: `@prodgived` o `Español`
- `estilo`: `Detroit`, `Detroit Sample`, `Chill Detroit`, `Español`, `Otro`
- `estado`: `Boceto`, `Mezcla`, `Listo`, `Hacer video`, `Publicado`
- `tiene_sample`: `SI` o `NO`
- `fecha`: formato `YYYY-MM-DD`
- Si la pestaña está vacía, el backend crea los encabezados automáticamente la primera vez.

Cada sample usa exactamente estas columnas en la pestaña **`Samples`**:

```
id | nombre | tipo | bpm | key | origen | link | link_archivos | estado | fecha | notas
```

- `tipo`: `Melodía`, `Vocal`, `Instrumento`, `Loop`, `Drum`, `Otro`
- `estado`: `Sin usar`, `En uso`, `Favorito`
- `fecha`: formato `YYYY-MM-DD`
- Igual que con Beats: si la pestaña `Samples` está vacía, el backend crea los encabezados automáticamente.

## 5. Configuración de Google Cloud (paso a paso, sin programar)

1. **Creá el proyecto**: entrá a https://console.cloud.google.com → menú superior → "Nuevo proyecto" → nombre `prodgived-vault` → Crear.
2. **Habilitá la API**: en el menú, "APIs y servicios" → "Biblioteca" → buscá **Google Sheets API** → "Habilitar".
3. **Creá la Service Account**: "APIs y servicios" → "Credenciales" → "Crear credenciales" → "Cuenta de servicio" → nombre `vault-backend` → Crear (los roles no son necesarios) → Entrá a la cuenta creada → pestaña **"Claves"** → "Agregar clave" → "Crear clave nueva" → tipo **JSON** → se descarga un archivo JSON. De ese archivo vas a usar dos valores: `client_email` y `private_key`.
4. **Creá tu hoja**: en Google Sheets creá una hoja nueva con dos pestañas llamadas exactamente **`Beats`** y **`Samples`** (podés dejarlas vacías; los encabezados se crean solos).
5. **Compartí la hoja con la Service Account**: botón "Compartir" → pegá el `client_email` (termina en `...iam.gserviceaccount.com`) → permiso **Editor** → Enviar. Este paso es el que más se olvida.
6. **Creá el OAuth Client (para el login)**: "APIs y servicios" → "Credenciales" → "Crear credenciales" → "ID de cliente OAuth" → tipo **Aplicación web**:
   - En "Orígenes de JavaScript autorizados" agregá:
     - `http://localhost:3000`
     - `https://tu-proyecto.vercel.app` (el dominio final te lo da Vercel al desplegar; podés editarlo después)
   - Crear → copiá el **Client ID** (termina en `apps.googleusercontent.com`).
7. **Tu email autorizado**: la app solo deja pasar la sesión de la cuenta que pongas en `GOOGLE_ALLOWED_EMAIL`.

## 6. Variables de entorno

Cargá estas variables en Vercel (Settings → Environment Variables). Nunca las subas a GitHub: `.env` está ignorado por git y hay un `.env.example` de referencia.

| Variable                       | Qué es                                                      |
| ------------------------------ | ----------------------------------------------------------- |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | El `client_email` de la Service Account                     |
| `GOOGLE_PRIVATE_KEY`           | El `private_key` del JSON, entre comillas y con los `\n`    |
| `GOOGLE_SHEET_ID`              | El ID de tu hoja (la parte de la URL entre `/d/` y `/edit`) |
| `GOOGLE_SHEET_TAB`             | `Beats`: pestaña de beats (valor por defecto)               |
| `GOOGLE_SAMPLE_TAB`            | `Samples`: pestaña de samples (opcional, por defecto)       |
| `GOOGLE_CLIENT_ID`             | Client ID OAuth (dato público, lo usa el login)             |
| `GOOGLE_ALLOWED_EMAIL`         | Tu cuenta de Google: la única autorizada                    |

Consejo para `GOOGLE_PRIVATE_KEY`: copiá el valor completo incluyendo `-----BEGIN PRIVATE KEY-----` y `-----END PRIVATE KEY-----\n` tal cual aparece en el JSON, con las secuencias `\n` literales, y en Vercel guardalo envuelto entre comillas dobles.

## 7. Probar en local con el backend real (opcional)

```bash
npm install -g vercel
vercel link
vercel env pull .env.local
vercel dev
```

`vercel dev` levanta frontend y funciones en un solo puerto con tus variables reales: podés loguearte y operar contra tu hoja desde tu máquina.

## 8. Desplejar en Vercel

1. Subí el proyecto a GitHub (from this folder: `git init`, `git add .`, `git commit -m "Prod.Gived Vault"`, y conectalo a tu repo).
2. En https://vercel.com → "Add New Project" → importá el repo.
3. Cargá las 6 variables de entorno de la sección anterior (entorno Production y Preview).
4. **Deploy**. `vercel.json` ya configura todo lo demás: sirve `public/` como frontend, mantiene `/api/*` como funciones y redirige cualquier otra ruta a `index.html`.
5. Cuando Vercel te dé el dominio final, volvé al paso 6.5 de Google Cloud y agregá ese dominio a los orígenes autorizados del OAuth Client.

## 9. Verificar que todo funciona

1. Abrí `https://tu-proyecto.vercel.app/api/config` → debe responder JSON con `"configured": true`.
2. Entrá a la app → pantalla de login → ingresá con **tu** cuenta de Google.
3. El indicador debe pasar a **"Conectado a Google Sheets"** (solo se muestra si el listado se descargó de verdad).
4. Creá un beat de prueba → abrí tu hoja → la fila tiene que aparecer en la pestaña `Beats`.
5. Editá su estado desde la tabla → verificá en la hoja que cambió.
6. Cambiá a la sección **Samples** desde la navegación lateral → creá un sample → la fila tiene que aparecer en la pestaña `Samples`.
7. Editá y eliminá el sample de prueba → confirmá que la hoja refleja los cambios. Los beats no se tienen que ver afectados.

## 10. Seguridad

- La clave privada de la Service Account **nunca llega al navegador**: solo existe en las variables de entorno del servidor.
- Todas las operaciones sobre `/api/*` exigen un token de Google firmado, con audiencia correcta y email verificado.
- El backend rechaza cualquier cuenta distinta de `GOOGLE_ALLOWED_EMAIL` (error `forbidden`).
- El frontend escapa todo el contenido de la hoja al renderizar, y los links solo se vuelven clickeables si empiezan con `http(s)://`.

## 11. Solución de problemas

| Mensaje / síntoma                              | Causa probable                               | Solución                                                                        |
| ---------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- |
| `No encontré la pestaña «Beats»` / `«Samples»` | Falta la pestaña o tiene otro nombre         | Creala con el nombre exacto (o ajustá `GOOGLE_SHEET_TAB` / `GOOGLE_SAMPLE_TAB`) |
| `Faltan: ...columnas`                          | Encabezados incompletos o renombrados        | Respetá los 15 encabezados de la sección 4                                      |
| `La cuenta de servicio no tiene permisos`      | No compartiste la hoja con el `client_email` | Compartila como **Editor** (sección 5, paso 5)                                  |
| `No encontré la hoja de cálculo`               | `GOOGLE_SHEET_ID` incorrecto                 | Copiá de nuevo el ID de la URL de tu hoja                                       |
| `Las credenciales ... son inválidas`           | `GOOGLE_PRIVATE_KEY` mal copiado             | Volvé a copiarlo completo, con `\n` y comillas (sección 6)                      |
| `Esta cuenta no está autorizada`               | Te logueaste con otra cuenta                 | Usá la cuenta de `GOOGLE_ALLOWED_EMAIL`                                         |
| Login no aparece / botón de Google con error   | Dominio no autorizado en el OAuth Client     | Agregá el dominio de Vercel y `http://localhost:3000` como origen autorizado    |
| `Tu sesión expiró`                             | El token de Google venció                    | Volvé a iniciar sesión desde la pantalla de acceso                              |
| Quedó en "Modo Local / Demo" en Vercel         | Faltan variables de entorno                  | Completá las 6 variables y redeployá                                            |

---

Hecho para Prod.Gived. Detroit, samples y español en un solo vault.
