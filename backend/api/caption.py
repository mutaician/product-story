"""
Caption API - Text generation for social media captions
Uses MiniMax M2.1 model
"""
import os
import requests
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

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


@router.post("/generate")
async def generate_caption(request: CaptionRequest) -> CaptionResponse:
    """
    Generate social media caption from product description
    """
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

        response = requests.post(BASE_URL, headers=headers, json=payload)
        response.raise_for_status()
        result = response.json()

        # Extract text from response (MiniMax format)
        choices = result.get("choices", [])
        if choices:
            text = choices[0].get("message", {}).get("content", "")
        else:
            text = ""

        return CaptionResponse(
            success=True,
            data={
                "caption": text
            }
        )

    except Exception as e:
        return CaptionResponse(
            success=False,
            error=str(e)
        )
