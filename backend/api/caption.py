"""
Caption API - Text generation for social media captions
Uses MiniMax M2.1 model
"""
import os
import anthropic
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

# Initialize Anthropic client (MiniMax is compatible with Anthropic SDK)
client = anthropic.Anthropic(api_key=os.getenv("MINIMAX_API_KEY"))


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

        message = client.messages.create(
            model="MiniMax-M2.1",
            max_tokens=500,
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        )

        return CaptionResponse(
            success=True,
            data={
                "caption": message.content[0].text
            }
        )

    except Exception as e:
        return CaptionResponse(
            success=False,
            error=str(e)
        )
