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
  ArrowLeft,
  Check,
  Copy,
  Download,
  ImagePlus,
  LayoutTemplate,
  MessageCircle,
  Palette,
  RotateCcw,
  Shuffle,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Section } from '@/src/components/layout';
import { Button } from '@/src/components/ui';
import { StickerPreviewIcon } from '@/src/components/home/StickerPreviewIcon';
import { BRAND_LOGO_URL } from '@/src/config/site';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  ageBadgePresets,
  cardColorSwatches,
  cardFontOptions,
  cardStickerOptions,
  cardTemplates,
  defaultCardState,
} from '@/src/data/cardTemplates';
import { birthdayWishes, wishCategories } from '@/src/data/homepage';
import {
  canvasToPngFile,
  downloadCanvasAsPng,
  getPhotoFrameRect,
  isPointInTemplatePhotoFrame,
  renderBirthdayCard,
} from '@/src/lib/cardRenderer';
import { hitTestSticker } from '@/src/lib/stickerRenderer';
import { cn } from '@/src/lib/cn';
import { launchConfettiFromElement } from '@/src/lib/confetti';
import { buildWhatsAppShareUrl } from '@/src/lib/share';
import { playCardSaved, playSoftChime } from '@/src/lib/sound';
import { trackAnalyticsEvent } from '@/src/lib/analytics';
import type {
  CardCropShape,
  CardCustomizationState,
  CardFontId,
  CardStickerInstance,
  CardStickerType,
  WishCategory,
} from '@/src/types';

type EditorTab = 'template' | 'photo' | 'text' | 'stickers' | 'style';

const MAX_STICKERS = 12;

const stickerSpawnSlots: Array<{ x: number; y: number }> = [
  { x: 185, y: 265 },
  { x: 895, y: 270 },
  { x: 180, y: 635 },
  { x: 900, y: 640 },
  { x: 195, y: 1090 },
  { x: 885, y: 1090 },
  { x: 540, y: 135 },
  { x: 320, y: 1185 },
  { x: 760, y: 1185 },
];

const editorTabs: Array<{
  id: EditorTab;
  step: number;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutTemplate;
}> = [
  { id: 'template', step: 1, label: 'Template', mobileLabel: 'Card', icon: LayoutTemplate },
  { id: 'photo', step: 2, label: 'Photo', mobileLabel: 'Photo', icon: ImagePlus },
  { id: 'text', step: 3, label: 'Text', mobileLabel: 'Text', icon: Type },
  { id: 'stickers', step: 4, label: 'Stickers', mobileLabel: 'Stickers', icon: Sticker },
  { id: 'style', step: 5, label: 'Style', mobileLabel: 'Style', icon: Palette },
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
  clientY: number,
  templateId: string
): boolean {
  const bounds = canvas.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) return false;
  const cx = ((clientX - bounds.left) / bounds.width) * CARD_WIDTH;
  const cy = ((clientY - bounds.top) / bounds.height) * CARD_HEIGHT;
  return isPointInTemplatePhotoFrame(cx, cy, templateId);
}

interface StudioPreviewSectionProps {
  externalTemplateId?: string;
  externalWish?: { text: string; seq: number } | null;
  onTemplateChange?: (templateId: string) => void;
  onBackToTemplates?: () => void;
}

/**
 * Interactive WishBloom Studio — Birthday Wishes Card Maker.
 * Supports gallery photo upload, drag/zoom/crop editing, 6 ready-made templates,
 * font & color customization, real-time WYSIWYG canvas preview, PNG export, and WhatsApp sharing.
 */
