from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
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
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "ai": get_ai_status(),
        "scheduler": get_scheduler_status(),
    }
