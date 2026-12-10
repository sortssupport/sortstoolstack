/**
 * Google AdSense settings for sortstoolstack.in.
 *
 * The publisher ID is public (it appears in every page and in ads.txt), so it lives here
 * instead of a secret. PUBLIC_ADSENSE_CLIENT_ID can still override it if set.
 *
 * Bottom ad slots: create three "Display ads" units in AdSense
 * (Ads → By ad unit → Display ads), then paste each unit's data-ad-slot number below.
 * A slot with an empty ID is simply not rendered.
 */
export const ADSENSE_CLIENT_ID =
  import.meta.env.PUBLIC_ADSENSE_CLIENT_ID?.trim() || "ca-pub-9627643651543998";

// "SORTS_ToolStack_Display_Responsive" unit, reused in all three positions.
// To track each position separately, create two more units and replace slots 2 and 3.
export const BOTTOM_AD_SLOTS: string[] = [
  "8663941038", // Bottom ad 1
  "8663941038", // Bottom ad 2
  "8663941038", // Bottom ad 3
];
