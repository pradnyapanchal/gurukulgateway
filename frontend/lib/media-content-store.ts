import { PRESS } from "@/components/home/data";
import type {
  Article,
  ParentStory,
  PressItem,
  SchoolType,
  VideoItem,
} from "@/components/home/types";

export type MediaSortOrder = "popular" | "views" | "curated";

export interface MediaSettings {
  displayMode: MediaSortOrder;
  activeTypeTab: SchoolType | "All";
}

const STORAGE_KEY_VIDEOS = "gg_media_videos_v1";
const STORAGE_KEY_STORIES = "gg_media_stories_v1";
const STORAGE_KEY_PRESS = "gg_media_press_v1";
const STORAGE_KEY_NEWS = "gg_media_news_v1";
const STORAGE_KEY_SETTINGS = "gg_media_settings_v1";

export function getStoredVideos(): VideoItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VIDEOS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function saveStoredVideos(items: VideoItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_VIDEOS, JSON.stringify(items));
    window.dispatchEvent(new Event("gg-media-updated"));
  } catch {}
}

export function getStoredStories(): ParentStory[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STORIES);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function saveStoredStories(items: ParentStory[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_STORIES, JSON.stringify(items));
    window.dispatchEvent(new Event("gg-media-updated"));
  } catch {}
}

export function getStoredPress(): PressItem[] {
  if (typeof window === "undefined") return [...PRESS];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PRESS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [...PRESS];
}

export function saveStoredPress(items: PressItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_PRESS, JSON.stringify(items));
    window.dispatchEvent(new Event("gg-media-updated"));
  } catch {}
}

export function getStoredNews(): Article[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NEWS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function saveStoredNews(items: Article[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_NEWS, JSON.stringify(items));
    window.dispatchEvent(new Event("gg-media-updated"));
  } catch {}
}

export function getStoredMediaSettings(): MediaSettings {
  if (typeof window === "undefined") {
    return { displayMode: "popular", activeTypeTab: "Boarding School" };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { displayMode: "popular", activeTypeTab: "Boarding School" };
}

export function saveStoredMediaSettings(settings: MediaSettings) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    window.dispatchEvent(new Event("gg-media-updated"));
  } catch {}
}

const MEDIA_API_URL =
  typeof window !== "undefined"
    ? "/api"
    : ((process.env.BACKEND_URL ? `${process.env.BACKEND_URL.replace(/\/+$/, "")}/api` : "") ||
        process.env.NEXT_PUBLIC_API_URL ||
        "http://127.0.0.1:8005/api").replace(/\/+$/, "");

let _mediaFetchPromise: Promise<{
  videos: VideoItem[];
  stories: ParentStory[];
  press: PressItem[];
  settings: MediaSettings;
}> | null = null;

export async function fetchSiteMediaFromApi(bust = false): Promise<{
  videos: VideoItem[];
  stories: ParentStory[];
  press: PressItem[];
  settings: MediaSettings;
}> {
  if (!bust && _mediaFetchPromise) return _mediaFetchPromise;
  const run = (async () => {
    try {
      const url = `${MEDIA_API_URL}/site/media${bust ? `?_t=${Date.now()}` : ""}`;
      const res = await fetch(url, bust ? { cache: "no-store" } : undefined);
      if (res.ok) {
        const json = await res.json();
        const d = json?.data;
        if (d) {
          if (Array.isArray(d.videos)) saveStoredVideos(d.videos);
          if (Array.isArray(d.stories)) saveStoredStories(d.stories);
          if (Array.isArray(d.press)) saveStoredPress(d.press);
          if (d.settings && typeof d.settings === "object") {
            saveStoredMediaSettings(d.settings);
          }
        }
      }
    } catch {}
    return {
      videos: getStoredVideos(),
      stories: getStoredStories(),
      press: getStoredPress(),
      settings: getStoredMediaSettings(),
    };
  })();
  if (!bust) _mediaFetchPromise = run;
  return run;
}
