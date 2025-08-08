import json
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

@app.get("/health")
async def health():
    return {"ok": True}

@app.websocket("/ws/audio")
async def audio_ws(ws: WebSocket):
    await ws.accept()
    try:
        await ws.send_text("hello from gateway")
        persona = "default"
        while True:
            msg = await ws.receive()
            if "text" in msg:
                try:
                    data = json.loads(msg["text"])
                    if data.get("type") == "start":
                        persona = data.get("personaId", "default")
                        await ws.send_text(f"session started with persona={persona}")
                    elif data.get("type") == "end":
                        await ws.send_text("session ended")
                except Exception:
                    await ws.send_text("unrecognized text frame")
            elif "bytes" in msg:
                await ws.send_text(f"rx audio chunk: {len(msg['bytes'])} bytes")
    except WebSocketDisconnect:
        pass
