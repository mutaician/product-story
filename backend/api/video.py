"""
Video API - Hailuo 2.3 Video Generation
"""
import os
import time
import requests
import logging
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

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


class StatusRequest(BaseModel):
    task_id: str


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


def retrieve_file(file_id: str) -> str:
    """Retrieve actual file URL from file_id"""
    url = f"https://api.minimax.io/v1/files/retrieve"
    headers = {"Authorization": f"Bearer {API_KEY}"}
    params = {"file_id": file_id}

    response = requests.get(url, headers=headers, params=params)
    response.raise_for_status()
    result = response.json()

    # Check for download_url in file object (correct structure)
    file_obj = result.get("file", {})
    file_url = file_obj.get("download_url")

    if file_url:
        return file_url

    # Fallback to other possible structures
    file_url = result.get("file", {}).get("url")
    if file_url:
        return file_url
    file_url = result.get("url")
    if file_url:
        return file_url

    logger.warning(f"Could not find file URL in response: {result}")
    return ""


@router.post("/text2video")
async def generate_text2video(request: VideoRequest) -> VideoResponse:
    """
    Generate video from text prompt using Hailuo 2.3
    """
    logger.info(f"Starting video generation: {request.prompt[:50]}...")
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

        logger.info("Calling MiniMax video API...")
        response = requests.post(BASE_URL, headers=headers, json=payload)
        logger.info(f"MiniMax API response status: {response.status_code}")
        response.raise_for_status()
        result = response.json()

        task_id = result.get("task_id")
        if not task_id:
            logger.error("No task_id in video API response")
            return VideoResponse(
                success=False,
                error="No task_id returned from API"
            )

        logger.info(f"Video task created: {task_id}")
        return VideoResponse(
            success=True,
            data={
                "task_id": task_id,
                "status": "processing"
            }
        )

    except Exception as e:
        logger.error(f"Error generating video: {e}")
        return VideoResponse(
            success=False,
            error=str(e)
        )


@router.post("/status")
async def check_status(request: StatusRequest) -> VideoResponse:
    """
    Check video generation status
    """
    task_id = request.task_id
    logger.info(f"Checking video status: {task_id}")
    try:
        status = check_task_status(task_id)
        task_status = status.get("status")
        logger.info(f"Video status: {task_status}")

        if task_status == "Success":
            file_id = status.get("file_id")
            logger.info(f"Retrieving file: {file_id}")
            video_url = retrieve_file(file_id)
            logger.info(f"Video URL: {video_url}")
            return VideoResponse(
                success=True,
                data={
                    "status": "success",
                    "file_id": file_id,
                    "video_width": status.get("video_width"),
                    "video_height": status.get("video_height"),
                    "video_url": video_url
                }
            )
        elif task_status == "Failed":
            logger.error("Video generation failed")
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
        logger.error(f"Error checking video status: {e}")
        return VideoResponse(
            success=False,
            error=str(e)
        )


class FileRetrieveRequest(BaseModel):
    file_id: str


class FileRetrieveResponse(BaseModel):
    success: bool
    file_url: Optional[str] = None
    error: Optional[str] = None


@router.post("/retrieve")
async def retrieve_file_endpoint(request: FileRetrieveRequest) -> FileRetrieveResponse:
    """
    Retrieve actual file URL from file_id
    """
    logger.info(f"Retrieving file: {request.file_id}")
    try:
        file_url = retrieve_file(request.file_id)
        if file_url:
            logger.info(f"File URL retrieved: {file_url}")
            return FileRetrieveResponse(success=True, file_url=file_url)
        else:
            return FileRetrieveResponse(success=False, error="Could not retrieve file URL")
    except Exception as e:
        logger.error(f"Error retrieving file: {e}")
        return FileRetrieveResponse(success=False, error=str(e))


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
