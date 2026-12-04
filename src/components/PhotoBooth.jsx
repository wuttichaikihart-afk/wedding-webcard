import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { 
  Camera, 
  Mic, 
  Video,
  Square, 
  Send, 
  CheckCircle, 
  ArrowLeft, 
  Image as ImageIcon, 
  Disc, 
  Trash2, 
  Download, 
  RefreshCw,
  Share2,
  Timer,
  Sparkles,
  Copy,
  Check,
  MessageCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import lamejs from 'lamejs';
import { generatePhotoStrip3x1, STRIP_THEMES } from './photobooth/stripGenerator';

// Wedding Theme Frames (1080x1920 PNG transparent)
const FRAMES = [
  { 
    id: 'arch', 
    name: '🌸 ซุ้มโค้ง (Romantic Arch)', 
    shortName: 'ซุ้มโค้ง', 
    src: '/frames/filter_1_romantic_arch.png',
    preview: '/frames/preview_1_romantic_arch.jpg',
    desc: 'เรียบหรู โรแมนติก'
  },
  { 
    id: 'studio', 
    name: '📸 โมเดิร์น (Modern Studio)', 
    shortName: 'โมเดิร์นสตูดิโอ', 
    src: '/frames/filter_2_modern_studio.png',
    preview: '/frames/preview_2_modern_studio.jpg',
    desc: 'เปิดโล่ง สไตล์สตูดิโอ'
  },
  { 
    id: 'none', 
    name: '🚫 ไม่ใส่กรอบ', 
    shortName: 'ไม่มีกรอบ', 
    src: null,
    preview: null,
    desc: 'ภาพต้นฉบับ'
  }
];

// Color & Camera Filters with Beauty Skin Smoothing (TikTok Style)
const FILTERS = [
  { 
    name: '🌸 หน้าใส TikTok', 
    value: 'brightness(1.10) contrast(0.96) saturate(1.08)',
    beauty: true,
    beautyAlpha: 0.38,
    beautyBlend: 'screen',
    beautyFilter: 'blur(12px) brightness(1.18) contrast(0.90) saturate(1.06)'
  },
  { 
    name: '✨ เนียนไร้สิว', 
    value: 'brightness(1.08) contrast(0.94) saturate(1.05)',
    beauty: true,
    beautyAlpha: 0.35,
    beautyBlend: 'source-over',
    beautyFilter: 'blur(10px) brightness(1.12) contrast(0.92)'
  },
  { 
    name: '🍑 ผิวอมชมพู', 
    value: 'brightness(1.09) contrast(0.97) saturate(1.14) sepia(0.06) hue-rotate(-8deg)',
    beauty: true,
    beautyAlpha: 0.36,
    beautyBlend: 'screen',
    beautyFilter: 'blur(12px) brightness(1.16) contrast(0.90) saturate(1.12) sepia(0.08) hue-rotate(-8deg)'
  },
  { name: '✨ ผิวผ่อง (Glow)', value: 'brightness(1.06) contrast(1.02) saturate(1.08)' },
  { name: '☕ โทนอุ่น (Warm)', value: 'sepia(0.18) saturate(1.15) brightness(1.02)' },
  { name: '🎞️ ฟิล์ม (Film)', value: 'contrast(1.15) saturate(1.2) sepia(0.15)' },
  { name: '🖤 ขาวดำ (B&W)', value: 'grayscale(100%) contrast(1.2)' },
  { name: 'ปกติ', value: 'none' }
];

const PhotoBooth = () => {
  const [step, setStep] = useState('name'); // 'name', 'select', 'photo_mode', 'photo', 'audio', 'uploading', 'success'
  const [photoMode, setPhotoMode] = useState('frame'); // 'frame' (พร้อมกรอบ 9:16) | 'booth' (Photobooth 3x1)
  const [name, setName] = useState('');
  const [insertedRecord, setInsertedRecord] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  
  // Camera state
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [photos, setPhotos] = useState([]); // โหมด 1: ถ่ายภาพพร้อมกรอบ (สูงสุด 5 รูป)
  const [boothPhotos, setBoothPhotos] = useState([]); // โหมด 2: ถ่ายภาพแบบ Photobooth 3x1 (3 ช็อต)
  const [activeFilter, setActiveFilter] = useState(FILTERS[0]);
  const [activeFrame, setActiveFrame] = useState(FRAMES[0]);
  const [facingMode, setFacingMode] = useState('user'); // 'user' or 'environment'
  const [timerSeconds, setTimerSeconds] = useState(0); // 0 = off, 3 = 3s
  const [countdown, setCountdown] = useState(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const MAX_PHOTOS = 5;
  const MAX_BOOTH_SHOTS = 3;

  // 3x1 Pink Photo Strip state
  const [stripThemeId, setStripThemeId] = useState(STRIP_THEMES[0].id);
  const [stripResult, setStripResult] = useState(null); // { blob, previewUrl }
  const [isGeneratingStrip, setIsGeneratingStrip] = useState(false);

  // Audio & Video Greeting state
  const [recordMode, setRecordMode] = useState('audio'); // 'audio' | 'video'
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Video Greeting state
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [videoSeconds, setVideoSeconds] = useState(0);
  const [videoBlob, setVideoBlob] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(null);
  const [videoFacingMode, setVideoFacingMode] = useState('user');
  const videoBoothRef = useRef(null);
  const videoStreamRef = useRef(null);
  const videoRecorderRef = useRef(null);
  const videoChunksRef = useRef([]);
  const MAX_VIDEO_SECONDS = 30;

  useEffect(() => {
    if (!isRecording) return;
    const id = setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    if (!isRecordingVideo) return;
    const id = setInterval(() => {
      setVideoSeconds((s) => {
        if (s + 1 >= MAX_VIDEO_SECONDS) {
          stopVideoRecording();
          return MAX_VIDEO_SECONDS;
        }
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRecordingVideo]);

  const formatRecTime = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  // Social Share Helpers
  const handleCopyLink = () => {
    const shareUrl = `${window.location.origin}/memories`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    });
  };

  const handleLineShare = () => {
    const text = `ภาพความทรงจำงานแต่ง Taii & Toey 💍✨ #TAIITOEYWEDDING\nดูรูปภาพและคำอวยพรได้ที่: ${window.location.origin}/memories`;
    const url = `https://line.me/R/msg/text/?${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleFacebookShare = () => {
    const shareUrl = `${window.location.origin}/memories`;
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    window.open(url, '_blank', 'width=600,height=500');
  };

  // Detect iPhone / iPad (including iPadOS 13+ reporting MacIntel with touch)
  const isIOS = typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );

  // Save image(s): on iOS use Share Sheet with `files` only so "Save Image(s)" goes straight to Photos/Gallery
  const saveImagesToDevice = async (items) => {
    if (!items || items.length === 0) return;

    if (isIOS && navigator.share) {
      try {
        const files = items
          .filter((item) => item?.blob)
          .map((item) => new File([item.blob], item.filename, { type: item.blob.type || 'image/jpeg' }));

        if (files.length > 0 && (!navigator.canShare || navigator.canShare({ files }))) {
          await navigator.share({ files });
          return;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        console.warn('iOS save-to-gallery fallback:', err);
      }
    }

    items.forEach((item, idx) => {
      if (!item?.previewUrl) return;
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = item.previewUrl;
        link.download = item.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, idx * 350);
    });
  };

  const handleDownloadAll = () => {
    saveImagesToDevice(
      photos.map((p, idx) => ({
        blob: p.blob,
        previewUrl: p.preview,
        filename: `Taii_Toey_Wedding_${idx + 1}.jpg`
      }))
    );
  };

  const handleDownloadSinglePhoto = (photoItem, idx) => {
    saveImagesToDevice([
      {
        blob: photoItem.blob,
        previewUrl: photoItem.preview,
        filename: `Taii_Toey_Wedding_${idx + 1}.jpg`
      }
    ]);
  };

  // ---- CAMERA LOGIC ----
  const startCamera = async (mode = facingMode) => {
    try {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      const constraints = {
        video: {
          facingMode: mode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setFacingMode(mode);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      // Fallback to basic video constraint
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true });
        setStream(fallbackStream);
        if (videoRef.current) {
          videoRef.current.srcObject = fallbackStream;
        }
      } catch (e) {
        alert("ไม่สามารถเข้าถึงกล้องได้ กรุณาอนุญาตการเข้าถึงกล้องในเบราว์เซอร์ครับ");
      }
    }
  };

  const switchCamera = () => {
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    startCamera(newMode);
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  // Trigger Snap with Countdown
  const triggerCapture = () => {
    if (photoMode === 'booth') {
      if (boothPhotos.length >= MAX_BOOTH_SHOTS) {
        alert(`โหมด Photobooth ถ่ายครบ ${MAX_BOOTH_SHOTS} ช็อตแล้วครับ (ลบช็อตเดิมออกเพื่อถ่ายใหม่ได้)`);
        return;
      }
    } else if (photos.length >= MAX_PHOTOS) {
      alert(`ถ่ายได้สูงสุด ${MAX_PHOTOS} รูปครับ`);
      return;
    }
    if (countdown !== null) return;

    if (timerSeconds > 0) {
      let count = timerSeconds;
      setCountdown(count);
      const interval = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setCountdown(count);
        } else {
          clearInterval(interval);
          setCountdown(null);
          doSnap();
        }
      }, 1000);
    } else {
      doSnap();
    }
  };

  // Helper: draw video or image onto canvas with cover crop + active beauty filter
  const drawFilteredCover = (canvas, source, srcW, srcH, targetW, targetH, mirror = false) => {
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');

    const srcRatio = srcW / srcH;
    const targetRatio = targetW / targetH;
    let sWidth, sHeight, sx, sy;

    if (srcRatio > targetRatio) {
      sHeight = srcH;
      sWidth = srcH * targetRatio;
      sx = (srcW - sWidth) / 2;
      sy = 0;
    } else {
      sWidth = srcW;
      sHeight = srcW / targetRatio;
      sx = 0;
      sy = (srcH - sHeight) / 2;
    }

    const drawPass = () => {
      if (mirror) {
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);
    };

    ctx.save();
    ctx.filter = activeFilter.value;
    drawPass();
    ctx.restore();

    if (activeFilter.beauty) {
      ctx.save();
      ctx.globalAlpha = activeFilter.beautyAlpha || 0.36;
      ctx.globalCompositeOperation = activeFilter.beautyBlend || 'screen';
      ctx.filter = activeFilter.beautyFilter || 'blur(12px) brightness(1.16) contrast(0.90) saturate(1.06)';
      drawPass();
      ctx.restore();
    }

    return ctx;
  };

  // Execute Photo Snap & Frame Composition
  const doSnap = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    // Flash effect
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 200);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const mirror = facingMode === 'user';

    // 1. Mode 2: Photobooth 3x1 -> capture clean 4:3 shot directly from camera
    if (photoMode === 'booth') {
      drawFilteredCover(canvas, video, video.videoWidth, video.videoHeight, 1200, 900, mirror);
      const cleanBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
      if (!cleanBlob) return;
      const cleanPreview = URL.createObjectURL(cleanBlob);
      setBoothPhotos(prev => [...prev, { blob: cleanBlob, preview: cleanPreview }]);
      return;
    }

    // 2. Mode 1: Photo with Wedding Frame (9:16 portrait)
    const ctx = drawFilteredCover(canvas, video, video.videoWidth, video.videoHeight, 1080, 1920, mirror);
    if (activeFrame && activeFrame.src) {
      try {
        const frameImg = new Image();
        frameImg.crossOrigin = 'anonymous';
        frameImg.src = activeFrame.src;
        await new Promise((resolve) => {
          if (frameImg.complete) resolve();
          else {
            frameImg.onload = resolve;
            frameImg.onerror = resolve;
          }
        });
        ctx.drawImage(frameImg, 0, 0, 1080, 1920);
      } catch (err) {
        console.warn("Could not draw frame overlay:", err);
      }
    }

    canvas.toBlob((blob) => {
      if (blob) {
        setPhotos(prev => [...prev, {
          blob,
          preview: URL.createObjectURL(blob),
          frameName: activeFrame?.shortName
        }]);
      }
    }, 'image/jpeg', 0.9);
  };

  const fileInputRef = useRef(null);

  // เลือกรูปจากอัลบั้ม / แกลเลอรีในเครื่อง
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;

    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;

      // Mode 2: Photobooth 3x1 -> clean 4:3 upload directly into booth slot
      if (photoMode === 'booth') {
        drawFilteredCover(canvas, img, img.width, img.height, 1200, 900, false);
        const cleanBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
        if (cleanBlob) {
          setBoothPhotos(prev => [...prev, { blob: cleanBlob, preview: URL.createObjectURL(cleanBlob) }]);
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      // Mode 1: Framed portrait 9:16
      const ctx = drawFilteredCover(canvas, img, img.width, img.height, 1080, 1920, false);
      if (activeFrame && activeFrame.src) {
        try {
          const frameImg = new Image();
          frameImg.crossOrigin = 'anonymous';
          frameImg.src = activeFrame.src;
          await new Promise((resolve) => {
            if (frameImg.complete) resolve();
            else {
              frameImg.onload = resolve;
              frameImg.onerror = resolve;
            }
          });
          ctx.drawImage(frameImg, 0, 0, 1080, 1920);
        } catch (err) {
          console.warn("Could not draw frame overlay:", err);
        }
      }

      canvas.toBlob((blob) => {
        if (blob) {
          setPhotos(prev => [...prev, {
            blob,
            preview: URL.createObjectURL(blob),
            frameName: activeFrame?.shortName || 'อัปโหลด'
          }]);
        }
      }, 'image/jpeg', 0.9);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
  };

  const removePhoto = (index) => {
    const newPhotos = [...photos];
    newPhotos.splice(index, 1);
    setPhotos(newPhotos);
  };

  const removeBoothPhoto = (index) => {
    const next = [...boothPhotos];
    next.splice(index, 1);
    setBoothPhotos(next);
  };

  // Auto-generate 3x1 Pink Wedding Photo Strip whenever 3 booth shots are ready
  useEffect(() => {
    let cancelled = false;

    if (boothPhotos.length < 3) {
      setStripResult((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return null;
      });
      return;
    }

    const imageUrls = boothPhotos.slice(0, 3).map((p) => p.preview);

    setIsGeneratingStrip(true);
    generatePhotoStrip3x1(imageUrls, { themeId: stripThemeId, guestName: name })
      .then((res) => {
        if (cancelled) {
          URL.revokeObjectURL(res.previewUrl);
          return;
        }
        setStripResult((prev) => {
          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          return res;
        });
      })
      .catch((err) => {
        console.error('Strip generation failed:', err);
      })
      .finally(() => {
        if (!cancelled) setIsGeneratingStrip(false);
      });

    return () => {
      cancelled = true;
    };
  }, [boothPhotos, stripThemeId, name]);

  const handleDownloadStrip = () => {
    if (!stripResult?.previewUrl) return;
    saveImagesToDevice([
      {
        blob: stripResult.blob,
        previewUrl: stripResult.previewUrl,
        filename: `Taii_Toey_PhotoStrip_3x1.jpg`
      }
    ]);
  };

  const handleShareStrip = async () => {
    if (navigator.share && stripResult?.blob) {
      try {
        const file = new File([stripResult.blob], 'Taii_Toey_PhotoStrip_3x1.jpg', { type: 'image/jpeg' });
        await navigator.share({
          title: 'Taii & Toey Wedding Photo Strip',
          text: 'ภาพ Photo Booth 3x1 งานแต่ง Taii & Toey 💍🌸 #TAIITOEYWEDDING',
          files: [file]
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.log('Share strip failed:', err);
        }
      }
    } else {
      alert("เบราว์เซอร์นี้ไม่รองรับการแชร์โดยตรง สามารถกด 'บันทึกภาพ 3×1' ลงเครื่องแล้วแชร์ได้เลยครับ");
    }
  };

  // Native Web Share API
  const handleSharePhoto = async (photoItem, index) => {
    if (navigator.share && photoItem?.blob) {
      try {
        const file = new File([photoItem.blob], `Taii_Toey_Wedding_${index + 1}.jpg`, { type: 'image/jpeg' });
        await navigator.share({
          title: 'Taii & Toey Wedding',
          text: 'ภาพความทรงจำงานแต่ง Taii & Toey #TAIITOEYWEDDING',
          files: [file]
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.log("Share failed:", err);
        }
      }
    } else {
      alert("เบราว์เซอร์นี้ไม่รองรับการแชร์โดยตรง สามารถกด 'ดาวน์โหลด' เพื่อบันทึกลงเครื่องและแชร์ได้เลยครับ");
    }
  };

  // ---- VIDEO GREETING LOGIC ----
  const stopVideoPreview = () => {
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((track) => track.stop());
      videoStreamRef.current = null;
    }
    if (videoBoothRef.current) {
      videoBoothRef.current.srcObject = null;
    }
  };

  const startVideoPreview = async (mode = videoFacingMode) => {
    try {
      stopVideoPreview();
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: true
      });
      videoStreamRef.current = mediaStream;
      setVideoFacingMode(mode);
      if (videoBoothRef.current) {
        videoBoothRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Video camera error:', err);
      alert('ไม่สามารถเข้าถึงกล้องและไมโครโฟนสำหรับถ่ายวิดีโอได้ครับ');
    }
  };

  const startVideoRecording = async () => {
    try {
      if (!videoStreamRef.current) {
        await startVideoPreview(videoFacingMode);
      }
      const activeStream = videoStreamRef.current;
      if (!activeStream) return;

      // Clear audio greeting if switching to video greeting
      if (audioBlob || audioPreviewUrl) {
        setAudioBlob(null);
        setAudioPreviewUrl(null);
        setRecordingSeconds(0);
      }

      const preferredTypes = [
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm'
      ];
      let chosenMime = '';
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported) {
        chosenMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      }

      const recorder = chosenMime
        ? new MediaRecorder(activeStream, { mimeType: chosenMime })
        : new MediaRecorder(activeStream);

      videoRecorderRef.current = recorder;
      videoChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          videoChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || chosenMime || 'video/mp4';
        const blob = new Blob(videoChunksRef.current, { type: mimeType });
        setVideoBlob(blob);
        setVideoPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        stopVideoPreview();
      };

      recorder.start(250);
      setVideoSeconds(0);
      setIsRecordingVideo(true);
    } catch (err) {
      console.error('Video record error:', err);
      alert('ไม่สามารถเริ่มบันทึกวิดีโอได้ครับ');
    }
  };

  const stopVideoRecording = () => {
    if (videoRecorderRef.current && videoRecorderRef.current.state !== 'inactive') {
      videoRecorderRef.current.stop();
    }
    setIsRecordingVideo(false);
  };

  const resetVideo = () => {
    setVideoBlob(null);
    setVideoPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setVideoSeconds(0);
  };

  const handleDownloadVideo = () => {
    if (!videoBlob || !videoPreviewUrl) return;
    const ext = videoBlob.type?.includes('mp4') ? 'mp4' : 'webm';
    saveImagesToDevice([
      {
        blob: videoBlob,
        previewUrl: videoPreviewUrl,
        filename: `Taii_Toey_Video_Wish.${ext}`
      }
    ]);
  };

  useEffect(() => {
    if (step === 'photo') {
      startCamera();
    } else {
      stopCamera();
    }
    
    if (step !== 'audio') {
      stopRecording();
      stopVideoRecording();
      stopVideoPreview();
    }

    return () => {
      stopCamera();
      stopRecording();
      stopVideoRecording();
      stopVideoPreview();
    };
  }, [step]);

  useEffect(() => {
    if (step === 'audio' && recordMode === 'video' && !videoPreviewUrl) {
      startVideoPreview(videoFacingMode);
    } else if (step !== 'audio' || recordMode !== 'video') {
      stopVideoRecording();
      stopVideoPreview();
    }
  }, [step, recordMode, videoPreviewUrl]);

  // ---- AUDIO LOGIC ----
  const startRecording = async () => {
    try {
      // Clear video greeting if switching to audio greeting
      if (videoBlob || videoPreviewUrl) {
        resetVideo();
      }
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(audioStream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorderRef.current ? mediaRecorderRef.current.mimeType : 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        setAudioPreviewUrl(URL.createObjectURL(blob));
        audioStream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setRecordingSeconds(0);
      setIsRecording(true);
    } catch (err) {
      console.error("Audio error:", err);
      alert("ไม่สามารถเข้าถึงไมโครโฟนได้ครับ");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const resetAudio = () => {
    setAudioBlob(null);
    setAudioPreviewUrl(null);
    setRecordingSeconds(0);
  };

  // Convert to MP3
  const convertToMp3 = async (webmBlob) => {
    return new Promise(async (resolve, reject) => {
      try {
        const arrayBuffer = await webmBlob.arrayBuffer();
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        const channels = audioBuffer.numberOfChannels;
        const sampleRate = audioBuffer.sampleRate;
        const mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, 128);
        const mp3Data = [];
        
        const sampleBlockSize = 1152;
        const float32ToInt16 = (float32Array) => {
          const int16Array = new Int16Array(float32Array.length);
          for (let i = 0; i < float32Array.length; i++) {
            let s = Math.max(-1, Math.min(1, float32Array[i]));
            int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
          }
          return int16Array;
        };

        if (channels === 1) {
          const left = audioBuffer.getChannelData(0);
          const leftInt16 = float32ToInt16(left);
          for (let i = 0; i < leftInt16.length; i += sampleBlockSize) {
            const sampleChunk = leftInt16.subarray(i, i + sampleBlockSize);
            const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
            if (mp3buf.length > 0) mp3Data.push(mp3buf);
          }
        } else {
          const left = audioBuffer.getChannelData(0);
          const right = audioBuffer.getChannelData(1);
          const leftInt16 = float32ToInt16(left);
          const rightInt16 = float32ToInt16(right);
          for (let i = 0; i < leftInt16.length; i += sampleBlockSize) {
            const leftChunk = leftInt16.subarray(i, i + sampleBlockSize);
            const rightChunk = rightInt16.subarray(i, i + sampleBlockSize);
            const mp3buf = mp3encoder.encodeBuffer(leftChunk, rightChunk);
            if (mp3buf.length > 0) mp3Data.push(mp3buf);
          }
        }
        
        const mp3buf = mp3encoder.flush();
        if (mp3buf.length > 0) mp3Data.push(mp3buf);
        
        resolve(new Blob(mp3Data, { type: 'audio/mpeg' }));
      } catch (e) {
        console.error("MP3 conversion failed:", e);
        reject(e);
      }
    });
  };

  // Submit to Supabase
  const handleSubmit = async () => {
    if (!name.trim()) return;
    if (photos.length === 0 && !stripResult?.blob && !audioBlob && !videoBlob) {
      alert("กรุณาถ่ายรูป อัดเสียง หรือถ่ายวิดีโออย่างน้อย 1 อย่างครับ");
      return;
    }

    setStep('uploading');
    const timestamp = Date.now();
    let photoUrls = [];
    let uploadedAudioUrl = null;

    try {
      // 1. Upload 3x1 Pink Photo Strip first (if generated)
      if (stripResult?.blob) {
        const stripName = `strip_3x1_${timestamp}.jpg`;
        const { error: stripError } = await supabase.storage
          .from('guest_media')
          .upload(stripName, stripResult.blob);
        if (!stripError) {
          const { data: { publicUrl } } = supabase.storage
            .from('guest_media')
            .getPublicUrl(stripName);
          photoUrls.push(publicUrl);
        }
      }

      // 1.5 Upload Individual Photos
      for (let i = 0; i < photos.length; i++) {
        const photoName = `photo_${timestamp}_${i}.jpg`;
        const { error: photoError } = await supabase.storage
          .from('guest_media')
          .upload(photoName, photos[i].blob);
        
        if (photoError) throw photoError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('guest_media')
          .getPublicUrl(photoName);
        photoUrls.push(publicUrl);
      }

      // 2. Upload Video Greeting OR Audio Greeting
      if (videoBlob) {
        const ext = videoBlob.type?.includes('mp4') ? 'mp4' : 'webm';
        const videoName = `video_${timestamp}.${ext}`;
        const { error: videoError } = await supabase.storage
          .from('guest_media')
          .upload(videoName, videoBlob, {
            contentType: videoBlob.type || (ext === 'mp4' ? 'video/mp4' : 'video/webm')
          });

        if (videoError) throw videoError;

        const { data: { publicUrl } } = supabase.storage
          .from('guest_media')
          .getPublicUrl(videoName);
        uploadedAudioUrl = publicUrl;
      } else if (audioBlob) {
        let finalAudioBlob = audioBlob;
        let ext = 'webm';
        
        try {
          finalAudioBlob = await convertToMp3(audioBlob);
          ext = 'mp3';
        } catch (convertErr) {
          console.warn("Falling back to native audio format", convertErr);
          ext = audioBlob.type.includes('mp4') ? 'mp4' : 'webm';
        }

        const audioName = `audio_${timestamp}.${ext}`;
        const { error: audioError } = await supabase.storage
          .from('guest_media')
          .upload(audioName, finalAudioBlob);
        
        if (audioError) throw audioError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('guest_media')
          .getPublicUrl(audioName);
        uploadedAudioUrl = publicUrl;
      }

      // 3. Save to database
      const { data: insertData, error: dbError } = await supabase
        .from('guestbook')
        .insert([
          { 
            name: name, 
            message: 'ส่งความทรงจำผ่าน Photo Booth',
            photo_url: photoUrls.join(','),
            audio_url: uploadedAudioUrl
          }
        ])
        .select();

      if (dbError) throw dbError;

      setInsertedRecord(insertData[0]);
      setStep('success');

    } catch (err) {
      console.error("Upload error:", err);
      alert('เกิดข้อผิดพลาด: ' + err.message);
      setStep('select');
    }
  };

  return (
    <div style={{ 
      minHeight: '100dvh', 
      height: step === 'photo' ? '100dvh' : 'auto',
      overflow: step === 'photo' ? 'hidden' : 'visible',
      backgroundColor: '#fff5f7', 
      backgroundImage: 'linear-gradient(180deg, #fff7f9 0%, #fdf0f4 100%)', 
      fontFamily: 'var(--font-body)', 
      padding: step === 'photo' ? '6px 8px' : '16px 10px', 
      color: '#4a3038', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      boxSizing: 'border-box' 
    }}>
      <div style={{ 
        width: '100%', 
        maxWidth: '480px', 
        height: step === 'photo' ? '100%' : 'auto',
        display: step === 'photo' ? 'flex' : 'block',
        flexDirection: 'column',
        backgroundColor: '#fff', 
        borderRadius: step === 'photo' ? '20px' : '24px', 
        padding: step === 'photo' ? '10px 10px' : '20px 14px', 
        border: '1.5px solid #f0c4cf', 
        boxShadow: '0 16px 45px rgba(196,109,130,0.12)', 
        position: 'relative', 
        boxSizing: 'border-box', 
        overflow: 'hidden' 
      }}>
        
        {/* Navigation Bar (Integrated inside camera header when step === 'photo' to fit 1 mobile screen) */}
        {(step === 'select' || step === 'photo_mode' || step === 'audio') && (
          <button 
            onClick={() => {
              if (step === 'select') setStep('name');
              else setStep('select');
            }} 
            style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: '6px', color: '#c46d82', cursor: 'pointer', marginBottom: '12px', fontSize: '0.95rem', fontWeight: '600' }}
          >
            <ArrowLeft size={18} /> ย้อนกลับ
          </button>
        )}

        {/* STEP 1: NAME ONLY (Clean & Romantic Start Screen) */}
        {step === 'name' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: 'center', padding: '36px 14px 32px' }}>
            <div style={{ display: 'inline-block', padding: '7px 20px', borderRadius: '30px', background: 'rgba(232,168,184,0.22)', border: '1px solid #f0c4cf', color: '#c46d82', fontFamily: 'Montserrat, sans-serif', fontSize: '0.78rem', letterSpacing: '3.5px', fontWeight: '700', marginBottom: '18px' }}>
              PHOTO BOOTH &bull; 19 DEC 2026
            </div>
            <h1 style={{ fontFamily: 'var(--font-cursive)', fontSize: '3.1rem', color: '#c46d82', margin: '0 0 8px 0', lineHeight: '1.1' }}>
              Taii &amp; Toey
            </h1>
            <p style={{ color: '#88686e', margin: '0 0 18px 0', fontSize: '0.96rem', lineHeight: '1.5' }}>
              กล้องโฟโต้บูธ &amp; สมุดบันทึกความทรงจำวันแต่งงาน
            </p>

            {/* Subtle Decorative Divider */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '28px' }}>
              <span style={{ height: '1px', width: '48px', backgroundColor: '#f0c4cf' }} />
              <span style={{ color: '#e8a8b8', fontSize: '0.9rem' }}>♥</span>
              <span style={{ height: '1px', width: '48px', backgroundColor: '#f0c4cf' }} />
            </div>

            <div style={{ textAlign: 'left', marginBottom: '10px', fontSize: '0.88rem', fontWeight: '600', color: '#88686e', paddingLeft: '4px' }}>
              กรุณาใส่ชื่อของคุณเพื่อเริ่มต้น
            </div>

            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="พิมพ์ชื่อของคุณ..." 
              style={{ width: '100%', minHeight: '54px', padding: '14px 16px', borderRadius: '14px', border: '2px solid #f0c4cf', fontSize: '1.08rem', textAlign: 'center', marginBottom: '18px', outline: 'none', boxSizing: 'border-box', backgroundColor: '#fffbfc', color: '#4a3038' }}
              onKeyDown={(e) => e.key === 'Enter' && name.trim() && setStep('select')}
            />
            <button 
              onClick={() => name.trim() && setStep('select')}
              style={{ 
                width: '100%', 
                minHeight: '54px',
                padding: '15px', 
                background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', 
                color: '#fff', 
                border: 'none', 
                borderRadius: '14px', 
                fontSize: '1.08rem', 
                fontWeight: '600',
                cursor: name.trim() ? 'pointer' : 'not-allowed', 
                opacity: name.trim() ? 1 : 0.5,
                boxShadow: '0 6px 20px rgba(196,109,130,0.3)',
                transition: 'all 0.2s'
              }}
              disabled={!name.trim()}
            >
              เริ่มใช้งานโฟโต้บูธ 📸
            </button>
          </motion.div>
        )}

        {/* STEP 2: SELECT (Compact single-screen mobile layout when media is ready) */}
        {step === 'select' && (() => {
          const hasMedia = photos.length > 0 || boothPhotos.length > 0 || Boolean(audioBlob) || Boolean(videoBlob);
          return (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <h2 style={{ textAlign: 'center', margin: hasMedia ? '0 0 12px 0' : '0 0 22px 0', color: '#4a3038', fontSize: hasMedia ? '1.15rem' : '1.4rem', lineHeight: '1.3' }}>
                สวัสดีคุณ <span style={{ color: '#c46d82' }}>{name}</span>
                {!hasMedia && (
                  <>
                    <br />
                    <span style={{ fontSize: '0.92rem', color: '#88686e', fontWeight: 'normal' }}>
                      เลือกสิ่งที่คุณต้องการฝากไว้ให้บ่าวสาว
                    </span>
                  </>
                )}
              </h2>

              {hasMedia ? (
                /* Compact 1-row action buttons when media already exists */
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                  <button
                    onClick={() => {
                      if (photos.length > 0 || boothPhotos.length > 0) {
                        setPhotos([]);
                        setBoothPhotos([]);
                        setStripResult((prev) => {
                          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
                          return null;
                        });
                      }
                      setStep('photo_mode');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      padding: '10px 10px',
                      borderRadius: '12px',
                      border: '1.5px solid #f0c4cf',
                      backgroundColor: '#fff5f7',
                      color: '#c46d82',
                      fontSize: '0.84rem',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    {photos.length > 0 || boothPhotos.length > 0 ? (
                      <><RefreshCw size={15} /> ถ่ายใหม่</>
                    ) : (
                      <><Camera size={16} /> ถ่ายภาพ</>
                    )}
                  </button>
                  <button
                    onClick={() => setStep('audio')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      padding: '10px 10px',
                      borderRadius: '12px',
                      border: '1.5px solid #eee',
                      backgroundColor: '#fff',
                      color: '#4a3038',
                      fontSize: '0.84rem',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    <Mic size={16} color="#c46d82" /> {audioBlob || videoBlob ? 'อัดเสียง/วิดีโอใหม่' : 'อัดเสียง / วิดีโอ'}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <button 
                    onClick={() => setStep('photo_mode')} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '20px', 
                      borderRadius: '16px', 
                      border: '2px solid #f0c4cf', 
                      backgroundColor: '#fff5f7', 
                      cursor: 'pointer', 
                      gap: '16px',
                      boxShadow: '0 4px 15px rgba(196,109,130,0.12)',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', padding: '14px', borderRadius: '50%', color: '#fff' }}>
                      <Camera size={28} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 4px 0', color: '#c46d82', fontSize: '1.05rem' }}>
                        ถ่ายภาพ (พร้อมกรอบ / Photobooth 3×1)
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: '#88686e', lineHeight: '1.4' }}>
                        เลือกได้ 2 แบบ: ถ่ายภาพพร้อมกรอบ หรือ Photobooth 3×1
                      </p>
                    </div>
                  </button>

                  <button 
                    onClick={() => setStep('audio')} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '20px', 
                      borderRadius: '16px', 
                      border: '2px solid #eee', 
                      backgroundColor: '#fff', 
                      cursor: 'pointer', 
                      gap: '16px',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ backgroundColor: '#fce8ed', padding: '14px', borderRadius: '50%', color: '#c46d82' }}>
                      <Mic size={28} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 4px 0', color: '#4a3038', fontSize: '1.05rem' }}>
                        อัดเสียง / วิดีโออวยพร
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: '#88686e', lineHeight: '1.4' }}>
                        ฝากเสียงเทปคาสเซ็ท หรือ ถ่ายวิดีโออวยพรบ่าวสาว
                      </p>
                    </div>
                  </button>
                </div>
              )}

              {/* PREVIEW OF READY MEDIA */}
              {hasMedia && (
                <div style={{ padding: '12px', backgroundColor: '#fff8fa', borderRadius: '16px', border: '1px dashed #f0c4cf' }}>
                  {/* Framed Photos Preview (Mode 1) */}
                  {photos.length > 0 && (
                    <div style={{ marginBottom: boothPhotos.length > 0 || audioPreviewUrl ? '10px' : '0' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: '600', color: '#88686e', marginBottom: '6px' }}>
                        🖼️ ภาพพร้อมกรอบ ({photos.length} รูป)
                      </div>
                      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                        {photos.map((p, idx) => (
                          <div key={idx} style={{ position: 'relative', flexShrink: 0 }}>
                            <img 
                              src={p.preview} 
                              alt={`preview-${idx}`} 
                              style={{ 
                                height: '84px', 
                                aspectRatio: '9/16', 
                                objectFit: 'cover', 
                                borderRadius: '8px', 
                                border: '2px solid #fff', 
                                boxShadow: '0 3px 8px rgba(0,0,0,0.15)'
                              }} 
                            />
                            <button 
                              onClick={() => removePhoto(idx)} 
                              style={{ position: 'absolute', top: '-5px', right: '-5px', backgroundColor: '#e11d48', color: '#fff', border: 'none', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Photobooth 3x1 Strip Preview (Compact Side-by-Side for Mobile One-Screen Fit) */}
                  {boothPhotos.length > 0 && (
                    <div style={{ marginBottom: audioPreviewUrl ? '10px' : '0' }}>
                      {boothPhotos.length < 3 ? (
                        <div style={{ padding: '10px', borderRadius: '12px', backgroundColor: '#fce8ed', border: '1px solid #f0c4cf', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.82rem', color: '#c46d82', fontWeight: '600', marginBottom: '6px' }}>
                            🎀 โหมด Photobooth 3×1: ถ่ายแล้ว {boothPhotos.length}/3 ช็อต (อีก {3 - boothPhotos.length} ช็อต)
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setPhotoMode('booth');
                              setStep('photo');
                            }}
                            style={{ padding: '6px 14px', borderRadius: '20px', backgroundColor: '#c46d82', color: '#fff', border: 'none', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer' }}
                          >
                            📸 ถ่ายต่อให้ครบ 3 ช็อต
                          </button>
                        </div>
                      ) : (
                        <div style={{ padding: '12px', borderRadius: '14px', backgroundColor: '#ffffff', border: '1.5px solid #f0c4cf', boxShadow: '0 4px 14px rgba(196,109,130,0.08)' }}>
                          {isGeneratingStrip ? (
                            <div style={{ padding: '30px 0', textAlign: 'center', color: '#c46d82', fontSize: '0.88rem' }}>⏳ กำลังจัดเรียงภาพ 3×1...</div>
                          ) : stripResult?.previewUrl && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              {/* Left: 3x1 Strip Preview scaled to fit 1 screen */}
                              <img
                                src={stripResult.previewUrl}
                                alt="3x1 Wedding Photo Strip Preview"
                                style={{ height: '245px', width: 'auto', borderRadius: '10px', boxShadow: '0 6px 18px rgba(196,109,130,0.22)', display: 'block', flexShrink: 0 }}
                              />

                              {/* Right: Wedding Theme Color Switcher + Export Controls */}
                              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '7px', textAlign: 'left' }}>
                                <div style={{ fontSize: '0.8rem', fontWeight: '700', color: '#c46d82' }}>
                                  🎨 เลือกสีธีมงานแต่ง
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                  {STRIP_THEMES.map((t) => {
                                    const active = stripThemeId === t.id;
                                    return (
                                      <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => setStripThemeId(t.id)}
                                        style={{
                                          padding: '5px 9px',
                                          borderRadius: '10px',
                                          fontSize: '0.75rem',
                                          fontWeight: active ? '700' : '500',
                                          border: active ? '1.5px solid #c46d82' : '1px solid #f0c4cf',
                                          backgroundColor: active ? '#c46d82' : '#fff5f7',
                                          color: active ? '#fff' : '#5c4334',
                                          cursor: 'pointer',
                                          textAlign: 'left',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '8px'
                                        }}
                                      >
                                        <span
                                          style={{
                                            width: '14px',
                                            height: '14px',
                                            borderRadius: '50%',
                                            backgroundColor: t.swatch,
                                            border: active ? '1.5px solid rgba(255,255,255,0.9)' : '1.5px solid rgba(122,89,72,0.28)',
                                            flexShrink: 0,
                                            display: 'inline-block'
                                          }}
                                        />
                                        <span>{t.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>

                                <button
                                  type="button"
                                  onClick={handleDownloadStrip}
                                  style={{ padding: '9px 10px', borderRadius: '10px', background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', color: '#fff', border: 'none', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', boxShadow: '0 3px 10px rgba(196,109,130,0.25)' }}
                                >
                                  <Download size={14} /> บันทึกภาพ 3×1
                                </button>
                                <button
                                  type="button"
                                  onClick={handleShareStrip}
                                  style={{ padding: '8px 10px', borderRadius: '10px', backgroundColor: '#fff5f7', color: '#c46d82', border: '1.5px solid #e8a8b8', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                                >
                                  <Share2 size={14} /> แชร์ภาพ 3×1
                                </button>
                                {isIOS && (
                                  <div style={{ fontSize: '0.66rem', color: '#9c7b82', lineHeight: '1.35', textAlign: 'center' }}>
                                    💡 iPhone: กดบันทึกแล้วเลือก <strong>“บันทึกภาพ”</strong> เพื่อลงแกลเลอรี่
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  
                  {audioPreviewUrl && (
                    <audio src={audioPreviewUrl} controls style={{ width: '100%', height: '34px' }}></audio>
                  )}

                  {videoPreviewUrl && (
                    <div style={{ marginTop: photos.length > 0 || boothPhotos.length > 0 ? '8px' : '0' }}>
                      <div style={{ fontSize: '0.76rem', fontWeight: '600', color: '#88686e', marginBottom: '5px' }}>
                        🎥 วิดีโออวยพร ({formatRecTime(videoSeconds)})
                      </div>
                      <video
                        src={videoPreviewUrl}
                        controls
                        playsInline
                        style={{ width: '100%', maxHeight: '170px', borderRadius: '10px', backgroundColor: '#1a1412', display: 'block' }}
                      />
                    </div>
                  )}
                </div>
              )}

              {(photos.length > 0 || stripResult?.blob || audioBlob || videoBlob) && (
                <button 
                  onClick={handleSubmit} 
                  style={{ 
                    width: '100%', 
                    padding: '14px', 
                    background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', 
                    color: '#fff', 
                    border: 'none', 
                    borderRadius: '14px', 
                    fontSize: '1.02rem', 
                    fontWeight: '600',
                    cursor: 'pointer', 
                    marginTop: '12px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: '8px', 
                    boxShadow: '0 6px 20px rgba(196,109,130,0.3)' 
                  }}
                >
                  <Send size={18} /> ส่งความทรงจำให้บ่าวสาว
                </button>
              )}
            </motion.div>
          );
        })()}

        {/* STEP 2.5: CHOOSE PHOTO MODE (1. ถ่ายภาพพร้อมกรอบ / 2. ถ่ายภาพแบบ Photobooth) */}
        {step === 'photo_mode' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ textAlign: 'center', marginBottom: '22px' }}>
              <span style={{ display: 'inline-block', padding: '5px 14px', borderRadius: '20px', backgroundColor: '#fce8ed', color: '#c46d82', fontSize: '0.78rem', fontWeight: '700', letterSpacing: '1px', marginBottom: '8px' }}>
                CHOOSE STYLE
              </span>
              <h2 style={{ margin: '0 0 6px 0', color: '#4a3038', fontSize: '1.4rem' }}>
                เลือกแบบการถ่ายภาพ
              </h2>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#88686e' }}>
                เลือกสไตล์ที่คุณชอบ (ถ่ายได้ทั้ง 2 แบบเลยครับ!)
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Option 1: ถ่ายภาพพร้อมกรอบ */}
              <button
                type="button"
                onClick={() => {
                  setPhotoMode('frame');
                  if (!activeFrame?.src) setActiveFrame(FRAMES[0]);
                  setStep('photo');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '20px 18px',
                  borderRadius: '18px',
                  border: '2px solid #f0c4cf',
                  backgroundColor: '#fff',
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxShadow: '0 6px 20px rgba(196,109,130,0.1)',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '58px',
                  height: '58px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #fce8ed 0%, #f5cbd6 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.75rem',
                  flexShrink: 0,
                  border: '1px solid #f0c4cf'
                }}>
                  🖼️
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <h3 style={{ margin: 0, color: '#c46d82', fontSize: '1.04rem' }}>
                      1. ถ่ายภาพพร้อมกรอบ
                    </h3>
                    {photos.length > 0 && (
                      <span style={{ fontSize: '0.68rem', backgroundColor: '#fce8ed', color: '#c46d82', padding: '2px 8px', borderRadius: '10px', fontWeight: '700' }}>
                        ถ่ายแล้ว {photos.length} รูป
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: '#88686e', lineHeight: '1.45' }}>
                    ถ่ายภาพแนวตั้ง 9:16 พร้อมกรอบซุ้มโค้ง หรือ โมเดิร์นสตูดิโอ เหมาะแชร์ลง IG Story
                  </p>
                </div>
              </button>

              {/* Option 2: ถ่ายภาพแบบ Photobooth (3x1) */}
              <button
                type="button"
                onClick={() => {
                  setPhotoMode('booth');
                  setStep('photo');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '20px 18px',
                  borderRadius: '18px',
                  border: '2px solid #e8a8b8',
                  background: 'linear-gradient(135deg, #fff5f8 0%, #fdebf0 100%)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxShadow: '0 6px 20px rgba(196,109,130,0.16)',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '58px',
                  height: '58px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.75rem',
                  flexShrink: 0,
                  color: '#fff',
                  boxShadow: '0 4px 12px rgba(196,109,130,0.3)'
                }}>
                  🎀
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <h3 style={{ margin: 0, color: '#c46d82', fontSize: '1.04rem' }}>
                      2. ถ่ายภาพแบบ Photobooth
                    </h3>
                    <span style={{ fontSize: '0.68rem', backgroundColor: '#c46d82', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontWeight: '700' }}>
                      3×1 ธีมงานแต่ง
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: '#88686e', lineHeight: '1.45' }}>
                    {boothPhotos.length > 0
                      ? `ถ่ายแล้ว ${boothPhotos.length}/3 ช็อต • จัดลงแผ่นฟิล์ม 3×1 เลือกสีธีมงานแต่งได้ 4 สี`
                      : 'ถ่าย 3 ช็อต สไตล์ตู้สติ๊กเกอร์ จัดลงแผ่นฟิล์ม 3×1 เลือกสีธีมงานแต่งได้ 4 สี'}
                  </p>
                </div>
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: PHOTO BOOTH CAMERA (100dvh Single-Screen Mobile Fit) */}
        {step === 'photo' && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
          >
            
            {/* Compact Single-Line Header with Back + Title + Counter */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px', flexShrink: 0 }}>
              <button 
                onClick={() => setStep('photo_mode')}
                style={{ background: 'none', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#c46d82', cursor: 'pointer', padding: '4px 2px', fontSize: '0.88rem', fontWeight: '600', flexShrink: 0 }}
              >
                <ArrowLeft size={17} /> กลับ
              </button>
              <h3 style={{ margin: 0, fontSize: '0.98rem', color: '#4a3038', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {photoMode === 'booth' ? '🎀 Photobooth 3×1' : '🖼️ ถ่ายภาพพร้อมกรอบ'}
              </h3>
              <span style={{ backgroundColor: '#fce8ed', color: '#c46d82', padding: '4px 10px', borderRadius: '16px', fontSize: '0.78rem', fontWeight: 'bold', border: '1px solid #f0c4cf', whiteSpace: 'nowrap', flexShrink: 0 }}>
                {photoMode === 'booth' ? `${boothPhotos.length}/${MAX_BOOTH_SHOTS}` : `${photos.length}/${MAX_PHOTOS}`}
              </span>
            </div>

            {/* Mode-Specific Top Selector: Frame Tabs (Mode 1) OR Pink Strip Tone Pills (Mode 2) */}
            {photoMode === 'frame' ? (
              <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', overflowX: 'auto', scrollbarWidth: 'none', flexShrink: 0 }}>
                {FRAMES.map(f => {
                  const isActive = activeFrame.id === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => setActiveFrame(f)}
                      style={{
                        flex: 1,
                        padding: '6px 10px',
                        borderRadius: '10px',
                        border: isActive ? '2px solid #c46d82' : '1px solid #f0c4cf',
                        backgroundColor: isActive ? '#fff0f3' : '#fafafa',
                        color: isActive ? '#c46d82' : '#88686e',
                        fontWeight: isActive ? '700' : '500',
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      {f.preview && (
                        <img 
                          src={f.preview} 
                          alt={f.shortName} 
                          style={{ width: '18px', height: '18px', borderRadius: '4px', objectFit: 'cover', border: '1px solid #eee' }} 
                        />
                      )}
                      <span>{f.shortName}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', justifyContent: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
                {STRIP_THEMES.map((t) => {
                  const active = stripThemeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStripThemeId(t.id)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '18px',
                        fontSize: '0.76rem',
                        fontWeight: active ? '700' : '500',
                        border: active ? '1.5px solid #c46d82' : '1px solid #f0c4cf',
                        backgroundColor: active ? '#c46d82' : '#fff5f7',
                        color: active ? '#fff' : '#88686e',
                        cursor: 'pointer'
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Flex-Adaptive Viewfinder Wrapper: auto-scales to fit remaining height in 100dvh */}
            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', margin: '2px 0 6px' }}>
              <div 
                style={{ 
                  position: 'relative', 
                  height: photoMode === 'frame' ? '100%' : 'auto',
                  width: photoMode === 'frame' ? 'auto' : '100%',
                  maxWidth: '100%', 
                  maxHeight: '100%',
                  aspectRatio: photoMode === 'frame' ? '9/16' : '4/3', 
                  backgroundColor: '#000', 
                  borderRadius: '16px', 
                  overflow: 'hidden', 
                  boxShadow: '0 8px 24px rgba(0,0,0,0.22)'
                }}
              >
              {/* Live Video Feed */}
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                style={{ 
                  width: '100%', 
                  height: '100%', 
                  objectFit: 'cover', 
                  filter: activeFilter.value, 
                  transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' 
                }}
              />

              {/* Real-time Beauty Soft Glow Overlay (TikTok / Smooth Skin) */}
              {activeFilter.beauty && (
                <div 
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                    zIndex: 4,
                    background: activeFilter.name.includes('อมชมพู')
                      ? 'radial-gradient(ellipse at 50% 45%, rgba(255, 215, 225, 0.24) 0%, rgba(255, 235, 240, 0.12) 45%, rgba(255, 245, 248, 0.03) 75%, transparent 100%)'
                      : 'radial-gradient(ellipse at 50% 45%, rgba(255, 248, 250, 0.26) 0%, rgba(255, 238, 242, 0.12) 45%, rgba(255, 245, 248, 0.03) 75%, transparent 100%)',
                    backdropFilter: 'blur(0.8px) brightness(1.03) contrast(0.96)',
                    WebkitBackdropFilter: 'blur(0.8px) brightness(1.03) contrast(0.96)',
                    mixBlendMode: 'screen',
                    transition: 'all 0.3s ease'
                  }}
                />
              )}

              {/* Real-time Wedding Frame Overlay (Only in Framed Mode) */}
              {photoMode === 'frame' && activeFrame && activeFrame.src && (
                <img 
                  src={activeFrame.src} 
                  alt="Wedding Frame" 
                  style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    width: '100%', 
                    height: '100%', 
                    objectFit: 'fill', 
                    pointerEvents: 'none', 
                    zIndex: 5 
                  }} 
                />
              )}

              {/* Flash effect overlay */}
              <AnimatePresence>
                {isFlashing && (
                  <motion.div 
                    initial={{ opacity: 1 }} 
                    animate={{ opacity: 0 }} 
                    exit={{ opacity: 0 }} 
                    transition={{ duration: 0.2 }}
                    style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#fff', zIndex: 20 }}
                  />
                )}
              </AnimatePresence>

              {/* Countdown overlay */}
              {countdown !== null && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)', zIndex: 15 }}>
                  <motion.div 
                    key={countdown}
                    initial={{ scale: 0.5, opacity: 0 }} 
                    animate={{ scale: 1.2, opacity: 1 }} 
                    exit={{ opacity: 0 }}
                    style={{ fontSize: '5rem', fontWeight: '800', color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,0.8)' }}
                  >
                    {countdown}
                  </motion.div>
                </div>
              )}

              {/* Top Control Buttons on Viewfinder */}
              <div style={{ position: 'absolute', top: '14px', right: '14px', display: 'flex', flexDirection: 'column', gap: '10px', zIndex: 10 }}>
                {/* Flip Camera */}
                <button 
                  onClick={switchCamera}
                  style={{ backgroundColor: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(5px)', border: 'none', borderRadius: '50%', width: '42px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
                  title="สลับกล้องหน้า/หลัง"
                >
                  <RefreshCw size={20} color="#333" />
                </button>

                {/* Timer Toggle */}
                <button 
                  onClick={() => setTimerSeconds(prev => prev === 0 ? 3 : 0)}
                  style={{ 
                    backgroundColor: timerSeconds > 0 ? '#c46d82' : 'rgba(255,255,255,0.85)', 
                    backdropFilter: 'blur(5px)', 
                    border: 'none', 
                    borderRadius: '50%', 
                    width: '42px', 
                    height: '42px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    cursor: 'pointer', 
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    color: timerSeconds > 0 ? '#fff' : '#333',
                    fontWeight: '700',
                    fontSize: '0.85rem'
                  }}
                  title="ตั้งเวลาถ่ายภาพ"
                >
                  {timerSeconds > 0 ? '3s' : <Timer size={20} />}
                </button>
              </div>
            </div>
            </div>

            {/* Hidden canvas for compositing */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Color Filter Selector (Compact Horizontal Scroll) */}
            <div style={{ 
              display: 'flex', 
              overflowX: 'auto', 
              gap: '6px', 
              padding: '2px 2px 4px', 
              marginBottom: '6px', 
              justifyContent: 'flex-start',
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none',
              maxWidth: '100%',
              flexShrink: 0
            }}>
              {FILTERS.map(filter => {
                const isSelected = activeFilter.name === filter.name;
                return (
                  <button 
                    key={filter.name}
                    onClick={() => setActiveFilter(filter)}
                    style={{ 
                      padding: '5px 11px', 
                      borderRadius: '18px', 
                      border: '1px solid',
                      borderColor: isSelected ? '#c46d82' : '#f0c4cf',
                      backgroundColor: isSelected ? '#c46d82' : '#fff',
                      color: isSelected ? '#fff' : '#666',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      fontSize: '0.75rem',
                      fontWeight: isSelected ? '600' : '400',
                      boxShadow: isSelected ? '0 3px 8px rgba(196, 109, 130, 0.25)' : 'none',
                      transition: 'all 0.2s ease',
                      flexShrink: 0
                    }}
                  >
                    {filter.name}
                  </button>
                );
              })}
            </div>

            {/* Compact Thumbnails Row */}
            {photoMode === 'booth' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '6px', flexShrink: 0 }}>
                {[0, 1, 2].map((slotIdx) => {
                  const shot = boothPhotos[slotIdx];
                  return (
                    <div
                      key={slotIdx}
                      style={{
                        position: 'relative',
                        height: '44px',
                        borderRadius: '8px',
                        border: shot ? '1.5px solid #c46d82' : '1px dashed #f0c4cf',
                        backgroundColor: '#fff5f7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden'
                      }}
                    >
                      {shot ? (
                        <>
                          <img src={shot.preview} alt={`booth-${slotIdx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                          <button
                            onClick={() => removeBoothPhoto(slotIdx)}
                            style={{ position: 'absolute', top: '2px', right: '2px', backgroundColor: '#e11d48', color: '#fff', border: 'none', borderRadius: '50%', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                          >
                            <Trash2 size={10} />
                          </button>
                        </>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#c46d82', fontWeight: '600' }}>
                          ช็อต {slotIdx + 1}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              photos.length > 0 && (
                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px', marginBottom: '6px', scrollbarWidth: 'none', flexShrink: 0 }}>
                  {photos.map((p, idx) => (
                    <div key={idx} style={{ position: 'relative', flexShrink: 0 }}>
                      <img 
                        src={p.preview} 
                        alt={`pic-${idx}`} 
                        style={{ height: '46px', aspectRatio: '9/16', objectFit: 'cover', borderRadius: '6px', border: '1.5px solid #f0c4cf', display: 'block' }} 
                      />
                      <button 
                        onClick={() => removePhoto(idx)} 
                        style={{ position: 'absolute', top: '-3px', right: '-3px', backgroundColor: '#e11d48', color: '#fff', border: 'none', borderRadius: '50%', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                      >
                        <Trash2 size={9} />
                      </button>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* Bottom Controls Bar: [ Album ]  [ Shutter ]  [ Done / Send ] — Always Visible in 1 Screen */}
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              style={{ display: 'none' }} 
              onChange={handleFileUpload} 
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '10px', flexShrink: 0, paddingTop: '2px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photoMode === 'booth' ? boothPhotos.length >= MAX_BOOTH_SHOTS : photos.length >= MAX_PHOTOS}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    backgroundColor: '#fff5f7',
                    border: '1.5px solid #f0c4cf',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: (photoMode === 'booth' ? boothPhotos.length >= MAX_BOOTH_SHOTS : photos.length >= MAX_PHOTOS) ? 'not-allowed' : 'pointer'
                  }}
                  title="เลือกรูปจากอัลบั้ม"
                >
                  <ImageIcon size={20} color="#c46d82" />
                </button>
              </div>

              <button 
                onClick={triggerCapture} 
                disabled={(photoMode === 'booth' ? boothPhotos.length >= MAX_BOOTH_SHOTS : photos.length >= MAX_PHOTOS) || countdown !== null}
                style={{ 
                  width: '62px', 
                  height: '62px', 
                  borderRadius: '50%', 
                  background: (photoMode === 'booth' ? boothPhotos.length >= MAX_BOOTH_SHOTS : photos.length >= MAX_PHOTOS) ? '#ccc' : 'linear-gradient(135deg, #f0a8b8 0%, #c46d82 100%)', 
                  color: '#fff', 
                  border: '4px solid #fdf0f4', 
                  boxShadow: '0 4px 16px rgba(196,109,130,0.38)', 
                  cursor: (photoMode === 'booth' ? boothPhotos.length >= MAX_BOOTH_SHOTS : photos.length >= MAX_PHOTOS) ? 'not-allowed' : 'pointer', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center'
                }}
                aria-label="ถ่ายภาพ"
              >
                <Camera size={28} />
              </button>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button 
                  onClick={() => setStep('select')} 
                  style={{ 
                    minHeight: '42px',
                    padding: '0 14px', 
                    background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', 
                    color: '#fff', 
                    border: 'none', 
                    borderRadius: '22px', 
                    cursor: 'pointer', 
                    fontWeight: '600', 
                    fontSize: '0.84rem', 
                    boxShadow: '0 4px 12px rgba(196,109,130,0.28)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {photoMode === 'booth'
                    ? (boothPhotos.length >= MAX_BOOTH_SHOTS ? 'ดูภาพ 3×1 ✓' : `เสร็จ (${boothPhotos.length}/3)`)
                    : `เสร็จสิ้น (${photos.length})`}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 4: AUDIO TAPE & VIDEO GREETING */}
        {step === 'audio' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center' }}>
            {/* Mode Switcher: Audio Cassette vs Video Greeting */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
              padding: '4px',
              backgroundColor: '#fdf0f4',
              borderRadius: '14px',
              border: '1px solid #f0c4cf',
              marginBottom: '16px'
            }}>
              <button
                type="button"
                onClick={() => {
                  if (isRecordingVideo) stopVideoRecording();
                  setRecordMode('audio');
                }}
                style={{
                  padding: '9px 10px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: recordMode === 'audio' ? '#c46d82' : 'transparent',
                  color: recordMode === 'audio' ? '#fff' : '#88686e',
                  fontSize: '0.84rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
              >
                <Mic size={15} /> อัดเสียง (เทป)
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isRecording) stopRecording();
                  setRecordMode('video');
                }}
                style={{
                  padding: '9px 10px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: recordMode === 'video' ? '#c46d82' : 'transparent',
                  color: recordMode === 'video' ? '#fff' : '#88686e',
                  fontSize: '0.84rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
              >
                <Video size={15} /> ถ่ายวิดีโออวยพร
              </button>
            </div>

            {recordMode === 'audio' ? (
              <>
                <div style={{ marginBottom: '14px' }}>
                  <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', backgroundColor: '#fbf4e8', border: '1px solid #d8be98', color: '#7a5948', fontSize: '0.7rem', fontWeight: '700', letterSpacing: '1.5px' }}>
                    ANALOG VOICE GUESTBOOK
                  </span>
                </div>

            {/* Classic Vintage Cassette Shell */}
            <div style={{
              width: '100%',
              maxWidth: '332px',
              aspectRatio: '1.62 / 1',
              background: 'linear-gradient(155deg, #433630 0%, #2a211d 52%, #1d1714 100%)',
              borderRadius: '14px',
              position: 'relative',
              border: '2px solid #594941',
              margin: '0 auto 18px',
              padding: '14px 16px 34px',
              boxSizing: 'border-box',
              boxShadow: '0 14px 28px rgba(45, 31, 24, 0.28), inset 0 1px 1px rgba(255,255,255,0.16), inset 0 -3px 6px rgba(0,0,0,0.45)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}>
              {/* 4 Corner Metallic Screws */}
              {[
                { top: '7px', left: '7px' },
                { top: '7px', right: '7px' },
                { bottom: '7px', left: '7px' },
                { bottom: '7px', right: '7px' }
              ].map((pos, i) => (
                <div key={i} style={{
                  position: 'absolute',
                  ...pos,
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 35% 35%, #d6cbc2 0%, #7d7068 65%, #3a312c 100%)',
                  boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <div style={{ width: '5px', height: '1px', backgroundColor: 'rgba(30,22,18,0.65)', transform: i % 2 === 0 ? 'rotate(35deg)' : 'rotate(-25deg)' }} />
                </div>
              ))}

              {/* Vintage Cream Paper Label */}
              <div style={{
                width: '100%',
                flex: 1,
                background: 'linear-gradient(180deg, #fdf8ef 0%, #f7ebd8 100%)',
                borderRadius: '7px',
                border: '1px solid #d6bfa0',
                boxShadow: 'inset 0 0 0 2px rgba(197,165,122,0.22)',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '7px 11px 8px',
                boxSizing: 'border-box'
              }}>
                {/* Top Label Metadata Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(122,89,72,0.28)', paddingBottom: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{
                      backgroundColor: '#5c4334',
                      color: '#fbf4e8',
                      fontSize: '0.6rem',
                      fontWeight: '800',
                      padding: '1px 5px',
                      borderRadius: '3px',
                      letterSpacing: '0.8px',
                      fontFamily: 'Montserrat, sans-serif'
                    }}>
                      SIDE A
                    </span>
                    <span style={{ fontSize: '0.58rem', color: '#8e7054', fontWeight: '700', letterSpacing: '1px', fontFamily: 'Montserrat, sans-serif' }}>
                      TAII &amp; TOEY
                    </span>
                  </div>
                  <span style={{ fontSize: '0.56rem', color: '#8e7054', fontWeight: '600', letterSpacing: '0.8px', fontFamily: 'Montserrat, sans-serif' }}>
                    C-90 • 19.12.2026
                  </span>
                </div>

                {/* Handwritten Guest Name Line */}
                <div style={{
                  borderBottom: '1px dashed rgba(122,89,72,0.35)',
                  padding: '3px 2px 2px',
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'center',
                  gap: '6px'
                }}>
                  <span style={{ fontSize: '0.62rem', color: '#9c7d63', fontStyle: 'italic' }}>From:</span>
                  <span style={{
                    fontFamily: 'var(--font-cursive)',
                    fontSize: '1.08rem',
                    color: '#5c4334',
                    fontWeight: '600',
                    maxWidth: '190px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {name || 'Guest'}
                  </span>
                </div>

                {/* Retro Wedding Palette Stripes + Smoked Tape Window */}
                <div style={{ position: 'relative', marginTop: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {/* 3 Classic Wedding Color Stripes behind the window */}
                  <div style={{ position: 'absolute', left: '-12px', right: '-12px', top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <div style={{ height: '5px', backgroundColor: '#c46d82', opacity: 0.85 }} />
                    <div style={{ height: '5px', backgroundColor: '#c5a57a', opacity: 0.9 }} />
                    <div style={{ height: '5px', backgroundColor: '#7a5948', opacity: 0.85 }} />
                  </div>

                  {/* Smoked Glass Tape Window */}
                  <div style={{
                    position: 'relative',
                    zIndex: 2,
                    width: '78%',
                    height: '46px',
                    background: 'linear-gradient(180deg, #1b1614 0%, #2a221f 50%, #171210 100%)',
                    borderRadius: '23px',
                    border: '2px solid #4c3d36',
                    boxShadow: 'inset 0 3px 8px rgba(0,0,0,0.75), 0 1px 0 rgba(255,255,255,0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 10px',
                    boxSizing: 'border-box',
                    overflow: 'hidden'
                  }}>
                    {/* Left Reel (with dark magnetic tape ring) */}
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#36261f', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 4px rgba(58,38,30,0.85)' }}>
                      <motion.div
                        animate={{ rotate: isRecording ? -360 : 0 }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          backgroundColor: '#f5ede0',
                          border: '2px solid #b8a794',
                          position: 'relative',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {[0, 60, 120].map((deg) => (
                          <div key={deg} style={{ position: 'absolute', width: '100%', height: '2px', backgroundColor: '#7a5948', transform: `rotate(${deg}deg)` }} />
                        ))}
                        <div style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: '#251d1a', border: '1.5px solid #d6c5b3', position: 'relative', zIndex: 2 }} />
                      </motion.div>
                    </div>

                    {/* Center Tape Window Gauge */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', opacity: 0.72 }}>
                      <div style={{ display: 'flex', gap: '5px', alignItems: 'flex-end' }}>
                        {[4, 7, 10, 7, 4].map((h, idx) => (
                          <div key={idx} style={{ width: '1.5px', height: `${h}px`, backgroundColor: '#d8be98' }} />
                        ))}
                      </div>
                      <span style={{ fontSize: '0.46rem', color: '#d8be98', letterSpacing: '1.2px', fontFamily: 'Montserrat, sans-serif' }}>
                        STEREO
                      </span>
                    </div>

                    {/* Right Reel */}
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#36261f', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 2px rgba(58,38,30,0.7)' }}>
                      <motion.div
                        animate={{ rotate: isRecording ? -360 : 0 }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          backgroundColor: '#f5ede0',
                          border: '2px solid #b8a794',
                          position: 'relative',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {[0, 60, 120].map((deg) => (
                          <div key={deg} style={{ position: 'absolute', width: '100%', height: '2px', backgroundColor: '#7a5948', transform: `rotate(${deg}deg)` }} />
                        ))}
                        <div style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: '#251d1a', border: '1.5px solid #d6c5b3', position: 'relative', zIndex: 2 }} />
                      </motion.div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Authentic Trapezoidal Bottom Bridge (Capstan & Guide Holes) */}
              <div style={{
                position: 'absolute',
                bottom: '0',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '68%',
                height: '24px',
                background: 'linear-gradient(180deg, #352b26 0%, #241c19 100%)',
                borderTop: '1.5px solid #594941',
                borderLeft: '1.5px solid #4c3d36',
                borderRight: '1.5px solid #4c3d36',
                borderRadius: '8px 8px 0 0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-around',
                padding: '0 16px',
                boxSizing: 'border-box'
              }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#120d0b', border: '1px solid #4c3d36' }} />
                <div style={{ width: '6px', height: '6px', borderRadius: '2px', backgroundColor: '#120d0b', border: '1px solid #4c3d36' }} />
                <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #bcae9f 0%, #5e5148 100%)' }} />
                <div style={{ width: '6px', height: '6px', borderRadius: '2px', backgroundColor: '#120d0b', border: '1px solid #4c3d36' }} />
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#120d0b', border: '1px solid #4c3d36' }} />
              </div>
            </div>

            {/* Classic Analog Deck Status / Timer Bar */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 14px',
              borderRadius: '20px',
              backgroundColor: isRecording ? '#fff1f2' : '#fbf4e8',
              border: isRecording ? '1px solid #fda4af' : '1px solid #e5d2b5',
              marginBottom: '18px',
              fontFamily: 'Montserrat, monospace',
              fontSize: '0.76rem',
              fontWeight: '700',
              color: isRecording ? '#be123c' : '#7a5948',
              letterSpacing: '0.8px'
            }}>
              <motion.span
                animate={isRecording ? { opacity: [1, 0.2, 1] } : { opacity: 1 }}
                transition={isRecording ? { repeat: Infinity, duration: 0.9 } : {}}
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: isRecording ? '#e11d48' : (audioPreviewUrl ? '#16a34a' : '#c5a57a'),
                  display: 'inline-block'
                }}
              />
              <span>
                {isRecording
                  ? `REC  ${formatRecTime(recordingSeconds)}`
                  : audioPreviewUrl
                    ? `RECORDED  ${formatRecTime(recordingSeconds)}`
                    : 'READY TO RECORD'}
              </span>
            </div>

            {/* Audio Controls */}
            {!audioPreviewUrl && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
                {!isRecording ? (
                  <button onClick={startRecording} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 28px', background: 'linear-gradient(135deg, #c46d82 0%, #9e4b60 100%)', color: '#fff', border: 'none', borderRadius: '30px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer', boxShadow: '0 6px 16px rgba(196,109,130,0.32)' }}>
                    <div style={{ width: '11px', height: '11px', backgroundColor: '#fff', borderRadius: '50%' }}></div> กดเพื่อบันทึกเสียง
                  </button>
                ) : (
                  <motion.button animate={{ scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 1 }} onClick={stopRecording} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 28px', backgroundColor: '#2a211d', color: '#fbf4e8', border: '1.5px solid #c5a57a', borderRadius: '30px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer', boxShadow: '0 6px 16px rgba(42,33,29,0.28)' }}>
                    <Square size={15} fill="#e11d48" color="#e11d48" /> หยุดบันทึก
                  </motion.button>
                )}
              </div>
            )}

            {audioPreviewUrl && (
              <div style={{ marginTop: '8px', padding: '12px', borderRadius: '14px', backgroundColor: '#fbf4e8', border: '1px solid #e5d2b5' }}>
                <audio src={audioPreviewUrl} controls style={{ width: '100%', marginBottom: '10px', height: '36px' }}></audio>
                <button onClick={resetAudio} style={{ padding: '8px 18px', backgroundColor: '#fff', color: '#7a5948', border: '1px solid #d8be98', borderRadius: '20px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: '600' }}>
                  <RefreshCw size={14} /> อัดเสียงใหม่
                </button>
              </div>
            )}
              </>
            ) : (
              /* VIDEO GREETING RECORDER */
              <div>
                <div style={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: '300px',
                  aspectRatio: '3 / 4',
                  margin: '0 auto 14px',
                  borderRadius: '18px',
                  overflow: 'hidden',
                  backgroundColor: '#1a1412',
                  border: '2px solid #f0c4cf',
                  boxShadow: '0 10px 26px rgba(196,109,130,0.18)'
                }}>
                  {!videoPreviewUrl ? (
                    <>
                      <video
                        ref={videoBoothRef}
                        autoPlay
                        playsInline
                        muted
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          transform: videoFacingMode === 'user' ? 'scaleX(-1)' : 'none',
                          display: 'block'
                        }}
                      />

                      {/* Flip Camera Button (when not recording) */}
                      {!isRecordingVideo && (
                        <button
                          type="button"
                          onClick={() => startVideoPreview(videoFacingMode === 'user' ? 'environment' : 'user')}
                          style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(255,255,255,0.88)',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                          }}
                          title="สลับกล้องหน้า-หลัง"
                        >
                          <RefreshCw size={17} color="#4a3038" />
                        </button>
                      )}

                      {/* Live REC Badge */}
                      <div style={{
                        position: 'absolute',
                        top: '10px',
                        left: '10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '16px',
                        backgroundColor: isRecordingVideo ? 'rgba(225, 29, 72, 0.9)' : 'rgba(26, 20, 18, 0.65)',
                        color: '#fff',
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        fontFamily: 'Montserrat, monospace',
                        letterSpacing: '0.5px'
                      }}>
                        <span style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: isRecordingVideo ? '#fff' : '#f0a8b8'
                        }} />
                        {isRecordingVideo
                          ? `REC ${formatRecTime(videoSeconds)} / 00:${MAX_VIDEO_SECONDS}`
                          : `สูงสุด ${MAX_VIDEO_SECONDS} วิ`}
                      </div>
                    </>
                  ) : (
                    <video
                      src={videoPreviewUrl}
                      controls
                      playsInline
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', backgroundColor: '#000' }}
                    />
                  )}
                </div>

                {/* Video Controls */}
                {!videoPreviewUrl ? (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '14px' }}>
                    {!isRecordingVideo ? (
                      <button
                        type="button"
                        onClick={startVideoRecording}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '13px 26px', background: 'linear-gradient(135deg, #c46d82 0%, #9e4b60 100%)', color: '#fff', border: 'none', borderRadius: '30px', fontSize: '0.98rem', fontWeight: '600', cursor: 'pointer', boxShadow: '0 6px 16px rgba(196,109,130,0.32)' }}
                      >
                        <div style={{ width: '11px', height: '11px', backgroundColor: '#fff', borderRadius: '50%' }}></div> กดเพื่อเริ่มถ่ายวิดีโอ
                      </button>
                    ) : (
                      <motion.button
                        type="button"
                        animate={{ scale: [1, 1.04, 1] }}
                        transition={{ repeat: Infinity, duration: 1 }}
                        onClick={stopVideoRecording}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '13px 26px', backgroundColor: '#2a211d', color: '#fbf4e8', border: '1.5px solid #c5a57a', borderRadius: '30px', fontSize: '0.98rem', fontWeight: '600', cursor: 'pointer', boxShadow: '0 6px 16px rgba(42,33,29,0.28)' }}
                      >
                        <Square size={15} fill="#e11d48" color="#e11d48" /> หยุดถ่ายวิดีโอ
                      </motion.button>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={resetVideo}
                      style={{ padding: '9px 16px', backgroundColor: '#fff', color: '#7a5948', border: '1.5px solid #d8be98', borderRadius: '20px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: '600' }}
                    >
                      <RefreshCw size={14} /> ถ่ายวิดีโอใหม่
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadVideo}
                      style={{ padding: '9px 16px', backgroundColor: '#fff5f7', color: '#c46d82', border: '1.5px solid #e8a8b8', borderRadius: '20px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: '600' }}
                    >
                      <Download size={14} /> บันทึกวิดีโอ
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => {
                if (isRecording) stopRecording();
                if (isRecordingVideo) stopVideoRecording();
                setStep('select');
              }}
              style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', color: '#fff', border: 'none', borderRadius: '12px', marginTop: '18px', cursor: 'pointer', fontWeight: '600', fontSize: '0.98rem', boxShadow: '0 4px 14px rgba(196,109,130,0.25)' }}
            >
              {recordMode === 'video' ? 'เสร็จสิ้นการถ่ายวิดีโอ' : 'เสร็จสิ้นการอัดเสียง'}
            </button>
          </motion.div>
        )}

        {/* STEP 5: UPLOADING */}
        {step === 'uploading' && (
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} style={{ margin: '0 auto 20px', width: '50px', height: '50px', border: '5px solid #fce8ed', borderTop: '5px solid #c46d82', borderRadius: '50%' }}></motion.div>
            <h3 style={{ color: '#c46d82' }}>กำลังส่งข้อมูลแห่งความทรงจำ...</h3>
            <p style={{ color: '#88686e' }}>กรุณารอสักครู่นะครับ</p>
          </div>
        )}

        {/* STEP 6: SUCCESS & SOCIAL SHARE */}
        {step === 'success' && (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ textAlign: 'center', padding: '6px 0', boxSizing: 'border-box' }}>
            <div style={{
              width: '68px',
              height: '68px',
              margin: '0 auto 14px',
              borderRadius: '50%',
              backgroundColor: '#fdf0f4',
              border: '2px solid #f0c4cf',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(196,109,130,0.18)'
            }}>
              <CheckCircle size={38} color="#c46d82" />
            </div>
            <h2 style={{ color: '#c46d82', margin: '0 0 6px 0', fontSize: '1.45rem', fontWeight: '700' }}>
              ส่งความทรงจำเรียบร้อยแล้ว!
            </h2>
            <p style={{ color: '#88686e', margin: '0 0 18px 0', fontSize: '0.92rem' }}>
              ขอบคุณ <strong style={{ color: '#c46d82' }}>{name}</strong> ที่มาร่วมแชร์โมเมนต์พิเศษกับเราครับ 💖
            </p>
            
            {/* 3x1 PINK PHOTO STRIP EXPORT SECTION ON SUCCESS */}
            {stripResult?.previewUrl && (
              <div style={{ backgroundColor: '#fff8fa', border: '1.5px solid #f0c4cf', padding: '16px 12px', borderRadius: '18px', marginBottom: '16px', textAlign: 'center', boxSizing: 'border-box' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#fce8ed', color: '#c46d82', padding: '5px 14px', borderRadius: '20px', fontSize: '0.84rem', fontWeight: '700', marginBottom: '10px' }}>
                  🎀 ภาพ Photo Strip 3×1 ของคุณพร้อมแล้ว!
                </div>

                {/* Wedding Theme Color Switcher */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
                  {STRIP_THEMES.map((t) => {
                    const active = stripThemeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setStripThemeId(t.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: active ? '700' : '500',
                          border: active ? '1.5px solid #c46d82' : '1px solid #f0c4cf',
                          backgroundColor: active ? '#c46d82' : '#ffffff',
                          color: active ? '#fff' : '#5c4334',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <span
                          style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: t.swatch,
                            border: active ? '1.5px solid rgba(255,255,255,0.9)' : '1.5px solid rgba(122,89,72,0.28)',
                            flexShrink: 0,
                            display: 'inline-block'
                          }}
                        />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <img
                  src={stripResult.previewUrl}
                  alt="Taii & Toey 3x1 Photo Strip"
                  style={{ width: '100%', maxWidth: '240px', borderRadius: '14px', boxShadow: '0 10px 28px rgba(196,109,130,0.22)', display: 'block', margin: '0 auto 14px' }}
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={handleDownloadStrip}
                    style={{ padding: '11px 12px', borderRadius: '12px', background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', color: '#fff', border: 'none', fontSize: '0.86rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', boxShadow: '0 4px 12px rgba(196,109,130,0.28)' }}
                  >
                    <Download size={15} /> บันทึกภาพ 3×1
                  </button>
                  <button
                    type="button"
                    onClick={handleShareStrip}
                    style={{ padding: '11px 12px', borderRadius: '12px', backgroundColor: '#ffffff', color: '#c46d82', border: '1.5px solid #c46d82', fontSize: '0.86rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <Share2 size={15} /> แชร์ภาพ 3×1
                  </button>
                </div>
              </div>
            )}

            {/* DOWNLOAD & SHARE CARDS */}
            {photos.length > 0 && (
              <div style={{ backgroundColor: '#fff8fa', border: '1.5px solid #f0c4cf', padding: '14px 10px', borderRadius: '18px', marginBottom: '18px', textAlign: 'center', boxSizing: 'border-box' }}>
                <div style={{ marginBottom: '12px' }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: 'rgba(232,168,184,0.25)',
                    color: '#c46d82',
                    padding: '4px 14px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: '700',
                    marginBottom: '6px'
                  }}>
                    <span>📸</span> รูปถ่ายพร้อมกรอบ ({photos.length} รูป)
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#88686e', letterSpacing: '0.3px' }}>
                    แชร์โมเมนต์พิเศษพร้อมติดแท็ก <strong style={{ color: '#c46d82' }}>#TAIITOEYWEDDING</strong> ✨
                  </div>
                </div>

                {/* Batch Download Button if multiple photos */}
                {photos.length > 1 && (
                  <button
                    onClick={handleDownloadAll}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: '#ffffff',
                      color: '#c46d82',
                      border: '1.5px solid #c46d82',
                      borderRadius: '12px',
                      fontSize: '0.85rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      marginBottom: '12px',
                      boxShadow: '0 2px 6px rgba(196,109,130,0.15)',
                      boxSizing: 'border-box'
                    }}
                  >
                    <Download size={15} /> บันทึกรูปทั้งหมด ({photos.length} รูป)
                  </button>
                )}

                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: photos.length === 1 ? '1fr' : 'repeat(2, 1fr)', 
                  gap: '10px',
                  maxWidth: photos.length === 1 ? '260px' : '100%',
                  margin: '0 auto',
                  boxSizing: 'border-box'
                }}>
                  {photos.map((p, idx) => (
                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '7px', minWidth: 0, boxSizing: 'border-box' }}>
                      <div style={{ position: 'relative', width: '100%', aspectRatio: p.frameName === 'ซุ้มโค้ง' || p.frameName === 'โมเดิร์นสตูดิโอ' ? '9/16' : '4/3', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(196,109,130,0.12)', border: '2px solid #fff' }}>
                        <img 
                          src={p.preview} 
                          alt={`dl-${idx}`} 
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} 
                        />
                        <div style={{ position: 'absolute', top: '6px', left: '6px', backgroundColor: 'rgba(74,48,56,0.65)', backdropFilter: 'blur(4px)', color: '#fff', fontSize: '0.68rem', fontWeight: '600', padding: '2px 7px', borderRadius: '8px' }}>
                          #{idx + 1}
                        </div>
                      </div>

                      {/* Primary Button: บันทึกรูป */}
                      <button
                        type="button"
                        onClick={() => handleDownloadSinglePhoto(p, idx)}
                        style={{ 
                          width: '100%', 
                          boxSizing: 'border-box',
                          padding: '9px 0', 
                          background: 'linear-gradient(135deg, #e8a8b8 0%, #c46d82 100%)', 
                          color: '#fff', 
                          border: 'none',
                          borderRadius: '10px', 
                          fontSize: '0.8rem', 
                          fontWeight: '600', 
                          cursor: 'pointer',
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          gap: '6px',
                          boxShadow: '0 2px 6px rgba(196,109,130,0.28)'
                        }}
                        title="บันทึกรูปภาพนี้"
                      >
                        <Download size={14} />
                        <span>บันทึกรูป</span>
                      </button>

                      {/* Social Share Icons Row (IG / LINE / FB) */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px', width: '100%', boxSizing: 'border-box' }}>
                        {/* Instagram Story / Web Share */}
                        <button 
                          onClick={() => handleSharePhoto(p, idx)}
                          style={{ 
                            height: '34px', 
                            padding: 0, 
                            background: 'linear-gradient(45deg, #f09433 0%, #dc2743 50%, #bc1888 100%)', 
                            color: '#fff', 
                            border: 'none', 
                            borderRadius: '8px', 
                            cursor: 'pointer', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            boxShadow: '0 2px 5px rgba(220,39,67,0.2)'
                          }}
                          title="แชร์ลง Instagram Story / โซเชียล"
                        >
                          <Share2 size={15} />
                        </button>

                        {/* LINE */}
                        <button 
                          onClick={handleLineShare}
                          style={{ 
                            height: '34px', 
                            padding: 0, 
                            backgroundColor: '#06c755', 
                            color: '#fff', 
                            border: 'none', 
                            borderRadius: '8px', 
                            cursor: 'pointer', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            boxShadow: '0 2px 5px rgba(6,199,85,0.2)'
                          }}
                          title="ส่งต่อทาง LINE"
                        >
                          <MessageCircle size={15} />
                        </button>

                        {/* Facebook */}
                        <button 
                          onClick={handleFacebookShare}
                          style={{ 
                            height: '34px', 
                            padding: 0, 
                            backgroundColor: '#1877f2', 
                            color: '#fff', 
                            border: 'none', 
                            borderRadius: '8px', 
                            cursor: 'pointer', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            boxShadow: '0 2px 5px rgba(24,119,242,0.2)'
                          }}
                          title="แชร์ลง Facebook"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button 
              onClick={() => { 
                setName(''); 
                setPhotos([]); 
                setBoothPhotos([]);
                setStripResult(null);
                setAudioBlob(null); 
                setAudioPreviewUrl(null); 
                setInsertedRecord(null);
                setStep('name'); 
              }}
              style={{ 
                width: '100%', 
                padding: '14px', 
                backgroundColor: '#ffffff', 
                color: '#c46d82', 
                border: '1.5px solid #f0c4cf', 
                borderRadius: '14px', 
                fontSize: '0.95rem', 
                cursor: 'pointer', 
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(196,109,130,0.06)',
                boxSizing: 'border-box'
              }}
            >
              <span>📸</span> ถ่ายรูปใหม่อีกครั้ง
            </button>
          </motion.div>
        )}

      </div>
    </div>
  );
};

export default PhotoBooth;
