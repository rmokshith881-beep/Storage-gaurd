import uvicorn
from app import app
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

if __name__ == "__main__":
    # Determine host/port dynamically from settings (.env), with safe defaults
    host = (settings.HOST or "0.0.0.0").strip()
    try:
        port = int(settings.PORT)
    except Exception:
        port = 8000

    print(f"[STARTUP] Admin Microservice API binding -> host={host} port={port}")

    # Listen on all interfaces so Swagger UI in the browser can reach the API
    uvicorn.run(app, host=host, port=port, reload=True, access_log=True)

