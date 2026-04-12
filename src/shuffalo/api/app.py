from fastapi import FastAPI

app = FastAPI(title="Shuffalo", version="0.0.0")


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}
