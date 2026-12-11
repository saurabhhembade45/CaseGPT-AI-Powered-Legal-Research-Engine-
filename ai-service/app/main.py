from fastapi import FastAPI

app = FastAPI(
    title="CaseGPT AI Service",
    version="1.0.0"
)

@app.get("/health")
def health_check():
    return {
        "success": True,
        "message": "CaseGPT AI Service is running"
    }