// API client for backend communication

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Video generation
export async function generateVideo(prompt: string, duration: number = 6): Promise<ApiResponse<{ task_id: string }>> {
  const response = await fetch(`${API_URL}/api/video/text2video`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, duration }),
  });
  return response.json();
}

export async function checkVideoStatus(taskId: string): Promise<ApiResponse<any>> {
  const response = await fetch(`${API_URL}/api/video/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task_id: taskId }),
  });
  return response.json();
}

export async function waitForVideo(taskId: string): Promise<ApiResponse<any>> {
  const response = await fetch(`${API_URL}/api/video/wait`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task_id: taskId, interval: 10, timeout: 900 }),
  });
  return response.json();
}

// Image generation
export async function generateImage(prompt: string, size: string = '1024x1024'): Promise<ApiResponse<{ image_urls: string[] }>> {
  const response = await fetch(`${API_URL}/api/image/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, size, num_images: 1 }),
  });
  return response.json();
}

// Music generation
export async function generateMusic(prompt: string): Promise<ApiResponse<{ audio_url: string; duration?: number }>> {
  const response = await fetch(`${API_URL}/api/music/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, lyrics: '__________' }), // Required by API
  });
  return response.json();
}

// Caption generation
export async function generateCaption(
  productDescription: string,
  platform: string = 'instagram',
  tone: string = 'friendly'
): Promise<ApiResponse<{ caption: string }>> {
  const response = await fetch(`${API_URL}/api/text/caption`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_description: productDescription, platform, tone }),
  });
  return response.json();
}

// Retrieve video file URL from file_id
export async function retrieveVideoFile(fileId: string): Promise<ApiResponse<{ file_url: string }>> {
  const response = await fetch(`${API_URL}/api/video/retrieve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_id: fileId }),
  });
  return response.json();
}
