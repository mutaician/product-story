"""
Caption API - Text generation for social media captions
Uses MiniMax M2.1 model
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
BASE_URL = "https://api.minimax.io/v1/text/chatcompletion_v2"


class CaptionRequest(BaseModel):
    product_description: str
    platform: str = "instagram"
    tone: str = "friendly"


class CaptionResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


@router.post("/caption")
async def generate_caption(request: CaptionRequest) -> CaptionResponse:
    """
    Generate social media caption from product description
    """
    logger.info(f"Generating caption for: {request.product_description[:50]}...")
    try:
        prompt = f"""Generate a social media caption for {request.platform}.

Product/Transformation: {request.product_description}
Tone: {request.tone}

Return a JSON object with:
- caption: The main caption (engaging, not salesy)
- hashtags: 5-10 relevant hashtags
- tips: 1-2 tips for posting (best time, etc.)

Keep it simple and relatable."""

        headers = {
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "MiniMax-M2.1",
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        }

        logger.info("Calling MiniMax text API...")
        response = requests.post(BASE_URL, headers=headers, json=payload)
        logger.info(f"MiniMax API response status: {response.status_code}")
        response.raise_for_status()
        result = response.json()

        # Extract text from response (MiniMax format)
        choices = result.get("choices", [])
        if choices:
            text = choices[0].get("message", {}).get("content", "")
        else:
            text = ""
            logger.warning("No choices in MiniMax response")

        logger.info(f"Caption generated: {text[:50]}...")

        return CaptionResponse(
            success=True,
            data={
                "caption": text
            }
        )

    except Exception as e:
        logger.error(f"Error generating caption: {e}")
        return CaptionResponse(
            success=False,
            error=str(e)
        )
