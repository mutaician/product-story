"""
Music API - Music-2.0 Generation
"""
import os
import requests
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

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

        response = requests.post(BASE_URL, headers=headers, json=payload)
        response.raise_for_status()
        result = response.json()

        audio_url = result.get("data", {}).get("audio")
        if not audio_url:
            return MusicResponse(
                success=False,
                error="No audio URL returned"
            )

        extra_info = result.get("extra_info", {})
        return MusicResponse(
            success=True,
            data={
                "audio_url": audio_url,
                "duration": extra_info.get("music_duration"),
                "sample_rate": extra_info.get("music_sample_rate")
            }
        )

    except Exception as e:
        return MusicResponse(
            success=False,
            error=str(e)
        )
