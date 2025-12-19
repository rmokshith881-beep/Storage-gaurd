import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles
import os
from app.routers.admin_routes import admin_router
from app.routers.auth import authentication_router

    
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Admin Microservice application lifespan events"""
    # Startup
    logger.info("🚀 Starting Admin Microservice")

    # Initialize database tables
    try:
        # Import all models first to ensure they're registered with Base.metadata
        from app.schemas.postgres_base import (
            Base, User, Admin, Officer, Farmer, Landowner, 
            AgriCopilot, Vendor, Buyer, PasswordResetToken,
            LandParcel, Plot, SoilThreshold, SoilHealth, LabReport,
            LandLease, WorkAssignment, Seed, Sowing, SoilTest,
            CropPlan, Irrigation, VendorSchedule, Rfq, Bid,
            JobAward, Job, Invoice, InvoiceItem, Payment,
            InputRequest, Subsidy, WeatherData, CropRecommendation,
            RecommendationHistory, CropProfile, StorageLocation,
            StorageRFQ, StorageBid, StorageJob, StorageProof,
            SLABreach, CropInspection
        )
        from app.connections.postgres_connection import engine
        
        # Now create all tables
        logger.info("📊 Creating database tables...")
        Base.metadata.create_all(bind=engine)
        logger.info("✅ Database tables initialized successfully")
        
    except Exception as e:
        logger.error(f"❌ Failed to initialize database tables: {e}")
        logger.exception(e)
        logger.error("Please ensure the PostgreSQL database exists and is accessible")
    
    # Initialize database connections
    try:
        from app.connections.postgres_connection import get_db
        logger.info("✅ PostgreSQL connection configured")
    except Exception as e:
        logger.error(f"❌ PostgreSQL init failed: {e}")
    
    yield
    
    # Shutdown
    logger.info("🛑 Shutting down Admin Microservice")


app = FastAPI(lifespan=lifespan, title="Admin Microservice API", version="1.0.0")

# Mount static files for serving uploaded images
uploads_dir = os.path.join(os.getcwd(), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# Security middleware (allow localhost and any host during development)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["*", "localhost", "127.0.0.1"]
)

# CORS middleware - Enhanced for mobile device support
# Allow both HTTP (dev) and HTTPS (production) origins, including mobile access
app.add_middleware( 
    CORSMiddleware,
    allow_origins=[
        "*",  # Allow all origins for development (including mobile devices on local network)
        # Production origins
        "https://beta.agrihublife.ai",
        "https://api.agrihublife.ai",
        # Local development
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000", 
        "http://127.0.0.1:8000",
        # Mobile access patterns (common local IP ranges)
        "http://192.168.*:3000",
        "http://10.*:3000",
        "http://172.*:3000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=[
        "*",
        "Accept",
        "Accept-Language", 
        "Content-Language",
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "X-CSRFToken",
        "Cache-Control",
        "Pragma",
        # Mobile-specific headers
        "User-Agent",
        "X-Forwarded-For",
        "X-Real-IP",
    ],
    expose_headers=["*"]
)


# Include routers - Admin Microservice only
app.include_router(admin_router)
app.include_router(authentication_router)

