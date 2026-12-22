import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
} from 'react';
import {
  Check,
  Download,
  ImagePlus,
  LayoutTemplate,
  MessageCircle,
  Palette,
  RotateCcw,
  Trash2,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Section } from '@/src/components/layout';
import { Button, Card, Heading } from '@/src/components/ui';
import { BRAND_LOGO_URL } from '@/src/config/site';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  cardColorSwatches,
  cardFontOptions,
  cardTemplates,
  defaultCardState,
} from '@/src/data/cardTemplates';
import {
  canvasToPngFile,
  downloadCanvasAsPng,
  getPhotoFrameRect,
  renderBirthdayCard,
} from '@/src/lib/cardRenderer';
import { cn } from '@/src/lib/cn';
import { launchConfettiFromElement } from '@/src/lib/confetti';
import { buildWhatsAppShareUrl } from '@/src/lib/share';
import { playCardSaved } from '@/src/lib/sound';
import type {
  CardCropShape,
  CardCustomizationState,
  CardFontId,
} from '@/src/types';

type EditorTab = 'template' | 'photo' | 'text' | 'style';

const editorTabs: Array<{ id: EditorTab; label: string; icon: typeof LayoutTemplate }> = [
  { id: 'template', label: 'Template', icon: LayoutTemplate },
  { id: 'photo', label: 'Photo', icon: ImagePlus },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'style', label: 'Style', icon: Palette },
];

const cropShapes: Array<{ id: CardCropShape; label: string }> = [
  { id: 'arch', label: 'Arch' },
  { id: 'circle', label: 'Circle' },
  { id: 'rounded', label: 'Rounded' },
];

function slugifyFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned ? `wishbloom-card-${cleaned}.png` : 'wishbloom-birthday-card.png';
}

function isPointInsidePhotoFrame(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number
): boolean {
  const bounds = canvas.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) return false;
  const cx = ((clientX - bounds.left) / bounds.width) * CARD_WIDTH;
  const cy = ((clientY - bounds.top) / bounds.height) * CARD_HEIGHT;
  const frame = getPhotoFrameRect();
  return (
    cx >= frame.x &&
    cx <= frame.x + frame.width &&
    cy >= frame.y &&
    cy <= frame.y + frame.height
  );
}

/**
 * Interactive WishBloom Studio — Birthday Wishes Card Maker.
 * Supports gallery photo upload, drag/zoom/crop editing, 5 ready-made templates,
 * font & color customization, real-time WYSIWYG canvas preview, PNG export, and WhatsApp sharing.
 */
