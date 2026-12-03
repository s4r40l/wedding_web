```markdown
# 💍 Web de Boda — Confirmación de Asistencia (RSVP) con Flask, Vercel y Notion

Aplicación web estática con backend *serverless* en Python (Flask) desplegada en Vercel, diseñada para gestionar las confirmaciones de asistencia (RSVP) de los invitados de la boda y sincronizarlas automáticamente con una base de datos de Notion sin depender de bases de datos externas de pago.

---

## 📋 Tabla de Contenidos

1. [Características Principales](#-características-principales)
2. [Arquitectura y Stack Tecnológico](#-arquitectura-y-stack-tecnológico)
3. [Estructura del Proyecto](#-estructura-del-proyecto)
4. [Requisitos Previos](#-requisitos-previos)
5. [Configuración de la Base de Datos en Notion](#-configuración-de-la-base-de-datos-en-notion)
6. [Variables de Entorno](#-variables-de-entorno)
7. [Instalación y Ejecución en Local](#-instalación-y-ejecución-en-local)
8. [Despliegue en Vercel](#-despliegue-en-vercel)
9. [Documentación de la API (`POST /api/rsvp`)](#-documentación-de-la-api-post-apirsvp)
10. [Solución de Problemas Frecuentes](#-solución-de-problemas-frecuentes)

---

## ✨ Características Principales

- **Cuenta atrás en tiempo real:** Contador dinámico hasta la fecha del enlace (`12 de Junio de 2027`).
- **Secciones de invitación completas:** Historia de la pareja en formato *timeline*, información del evento (*Wedding Planner*, *Dresscode*, ceremonia y cóctel/banquete), galería de imágenes y sección de regalos.
- **Copia rápida de Bizum e IBAN:** Botones interactivos con confirmación visual temporal (`¡Copiado!`) y respaldo para entornos locales sin HTTPS.
- **Formulario RSVP personalizado:**
  - Campo de **Nombre y apellidos** (obligatorio).
  - Selector de **Confirmación de asistencia** (`si` / `no`).
  - Selección múltiple de **Preferencias o alergias alimentarias** (*Sin gluten*, *Sin lactosa*, *Vegano*, *Vegetariano*).
- **Sincronización directa con Notion API:**
  - Crea automáticamente una fila nueva en la base de datos de Notion si el invitado no existe.
  - **Detección inteligente de duplicados:** Normaliza los nombres (eliminando tildes, mayúsculas y espacios extra) para buscar registros previos. Si el invitado vuelve a enviar el formulario, actualiza su fila existente (`PATCH`) en lugar de crear duplicados.
- **Arquitectura Serverless 24/7:** Funciona de forma autónoma en Vercel sin necesidad de mantener un servidor propio ni un ordenador encendido.

---

## 🛠 Arquitectura y Stack Tecnológico

- **Frontend:** HTML5, CSS3 (diseño responsivo con variables CSS y *media queries*) y JavaScript (Vanilla JS con `fetch` asíncrono).
- **Backend:** Python 3 + Flask (`api/main.py`).
- **Cliente HTTP:** `requests` para la comunicación directa con la API REST de Notion (`Notion-Version: 2022-06-28`).
- **Hosting y Serverless Functions:** Vercel.
- **Almacenamiento / Gestión de Invitados:** Notion Database.

### Flujo de Datos

```text
[Navegador del Invitado]
        │
        ▼  POST /api/rsvp (JSON: nombre, asistencia, menu)
[Vercel Serverless Function - Flask (api/main.py)]
        │
        ├──► 1. POST /v1/databases/{DATABASE_ID}/query (Busca invitado normalizado)
        │
        ├──► 2a. Si existe     ──► PATCH /v1/pages/{page_id} (Actualiza Estado y Condiciones)
        └──► 2b. Si no existe  ──► POST  /v1/pages           (Crea nuevo registro en Notion)

```

---

## 📁 Estructura del Proyecto

```text
├── api/
│   └── main.py              # Backend Flask con el endpoint /api/rsvp y lógica de Notion
├── media/                   # Imágenes de ejemplo para la galería (imagen1.jpeg .. imagen6.jpeg)
├── index.html               # Estructura principal de la web, timeline, información, regalos y RSVP
├── style.css                # Estilos globales, variables de tema y diseño responsivo
├── index.js                 # Cuenta atrás, menú móvil, copia de Bizum/IBAN y envío AJAX del RSVP
├── requirements.txt         # Dependencias de Python (flask, requests)
├── vercel.json              # Configuración de rutas y rewrites para Vercel (si aplica)
└── README.md                # Documentación del proyecto

