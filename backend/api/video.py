"""
Video API - Hailuo 2.3 Video Generation
"""
import os
import time
import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

# Get API key from environment
API_KEY = os.getenv("MINIMAX_API_KEY")
if not API_KEY:
    raise ValueError("MINIMAX_API_KEY environment variable not set")

BASE_URL = "https://api.minimax.io/v1/video_generation"
QUERY_URL = "https://api.minimax.io/v1/query/video_generation"


# Request/Response models
class VideoRequest(BaseModel):
    prompt: str
    duration: int = 6
    aspect_ratio: str = "16:9"


class VideoResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


def check_task_status(task_id: str) -> dict:
    """Check video generation task status"""
    url = QUERY_URL
    headers = {"Authorization": f"Bearer {API_KEY}"}
    params = {"task_id": task_id}

    response = requests.get(url, headers=headers, params=params)
    response.raise_for_status()
    return response.json()


@router.post("/text2video")
async def generate_text2video(request: VideoRequest) -> VideoResponse:
    """
    Generate video from text prompt using Hailuo 2.3
    """
    try:
        headers = {
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "MiniMax-Hailuo-2.3",
            "prompt": request.prompt,
            "duration": request.duration,
            "aspect_ratio": request.aspect_ratio,
            "resolution": "1080P"
        }

        response = requests.post(BASE_URL, headers=headers, json=payload)
        response.raise_for_status()
        result = response.json()

        task_id = result.get("task_id")
        if not task_id:
            return VideoResponse(
                success=False,
                error="No task_id returned from API"
            )

        return VideoResponse(
            success=True,
            data={
                "task_id": task_id,
                "status": "processing"
            }
        )

    except Exception as e:
        return VideoResponse(
            success=False,
            error=str(e)
        )


@router.post("/status")
async def check_status(task_id: str) -> VideoResponse:
    """
    Check video generation status
    """
    try:
        status = check_task_status(task_id)
        task_status = status.get("status")

        if task_status == "Success":
            return VideoResponse(
                success=True,
                data={
                    "status": "success",
                    "file_id": status.get("file_id"),
                    "video_width": status.get("video_width"),
                    "video_height": status.get("video_height"),
                    "video_url": f"https://api.minimax.io/v1/files/retrieve?file_id={status.get('file_id')}"
                }
            )
        elif task_status == "Failed":
            return VideoResponse(
                success=False,
                error="Video generation failed"
            )
        else:
            return VideoResponse(
                success=True,
                data={
                    "status": task_status,
                    "task_id": task_id
                }
            )

    except Exception as e:
        return VideoResponse(
            success=False,
            error=str(e)
        )


@router.post("/wait")
async def wait_for_video(task_id: str, interval: int = 10, timeout: int = 900) -> VideoResponse:
    """
    Wait for video generation to complete (SSE-like polling)
    """
    start_time = time.time()

    while time.time() - start_time < timeout:
        try:
            status = check_task_status(task_id)
            task_status = status.get("status")

            if task_status == "Success":
                return VideoResponse(
                    success=True,
                    data={
                        "status": "success",
                        "file_id": status.get("file_id"),
                        "video_width": status.get("video_width"),
                        "video_height": status.get("video_height")
                    }
                )
            elif task_status == "Failed":
                return VideoResponse(
                    success=False,
                    error="Video generation failed"
                )

            # Continue polling
            time.sleep(interval)

        except Exception as e:
            return VideoResponse(
                success=False,
                error=str(e)
            )

    return VideoResponse(
        success=False,
        error="Video generation timed out"
    )
