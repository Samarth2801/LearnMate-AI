from contextlib import asynccontextmanager
from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.config import settings
from app.database import Base, engine
from app.routers import (
    auth,
    dashboard,
    documents,
    flashcards,
    profile,
    quizzes,
    roadmap,
    subjects,
    syllabus,
    tutor,
    weak_topics,
)
from app.services.ai_provider import get_ai_status
from app.services.scheduler_service import get_scheduler_status, start_scheduler, stop_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist in dev if migrations haven't been run manually
    Base.metadata.create_all(bind=engine)
    start_scheduler()
    yield
    stop_scheduler()


app = FastAPI(
    title=settings.APP_NAME,
    description="LearnMate AI — Your Syllabus. Your Pace. Your Personal AI Tutor.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(subjects.router)
app.include_router(documents.router)
app.include_router(syllabus.router)
app.include_router(roadmap.router)
app.include_router(tutor.router)
app.include_router(quizzes.router)
app.include_router(weak_topics.router)
app.include_router(flashcards.router)
app.include_router(dashboard.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "app": settings.APP_NAME,
        "status": "running",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    db_status = "connected"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = f"error: {type(exc).__name__}"

    storage_backend = (
        "supabase"
        if (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY)
        else "local"
    )
    payload = {
        "status": "healthy" if db_status == "connected" else "degraded",
        "app": settings.APP_NAME,
        "database": db_status,
        "storage": storage_backend,
        "ai": get_ai_status(),
        "scheduler": get_scheduler_status(),
    }
    if db_status != "connected":
        return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content=payload)
    return payload
