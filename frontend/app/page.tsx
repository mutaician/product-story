"use client";

import { useState, useMemo, useRef } from 'react';
import { generateVideo, checkVideoStatus, generateMusic, generateCaption, generateImage, retrieveVideoFile } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';

// DEBUG MODE: Set to true to skip video generation and use test data
const DEBUG_MODE = false;
// Use this file_id for testing (from your logs)
const TEST_FILE_ID = "350515952021743";

type TransformationType = 'product' | 'person' | 'space' | 'skill';
type Mood = 'dramatic' | 'fun' | 'emotional' | 'minimal';
type Platform = 'tiktok' | 'instagram' | 'youtube' | 'x';

interface FormData {
  transformationType: TransformationType;
  description: string;
  mood: Mood;
  platform: Platform;
  imageUrl: string;
  imageSource: 'upload' | 'generate' | null;
}

interface Result {
  videoUrl: string;
  videoWidth: number;
  videoHeight: number;
  caption: string;
  musicUrl: string;
  imageUrl?: string;
}

const transformationOptions = [
  { type: 'product', icon: '📦', label: 'Product', color: 'from-pink-500 to-rose-500' },
  { type: 'person', icon: '👤', label: 'Person', color: 'from-violet-500 to-purple-500' },
  { type: 'space', icon: '🏠', label: 'Space', color: 'from-cyan-500 to-blue-500' },
  { type: 'skill', icon: '⚡', label: 'Skill', color: 'from-amber-500 to-orange-500' },
] as const;

const moodOptions = [
  { type: 'dramatic', icon: '🎬', label: 'Dramatic', color: 'from-red-500 to-pink-500' },
  { type: 'fun', icon: '✨', label: 'Fun', color: 'from-yellow-400 to-orange-400' },
  { type: 'emotional', icon: '💫', label: 'Emotional', color: 'from-purple-500 to-pink-500' },
  { type: 'minimal', icon: '◻️', label: 'Minimal', color: 'from-gray-400 to-gray-600' },
] as const;

const platformOptions = [
  { type: 'tiktok', icon: '🎵', label: 'TikTok', color: 'from-pink-500 via-red-500 to-yellow-500' },
  { type: 'instagram', icon: '📸', label: 'Instagram', color: 'from-yellow-400 via-pink-500 to-purple-600' },
  { type: 'youtube', icon: '▶️', label: 'YouTube', color: 'from-red-600 to-red-500' },
  { type: 'x', icon: '𝕏', label: 'X', color: 'from-gray-800 to-gray-900' },
] as const;

// Animated background component
function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-gray-950" />
      <motion.div
        className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] opacity-30"
        animate={{
          background: [
            'conic-gradient(from 0deg, #8b5cf6, #ec4899, #f59e0b, #8b5cf6)',
            'conic-gradient(from 120deg, #8b5cf6, #ec4899, #f59e0b, #8b5cf6)',
            'conic-gradient(from 240deg, #8b5cf6, #ec4899, #f59e0b, #8b5cf6)',
          ],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        style={{ filter: 'blur(100px)' }}
      />
      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-5 mix-blend-overlay" />
    </div>
  );
}

// Glow effect component
function Glow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-orange-500/20 blur-xl rounded-full" />
      <div className="relative">{children}</div>
    </div>
  );
}

// Floating shapes
function FloatingShapes() {
  const shapes = useMemo(() => [...Array(5)].map((_, i) => ({
    id: i,
    // Pre-computed random values for stable animations
    x: ((i * 137.5 + 23) % 1000),
    y: ((i * 251 + 47) % 800),
    left: ((i * 17 + 11) % 70) + 10,
    top: ((i * 31 + 13) % 70) + 10,
    duration: ((i * 2.5 + 11) % 10) + 10,
    offsetY: ((i * 23 + 17) % 100) - 50,
    offsetX: ((i * 13 + 7) % 50) - 25,
  })), []);

  return (
    <>
      {shapes.map((shape) => (
        <motion.div
          key={shape.id}
          className="absolute w-20 h-20 rounded-full bg-gradient-to-br from-purple-500/10 to-pink-500/10 backdrop-blur-sm"
          initial={{ x: shape.x, y: shape.y }}
          animate={{
            y: [null, shape.y + shape.offsetY],
            x: [null, shape.x + shape.offsetX],
          }}
          transition={{
            duration: shape.duration,
            repeat: Infinity,
            repeatType: 'reverse',
          }}
          style={{
            left: `${shape.left}%`,
            top: `${shape.top}%`,
          }}
        />
      ))}
    </>
  );
}

