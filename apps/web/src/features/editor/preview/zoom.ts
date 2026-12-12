/** Zoom steps of the preview, 1 being actual size. */
export const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5] as const;

/** 75%: an A4 page fits the desk on a laptop screen. */
export const DEFAULT_ZOOM_INDEX = 1;

/** A4 width in CSS pixels at actual size (210 mm at 96 dpi). */
export const A4_WIDTH_PX = 794;

export const formatZoom = (zoom: number) => `${String(Math.round(zoom * 100))}%`;
