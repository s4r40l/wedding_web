import os
import unicodedata
from flask import Flask, jsonify, request
import requests

app = Flask(__name__)

NOTION_TOKEN = os.environ.get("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", "")
DATABASE_ID = os.environ.get("9f86f1e802f74729875cacb2608154c9", "")

NOTION_HEADERS = {
    "Authorization": f"Bearer {NOTION_TOKEN}",
    "Notion-Version": "2022-06-28",
    "Content-Type": "application/json",
}

# Ajusta estos textos si en tu columna "Estado" de Notion tienen otro nombre exacto
ESTADO_CONFIRMADO = "Confirmado"
ESTADO_RECHAZADO = "No asiste"


def normalizar(texto: str) -> str:
    """Elimina tildes, pasa a minúsculas y limpia espacios extra para comparar nombres."""
    sin_tildes = "".join(
        c for c in unicodedata.normalize("NFD", texto or "")
        if unicodedata.category(c) != "Mn"
    )
    return " ".join(sin_tildes.lower().strip().split())


def parsear_condiciones(texto_menu: str) -> list[dict]:
    """Convierte texto separado por comas en etiquetas para la columna Multi-select 'Condiciones'."""
    if not texto_menu or not texto_menu.strip():
        return []
    etiquetas = [item.strip() for item in texto_menu.split(",") if item.strip()]
    return [{"name": etiqueta} for etiqueta in etiquetas]


def buscar_invitado(nombre: str) -> dict | None:
    """Busca si el invitado ya existe en Notion ignorando tildes y mayúsculas."""
    objetivo = normalizar(nombre)
    cursor = None

    while True:
        payload = {"page_size": 100}
        if cursor:
            payload["start_cursor"] = cursor

        resp = requests.post(
            f"https://api.notion.com/v1/databases/{DATABASE_ID}/query",
            headers=NOTION_HEADERS,
            json=payload,
            timeout=15,
        )
        resp.raise_for_status()
        data = resp.json()

        for page in data.get("results", []):
            title_items = page.get("properties", {}).get("Nombre", {}).get("title", [])
            nombre_notion = "".join(t.get("plain_text", "") for t in title_items)
            if normalizar(nombre_notion) == objetivo:
                return page

        if not data.get("has_more"):
            return None
        cursor = data.get("next_cursor")


@app.post("/api/rsvp")
def procesar_rsvp():
    if not NOTION_TOKEN or not DATABASE_ID:
        return jsonify({
            "error": "Faltan configurar NOTION_TOKEN o NOTION_DATABASE_ID en el entorno"
        }), 500

    datos = request.get_json(silent=True) or {}
    nombre = (datos.get("nombre") or "").strip()
    asistencia = (datos.get("asistencia") or "").strip().lower()
    menu = (datos.get("menu") or "").strip()
    cancion = (datos.get("cancion") or "").strip()

    if not nombre:
        return jsonify({"error": "El nombre es obligatorio"}), 400

    estado_notion = ESTADO_CONFIRMADO if asistencia == "si" else ESTADO_RECHAZADO

    properties = {
        "Estado": {"status": {"name": estado_notion}},
        "Condiciones": {"multi_select": parsear_condiciones(menu)},
    }

    # Si creas una columna tipo Text llamada "Canción" en Notion, descomenta estas 3 líneas:
    # if cancion:
    #     properties["Canción"] = {"rich_text": [{"text": {"content": cancion}}]}

    try:
        existente = buscar_invitado(nombre)

        if existente:
            resp = requests.patch(
                f"https://api.notion.com/v1/pages/{existente['id']}",
                headers=NOTION_HEADERS,
                json={"properties": properties},
                timeout=15,
            )
            resp.raise_for_status()
            return jsonify({"status": "updated", "created": False}), 200

        properties["Nombre"] = {
            "title": [{"text": {"content": nombre}}]
        }
        resp = requests.post(
            "https://api.notion.com/v1/pages",
            headers=NOTION_HEADERS,
            json={
                "parent": {"database_id": DATABASE_ID},
                "properties": properties,
            },
            timeout=15,
        )
        resp.raise_for_status()
        return jsonify({"status": "created", "created": True}), 201

    except requests.HTTPError as exc:
        detalle = exc.response.text if exc.response is not None else str(exc)
        return jsonify({"error": "Error de Notion", "detalle": detalle}), 502
    except Exception as exc:
        return jsonify({"error": "Error interno", "detalle": str(exc)}), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)