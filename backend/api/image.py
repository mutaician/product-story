"""
Image API - Image-01 Generation
"""
import os
import requests
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

API_KEY = os.getenv("MINIMAX_API_KEY")
BASE_URL = "https://api.minimax.io/v1/image_generation"


class ImageRequest(BaseModel):
    prompt: str
    size: str = "1024x1024"
    num_images: int = 1


class ImageResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


@router.post("/generate")
async def generate_image(request: ImageRequest) -> ImageResponse:
    """
    Generate image from text prompt
    """
    try:
        headers = {
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "image-01",
            "prompt": request.prompt,
            "image_size": request.size,
            "image_num": request.num_images
        }

        response = requests.post(BASE_URL, headers=headers, json=payload)
        response.raise_for_status()
        result = response.json()

        image_urls = result.get("data", {}).get("image_urls", [])
        if not image_urls:
            return ImageResponse(
                success=False,
                error="No image URLs returned"
            )

        return ImageResponse(
            success=True,
            data={
                "image_urls": image_urls
            }
        )

    except Exception as e:
        return ImageResponse(
            success=False,
            error=str(e)
        )
