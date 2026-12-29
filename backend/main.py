from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from database import engine, Base
from routes.auth_routes import router as auth_router
from routes.project_routes import router as project_router
from routes.review_routes import router as review_router
from routes.assistant_routes import router as assistant_router
from config import get_settings

settings = get_settings()

if not settings.DEBUG and settings.SECRET_KEY == "CodeForge2024":
    raise RuntimeError("SECRET_KEY must be set to a secure random value when DEBUG is False.")

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-Powered Multi-Agent Code Review Platform",
)

allowed_origins = [origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(project_router)
app.include_router(review_router)
app.include_router(assistant_router)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "Something went wrong. Please try again.",
            "detail": str(exc) if settings.DEBUG else None,
        },
    )


@app.get("/")
def root():
    return {"name": settings.APP_NAME, "version": settings.APP_VERSION, "status": "running"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}