```

---

## 📦 Requisitos Previos

* **Python 3.10+** (para pruebas en local).
* Una cuenta de **Notion** con permisos de propietario/administrador sobre el espacio de trabajo donde reside la lista de invitados.
* Una cuenta de **Vercel** conectada al repositorio de GitHub del proyecto.

---

## 🗂 Configuración de la Base de Datos en Notion

### 1. Estructura de Columnas Requerida

La base de datos de Notion debe contener exactamente las siguientes propiedades (respetando mayúsculas y tildes):

| Nombre de Propiedad | Tipo en Notion | Valores / Opciones Esperadas | Descripción |
| --- | --- | --- | --- |
| **`Nombre`** | `Title` (Título) | Texto libre | Nombre y apellidos del invitado. |
| **`Estado`** | `Select` (Selección) | `Confirmado`, `No asiste` | Estado de confirmación del invitado. |
| **`Condiciones`** | `Multi-select` (Selección múltiple) | `Sin gluten`, `Sin lactosa`, `Vegano`, `Vegetariano` | Preferencias o alergias alimentarias. |

> **Nota importante:** La propiedad `Estado` debe ser de tipo **`Select`** (no `Status`), ya que el backend envía la estructura `{"select": {"name": ...}}`.

### 2. Crear la Integración Interna en Notion

1. Accede a [Notion My Integrations](https://www.notion.so/my-integrations).
2. Crea una nueva integración interna (por ejemplo, `weddingweb`) dentro del **mismo Workspace** donde está tu tabla de invitados.
3. Copia el **Internal Integration Secret** (`ntn_...`). Este será tu `NOTION_TOKEN`.
4. Abre tu base de datos en Notion, haz clic en el menú **`•••`** (arriba a la derecha) → **Connections / Conexiones** → selecciona tu integración (`weddingweb`) y confirma el acceso.

### 3. Obtener el `DATABASE_ID` Correcto

1. Abre la base de datos a página completa en el navegador.
2. Haz clic en **`•••`** → **Copy link to view** (o copia la URL de la barra de direcciones).
3. Observa el formato de la URL:

```text
[https://www.notion.so/](https://www.notion.so/)<workspace>/<DATABASE_ID>?v=<VIEW_ID>

```

4. Copia **únicamente los 32 caracteres hexadecimales anteriores a `?v=**` (el `DATABASE_ID`). **No** uses los 32 caracteres posteriores a `v=`, ya que corresponden al identificador de la vista (`VIEW_ID`) y provocarán un error `404 object_not_found`.

---

## 🔐 Variables de Entorno

El backend requiere las siguientes variables de entorno configuradas tanto en local como en el panel de **Vercel → Settings → Environment Variables** (marcadas para **Production** y **Preview**):

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `NOTION_TOKEN` | Secreto de la integración interna de Notion | `ntn_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `DATABASE_ID` | ID de 32 caracteres de la base de datos de Notion | `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |

> **Seguridad:** Nunca subas tokens ni IDs reales al código fuente del repositorio. Mantén siempre los valores por defecto vacíos (`os.environ.get("NOTION_TOKEN", "")`).

---

## 💻 Instalación y Ejecución en Local

1. **Clonar el repositorio:**

```bash
git clone <URL_DE_TU_REPOSITORIO>
cd <NOMBRE_DEL_PROYECTO>

```

2. **Crear y activar un entorno virtual:**

```bash
python -m venv venv
# En Windows:
venv\Scripts\activate
# En Linux / macOS:
source venv/bin/activate

```

3. **Instalar las dependencias:**

```bash
pip install -r requirements.txt

```

4. **Definir las variables de entorno en la terminal:**

```bash
# En Linux / macOS:
export NOTION_TOKEN="tu_token_de_notion"
export DATABASE_ID="tu_database_id_de_32_caracteres"

# En Windows (PowerShell):
$env:NOTION_TOKEN="tu_token_de_notion"
$env:DATABASE_ID="tu_database_id_de_32_caracteres"

```

5. **Arrancar el servidor Flask:**

```bash
python api/main.py

```

El backend quedará escuchando en `http://127.0.0.1:5000`.

---

## 🚀 Despliegue en Vercel

1. Sube tus cambios a la rama principal (`main`) de GitHub.
2. En **Vercel**, importa el repositorio y dirígete a **Settings → Environment Variables**.
3. Añade `NOTION_TOKEN` y `DATABASE_ID` asegurándote de marcar los entornos **Production** y **Preview**.
4. Ve a la pestaña **Deployments** y pulsa **Redeploy** en el último despliegue para que las funciones *serverless* carguen las variables recién guardadas.

---

## 📡 Documentación de la API (`POST /api/rsvp`)

### Petición (`Request`)

* **URL:** `/api/rsvp`
* **Método:** `POST`
* **Headers:** `Content-Type: application/json`
* **Cuerpo (JSON):**

```json
{
  "nombre": "Carlos Ruiz",
  "asistencia": "si",
  "menu": "Sin gluten, Vegetariano"
}

```

### Respuestas (`Responses`)

* **`201 Created`** — Invitado registrado por primera vez en Notion:

```json
{
  "status": "created",
  "created": true
}

```

* **`200 OK`** — El invitado ya existía y sus datos se han actualizado:

```json
{
  "status": "updated",
  "created": false
}

```

* **`400 Bad Request`** — Falta el campo obligatorio `nombre`:

```json
{
  "error": "El nombre es obligatorio"
}

```

* **`500 Internal Server Error`** — Faltan variables de entorno (`NOTION_TOKEN` o `DATABASE_ID`) o error inesperado:

```json
{
  "error": "Faltan configurar NOTION_TOKEN o DATABASE_ID en el entorno"
}

```

* **`502 Bad Gateway`** — Error devuelto directamente por la API de Notion (permisos, ID o esquema de columnas):

```json
{
  "error": "Error de Notion",
  "detalle": "{...}"
}

```

---

## 🔧 Solución de Problemas Frecuentes

* **Error `404 object_not_found` (`Could not find database with ID...`):**
* Verifica que `DATABASE_ID` contiene los **32 caracteres anteriores a `?v=**` en la URL de Notion y no los posteriores.
* Confirma que la integración (`weddingweb`) está conectada explícitamente a esa tabla mediante el menú `•••` → **Connections** y que pertenece al mismo Workspace.


* **Error `400 validation_error` (`Estado is expected to be select`):**
* En Notion, la columna `Estado` está configurada como *Select* en lugar de *Status*. Asegúrate de que `main.py` envía `"Estado": {"select": {"name": estado_notion}}`.


* **Los cambios en variables de entorno de Vercel no surten efecto:**
* Vercel no aplica cambios en variables de entorno a despliegues ya construidos; realiza siempre un **Redeploy** tras modificar `NOTION_TOKEN` o `DATABASE_ID`.



```

```