export function StudioPreviewSection() {
  const [card, setCard] = useState<CardCustomizationState>(defaultCardState);
  const [activeTab, setActiveTab] = useState<EditorTab>('template');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoImage, setPhotoImage] = useState<HTMLImageElement | null>(null);
  const [emblemImage, setEmblemImage] = useState<HTMLImageElement | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [downloadedOnce, setDownloadedOnce] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const panStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
    maxPanX: number;
    maxPanY: number;
  } | null>(null);

  const activeTemplate = useMemo(
    () => cardTemplates.find((t) => t.id === card.templateId) ?? cardTemplates[0],
    [card.templateId]
  );

  // Preload WishBloom circular emblem for untainted canvas drawing
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setEmblemImage(img);
    img.onerror = () => setEmblemImage(null);
    img.src = BRAND_LOGO_URL;
  }, []);

  // Re-render card once custom Google Fonts finish loading
  useEffect(() => {
    let active = true;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (active) setFontsLoadedTick((t) => t + 1);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  // Re-render card whenever any font is requested (ensures Script/Playfair draw cleanly)
  useEffect(() => {
    let active = true;
    const selectedFont = cardFontOptions.find((f) => f.id === card.fontId);
    if (selectedFont && document.fonts?.load) {
      document.fonts
        .load(`${selectedFont.headingWeight} 48px ${selectedFont.cssFamily}`)
        .then(() => {
          if (active) setFontsLoadedTick((t) => t + 1);
        })
        .catch(() => {
          // Graceful fallback to system fonts if offline
        });
    }
    return () => {
      active = false;
    };
  }, [card.fontId]);

  // Auto-clear transient status notice
  useEffect(() => {
    if (!actionMessage) return;
    const timer = window.setTimeout(() => setActionMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [actionMessage]);

  // Keep canvas synchronized with live state
  useEffect(() => {
    if (!canvasRef.current) return;
    renderBirthdayCard(canvasRef.current, card, photoImage, emblemImage);
  }, [card, photoImage, emblemImage, fontsLoadedTick]);

  const loadSelectedFile = (file: File) => {
    setPhotoError(null);
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setPhotoError('Image must be smaller than 15 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) {
        setPhotoError('Could not read the selected image.');
        return;
      }
      const img = new Image();
      img.onload = () => {
        setPhotoUrl(result);
        setPhotoImage(img);
        setCard((prev) => ({
          ...prev,
          photoTransform: { zoom: 1.05, offsetX: 0, offsetY: 0 },
        }));
        setActionMessage('Photo added! Drag directly on the card to adjust position.');
      };
      img.onerror = () => {
        setPhotoError('This image format could not be loaded. Try another photo.');
      };
      img.src = result;
    };
    reader.onerror = () => {
      setPhotoError('Could not open the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      loadSelectedFile(file);
    }
    event.target.value = '';
  };

  const handleDropFile = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      loadSelectedFile(file);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoUrl(null);
    setPhotoImage(null);
    setPhotoError(null);
    setCard((prev) => ({
      ...prev,
      photoTransform: { zoom: 1, offsetX: 0, offsetY: 0 },
    }));
  };

  const handleSelectTemplate = (templateId: string) => {
    const nextTemplate = cardTemplates.find((t) => t.id === templateId);
    if (!nextTemplate) return;
    setCard((prev) => ({
      ...prev,
      templateId,
      textColor: nextTemplate.defaultTextColor,
    }));
  };

  const handleZoomChange = (nextZoom: number) => {
    const clamped = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    setCard((prev) => ({
      ...prev,
      photoTransform: {
        ...prev.photoTransform,
        zoom: clamped,
      },
    }));
  };

  const handleResetPhotoPosition = () => {
    setCard((prev) => ({
      ...prev,
      photoTransform: { zoom: 1, offsetX: 0, offsetY: 0 },
    }));
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!isPointInsidePhotoFrame(canvas, event.clientX, event.clientY)) return;

    // Clicking empty photo frame opens gallery picker smoothly
    if (!photoImage) {
      fileInputRef.current?.click();
      return;
    }

    const frame = getPhotoFrameRect();
    const imgAspect = photoImage.naturalWidth / photoImage.naturalHeight;
    let baseW = frame.width;
    let baseH = frame.height;
    if (imgAspect > 1) {
      baseW = frame.height * imgAspect;
    } else {
      baseH = frame.width / imgAspect;
    }

    const scaledW = baseW * card.photoTransform.zoom;
    const scaledH = baseH * card.photoTransform.zoom;
    const maxPanX = Math.max(0, (scaledW - frame.width) / 2);
    const maxPanY = Math.max(0, (scaledH - frame.height) / 2);

    if (maxPanX < 2 && maxPanY < 2) {
      setActionMessage('Zoom in slightly to drag and reposition your photo.');
      return;
    }

    canvas.setPointerCapture(event.pointerId);
    setIsPanning(true);
    panStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffsetX: card.photoTransform.offsetX,
      startOffsetY: card.photoTransform.offsetY,
      maxPanX,
      maxPanY,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const pan = panStateRef.current;
    const canvas = canvasRef.current;
    if (!pan || !canvas || pan.pointerId !== event.pointerId) return;

    const bounds = canvas.getBoundingClientRect();
    if (bounds.width === 0) return;
    const pxToCard = CARD_WIDTH / bounds.width;
    const dxCard = (event.clientX - pan.startX) * pxToCard;
    const dyCard = (event.clientY - pan.startY) * pxToCard;

    const nextOffsetX =
      pan.maxPanX > 0
        ? Math.min(1, Math.max(-1, pan.startOffsetX + dxCard / pan.maxPanX))
        : 0;
    const nextOffsetY =
      pan.maxPanY > 0
        ? Math.min(1, Math.max(-1, pan.startOffsetY + dyCard / pan.maxPanY))
        : 0;

    setCard((prev) => ({
      ...prev,
      photoTransform: {
        ...prev.photoTransform,
        offsetX: nextOffsetX,
        offsetY: nextOffsetY,
      },
    }));
  };

  const handlePointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    const pan = panStateRef.current;
    if (pan && pan.pointerId === event.pointerId) {
      canvasRef.current?.releasePointerCapture(event.pointerId);
      panStateRef.current = null;
      setIsPanning(false);
    }
  };

  const shareText = useMemo(() => {
    const recipient = card.name.trim();
    const header = recipient
      ? `${card.greeting.trim() || 'Happy Birthday'}, ${recipient}!`
      : card.greeting.trim() || 'Happy Birthday!';
    const sig = card.signature.trim() ? `\n${card.signature.trim()}` : '';
    return `${header}\n\n${card.message.trim()}${sig}\n\nCreated with WishBloom Studio`;
  }, [card.greeting, card.name, card.message, card.signature]);

  const handleDownload = (buttonEl: HTMLElement | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderBirthdayCard(canvas, card, photoImage, emblemImage);
    const filename = slugifyFilename(card.name);
    downloadCanvasAsPng(canvas, filename);
    setDownloadedOnce(true);
    setActionMessage(`Card downloaded as ${filename}`);
    playCardSaved();
    launchConfettiFromElement(buttonEl, 'gold-rose', 54, true);
  };

  const handleShareWhatsApp = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderBirthdayCard(canvas, card, photoImage, emblemImage);
    const filename = slugifyFilename(card.name);

    // Prefer native image file share sheet on supported mobile browsers
    const pngFile = await canvasToPngFile(canvas, filename);
    if (
      pngFile &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [pngFile] })
    ) {
      try {
        await navigator.share({
          title: `${card.greeting} — WishBloom`,
          text: shareText,
          files: [pngFile],
        });
        setActionMessage('Shared successfully!');
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    // Fallback: download PNG so the user can attach it cleanly in WhatsApp
    downloadCanvasAsPng(canvas, filename);
    setDownloadedOnce(true);
    setActionMessage(
      'PNG saved! Now tap "Open WhatsApp" below and attach the downloaded image.'
    );
  };

  const canDragPhoto = Boolean(photoImage);

  return (
    <Section
      id="studio"
      tone="cream"
      className="pt-8 pb-14 sm:pt-11 sm:pb-20 lg:pt-14 lg:pb-20"
    >
      <div className="mb-8 sm:mb-10 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <Heading
          as="h1"
          eyebrow="WishBloom Studio · A little place where every birthday becomes special."
          title="Create a Birthday Card in Seconds"
          description="Choose a template, upload a photo from your gallery, drag and zoom to crop it perfectly, customize the name and message, then download PNG or share on WhatsApp."
          className="max-w-3xl"
        />
        <p className="font-sans text-xs text-ink-muted shrink-0">
          Private in-browser editor · No upload to any server
        </p>
      </div>

      {/* Hidden shared gallery file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Controls Panel */}
        <Card tone="default" className="lg:col-span-6 p-5 sm:p-7 flex flex-col gap-6">
          {/* 4-Step Interactive Editor Tabs */}
          <div
            role="tablist"
            aria-label="Birthday card customization steps"
            className="grid grid-cols-4 gap-1 rounded-[var(--radius-md)] border border-line bg-cream p-1"
          >
            {editorTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex min-h-11 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 font-sans text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors duration-150',
                    isActive
                      ? 'bg-ink text-cream'
                      : 'text-ink-muted hover:text-ink hover:bg-soft-pink/60'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panel: Template */}
          {activeTab === 'template' && (
            <div className="wb-reveal flex flex-col gap-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Choose a Card Template
                </h3>
                <span className="font-sans text-xs text-ink-muted tabular-nums">
                  {cardTemplates.length} designs
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {cardTemplates.map((tpl) => {
                  const isSelected = card.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className={cn(
                        'flex items-center gap-3.5 rounded-[var(--radius-md)] border p-3.5 text-left cursor-pointer transition-[border-color,transform] duration-150 hover:-translate-y-0.5',
                        isSelected
                          ? 'border-ink bg-cream ring-1 ring-ink/15'
                          : 'border-line bg-surface hover:border-line-strong'
                      )}
                    >
                      {/* Miniature template visual swatch */}
                      <span
                        className="flex h-16 w-12 shrink-0 items-center justify-center rounded-[8px] border p-1.5"
                        style={{
                          backgroundColor: tpl.bgOuter,
                          borderColor: tpl.borderColor,
                        }}
                      >
                        <span
                          className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-[5px] border"
                          style={{
                            backgroundColor: tpl.bgInner,
                            borderColor: tpl.borderColor,
                          }}
                        >
                          <span
                            className="h-4 w-4 rounded-full"
                            style={{ backgroundColor: tpl.accentPrimary }}
                          />
                          <span
                            className="h-1 w-6 rounded-full"
                            style={{ backgroundColor: tpl.defaultTextColor, opacity: 0.7 }}
                          />
                        </span>
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-sm font-semibold text-ink truncate">
                            {tpl.name}
                          </p>
                          {isSelected && (
                            <Check
                              className="h-4 w-4 text-rose-deep shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 font-sans text-xs text-ink-muted line-clamp-2">
                          {tpl.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab Panel: Photo */}
          {activeTab === 'photo' && (
            <div className="wb-reveal flex flex-col gap-5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Upload &amp; Edit Photo
                </h3>
                {photoImage && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1 font-sans text-xs font-medium text-rose-deep hover:text-ink cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleDropFile}
                className={cn(
                  'flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-dashed p-6 text-center transition-colors duration-150',
                  isDraggingFile
                    ? 'border-rose-deep bg-soft-pink/55'
                    : 'border-line-strong bg-cream'
                )}
              >
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Selected gallery preview"
                    className="h-20 w-20 rounded-[var(--radius-md)] object-cover border border-line"
                  />
                ) : (
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-soft-pink/80 text-rose-deep">
                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}

                <div className="flex flex-col gap-1">
                  <p className="font-display text-base font-semibold text-ink">
                    {photoUrl ? 'Replace your gallery photo' : 'Choose a photo from gallery'}
                  </p>
                  <p className="font-sans text-xs text-ink-muted">
                    JPG, PNG, or WebP · Up to 15 MB
                  </p>
                </div>

                <Button
                  variant={photoUrl ? 'secondary' : 'primary'}
                  size="sm"
                  leftIcon={<ImagePlus className="h-4 w-4" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {photoUrl ? 'Change Photo' : 'Choose Photo'}
                </Button>

                {photoError && (
                  <p className="font-sans text-xs font-medium text-rose-deep">
                    {photoError}
                  </p>
                )}
              </div>

              {/* Crop Shape */}
              <div className="flex flex-col gap-2">
                <p className="font-sans text-xs font-medium text-ink-muted">
                  Frame &amp; Crop Shape
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {cropShapes.map((shape) => {
                    const isSelected = card.cropShape === shape.id;
                    return (
                      <button
                        key={shape.id}
                        type="button"
                        onClick={() =>
                          setCard((prev) => ({ ...prev, cropShape: shape.id }))
                        }
                        className={cn(
                          'min-h-10 rounded-[var(--radius-sm)] border px-3 py-2 font-sans text-[13px] font-medium cursor-pointer transition-colors',
                          isSelected
                            ? 'bg-ink text-cream border-ink'
                            : 'bg-surface text-ink border-line-strong hover:bg-soft-pink/60'
                        )}
                      >
                        {shape.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Zoom Slider */}
              <div className="flex flex-col gap-2 pt-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="card-photo-zoom" className="text-ink-muted">
                    Photo Zoom
                  </label>
                  <span className="text-ink tabular-nums">
                    {Math.round(card.photoTransform.zoom * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => handleZoomChange(card.photoTransform.zoom - 0.15)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-line-strong bg-surface text-ink hover:bg-soft-pink/60 cursor-pointer"
                  >
                    <ZoomOut className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <input
                    id="card-photo-zoom"
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={card.photoTransform.zoom}
                    onChange={(event) => handleZoomChange(Number(event.target.value))}
                    className="w-full accent-[#8d4062] cursor-pointer"
                  />

                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => handleZoomChange(card.photoTransform.zoom + 0.15)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-line-strong bg-surface text-ink hover:bg-soft-pink/60 cursor-pointer"
                  >
                    <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="font-sans text-xs text-ink-muted">
                    Drag directly on the card preview to reposition.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetPhotoPosition}
                    className="inline-flex items-center gap-1 font-sans text-xs font-medium text-ink-muted hover:text-ink cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab Panel: Text */}
          {activeTab === 'text' && (
            <div className="wb-reveal flex flex-col gap-4">
              <h3 className="font-display text-lg font-semibold text-ink">
                Personalize Your Message
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                  Greeting Heading
                  <input
                    type="text"
                    value={card.greeting}
                    maxLength={32}
                    onChange={(event) =>
                      setCard((prev) => ({ ...prev, greeting: event.target.value }))
                    }
                    placeholder="Happy Birthday"
                    className="h-11 rounded-[var(--radius-md)] border border-line-strong bg-cream px-3.5 font-sans text-sm text-ink placeholder:text-ink-muted/70 focus:border-rose-deep focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                  Recipient Name
                  <input
                    type="text"
                    value={card.name}
                    maxLength={32}
                    onChange={(event) =>
                      setCard((prev) => ({ ...prev, name: event.target.value }))
                    }
                    placeholder="e.g. Maya"
                    className="h-11 rounded-[var(--radius-md)] border border-line-strong bg-cream px-3.5 font-sans text-sm text-ink placeholder:text-ink-muted/70 focus:border-rose-deep focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                <span className="flex items-center justify-between">
                  <span>Birthday Message</span>
                  <span className="tabular-nums">{card.message.length}/180</span>
                </span>
                <textarea
                  rows={4}
                  value={card.message}
                  maxLength={180}
                  onChange={(event) =>
                    setCard((prev) => ({ ...prev, message: event.target.value }))
                  }
                  placeholder="Write a warm birthday wish..."
                  className="rounded-[var(--radius-md)] border border-line-strong bg-cream px-3.5 py-2.5 font-sans text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-rose-deep focus:outline-none resize-none"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                From / Signature
                <input
                  type="text"
                  value={card.signature}
                  maxLength={38}
                  onChange={(event) =>
                    setCard((prev) => ({ ...prev, signature: event.target.value }))
                  }
                  placeholder="With love, Alex"
                  className="h-11 rounded-[var(--radius-md)] border border-line-strong bg-cream px-3.5 font-sans text-sm text-ink placeholder:text-ink-muted/70 focus:border-rose-deep focus:outline-none"
                />
              </label>
            </div>
          )}

          {/* Tab Panel: Style */}
          {activeTab === 'style' && (
            <div className="wb-reveal flex flex-col gap-5">
              <h3 className="font-display text-lg font-semibold text-ink">
                Typography &amp; Colors
              </h3>

              <div className="flex flex-col gap-2">
                <p className="font-sans text-xs font-medium text-ink-muted">
                  Heading Font
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {cardFontOptions.map((font) => {
                    const isSelected = card.fontId === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() =>
                          setCard((prev) => ({
                            ...prev,
                            fontId: font.id as CardFontId,
                          }))
                        }
                        className={cn(
                          'flex flex-col items-start gap-0.5 rounded-[var(--radius-md)] border px-4 py-3 text-left cursor-pointer transition-colors',
                          isSelected
                            ? 'border-ink bg-cream ring-1 ring-ink/15'
                            : 'border-line bg-surface hover:border-line-strong'
                        )}
                      >
                        <span
                          className="text-xl leading-tight text-ink"
                          style={{
                            fontFamily: font.cssFamily,
                            fontWeight: font.headingWeight,
                          }}
                        >
                          {font.sample}
                        </span>
                        <span className="font-sans text-xs text-ink-muted">
                          {font.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-ink-muted">Text Color</span>
                  <span className="text-ink uppercase tabular-nums">
                    {card.textColor}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {cardColorSwatches.map((swatch) => {
                    const isSelected =
                      card.textColor.toLowerCase() === swatch.value.toLowerCase();
                    return (
                      <button
                        key={swatch.value}
                        type="button"
                        aria-label={`Set text color to ${swatch.label}`}
                        title={swatch.label}
                        onClick={() =>
                          setCard((prev) => ({ ...prev, textColor: swatch.value }))
                        }
                        className={cn(
                          'h-10 w-10 rounded-full border cursor-pointer transition-transform duration-150 hover:scale-105',
                          isSelected
                            ? 'border-ink ring-2 ring-rose-deep ring-offset-2'
                            : 'border-line-strong'
                        )}
                        style={{ backgroundColor: swatch.value }}
                      />
                    );
                  })}

                  <label
                    title="Pick custom text color"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-cream px-3 text-xs font-medium text-ink cursor-pointer hover:bg-soft-pink/60"
                  >
                    <input
                      type="color"
                      aria-label="Custom text color"
                      value={card.textColor}
                      onChange={(event) =>
                        setCard((prev) => ({ ...prev, textColor: event.target.value }))
                      }
                      className="h-5 w-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                    />
                    <span>Custom</span>
                  </label>
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-line bg-cream px-4 py-3.5 cursor-pointer">
                <div className="flex flex-col gap-0.5">
                  <span className="font-display text-sm font-semibold text-ink">
                    Show WishBloom Emblem
                  </span>
                  <span className="font-sans text-xs text-ink-muted">
                    Displays your circular badge softly at the bottom of the card.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={card.showEmblem}
                  onChange={(event) =>
                    setCard((prev) => ({ ...prev, showEmblem: event.target.checked }))
                  }
                  className="h-5 w-5 accent-[#35283A] cursor-pointer"
                />
              </label>
            </div>
          )}

          {/* Quick step navigation footer inside editor */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
            <span className="font-sans text-xs text-ink-muted">
              Template: <strong className="font-medium text-ink">{activeTemplate.name}</strong>
            </span>
            <div className="flex items-center gap-2">
              {activeTab !== 'photo' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('photo')}
                  className="font-sans text-xs font-medium text-rose-deep underline underline-offset-4 hover:text-ink cursor-pointer whitespace-nowrap"
                >
                  {photoImage ? 'Edit Photo' : 'Add Photo'}
                </button>
              )}
              {activeTab !== 'style' && (
                <button
                  type="button"
                  onClick={() => {
                    const idx = editorTabs.findIndex((t) => t.id === activeTab);
                    const next = editorTabs[(idx + 1) % editorTabs.length];
                    setActiveTab(next.id);
                  }}
                  className="font-sans text-xs font-medium text-ink hover:text-rose-deep cursor-pointer whitespace-nowrap pl-2"
                >
                  Next step →
                </button>
              )}
            </div>
          </div>
        </Card>

        {/* Right: Sticky Live WYSIWYG Preview + Export/Share */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 flex flex-col items-center gap-5">
          <div className="w-full max-w-[440px]">
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface shadow-[var(--shadow-card)]">
              <canvas
                ref={canvasRef}
                width={CARD_WIDTH}
                height={CARD_HEIGHT}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ touchAction: canDragPhoto ? 'none' : 'auto' }}
                aria-label="Live birthday card preview. Click the photo area to upload or drag to reposition your photo."
                className={cn(
                  'block w-full h-auto aspect-[4/5] select-none',
                  canDragPhoto
                    ? isPanning
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                    : 'cursor-pointer'
                )}
              />
            </div>

            <p className="mt-2.5 text-center font-sans text-xs text-ink-muted">
              {photoImage
                ? 'Live preview · Drag inside the photo frame to reposition'
                : 'Live preview · Tap the photo frame on the card to upload from gallery'}
            </p>
          </div>

          <div className="flex w-full max-w-[440px] flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="lg"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={(event) => handleDownload(event.currentTarget)}
              className="flex-1"
            >
              Download PNG
            </Button>

            <Button
              variant="gold"
              size="lg"
              leftIcon={<MessageCircle className="h-4 w-4" />}
              onClick={handleShareWhatsApp}
              className="flex-1"
            >
              Share WhatsApp
            </Button>
          </div>

          {(actionMessage || downloadedOnce) && (
            <div
              aria-live="polite"
              className="w-full max-w-[440px] flex flex-col items-center gap-2 text-center"
            >
              {actionMessage && (
                <p className="font-sans text-[13px] font-medium text-rose-deep">
                  {actionMessage}
                </p>
              )}
              {downloadedOnce && (
                <a
                  href={buildWhatsAppShareUrl(shareText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-sans text-[13px] font-medium text-ink underline decoration-gold underline-offset-4 hover:text-rose-deep"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
                  <span>Open WhatsApp to attach your saved PNG</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
