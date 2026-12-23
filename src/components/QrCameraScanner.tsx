import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface QrCameraScannerProps {
  active: boolean;
  busy?: boolean;
  onScan: (payload: string) => void;
  onToggleCamera: (next: boolean) => void;
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

export const QrCameraScanner: React.FC<QrCameraScannerProps> = ({
  active,
  busy = false,
  onScan,
  onToggleCamera,
}) => {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedRef = useRef<{ value: string; at: number }>({ value: '', at: 0 });
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!active) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastTick = 0;

    const startCamera = async () => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t('volunteer.cameraUnavailable'));
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;
        const detector = BarcodeDetectorCtor
          ? new BarcodeDetectorCtor({ formats: ['qr_code'] })
          : null;

        const scanLoop = async (timestamp: number) => {
          if (cancelled) return;
          if (!busy && timestamp - lastTick >= 160 && video && video.readyState >= 2) {
            lastTick = timestamp;
            try {
              let detectedValue = '';

              if (detector) {
                const barcodes = await detector.detect(video);
                if (barcodes[0]?.rawValue) {
                  detectedValue = barcodes[0].rawValue;
                }
              }

              if (!detectedValue && canvasRef.current) {
                const canvas = canvasRef.current;
                const vw = video.videoWidth || 640;
                const vh = video.videoHeight || 480;
                if (canvas.width !== vw) canvas.width = vw;
                if (canvas.height !== vh) canvas.height = vh;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(video, 0, 0, vw, vh);
                  const imgData = ctx.getImageData(0, 0, vw, vh);
                  const code = jsQR(imgData.data, vw, vh, { inversionAttempts: 'dontInvert' });
                  if (code?.data) {
                    detectedValue = code.data;
                  }
                }
              }

              if (detectedValue) {
                const now = Date.now();
                if (
                  detectedValue !== lastScannedRef.current.value ||
                  now - lastScannedRef.current.at > 2500
                ) {
                  lastScannedRef.current = { value: detectedValue, at: now };
                  onScan(detectedValue);
                }
              }
            } catch {
              // Ignore transient frame decode errors
            }
          }
          rafId = window.requestAnimationFrame((ts) => {
            void scanLoop(ts);
          });
        };

        rafId = window.requestAnimationFrame((ts) => {
          void scanLoop(ts);
        });
      } catch (err) {
        if (
          err instanceof DOMException &&
          (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
        ) {
          setCameraError(t('volunteer.cameraPermissionDenied'));
        } else {
          setCameraError(t('volunteer.cameraUnavailable'));
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [active, busy, onScan, t]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, canvas.width, canvas.height);
        if (decoded?.data) {
          onScan(decoded.data);
        } else {
          setCameraError(t('volunteer.errors.INVALID_QR_FORMAT'));
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.src = objectUrl;
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto w-full max-w-md aspect-square overflow-hidden border-2 border-[#C9A24D] bg-[#1F0B0E] flex items-center justify-center">
        {active && !cameraError ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            {/* Aiming Reticle Overlay */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-8">
              <div className="h-56 w-56 sm:h-64 sm:w-64 border-2 border-[#E87524] shadow-[0_0_0_9999px_rgba(31,11,14,0.45)] relative">
                <span className="absolute -top-1 -left-1 h-6 w-6 border-t-4 border-l-4 border-[#FFF8ED]" />
                <span className="absolute -top-1 -right-1 h-6 w-6 border-t-4 border-r-4 border-[#FFF8ED]" />
                <span className="absolute -bottom-1 -left-1 h-6 w-6 border-b-4 border-l-4 border-[#FFF8ED]" />
                <span className="absolute -bottom-1 -right-1 h-6 w-6 border-b-4 border-r-4 border-[#FFF8ED]" />
              </div>
              <p className="mt-4 bg-[#1F0B0E]/85 px-3 py-1 text-xs font-medium text-[#FFF8ED]">
                {t('volunteer.scanHint')}
              </p>
            </div>
          </>
        ) : (
          <div className="p-6 text-center text-[#FFF8ED] space-y-3">
            <CameraOff className="mx-auto h-10 w-10 text-[#C9A24D]" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-[#FFF8ED]/85 leading-relaxed">
              {cameraError || t('volunteer.scanHint')}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onToggleCamera(!active)}
          className="inline-flex min-h-[46px] items-center gap-2 bg-[#650E1B] px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] border border-[#C9A24D]/70 hover:bg-[#440710] cursor-pointer"
        >
          {active ? (
            <>
              <CameraOff className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
              <span>{t('volunteer.stopCamera')}</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
              <span>{t('volunteer.startCamera')}</span>
            </>
          )}
        </button>

        <label className="inline-flex min-h-[46px] items-center gap-2 border border-[#C9A24D] bg-[#FFF8ED] px-4 py-2.5 text-sm font-medium text-[#650E1B] hover:bg-[#F6EBDA] cursor-pointer">
          <Upload className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('volunteer.uploadPrompt')}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
};