export function StudioPreviewSection({
  externalTemplateId,
  externalWish,
  onTemplateChange,
  onBackToTemplates,
}: StudioPreviewSectionProps = {}) {
  const [card, setCard] = useState<CardCustomizationState>(() => {
    const initialTpl = externalTemplateId
      ? cardTemplates.find((t) => t.id === externalTemplateId)
      : undefined;
    if (!initialTpl) return defaultCardState;
    return {
      ...defaultCardState,
      templateId: initialTpl.id,
      textColor: initialTpl.defaultTextColor,
      fontId: initialTpl.motif === 'polaroid' ? 'great-vibes' : defaultCardState.fontId,
    };
  });
  const [activeTab, setActiveTab] = useState<EditorTab>('template');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoImage, setPhotoImage] = useState<HTMLImageElement | null>(null);
  const [emblemImage, setEmblemImage] = useState<HTMLImageElement | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingSticker, setIsDraggingSticker] = useState(false);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [showWishPicker, setShowWishPicker] = useState(false);
  const [wishFilter, setWishFilter] = useState<WishCategory>('All');
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [downloadedOnce, setDownloadedOnce] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stickerSeqRef = useRef(0);
  const panStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
    maxPanX: number;
    maxPanY: number;
  } | null>(null);
  const stickerDragRef = useRef<{
    pointerId: number;
    stickerId: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const activeTemplate = useMemo(
    () => cardTemplates.find((t) => t.id === card.templateId) ?? cardTemplates[0],
    [card.templateId]
  );

  const selectedSticker = useMemo(
    () => card.stickers.find((s) => s.id === selectedStickerId) ?? null,
    [card.stickers, selectedStickerId]
  );

  const filteredWishSuggestions = useMemo(() => {
    if (wishFilter === 'All') return birthdayWishes;
    return birthdayWishes.filter((w) => w.category === wishFilter);
  }, [wishFilter]);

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

  // Keep live canvas synchronized with state (selection ring only on preview)
  useEffect(() => {
    if (!canvasRef.current) return;
    renderBirthdayCard(canvasRef.current, card, photoImage, emblemImage, {
      selectedStickerId,
    });
  }, [card, photoImage, emblemImage, fontsLoadedTick, selectedStickerId]);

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

  const templateTrackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (templateTrackTimerRef.current !== null) {
        window.clearTimeout(templateTrackTimerRef.current);
      }
    };
  }, []);

  // Sync externally selected template from Templates Gallery
  useEffect(() => {
    if (!externalTemplateId) return;
    const nextTemplate = cardTemplates.find((t) => t.id === externalTemplateId);
    if (!nextTemplate) return;
    setCard((prev) => {
      if (prev.templateId === externalTemplateId) return prev;
      return {
        ...prev,
        templateId: externalTemplateId,
        textColor: nextTemplate.defaultTextColor,
        fontId: nextTemplate.motif === 'polaroid' ? 'great-vibes' : prev.fontId,
      };
    });
  }, [externalTemplateId]);

  // Sync externally chosen wish from Templates Gallery
  const lastWishSeqRef = useRef<number | null>(null);
  useEffect(() => {
    if (!externalWish || lastWishSeqRef.current === externalWish.seq) return;
    lastWishSeqRef.current = externalWish.seq;
    setCard((prev) => ({
      ...prev,
      message: externalWish.text.slice(0, 180),
    }));
    setActiveTab('text');
    setActionMessage('Wish added! Customize or download your card below.');
  }, [externalWish]);

  const handleSelectTemplate = (templateId: string) => {
    const nextTemplate = cardTemplates.find((t) => t.id === templateId);
    if (!nextTemplate) return;
    setCard((prev) => ({
      ...prev,
      templateId,
      textColor: nextTemplate.defaultTextColor,
      fontId: nextTemplate.motif === 'polaroid' ? 'great-vibes' : prev.fontId,
    }));
    onTemplateChange?.(templateId);
    if (templateTrackTimerRef.current !== null) {
      window.clearTimeout(templateTrackTimerRef.current);
    }
    // Debounce template usage write (>= 1.2s) to avoid spam on rapid browsing
    templateTrackTimerRef.current = window.setTimeout(() => {
      void trackAnalyticsEvent('template_use', { templateId });
    }, 1200);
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

  const handleAddSticker = (type: CardStickerType) => {
    if (card.stickers.length >= MAX_STICKERS) {
      setActionMessage(`Maximum ${MAX_STICKERS} stickers per card. Remove one to add more.`);
      return;
    }
    const preset = cardStickerOptions.find((o) => o.type === type);
    const slot = stickerSpawnSlots[card.stickers.length % stickerSpawnSlots.length];
    const jitterX = (card.stickers.length >= stickerSpawnSlots.length ? 30 : 0);
    stickerSeqRef.current += 1;
    const id = `sticker-${Date.now()}-${stickerSeqRef.current}`;

    const nextSticker: CardStickerInstance = {
      id,
      type,
      x: Math.min(CARD_WIDTH - 90, Math.max(90, slot.x + jitterX)),
      y: Math.min(CARD_HEIGHT - 90, Math.max(90, slot.y)),
      scale: preset?.defaultScale ?? 1,
      rotation: preset?.defaultRotation ?? 0,
    };

    setCard((prev) => ({
      ...prev,
      stickers: [...prev.stickers, nextSticker],
    }));
    setSelectedStickerId(id);
    playSoftChime();
    void trackAnalyticsEvent('sticker_add', { templateId: card.templateId, detail: type });
    setActionMessage(`${preset?.label ?? 'Sticker'} added! Drag it anywhere on the card.`);
  };

  const handleUpdateSelectedSticker = (
    patch: Partial<Pick<CardStickerInstance, 'scale' | 'rotation'>>
  ) => {
    if (!selectedStickerId) return;
    setCard((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) =>
        s.id === selectedStickerId ? { ...s, ...patch } : s
      ),
    }));
  };

  const handleDuplicateSelectedSticker = () => {
    if (!selectedSticker || card.stickers.length >= MAX_STICKERS) return;
    stickerSeqRef.current += 1;
    const id = `sticker-${Date.now()}-${stickerSeqRef.current}`;
    const copy: CardStickerInstance = {
      ...selectedSticker,
      id,
      x: Math.min(CARD_WIDTH - 90, selectedSticker.x + 56),
      y: Math.min(CARD_HEIGHT - 90, selectedSticker.y + 42),
    };
    setCard((prev) => ({ ...prev, stickers: [...prev.stickers, copy] }));
    setSelectedStickerId(id);
    playSoftChime();
  };

  const handleDeleteSelectedSticker = () => {
    if (!selectedStickerId) return;
    setCard((prev) => ({
      ...prev,
      stickers: prev.stickers.filter((s) => s.id !== selectedStickerId),
    }));
    setSelectedStickerId(null);
  };

  const handleClearAllStickers = () => {
    setCard((prev) => ({ ...prev, stickers: [] }));
    setSelectedStickerId(null);
    setActionMessage('All stickers cleared.');
  };

  const handleApplyWishSuggestion = (message: string, title?: string) => {
    setCard((prev) => ({ ...prev, message: message.slice(0, 180) }));
    playSoftChime();
    setShowWishPicker(false);
    setActionMessage(title ? `Applied "${title}" wish!` : 'Wish added to your card!');
  };

  const handleShuffleWish = () => {
    const pool = filteredWishSuggestions.length > 0 ? filteredWishSuggestions : birthdayWishes;
    const candidates = pool.filter((w) => w.message.slice(0, 180) !== card.message);
    const list = candidates.length > 0 ? candidates : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    if (pick) {
      setCard((prev) => ({ ...prev, message: pick.message.slice(0, 180) }));
      playSoftChime();
      setActionMessage(`Added "${pick.title}" wish!`);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width === 0 || bounds.height === 0) return;
    const cx = ((event.clientX - bounds.left) / bounds.width) * CARD_WIDTH;
    const cy = ((event.clientY - bounds.top) / bounds.height) * CARD_HEIGHT;

    // 1. Topmost placed sticker takes priority so users can freely drag stickers
    const hitSticker = hitTestSticker(cx, cy, card.stickers);
    if (hitSticker) {
      canvas.setPointerCapture(event.pointerId);
      setSelectedStickerId(hitSticker.id);
      setIsDraggingSticker(true);
      stickerDragRef.current = {
        pointerId: event.pointerId,
        stickerId: hitSticker.id,
        startX: event.clientX,
        startY: event.clientY,
        originX: hitSticker.x,
        originY: hitSticker.y,
      };
      return;
    }

    // Clicked outside stickers — deselect any active sticker
    if (selectedStickerId) {
      setSelectedStickerId(null);
    }

    // 2. Photo frame tap/drag
    if (!isPointInsidePhotoFrame(canvas, event.clientX, event.clientY, card.templateId)) return;

    // Clicking empty photo frame opens gallery picker smoothly
    if (!photoImage) {
      fileInputRef.current?.click();
      return;
    }

    const frame = getPhotoFrameRect(card.templateId);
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
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width === 0) return;

    const sDrag = stickerDragRef.current;
    if (sDrag && sDrag.pointerId === event.pointerId) {
      const pxToCard = CARD_WIDTH / bounds.width;
      const dxCard = (event.clientX - sDrag.startX) * pxToCard;
      const dyCard = (event.clientY - sDrag.startY) * pxToCard;
      const nextX = Math.min(CARD_WIDTH - 56, Math.max(56, sDrag.originX + dxCard));
      const nextY = Math.min(CARD_HEIGHT - 56, Math.max(56, sDrag.originY + dyCard));
      setCard((prev) => ({
        ...prev,
        stickers: prev.stickers.map((s) =>
          s.id === sDrag.stickerId ? { ...s, x: nextX, y: nextY } : s
        ),
      }));
      return;
    }

    const pan = panStateRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;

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
    const sDrag = stickerDragRef.current;
    if (sDrag && sDrag.pointerId === event.pointerId) {
      canvasRef.current?.releasePointerCapture(event.pointerId);
      stickerDragRef.current = null;
      setIsDraggingSticker(false);
    }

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
    const badgeLine = card.ageBadge.trim() ? ` (${card.ageBadge.trim()})` : '';
    const sig = card.signature.trim() ? `\n${card.signature.trim()}` : '';
    return `${header}${badgeLine}\n\n${card.message.trim()}${sig}\n\nCreated with WishBloom Studio`;
  }, [card.greeting, card.name, card.ageBadge, card.message, card.signature]);

  const handleDownload = (buttonEl: HTMLElement | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Render spotless export without live selection halo, then restore live ring
    renderBirthdayCard(canvas, card, photoImage, emblemImage, {
      selectedStickerId: null,
    });
    const filename = slugifyFilename(card.name);
    downloadCanvasAsPng(canvas, filename);
    if (selectedStickerId) {
      renderBirthdayCard(canvas, card, photoImage, emblemImage, {
        selectedStickerId,
      });
    }
    setDownloadedOnce(true);
    setActionMessage(`Card downloaded as ${filename}`);
    playCardSaved();
    void trackAnalyticsEvent('card_download', { templateId: card.templateId });
    launchConfettiFromElement(buttonEl, 'gold-rose', 54, true);
  };

  const handleShareWhatsApp = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    void trackAnalyticsEvent('whatsapp_share', { templateId: card.templateId });
    renderBirthdayCard(canvas, card, photoImage, emblemImage, {
      selectedStickerId: null,
    });
    const filename = slugifyFilename(card.name);

    // Prefer native image file share sheet on supported mobile browsers
    const pngFile = await canvasToPngFile(canvas, filename);
    if (selectedStickerId) {
      renderBirthdayCard(canvas, card, photoImage, emblemImage, {
        selectedStickerId,
      });
    }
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
    renderBirthdayCard(canvas, card, photoImage, emblemImage, {
      selectedStickerId: null,
    });
    downloadCanvasAsPng(canvas, filename);
    if (selectedStickerId) {
      renderBirthdayCard(canvas, card, photoImage, emblemImage, {
        selectedStickerId,
      });
    }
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
      className="pt-7 pb-12 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20"
    >
      <div className="mx-auto w-full max-w-[920px] flex flex-col gap-6 sm:gap-7">
        {/* Optional Back to Templates Link */}
        {onBackToTemplates && (
          <div className="flex items-center justify-start -mb-3">
            <button
              type="button"
              onClick={onBackToTemplates}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-xs font-semibold text-[#C2410C] hover:bg-soft-pink/70 cursor-pointer transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Templates</span>
            </button>
          </div>
        )}

        {/* Centered Header Block */}
        <div className="text-center flex flex-col items-center gap-1.5 sm:gap-2">
          <h1 className="font-display text-[clamp(1.625rem,3.6vw,2.5rem)] font-semibold leading-[1.14] tracking-[-0.025em] text-ink">
            Create a Birthday Card in Seconds
          </h1>
          <p className="font-sans text-sm sm:text-[15px] text-ink-muted max-w-[46ch]">
            Choose a template, personalize, download &amp; share
          </p>
        </div>

        {/* Centered Rounded Pill Segmented Tab Bar */}
        <div className="mx-auto w-full max-w-[760px]">
          <div
            role="tablist"
            aria-label="Birthday card customization steps"
            className="grid grid-cols-5 gap-1 rounded-full bg-[#F6E9DC] p-1 sm:p-1.5 border border-line/60"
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
                    'flex min-h-10 sm:min-h-11 items-center justify-center gap-1 sm:gap-1.5 rounded-full px-1 sm:px-2.5 py-1.5 font-sans text-[11px] sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-[background-color,color,box-shadow] duration-150',
                    isActive
                      ? 'bg-surface text-ink shadow-[0_2px_8px_rgba(31,27,24,0.1)]'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  <Icon className="hidden sm:inline-block h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">
                    {tab.step}. {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hidden shared gallery file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
        />

        {/* Side-by-Side Workspace (stacked gracefully on narrow phones, 50/50 split from sm+) */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:gap-7 sm:items-start">
          {/* Left Column: Controls */}
          <div className="sm:col-span-6 flex flex-col gap-3">
            {/* Tab Panel: Template */}
            {activeTab === 'template' && (
              <div className="wb-reveal flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-2 px-0.5">
                  <h2 className="font-display text-base sm:text-[17px] font-semibold text-ink">
                    Choose a Card Template
                  </h2>
                  <span className="font-sans text-xs text-ink-muted tabular-nums">
                    {cardTemplates.length} designs
                  </span>
                </div>

                <div className="flex flex-col gap-2.5 sm:max-h-[470px] sm:overflow-y-auto sm:pr-1">
                  {cardTemplates.map((tpl) => {
                    const isSelected = card.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className={cn(
                          'flex items-center gap-3.5 rounded-[var(--radius-md)] border px-3.5 py-3 text-left cursor-pointer transition-[border-color,background-color,box-shadow] duration-150',
                          isSelected
                            ? 'border-[#C2410C] bg-[#FFF3E8] shadow-[0_2px_10px_rgba(250,117,24,0.12)]'
                            : 'border-line bg-surface hover:border-line-strong'
                        )}
                      >
                        {/* Miniature template visual swatch */}
                        {tpl.motif === 'polaroid' ? (
                          <span
                            className="relative flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border"
                            style={{
                              backgroundColor: tpl.bgOuter,
                              borderColor: tpl.borderColor,
                            }}
                          >
                            <span
                              className="absolute -top-2 -right-2 h-7 w-7 rounded-full"
                              style={{ backgroundColor: tpl.bgInner }}
                            />
                            <span className="relative flex h-8 w-6 rotate-[7deg] flex-col items-center bg-white p-0.5 pb-1.5 shadow-sm border border-line">
                              <span
                                className="absolute -top-1 left-1/2 h-1.5 w-3 -translate-x-1/2 -rotate-3"
                                style={{ backgroundColor: '#B68B5C' }}
                              />
                              <span
                                className="h-full w-full"
                                style={{ backgroundColor: tpl.badgeBg }}
                              />
                            </span>
                            <span
                              className="absolute bottom-1 right-1 h-2 w-2 rounded-full"
                              style={{ backgroundColor: tpl.accentPrimary }}
                            />
                          </span>
                        ) : (
                          <span
                            className="flex h-14 w-12 shrink-0 items-center justify-center rounded-[8px] border p-1.5"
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
                                className="h-3.5 w-3.5 rounded-full"
                                style={{ backgroundColor: tpl.accentPrimary }}
                              />
                              <span
                                className="h-1 w-5 rounded-full"
                                style={{ backgroundColor: tpl.defaultTextColor, opacity: 0.7 }}
                              />
                            </span>
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="font-display text-sm font-semibold text-ink truncate">
                            {tpl.name}
                          </p>
                          <p className="mt-0.5 font-sans text-xs text-ink-muted line-clamp-2 leading-snug">
                            {tpl.subtitle}
                          </p>
                        </div>

                        {isSelected && (
                          <Check
                            className="h-4 w-4 text-[#C2410C] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Non-template tabs sit inside a clean white surface card */}
            {activeTab !== 'template' && (
              <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-5 sm:p-6 flex flex-col gap-5 shadow-[var(--shadow-soft)]">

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
                    className="w-full accent-[#C2410C] cursor-pointer"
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

              {/* Optional Age / Milestone Badge */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="card-age-badge" className="text-ink-muted">
                    Age / Milestone Badge <span className="font-normal opacity-75">(optional)</span>
                  </label>
                  {card.ageBadge && (
                    <button
                      type="button"
                      onClick={() => setCard((prev) => ({ ...prev, ageBadge: '' }))}
                      className="inline-flex items-center gap-0.5 text-rose-deep hover:text-ink cursor-pointer"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
                <input
                  id="card-age-badge"
                  type="text"
                  value={card.ageBadge}
                  maxLength={18}
                  onChange={(event) =>
                    setCard((prev) => ({ ...prev, ageBadge: event.target.value }))
                  }
                  placeholder="e.g. Turning 21 or Sweet 16"
                  className="h-10 rounded-[var(--radius-md)] border border-line-strong bg-cream px-3.5 font-sans text-sm text-ink placeholder:text-ink-muted/70 focus:border-rose-deep focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {ageBadgePresets.map((preset) => {
                    const isSelected = card.ageBadge.trim() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setCard((prev) => ({
                            ...prev,
                            ageBadge: prev.ageBadge.trim() === preset ? '' : preset,
                          }));
                          playSoftChime();
                        }}
                        className={cn(
                          'rounded-full border px-2.5 py-1 font-sans text-[11px] font-medium cursor-pointer transition-colors',
                          isSelected
                            ? 'border-[#1F1B18] bg-[#1F1B18] text-cream'
                            : 'border-line bg-cream text-ink-muted hover:border-line-strong hover:text-ink'
                        )}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Birthday Message + 1-Tap Wish Picker */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                  <label htmlFor="card-message-input" className="text-ink-muted">
                    Birthday Message <span className="tabular-nums opacity-75">({card.message.length}/180)</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleShuffleWish}
                      className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-cream px-2.5 py-1 font-sans text-[11px] font-medium text-ink hover:bg-soft-pink/55 cursor-pointer transition-colors"
                    >
                      <Shuffle className="h-3 w-3" aria-hidden="true" />
                      <span>Surprise</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowWishPicker((prev) => !prev)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-sans text-[11px] font-medium cursor-pointer transition-colors',
                        showWishPicker
                          ? 'border-[#1F1B18] bg-[#1F1B18] text-cream'
                          : 'border-[#FA7518] bg-[#FFF0DF] text-ink hover:bg-[#FFE2C4]'
                      )}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>{showWishPicker ? 'Hide Wishes' : 'Pick a Wish'}</span>
                    </button>
                  </div>
                </div>

                {showWishPicker && (
                  <div className="wb-reveal flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-line bg-cream p-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {wishCategories.map((category) => {
                        const active = wishFilter === category;
                        return (
                          <button
                            key={category}
                            type="button"
                            onClick={() => setWishFilter(category)}
                            className={cn(
                              'shrink-0 rounded-full border px-2.5 py-1 font-sans text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors',
                              active
                                ? 'border-[#C2410C] bg-[#C2410C] text-cream'
                                : 'border-line bg-surface text-ink-muted hover:text-ink'
                            )}
                          >
                            {category}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-0.5">
                      {filteredWishSuggestions.map((wish) => (
                        <button
                          key={wish.id}
                          type="button"
                          onClick={() => handleApplyWishSuggestion(wish.message, wish.title)}
                          className="flex flex-col items-start gap-0.5 rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2 text-left hover:border-[#C2410C] hover:bg-[#FFF3E8] cursor-pointer transition-colors"
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="font-display text-xs font-semibold text-ink truncate">
                              {wish.title}
                            </span>
                            <span className="shrink-0 font-sans text-[10px] font-medium text-rose-deep">
                              {wish.category}
                            </span>
                          </div>
                          <p className="font-sans text-[11px] text-ink-muted line-clamp-2 leading-snug">
                            {wish.message}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <textarea
                  id="card-message-input"
                  rows={4}
                  value={card.message}
                  maxLength={180}
                  onChange={(event) =>
                    setCard((prev) => ({ ...prev, message: event.target.value }))
                  }
                  placeholder="Write a warm birthday wish or tap Pick a Wish above..."
                  className="rounded-[var(--radius-md)] border border-line-strong bg-cream px-3.5 py-2.5 font-sans text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-rose-deep focus:outline-none resize-none"
                />
              </div>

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

          {/* Tab Panel: Cute Stickers */}
          {activeTab === 'stickers' && (
            <div className="wb-reveal flex flex-col gap-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Add Cute Stickers
                </h3>
                <div className="flex items-center gap-2">
                  <span className="font-sans text-xs text-ink-muted tabular-nums">
                    {card.stickers.length}/{MAX_STICKERS}
                  </span>
                  {card.stickers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAllStickers}
                      className="font-sans text-xs font-medium text-rose-deep hover:text-ink cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              <p className="font-sans text-xs text-ink-muted -mt-2">
                Tap any sticker to add it, then drag it anywhere on your card preview.
              </p>

              {/* Sticker Tray */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {cardStickerOptions.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleAddSticker(item.type)}
                    className="flex flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-line bg-cream px-2 py-2.5 cursor-pointer transition-[border-color,background-color,transform] duration-150 hover:border-[#C2410C] hover:bg-[#FFF3E8] active:scale-[0.97]"
                  >
                    <StickerPreviewIcon type={item.type} size={40} />
                    <span className="font-sans text-[11px] font-medium text-ink whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Placed Stickers Quick Selector */}
              {card.stickers.length > 0 && (
                <div className="flex flex-col gap-2 pt-1">
                  <p className="font-sans text-xs font-medium text-ink-muted">
                    On your card
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {card.stickers.map((s) => {
                      const opt = cardStickerOptions.find((o) => o.type === s.type);
                      const isSel = s.id === selectedStickerId;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedStickerId(isSel ? null : s.id)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border pl-1.5 pr-2.5 py-1 font-sans text-[11px] font-medium cursor-pointer transition-colors',
                            isSel
                              ? 'border-[#C2410C] bg-[#FFF3E8] text-ink ring-1 ring-[#C2410C]/25'
                              : 'border-line bg-surface text-ink-muted hover:text-ink'
                          )}
                        >
                          <StickerPreviewIcon type={s.type} size={20} />
                          <span>{opt?.label ?? 'Sticker'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Sticker Controls */}
              {selectedSticker && (
                <div className="wb-reveal flex flex-col gap-3 rounded-[var(--radius-md)] border border-[#C2410C]/30 bg-[#FFF3E8] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display text-sm font-semibold text-ink">
                      <StickerPreviewIcon type={selectedSticker.type} size={24} />
                      <span>
                        Edit{' '}
                        {cardStickerOptions.find((o) => o.type === selectedSticker.type)?.label ??
                          'Sticker'}
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleDuplicateSelectedSticker}
                        disabled={card.stickers.length >= MAX_STICKERS}
                        className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-sm)] border border-line bg-surface px-2 font-sans text-[11px] font-medium text-ink hover:bg-cream disabled:opacity-45 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteSelectedSticker}
                        className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-sm)] border border-line bg-surface px-2 font-sans text-[11px] font-medium text-rose-deep hover:bg-soft-pink/55 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
                      <span className="flex items-center justify-between">
                        <span>Size</span>
                        <span className="text-ink tabular-nums">
                          {Math.round(selectedSticker.scale * 100)}%
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0.5}
                        max={2}
                        step={0.05}
                        value={selectedSticker.scale}
                        onChange={(event) =>
                          handleUpdateSelectedSticker({ scale: Number(event.target.value) })
                        }
                        className="w-full accent-[#C2410C] cursor-pointer"
                      />
                    </label>

                    <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
                      <span className="flex items-center justify-between">
                        <span>Tilt</span>
                        <span className="text-ink tabular-nums">
                          {selectedSticker.rotation}°
                        </span>
                      </span>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        step={1}
                        value={selectedSticker.rotation}
                        onChange={(event) =>
                          handleUpdateSelectedSticker({ rotation: Number(event.target.value) })
                        }
                        className="w-full accent-[#C2410C] cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              )}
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
                  className="h-5 w-5 accent-[#1F1B18] cursor-pointer"
                />
              </label>
            </div>
          )}

          {/* Quick step navigation footer inside non-template tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
            <span className="font-sans text-xs text-ink-muted">
              Template: <strong className="font-medium text-ink">{activeTemplate.name}</strong>
            </span>
            <div className="flex items-center gap-2">
              {activeTab !== 'style' && (
                <button
                  type="button"
                  onClick={() => {
                    const idx = editorTabs.findIndex((t) => t.id === activeTab);
                    const next = editorTabs[(idx + 1) % editorTabs.length];
                    setActiveTab(next.id);
                  }}
                  className="font-sans text-xs font-medium text-ink hover:text-rose-deep cursor-pointer whitespace-nowrap"
                >
                  Next step →
                </button>
              )}
            </div>
          </div>
              </div>
            )}
          </div>

          {/* Right Column: Live WYSIWYG Preview */}
          <div className="sm:col-span-6 sm:sticky sm:top-24 flex flex-col items-center">
            <div className="w-full max-w-[390px] sm:max-w-none">
              <div className="overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface shadow-[0_14px_34px_-16px_rgba(31,27,24,0.2)]">
                <canvas
                  ref={canvasRef}
                  width={CARD_WIDTH}
                  height={CARD_HEIGHT}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ touchAction: canDragPhoto || card.stickers.length > 0 ? 'none' : 'auto' }}
                  aria-label="Live birthday card preview. Click the photo area to upload, or drag your photo and stickers to adjust."
                  className={cn(
                    'block w-full h-auto aspect-[4/5] select-none',
                    isDraggingSticker || isPanning
                      ? 'cursor-grabbing'
                      : canDragPhoto || card.stickers.length > 0
                        ? 'cursor-grab'
                        : 'cursor-pointer'
                  )}
                />
              </div>

              <p className="mt-2.5 text-center font-sans text-xs text-ink-muted">
                {selectedSticker
                  ? 'Live preview · Drag sticker to move anywhere'
                  : photoImage && card.stickers.length > 0
                    ? 'Live preview · Drag photo or stickers to adjust'
                    : photoImage
                      ? 'Live preview · Drag inside photo to adjust'
                      : card.stickers.length > 0
                        ? 'Live preview · Drag sticker or tap photo to upload'
                        : 'Live preview · Tap photo to edit'}
              </p>
            </div>
          </div>
        </div>

        {/* Iconic Full-Width Bottom Dual Action Bar */}
        <div className="pt-1 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={(event) => handleDownload(event.currentTarget)}
              className="inline-flex min-h-12 sm:min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[#1F1B18] px-4 py-3 font-sans text-sm sm:text-[15px] font-medium text-white whitespace-nowrap cursor-pointer transition-[background-color,transform] duration-150 hover:bg-[#332C26] active:scale-[0.99]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Download PNG</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="inline-flex min-h-12 sm:min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[#FA7518] px-4 py-3 font-sans text-sm sm:text-[15px] font-medium text-[#1F1B18] whitespace-nowrap cursor-pointer transition-[background-color,transform] duration-150 hover:bg-[#E5660E] active:scale-[0.99]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">WhatsApp</span>
              <span className="hidden sm:inline">Share via WhatsApp</span>
            </button>
          </div>

          {(actionMessage || downloadedOnce) && (
            <div
              aria-live="polite"
              className="flex flex-col items-center gap-1.5 text-center"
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
                  className="inline-flex items-center gap-1.5 font-sans text-[13px] font-medium text-ink underline decoration-[#FA7518] underline-offset-4 hover:text-rose-deep"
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