// Custom button component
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
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
        initial={{ x: '-100%' }}
        whileHover={{ x: '100%' }}
        transition={{ duration: 0.5 }}
      />
    </motion.button>
  );
}

// Input component
function Input({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-purple-200 mb-2">{label}</label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-purple-500/50 focus:bg-white/10 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all resize-none text-white placeholder-white/30"
          rows={4}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-purple-500/50 focus:bg-white/10 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all text-white placeholder-white/30"
        />
      )}
    </div>
  );
}

// Image upload component
function ImageUpload({
  imageUrl,
  imageSource,
  description,
  onImageUrlChange,
  onImageSourceChange,
}: {
  imageUrl: string;
  imageSource: 'upload' | 'generate' | null;
  description: string;
  onImageUrlChange: (url: string) => void;
  onImageSourceChange: (source: 'upload' | 'generate' | null) => void;
}) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const url = e.target?.result as string;
      onImageUrlChange(url);
      onImageSourceChange('upload');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleGenerate = async (desc: string) => {
    if (!desc) return;
    setIsGenerating(true);
    console.log('Generating image for:', desc);
    try {
      const result = await generateImage(desc);
      console.log('Image generation result:', result);
      if (result.success && result.data?.image_urls?.[0]) {
        const imageUrl = result.data.image_urls[0];
        console.log('Generated image URL:', imageUrl);
        onImageUrlChange(imageUrl);
        onImageSourceChange('generate');
      }
    } catch (error) {
      console.error('Failed to generate image:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const clearImage = () => {
    onImageUrlChange('');
    onImageSourceChange(null);
  };

  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-purple-200 mb-3">Image (optional)</label>

      {imageUrl ? (
        <div className="relative group">
          <div className="relative overflow-hidden rounded-xl border border-white/10">
            <img src={imageUrl} alt="Uploaded" className="w-full h-48 object-cover" />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <Button variant="glass" onClick={clearImage} className="px-4 py-2 text-sm">
                Remove
              </Button>
            </div>
          </div>
          <div className="absolute top-2 right-2 px-2 py-1 bg-purple-500/80 rounded-lg text-xs text-white">
            {imageSource === 'upload' ? 'Uploaded' : 'AI Generated'}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {/* Upload Area */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`relative h-32 rounded-xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-2 ${
              dragActive
                ? 'border-purple-500 bg-purple-500/10'
                : 'border-white/20 hover:border-white/40 hover:bg-white/5'
            }`}
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              className="hidden"
            />
            <span className="text-2xl">Upload</span>
            <span className="text-sm text-gray-400">Drag & drop or click</span>
          </div>

          {/* Generate Area */}
          <div className="h-32 rounded-xl bg-white/5 border border-white/10 flex flex-col items-center justify-center gap-2 p-3">
            <span className="text-2xl">Generate</span>
            <span className="text-sm text-gray-400 text-center">From description</span>
            <Button
              variant="glass"
              onClick={() => handleGenerate(description)}
              disabled={isGenerating || !description}
              className="px-4 py-1.5 text-xs"
            >
              {isGenerating ? 'Generating...' : 'Generate'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// Selection card component
function SelectionCard({
  selected,
  onClick,
  icon,
  label,
  color,
  showCheck = true,
}: {
  selected: boolean;
  onClick: () => void;
  icon: string;
  label: string;
  color: string;
  showCheck?: boolean;
}) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative w-full p-3 rounded-xl border-2 transition-all duration-300 ${
        selected
          ? 'border-purple-500 bg-purple-500/10'
          : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/30'
      }`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 transition-opacity ${selected ? 'opacity-10' : ''}`} />
      <div className="relative flex flex-col items-center justify-center gap-1 h-24">
        <span className="text-3xl">{icon}</span>
        <span className="text-sm font-medium capitalize">{label}</span>
      </div>
      {selected && showCheck && (
        <motion.div
          layoutId="selected"
          className="absolute top-2 right-2 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center"
        >
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>
      )}
    </motion.button>
  );
}

// Loading spinner
function LoadingSpinner({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm flex items-center justify-center z-50"
    >
      <div className="text-center">
        <div className="relative w-24 h-24 mx-auto mb-6">
          <motion.div
            className="absolute inset-0 rounded-full border-4 border-white/10"
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="absolute inset-0 rounded-full border-4 border-transparent border-t-purple-500 border-r-pink-500"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="absolute inset-2 rounded-full border-4 border-transparent border-t-pink-500 border-r-orange-500"
            animate={{ rotate: -360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />
        </div>
        <motion.p
          key={message}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xl font-medium text-white"
        >
          {message}
        </motion.p>
        <p className="text-sm text-purple-300 mt-2">This takes about 1-2 minutes</p>
      </div>
    </motion.div>
  );
}

// Results component
function Results({ results, onCreateNew }: { results: Result; onCreateNew: () => void }) {
  const [activeTab, setActiveTab] = useState<'caption' | 'image' | 'audio' | 'video'>('caption');
  const [copied, setCopied] = useState(false);

  const copyCaption = async () => {
    await navigator.clipboard.writeText(results.caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadVideo = () => {
    const a = document.createElement('a');
    a.href = results.videoUrl;
    a.download = 'product-story-video.mp4';
    a.click();
  };

  const downloadImage = () => {
    if (results.imageUrl) {
      const a = document.createElement('a');
      a.href = results.imageUrl;
      a.download = 'product-story-image.jpg';
      a.click();
    }
  };

  const downloadMusic = () => {
    if (results.musicUrl) {
      const a = document.createElement('a');
      a.href = results.musicUrl;
      a.download = 'product-story-music.mp3';
      a.click();
    }
  };

  const tabs: { id: 'caption' | 'image' | 'audio' | 'video'; label: string; icon: string }[] = [
    { id: 'caption', label: 'Caption', icon: '📝' },
    { id: 'image', label: 'Image', icon: '🖼️' },
    { id: 'audio', label: 'Audio', icon: '🎵' },
    { id: 'video', label: 'Video', icon: '🎬' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 w-full max-w-2xl"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
          Your Story is Ready!
        </h2>
        <div className="flex items-center gap-2">
          {['🎉', '✨', '🚀'].map((emoji, i) => (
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

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-purple-500 text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Caption Tab */}
        {activeTab === 'caption' && (
          <motion.div
            key="caption"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-6 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl border border-white/10"
          >
            <div className="whitespace-pre-wrap text-white font-sans leading-relaxed">
              {results.caption}
            </div>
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
            {results.imageUrl ? (
              <>
                <div className="rounded-xl overflow-hidden border border-white/10">
                  <img src={results.imageUrl} alt="Generated" className="w-full h-auto" />
                </div>
                <Button variant="secondary" onClick={downloadImage} className="mt-4 w-full">
                  ⬇️ Download Image
                </Button>
              </>
            ) : (
              <div className="p-8 text-center text-gray-400">
                <span className="text-4xl mb-4 block">🖼️</span>
                No image generated
              </div>
            )}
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
            {results.musicUrl ? (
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
                <audio src={results.musicUrl} controls className="w-full mb-4" />
                <Button variant="secondary" onClick={downloadMusic} className="w-full">
                  ⬇️ Download Audio
                </Button>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-400">
                <span className="text-4xl mb-4 block">🎵</span>
                No audio generated
              </div>
            )}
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
            <div className="aspect-video bg-black rounded-2xl overflow-hidden relative">
              <video
                src={results.videoUrl}
                controls
                className="w-full h-full"
                poster=""
              />
            </div>

            {/* Video Info */}
            <div className="flex items-center justify-between mt-4 text-sm text-gray-400">
              <span>{results.videoWidth} × {results.videoHeight}</span>
              <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full">
                MP4
              </span>
            </div>

            <Button variant="secondary" onClick={downloadVideo} className="mt-4 w-full">
              ⬇️ Download Video
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actions */}
      <div className="flex gap-3 mt-6 pt-6 border-t border-white/10">
        <Button variant="glass" onClick={onCreateNew} className="flex-1">
          🔄 Create New
        </Button>
      </div>
    </motion.div>
  );
}

export default function Home() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [formData, setFormData] = useState<FormData>({
    transformationType: 'product',
    description: '',
    mood: 'dramatic',
    platform: 'instagram',
    imageUrl: '',
    imageSource: null,
  });
  const [results, setResults] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const waitForVideoTask = async (taskId: string): Promise<{ success: boolean; error?: string; data?: Record<string, unknown> }> => {
    for (let i = 0; i < 60; i++) {
      const status = await checkVideoStatus(taskId);
      if (status.success && status.data?.status === 'success') {
        return status;
      }
      if (!status.success && status.error) {
        return status;
      }
      await new Promise(resolve => setTimeout(resolve, 10000));
    }
    return { success: false, error: 'Timeout waiting for video' };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      // Generate image first (if not uploaded)
      let imageUrl = formData.imageUrl;
      if (!imageUrl) {
        setLoadingMessage('Generating image...');
        const imageResult = await generateImage(formData.description);
        if (imageResult.success && imageResult.data?.image_urls?.[0]) {
          imageUrl = imageResult.data.image_urls[0];
        }
      }

      // DEBUG MODE: Skip video generation
      if (DEBUG_MODE) {
        setLoadingMessage('Skipping video generation (debug mode)...');

        // Retrieve video file URL from file_id
        setLoadingMessage('Retrieving video file...');
        const fileResult = await retrieveVideoFile(TEST_FILE_ID);
        const fileUrl = fileResult.data?.file_url || (fileResult as { file_url?: string }).file_url;
        if (!fileResult.success || !fileUrl) {
          throw new Error(fileResult.error || 'Failed to retrieve video file');
        }

        setLoadingMessage('Writing your caption...');
        const captionResult = await generateCaption(
          formData.description,
          formData.platform,
          formData.mood
        );

        setLoadingMessage('Creating background music...');
        const moodMusicStyles: Record<string, string> = {
          dramatic: 'epic cinematic orchestral with tension and release',
          fun: 'upbeat pop happy energetic positive',
          emotional: 'soft acoustic heartfelt moving sentimental',
          minimal: 'ambient atmospheric calm peaceful sparse',
        };
        const musicPrompt = `${formData.description}. ${moodMusicStyles[formData.mood]} background music for ${formData.platform} video, ${formData.transformationType} transformation story, no lyrics, instrumental`;
        const musicResult = await generateMusic(musicPrompt);

        setResults({
          videoUrl: fileUrl,
          videoWidth: 1920,
          videoHeight: 1080,
          caption: captionResult.data?.caption || 'No caption generated',
          musicUrl: musicResult.data?.audio_url || '',
          imageUrl: imageUrl || undefined,
        });

        setStep(3);
        setLoading(false);
        return;
      }

      // Normal mode
      setLoadingMessage('Creating your transformation video...');
      const videoResult = await generateVideo(formData.description);

      if (!videoResult.success) {
        throw new Error(videoResult.error || 'Failed to generate video');
      }

      const taskId = videoResult.data?.task_id;
      if (!taskId) {
        throw new Error('No task ID received');
      }

      setLoadingMessage('Rendering video ...');
      const statusResult = await waitForVideoTask(taskId);

      if (!statusResult.success) {
        throw new Error(statusResult.error || 'Video generation failed');
      }

      setLoadingMessage('Writing your caption...');
      const captionResult = await generateCaption(
        formData.description,
        formData.platform,
        formData.mood
      );

      setLoadingMessage('Creating background music...');
      const moodMusicStyles: Record<string, string> = {
        dramatic: 'epic cinematic orchestral with tension and release',
        fun: 'upbeat pop happy energetic positive',
        emotional: 'soft acoustic heartfelt moving sentimental',
        minimal: 'ambient atmospheric calm peaceful sparse',
      };
      const musicPrompt = `${formData.description}. ${moodMusicStyles[formData.mood]} background music for ${formData.platform} video, ${formData.transformationType} transformation story, no lyrics, instrumental`;
      const musicResult = await generateMusic(musicPrompt);

      setResults({
        videoUrl: (statusResult.data?.video_url as string) || '',
        videoWidth: (statusResult.data?.video_width as number) || 1920,
        videoHeight: (statusResult.data?.video_height as number) || 1080,
        caption: captionResult.data?.caption || 'No caption generated',
        musicUrl: musicResult.data?.audio_url || '',
        imageUrl: imageUrl || undefined,
      });

      setStep(3);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Something went wrong';
      setError(errorMessage);
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const resetForm = () => {
    setStep(1);
    setFormData({
      transformationType: 'product',
      description: '',
      mood: 'dramatic',
      platform: 'instagram',
      imageUrl: '',
      imageSource: null,
    });
    setResults(null);
    setError(null);
  };

  return (
    <>
      <AnimatedBackground />
      <FloatingShapes />

      <div className="relative min-h-screen flex flex-col">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-8 px-4 text-center"
        >
          <Glow>
            <h1 className="text-5xl md:text-7xl font-bold mb-3 bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
              Product Story
            </h1>
          </Glow>
          <p className="text-lg text-gray-400">Transform your story into content</p>
        </motion.header>

        {/* Main Content */}
        <main className="flex-1 flex items-center justify-center p-4">
          <AnimatePresence mode="wait">
            {/* Step 1: Transformation Type */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                className="w-full max-w-2xl"
              >
                <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10">
                  <motion.h2
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-2xl font-bold text-center mb-8"
                  >
                    What do you want to transform?
                  </motion.h2>

                  <div className="grid grid-cols-2 gap-6 mb-8">
                    {transformationOptions.map((option, i) => (
                      <motion.div
                        key={option.type}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                      >
                        <SelectionCard
                          selected={formData.transformationType === option.type}
                          onClick={() => setFormData({ ...formData, transformationType: option.type })}
                          icon={option.icon}
                          label={option.label}
                          color={option.color}
                        />
                      </motion.div>
                    ))}
                  </div>

                  <Button onClick={() => setStep(2)} className="w-full py-4 text-lg">
                    Continue →
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 2: Details Form */}
            {step === 2 && (
              <motion.form
                key="step2"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                onSubmit={handleSubmit}
                className="w-full max-w-xl"
              >
                <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10">
                  <div className="flex items-center gap-4 mb-8">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                    >
                      ←
                    </button>
                    <h2 className="text-2xl font-bold">Tell your story</h2>
                  </div>

                  {/* Description */}
                  <Input
                    label="Describe your transformation"
                    value={formData.description}
                    onChange={(value) => setFormData({ ...formData, description: value })}
                    placeholder="e.g., A handmade candle that transforms a room from stressful to cozy"
                    multiline
                  />

                  {/* Mood */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-purple-200 mb-3">Mood</label>
                    <div className="grid grid-cols-4 gap-2">
                      {moodOptions.map((option, i) => (
                        <motion.div
                          key={option.type}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.05 }}
                        >
                          <SelectionCard
                            selected={formData.mood === option.type}
                            onClick={() => setFormData({ ...formData, mood: option.type })}
                            icon={option.icon}
                            label={option.label}
                            color={option.color}
                            showCheck={false}
                          />
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Platform */}
                  <div className="mb-8">
                    <label className="block text-sm font-medium text-purple-200 mb-3">Platform</label>
                    <div className="grid grid-cols-4 gap-2">
                      {platformOptions.map((option, i) => (
                        <motion.div
                          key={option.type}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.05 + 0.2 }}
                        >
                          <SelectionCard
                            selected={formData.platform === option.type}
                            onClick={() => setFormData({ ...formData, platform: option.type })}
                            icon={option.icon}
                            label={option.label}
                            color={option.color}
                            showCheck={false}
                          />
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Error */}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-4 p-4 rounded-xl bg-red-500/20 border border-red-500/30 text-red-200"
                    >
                      {error}
                    </motion.div>
                  )}

                  {/* Submit */}
                  <Button
                    type="submit"
                    disabled={loading || !formData.description}
                    className="w-full py-4 text-lg"
                  >
                    {loading ? 'Generating...' : '✨ Generate Magic'}
                  </Button>
                </div>
              </motion.form>
            )}

            {/* Step 3: Results */}
            {step === 3 && results && (
              <Results results={results} onCreateNew={resetForm} />
            )}
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="py-6 text-center text-gray-500 text-sm">
          <p>Made with ❤️ using MiniMax APIs</p>
        </footer>
      </div>

      {/* Loading Overlay */}
      <AnimatePresence>
        {loading && <LoadingSpinner message={loadingMessage} />}
      </AnimatePresence>
    </>
  );
}
