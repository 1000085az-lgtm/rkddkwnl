import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, X, Check, AlertCircle } from 'lucide-react';

interface CameraCaptureModalProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onCaptureFile: (file: File) => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  title = '직접 촬영하기',
  subtitle = '카메라로 선명하게 촬영한 뒤 확인을 눌러주세요.',
  onClose,
  onCaptureFile,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isLoadingStream, setIsLoadingStream] = useState(false);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startStream = useCallback(
    async (preferredMode: 'environment' | 'user') => {
      stopStream();
      setCameraError(null);
      setIsLoadingStream(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsLoadingStream(false);
        setCameraError(
          '현재 브라우저 환경에서 웹캠 API(getUserMedia)를 지원하지 않습니다. 아래 모바일 카메라 또는 파일 선택 버튼을 이용해주세요.'
        );
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: preferredMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '알 수 없는 오류';
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('notallowed')) {
          setCameraError('카메라 접근 권한이 거부되었습니다. 브라우저 권한을 허용하거나 파일 선택을 이용해주세요.');
        } else if (msg.toLowerCase().includes('notfound') || msg.toLowerCase().includes('device')) {
          setCameraError('연결된 카메라 장치를 찾을 수 없습니다. 아래 사진 파일 선택을 이용해주세요.');
        } else {
          setCameraError(`카메라를 시작할 수 없습니다 (${msg}). 아래 사진 선택 버튼을 이용해주세요.`);
        }
      } finally {
        setIsLoadingStream(false);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setCapturedPreviewUrl(null);
      setCapturedBlob(null);
      setCameraError(null);
      return;
    }
    if (!capturedPreviewUrl) {
      void startStream(facingMode);
    }
    return () => {
      stopStream();
    };
  }, [isOpen, facingMode, capturedPreviewUrl, startStream, stopStream]);

  if (!isOpen) return null;

  const handleTakePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = video.videoWidth || 960;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const preview = URL.createObjectURL(blob);
        setCapturedBlob(blob);
        setCapturedPreviewUrl(preview);
        stopStream();
      },
      'image/jpeg',
      0.88
    );
  };

  const handleRetake = () => {
    if (capturedPreviewUrl) {
      URL.revokeObjectURL(capturedPreviewUrl);
    }
    setCapturedPreviewUrl(null);
    setCapturedBlob(null);
  };

  const handleConfirmCapture = () => {
    if (!capturedBlob) return;
    const file = new File([capturedBlob], `camera_capture_${Date.now()}.jpg`, {
      type: 'image/jpeg',
    });
    onCaptureFile(file);
    handleRetake();
    onClose();
  };

  const handleNativeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onCaptureFile(file);
      onClose();
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="카메라 닫기"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full bg-slate-950">
          {capturedPreviewUrl ? (
            <img
              src={capturedPreviewUrl}
              alt="촬영된 사진 미리보기"
              className="h-full w-full object-contain"
            />
          ) : cameraError ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
              <AlertCircle className="mb-3 h-10 w-10 text-amber-400" />
              <p className="text-sm font-medium leading-relaxed text-slate-200">{cameraError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="h-full w-full object-cover"
              />
              {isLoadingStream && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-xs font-medium text-white">
                  카메라 연결 중...
                </div>
              )}
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        <div className="space-y-3 p-4">
          {capturedPreviewUrl ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" />
                다시 찍기
              </button>
              <button
                type="button"
                onClick={handleConfirmCapture}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] text-sm font-semibold text-white transition-colors hover:bg-[#4338CA]"
              >
                <Check className="h-4 w-4" />
                이 사진 사용하기
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              {!cameraError && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50"
                    title="카메라 전환"
                  >
                    <RefreshCw className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleTakePhoto}
                    disabled={isLoadingStream}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#C83716] text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-50"
                  >
                    <Camera className="h-5 w-5" />
                    촬영하기
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 ${
                  cameraError ? 'w-full' : 'shrink-0'
                }`}
              >
                <Upload className="h-4 w-4" />
                {cameraError ? '기기 카메라 / 사진 선택' : '파일'}
              </button>
            </div>
          )}

          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleNativeFileChange}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
};
