"""
Product Story Backend - FastAPI Server
"""
import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load environment variables
load_dotenv()

# Create FastAPI app
app = FastAPI(
    title="Product Story API",
    description="Transform before → after stories into engaging content",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Import and include routers
from api import video, image, music, caption

app.include_router(video.router, prefix="/api/video", tags=["video"])
app.include_router(image.router, prefix="/api/image", tags=["image"])
app.include_router(music.router, prefix="/api/music", tags=["music"])
app.include_router(caption.router, prefix="/api/text", tags=["text"])


@app.get("/")
async def root():
    return {
        "name": "Product Story API",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
