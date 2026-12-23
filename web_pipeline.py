import json
import os
from http.server import BaseHTTPRequestHandler

os.environ.setdefault("OPENCV_IO_MAX_IMAGE_PIXELS", "4000000")
from run_pipeline import handle_request


class PipelineHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 4400000:
                raise ValueError("Please upload a smaller image.")
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict) or "image_path" in payload:
                raise ValueError("Expected a JSON object with optional image_base64.")
            payload["action"] = self.action
            result = handle_request(payload)
            body = json.dumps(result, allow_nan=False).encode()
            if len(body) > 4400000:
                raise ValueError("Results too large. Please use a smaller image.")
            status = 200
        except Exception as exc:
            message = str(exc) if isinstance(exc, ValueError) else "Invalid image or parameters."
            body = json.dumps({"status": "error", "message": message[:200]}).encode()
            status = 400
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
