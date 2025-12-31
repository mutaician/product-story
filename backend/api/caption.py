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

Return ONLY a JSON object (no markdown, no code blocks):
{{"caption": "The main caption (engaging, not salesy)", "hashtags": ["tag1", "tag2"], "tips": ["tip1"]}} 
DON'T add any suggestions. only return the caption. nothing else 
"""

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
            text = "{}"
            logger.warning("No choices in MiniMax response")

        # Clean up markdown code blocks if present
        text = text.strip()
        if text.startswith("```json"):
            text = text[7:]
        elif text.startswith("```"):
            text = text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()

        # Parse JSON
        import json
        try:
            caption_data = json.loads(text)
            caption = caption_data.get("caption", "")
            hashtags = ", ".join(caption_data.get("hashtags", []))
            tips = "\n".join(caption_data.get("tips", []))
            full_caption = f"{caption}\n\n{hashtags}\n\n{tips}"
        except json.JSONDecodeError:
            logger.warning(f"Failed to parse caption JSON: {text[:100]}")
            full_caption = text

        logger.info(f"Caption generated: {full_caption[:50]}...")

        return CaptionResponse(
            success=True,
            data={
                "caption": full_caption
            }
        )

    except Exception as e:
        logger.error(f"Error generating caption: {e}")
        return CaptionResponse(
            success=False,
            error=str(e)
        )
