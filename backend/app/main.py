
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.camera import router as camera_router

app = FastAPI(
    title="VisionGuide AI API",
    description="AI-powered assistive vision application",
    version="1.0.0"
)

app.include_router(camera_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to VisionGuide AI Backend!",
        "status": "Running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "VisionGuide AI"
    }
