// Results page - handles all API calls with progressive loading per tab
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { generateVideo, checkVideoStatus, generateMusic, generateCaption, generateImage } from '@/lib/api';

function Button({
  children,
  onClick,
  disabled,
  variant = 'primary',
  className = '',
  icon,
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'glass';
  className?: string;
  icon?: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
}) {
  const baseStyles = 'relative overflow-hidden px-6 py-3 rounded-xl font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2';

  const variants = {
    primary: 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-105',
    secondary: 'bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:border-white/30 backdrop-blur-sm',
    glass: 'bg-white/5 hover:bg-white/10 text-white border border-white/10 backdrop-blur-md',
  };

  return (
    <motion.button
      type={type}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      className={`${baseStyles} ${variants[variant]} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <span>{icon}</span>}
      {children}
    </motion.button>
  );
}

interface FormData {
  description: string;
  mood: string;
  platform: string;
}

interface VideoStatus {
  videoUrl: string;
  videoWidth: number;
  videoHeight: number;
  status: 'pending' | 'success' | 'error';
  error?: string;
}

function LoadingCard({ label }: { label: string }) {
  return (
    <div className="p-8 bg-white/5 rounded-xl border border-white/10 flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      <span className="text-gray-400">{label}</span>
    </div>
  );
}

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="p-6 bg-red-500/10 rounded-xl border border-red-500/30 text-red-200">
      <p>Error: {message}</p>
    </div>
  );
}

function Glow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-orange-500/20 blur-xl rounded-full" />
      <div className="relative">{children}</div>
    </div>
  );
}

export default function ResultsPage() {
  const searchParams = useSearchParams();
  const encodedData = searchParams.get('data');

  // Lazy initialize form data from URL params
  const [formData] = useState<FormData | null>(() => {
    if (encodedData) {
      try {
        return JSON.parse(decodeURIComponent(atob(encodedData)));
      } catch (e) {
        console.error('Failed to parse form data:', e);
      }
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<'caption' | 'image' | 'audio' | 'video'>('caption');
  const [copied, setCopied] = useState(false);
  const [isLoading] = useState(!formData);

  // Asset states
  const [caption, setCaption] = useState<string | null>(null);
  const [captionLoading, setCaptionLoading] = useState(false);
  const [captionError, setCaptionError] = useState<string | null>(null);

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicLoading, setMusicLoading] = useState(false);
  const [musicError, setMusicError] = useState<string | null>(null);

  const [videoStatus, setVideoStatus] = useState<VideoStatus>({
    videoUrl: '',
    videoWidth: 1920,
    videoHeight: 1080,
    status: 'pending',
  });

  // Generate caption
  useEffect(() => {
    if (!formData || caption !== null || captionLoading) return;

    const fetchCaption = async () => {
      setCaptionLoading(true);
      try {
        const result = await generateCaption(formData.description, formData.platform, formData.mood);
        if (result.success && result.data?.caption) {
          setCaption(result.data.caption);
        } else {
          setCaptionError(result.error || 'Failed to generate caption');
        }
      } catch (err) {
        setCaptionError(err instanceof Error ? err.message : 'Failed to generate caption');
      } finally {
        setCaptionLoading(false);
      }
    };

    fetchCaption();
  }, [formData, caption, captionLoading]);

  // Generate image
  useEffect(() => {
    if (!formData || imageUrl !== null || imageLoading) return;

    const fetchImage = async () => {
      setImageLoading(true);
      try {
        const result = await generateImage(formData.description);
        if (result.success && result.data?.image_urls?.[0]) {
          setImageUrl(result.data.image_urls[0]);
        } else {
          setImageError(result.error || 'Failed to generate image');
        }
      } catch (err) {
        setImageError(err instanceof Error ? err.message : 'Failed to generate image');
      } finally {
        setImageLoading(false);
      }
    };

    fetchImage();
  }, [formData, imageUrl, imageLoading]);

  // Generate music
  useEffect(() => {
    if (!formData || musicUrl !== null || musicLoading) return;

    const moodMusicStyles: Record<string, string> = {
      dramatic: 'epic cinematic orchestral with tension and release',
      fun: 'upbeat pop happy energetic positive',
      emotional: 'soft acoustic heartfelt moving sentimental',
      minimal: 'ambient atmospheric calm peaceful sparse',
    };
    const musicPrompt = `${formData.description}. ${moodMusicStyles[formData.mood as keyof typeof moodMusicStyles]} background music for ${formData.platform} video, instrumental`;

    const fetchMusic = async () => {
      setMusicLoading(true);
      try {
        const result = await generateMusic(musicPrompt);
        if (result.success && result.data?.audio_url) {
          setMusicUrl(result.data.audio_url);
        } else {
          setMusicError(result.error || 'Failed to generate music');
        }
      } catch (err) {
        setMusicError(err instanceof Error ? err.message : 'Failed to generate music');
      } finally {
        setMusicLoading(false);
      }
    };

    fetchMusic();
  }, [formData, musicUrl, musicLoading]);

  // Generate video and poll status
  useEffect(() => {
    if (!formData || videoStatus.status !== 'pending') return;

    const startVideoGeneration = async () => {
      try {
        const result = await generateVideo(formData.description);

        if (!result.success || !result.data?.task_id) {
          setVideoStatus({
            videoUrl: '',
            videoWidth: 1920,
            videoHeight: 1080,
            status: 'error',
            error: result.error || 'Failed to start video generation',
          });
          return;
        }

        const taskId = result.data.task_id;

        // Poll for completion
        for (let i = 0; i < 60; i++) {
          await new Promise((resolve) => setTimeout(resolve, 10000));
          const status = await checkVideoStatus(taskId);

          if (status.success && status.data?.status === 'success') {
            setVideoStatus({
              videoUrl: (status.data?.video_url as string) || '',
              videoWidth: (status.data?.video_width as number) || 1920,
              videoHeight: (status.data?.video_height as number) || 1080,
              status: 'success',
            });
            return;
          }

          if (!status.success && status.error) {
            setVideoStatus({
              videoUrl: '',
              videoWidth: 1920,
              videoHeight: 1080,
              status: 'error',
              error: status.error,
            });
            return;
          }
        }

        // Timeout
        setVideoStatus({
          videoUrl: '',
          videoWidth: 1920,
          videoHeight: 1080,
          status: 'error',
          error: 'Video generation timed out',
        });
      } catch (err) {
        setVideoStatus({
          videoUrl: '',
          videoWidth: 1920,
          videoHeight: 1080,
          status: 'error',
          error: err instanceof Error ? err.message : 'Video generation failed',
        });
      }
    };

    startVideoGeneration();
  }, [formData, videoStatus.status]);

  const copyCaption = async () => {
    if (caption) {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadVideo = () => {
    if (videoStatus.videoUrl) {
      const a = document.createElement('a');
      a.href = videoStatus.videoUrl;
      a.download = 'product-story-video.mp4';
      a.click();
    }
  };

  const downloadImage = () => {
    if (imageUrl) {
      const a = document.createElement('a');
      a.href = imageUrl;
      a.download = 'product-story-image.jpg';
      a.click();
    }
  };

  const downloadMusic = () => {
    if (musicUrl) {
      const a = document.createElement('a');
      a.href = musicUrl;
      a.download = 'product-story-music.mp3';
      a.click();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white">Loading...</p>
        </div>
      </div>
    );
  }

  if (!formData) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">No form data found</p>
          <Link href="/" className="text-purple-400 hover:text-purple-300">
            Go back to home
          </Link>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'caption', label: 'Caption', icon: '📝', hasData: !!caption },
    { id: 'image', label: 'Image', icon: '🖼️', hasData: !!imageUrl },
    { id: 'audio', label: 'Audio', icon: '🎵', hasData: !!musicUrl },
    { id: 'video', label: 'Video', icon: '🎬', hasData: videoStatus.status === 'success' },
  ];

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="py-8 px-4 text-center">
        <Glow>
          <h1 className="text-5xl md:text-7xl font-bold mb-3 bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
            Product Story
          </h1>
        </Glow>
        <p className="text-lg text-gray-400">Your transformation is ready!</p>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 w-full max-w-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Results</h2>
            <div className="flex items-center gap-2">
              {tabs.filter((t) => t.hasData).length === 4 && ['🎉', '✨', '🚀'].map((emoji, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  className="text-xl"
                >
                  {emoji}
                </motion.span>
              ))}
            </div>
          </div>

          {/* Tab indicators */}
          <div className="flex gap-2 mb-6 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap relative ${
                  activeTab === tab.id
                    ? 'bg-purple-500 text-white'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                {tab.icon} {tab.label}
                {tab.hasData && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full" />
                )}
              </button>
            ))}
          </div>

          {/* Content */}
          <AnimatePresence mode="wait">
            {/* Caption Tab */}
            {activeTab === 'caption' && (
              <motion.div
                key="caption"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                {caption ? (
                  <div className="p-6 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl border border-white/10">
                    <div className="whitespace-pre-wrap text-white font-sans leading-relaxed">{caption}</div>
                    <Button
                      variant="secondary"
                      onClick={copyCaption}
                      className="mt-4 w-full"
                      icon={
                        copied ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        )
                      }
                    >
                      {copied ? 'Copied!' : 'Copy Caption'}
                    </Button>
                  </div>
                ) : captionLoading ? (
                  <LoadingCard label="Generating caption..." />
                ) : captionError ? (
                  <ErrorCard message={captionError} />
                ) : null}
              </motion.div>
            )}

            {/* Image Tab */}
            {activeTab === 'image' && (
              <motion.div
                key="image"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                {imageUrl ? (
                  <>
                    <div className="rounded-xl overflow-hidden border border-white/10">
                      <img src={imageUrl} alt="Generated" className="w-full h-auto" />
                    </div>
                    <Button variant="secondary" onClick={downloadImage} className="mt-4 w-full">
                      ⬇️ Download Image
                    </Button>
                  </>
                ) : imageLoading ? (
                  <LoadingCard label="Generating image..." />
                ) : imageError ? (
                  <ErrorCard message={imageError} />
                ) : null}
              </motion.div>
            )}

            {/* Audio Tab */}
            {activeTab === 'audio' && (
              <motion.div
                key="audio"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                {musicUrl ? (
                  <div className="p-6 bg-white/5 rounded-xl border border-white/10">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                        <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium text-white">Background Music</p>
                        <p className="text-sm text-gray-400">AI Generated</p>
                      </div>
                    </div>
                    <audio src={musicUrl} controls className="w-full mb-4" />
                    <Button variant="secondary" onClick={downloadMusic} className="w-full">
                      ⬇️ Download Audio
                    </Button>
                  </div>
                ) : musicLoading ? (
                  <LoadingCard label="Generating audio..." />
                ) : musicError ? (
                  <ErrorCard message={musicError} />
                ) : null}
              </motion.div>
            )}

            {/* Video Tab */}
            {activeTab === 'video' && (
              <motion.div
                key="video"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                {videoStatus.status === 'success' && videoStatus.videoUrl ? (
                  <>
                    <div className="aspect-video bg-black rounded-2xl overflow-hidden relative">
                      <video src={videoStatus.videoUrl} controls className="w-full h-full" />
                    </div>
                    <div className="flex items-center justify-between mt-4 text-sm text-gray-400">
                      <span>
                        {videoStatus.videoWidth} × {videoStatus.videoHeight}
                      </span>
                      <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full">MP4</span>
                    </div>
                    <Button variant="secondary" onClick={downloadVideo} className="mt-4 w-full">
                      ⬇️ Download Video
                    </Button>
                  </>
                ) : videoStatus.status === 'error' ? (
                  <ErrorCard message={videoStatus.error || 'Video generation failed'} />
                ) : (
                  <LoadingCard label="Rendering video..." />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions */}
          <div className="flex gap-3 mt-6 pt-6 border-t border-white/10">
            <Link href="/" className="flex-1">
              <Button variant="glass" className="w-full">
                🔄 Create New
              </Button>
            </Link>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-gray-500 text-sm">
        <p>Made with ❤️ using MiniMax APIs</p>
      </footer>
    </div>
  );
}
