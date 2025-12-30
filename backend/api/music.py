"""
Music API - Music-2.0 Generation
"""
import os
import requests
import logging
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter()

API_KEY = os.getenv("MINIMAX_API_KEY")
BASE_URL = "https://api.minimax.io/v1/music_generation"


class MusicRequest(BaseModel):
    prompt: str
    lyrics: str = "----------"  # Required by API, use dashes for instrumental
    output_format: str = "url"


class MusicResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


@router.post("/generate")
async def generate_music(request: MusicRequest) -> MusicResponse:
    """
    Generate music from prompt
    """
    logger.info(f"Generating music: {request.prompt[:50]}...")
    try:
        headers = {
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "music-2.0",
            "prompt": request.prompt,
            "lyrics": request.lyrics,
            "output_format": request.output_format,
            "stream": False
        }

        logger.info("Calling MiniMax music API...")
        response = requests.post(BASE_URL, headers=headers, json=payload)
        logger.info(f"MiniMax API response status: {response.status_code}")
        response.raise_for_status()
        result = response.json()

        audio_url = result.get("data", {}).get("audio")
        if not audio_url:
            logger.error("No audio URL in music API response")
            return MusicResponse(
                success=False,
                error="No audio URL returned"
            )

        extra_info = result.get("extra_info", {})
        logger.info(f"Music generated: {audio_url}")
        return MusicResponse(
            success=True,
            data={
                "audio_url": audio_url,
                "duration": extra_info.get("music_duration"),
                "sample_rate": extra_info.get("music_sample_rate")
            }
        )

    except Exception as e:
        logger.error(f"Error generating music: {e}")
        return MusicResponse(
            success=False,
            error=str(e)
        )
