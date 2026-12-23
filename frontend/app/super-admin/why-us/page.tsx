"use client";

import { useEffect, useState } from "react";
import {
  Badge,
  btn,
  btnDanger,
  btnPrimary,
  Card,
  input,
  PageHeader,
} from "@/components/admin/ui";
import type {
  ParentStory,
  PressItem,
  SchoolType,
  VideoItem,
} from "@/components/home/types";
import {
  fetchSiteMediaFromApi,
  getStoredMediaSettings,
  getStoredPress,
  getStoredStories,
  getStoredVideos,
  saveStoredMediaSettings,
  saveStoredPress,
  saveStoredStories,
  saveStoredVideos,
  type MediaSettings,
} from "@/lib/media-content-store";
import { api } from "@/lib/admin-api";

const SCHOOL_TYPES: SchoolType[] = [
  "Boarding School",
  "Day School",
  "Play School",
];

export default function WhyUsSuperAdminPage() {
  const [tab, setTab] = useState<"videos" | "stories" | "press" | "settings">(
    "videos",
  );
  const [filterType, setFilterType] = useState<SchoolType | "All">("All");

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [stories, setStories] = useState<ParentStory[]>([]);
  const [press, setPress] = useState<PressItem[]>([]);
  const [settings, setSettings] = useState<MediaSettings>({
    displayMode: "popular",
    activeTypeTab: "All",
  });
  const [msg, setMsg] = useState("");

  const refresh = () => {
    setVideos(getStoredVideos());
    setStories(getStoredStories());
    setPress(getStoredPress());
    setSettings(getStoredMediaSettings());
    fetchSiteMediaFromApi().then((d) => {
      setVideos(d.videos);
      setStories(d.stories);
      setPress(d.press);
      setSettings(d.settings);
    });
  };

  const syncToDb = (payload: {
    videos?: VideoItem[];
    stories?: ParentStory[];
    press?: PressItem[];
    settings?: MediaSettings;
  }) => {
    api("/admin/site/media", "POST", payload).catch(() => {});
  };

  useEffect(() => {
    refresh();
  }, []);

  const notify = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3000);
  };

  // Video Actions
  const togglePopularVideo = (idx: number) => {
    const target = videos[idx];
    if (!target) return;
    const updated = [...videos];
    updated[idx] = { ...target, isPopular: !target.isPopular };
    setVideos(updated);
    saveStoredVideos(updated);
    syncToDb({ videos: updated });
    notify("Updated video popular status");
  };

  const deleteVideo = (idx: number) => {
    if (!confirm("Are you sure you want to remove this video?")) return;
    const updated = videos.filter((_, i) => i !== idx);
    setVideos(updated);
    saveStoredVideos(updated);
    syncToDb({ videos: updated });
    notify("Video removed");
  };

  const [newVideo, setNewVideo] = useState<Partial<VideoItem>>({
    name: "",
    place: "",
    schoolType: "Boarding School",
    category: "Campus Tour",
    views: 15000,
    isPopular: false,
    youtubeId: "",
    videoUrl: "",
    videoFormat: "mp4",
  });
  const [videoHeading, setVideoHeading] = useState("Campus tours & student life");
  const [videoSubtitle, setVideoSubtitle] = useState(
    "Virtual campus walkthroughs and student life videos across Boarding, Day, and Play schools."
  );

  useEffect(() => {
    api<{ brand?: { sections?: Record<string, { title?: string; subtitle?: string }> }; data?: { brand?: { sections?: Record<string, { title?: string; subtitle?: string }> } } }>("/super-admin/site-brand")
      .then((res) => {
        const b = res?.data?.brand || res?.brand;
        const sec = b?.sections?.why_us_videos;
        if (sec?.title) setVideoHeading(sec.title);
        if (sec?.subtitle) setVideoSubtitle(sec.subtitle);
      })
      .catch(() => {});
  }, []);

  const saveVideoHeading = async () => {
    try {
      const curRes = await api<{ brand?: Record<string, unknown>; data?: { brand?: Record<string, unknown> } }>("/super-admin/site-brand");
      const curBrand = (curRes?.data?.brand || curRes?.brand || {}) as Record<string, unknown>;
      const curSections = ((curBrand.sections as Record<string, unknown>) || {}) as Record<string, unknown>;
      await api("/super-admin/site-brand", "PUT", {
        ...curBrand,
        publish: true,
        sections: {
          ...curSections,
          why_us_videos: { enabled: true, title: videoHeading, subtitle: videoSubtitle },
        },
      });
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel("gg_site_brand_sync");
        ch.postMessage({ type: "refresh", ts: Date.now() });
        ch.close();
      }
      localStorage.setItem("gg_site_brand_ts", String(Date.now()));
      notify("Homepage video section heading & description published live!");
    } catch {
      notify("Saved locally (connect backend to publish globally).");
    }
  };

  const extractYoutubeId = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const m = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
    return m?.[1] || "";
  };

  const addVideo = () => {
    if (!newVideo.name || !newVideo.place) {
      alert("Please provide school/video title and location");
      return;
    }
    const rawUrl = (newVideo.videoUrl || newVideo.youtubeId || "").trim();
    const ytId = extractYoutubeId(rawUrl);
    const isYt = Boolean(ytId) || /youtube\.com|youtu\.be/i.test(rawUrl);
    const item: VideoItem = {
      name: newVideo.name,
      place: newVideo.place,
      schoolType: (newVideo.schoolType as SchoolType) || "Boarding School",
      category: newVideo.category || "Campus Tour",
      videoType: newVideo.category || "Campus Tour",
      views: Number(newVideo.views) || 12000,
      isPopular: Boolean(newVideo.isPopular),
      youtubeId: isYt ? ytId || undefined : undefined,
      videoUrl: rawUrl || undefined,
      videoFormat: isYt ? "youtube" : "mp4",
      fallbackColor: "#1b3f9c",
    };
    const updated = [item, ...videos];
    setVideos(updated);
    saveStoredVideos(updated);
    syncToDb({ videos: updated });
    setNewVideo({
      name: "",
      place: "",
      schoolType: "Boarding School",
      category: "Campus Tour",
      views: 15000,
      isPopular: false,
      youtubeId: "",
      videoUrl: "",
      videoFormat: "mp4",
    });
    notify("New video added & synced!");
  };

  // Story Actions
  const deleteStory = (id: number) => {
    if (!confirm("Remove this parent story?")) return;
    const updated = stories.filter((s) => s.id !== id);
    setStories(updated);
    saveStoredStories(updated);
    syncToDb({ stories: updated });
    notify("Parent story removed");
  };

  const [newStory, setNewStory] = useState<Partial<ParentStory>>({
    parentName: "",
    city: "",
    school: "",
    schoolType: "Boarding School",
    quote: "",
    duration: "2:10",
  });

  const addStory = () => {
    if (!newStory.parentName || !newStory.quote || !newStory.school) {
      alert("Please fill in parent name, school, and quote");
      return;
    }
    const item: ParentStory = {
      id: Date.now(),
      parentName: newStory.parentName,
      city: newStory.city || "India",
      school: newStory.school,
      schoolType: (newStory.schoolType as SchoolType) || "Boarding School",
      quote: newStory.quote,
      duration: newStory.duration || "2:00",
      from: "#3b5bdb",
      to: "#1c2f7a",
      rating: 5,
    };
    const updated = [item, ...stories];
    setStories(updated);
    saveStoredStories(updated);
    syncToDb({ stories: updated });
    setNewStory({
      parentName: "",
      city: "",
      school: "",
      schoolType: "Boarding School",
      quote: "",
      duration: "2:10",
    });
    notify("New parent story added!");
  };

  // Press Actions
  const deletePress = (idx: number) => {
    if (!confirm("Remove this press item?")) return;
    const updated = press.filter((_, i) => i !== idx);
    setPress(updated);
    saveStoredPress(updated);
    syncToDb({ press: updated });
    notify("Press coverage item removed");
  };

  const [newPress, setNewPress] = useState<Partial<PressItem>>({
    outlet: "",
    tag: "Education & Society",
    text: "",
    url: "https://",
  });

  const addPress = () => {
    if (!newPress.outlet || !newPress.text) {
      alert("Please fill in outlet and text");
      return;
    }
    const item: PressItem = {
      outlet: newPress.outlet,
      tag: newPress.tag || "Education & Society",
      text: newPress.text,
      url: newPress.url || "https://",
    };
    const updated = [item, ...press];
    setPress(updated);
    saveStoredPress(updated);
    syncToDb({ press: updated });
    setNewPress({
      outlet: "",
      tag: "Education & Society",
      text: "",
      url: "https://",
    });
    notify("Press item added!");
  };

  // Settings
  const saveSettings = (patch: Partial<MediaSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveStoredMediaSettings(next);
    syncToDb({ settings: next });
    notify("Homepage media settings updated!");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Why Us, Videos & Parent Stories Manager"
        subtitle="Control homepage YouTube campus tours, parent stories, and display settings for Boarding, Day, and Play schools."
      />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
          ✓ {msg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("videos")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "videos" ?
              "bg-[#0e1f4d] text-white"
            : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          Campus Videos ({videos.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("stories")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "stories" ?
              "bg-[#0e1f4d] text-white"
            : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          Parent Stories ({stories.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "settings" ?
              "bg-[#0e1f4d] text-white"
            : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          Display Settings
        </button>
      </div>

      {/* Tab: Videos */}
      {tab === "videos" && (
        <div className="space-y-6">
          <Card>
            <h3 className="font-bold text-[#0e1f4d] text-base mb-3">
              Add New Campus Tour Video
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  School Name
                </label>
                <input
                  className={input}
                  placeholder="e.g. The Doon School"
                  value={newVideo.name}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Location (City, State)
                </label>
                <input
                  className={input}
                  placeholder="e.g. Dehradun, Uttarakhand"
                  value={newVideo.place}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, place: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  School Type
                </label>
                <select
                  className={input}
                  value={newVideo.schoolType}
                  onChange={(e) =>
                    setNewVideo({
                      ...newVideo,
                      schoolType: e.target.value as SchoolType,
                    })
                  }
                >
                  {SCHOOL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Video Category
                </label>
                <select
                  className={input}
                  value={newVideo.category || "Campus Tour"}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, category: e.target.value })
                  }
                >
                  <option value="Campus Tour">Campus Tour</option>
                  <option value="Student Life">Student Life</option>
                  <option value="Hostel Walkthrough">Hostel Walkthrough</option>
                  <option value="Sports & Facilities">Sports &amp; Facilities</option>
                  <option value="Academics">Academics</option>
                  <option value="Principal Explainer">Principal Explainer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  YouTube URL / ID or Direct MP4 Video URL
                </label>
                <input
                  className={input}
                  placeholder="Paste YouTube URL/ID or MP4 URL"
                  value={newVideo.videoUrl || newVideo.youtubeId || ""}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, videoUrl: e.target.value, youtubeId: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Or Upload Video File (MP4 / WebM / MOV)
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-blue-700 hover:file:bg-blue-100"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        setNewVideo((prev) => ({
                          ...prev,
                          videoUrl: reader.result as string,
                          videoFormat: "mp4",
                          youtubeId: "",
                        }));
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Homepage Video Section Heading &amp; Description
                </label>
                <div className="flex flex-col gap-2">
                  <input
                    className={input}
                    value={videoHeading}
                    onChange={(e) => setVideoHeading(e.target.value)}
                    placeholder="Campus tours & student life"
                  />
                  <div className="flex gap-2">
                    <input
                      className={input}
                      value={videoSubtitle}
                      onChange={(e) => setVideoSubtitle(e.target.value)}
                      placeholder="Section description"
                    />
                    <button
                      type="button"
                      onClick={() => void saveVideoHeading()}
                      className="shrink-0 rounded-lg bg-[#0e1f4d] px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Save Heading
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Approx. Views
                </label>
                <input
                  type="number"
                  className={input}
                  placeholder="e.g. 25000"
                  value={newVideo.views}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, views: Number(e.target.value) })
                  }
                />
              </div>
              <div className="flex items-center gap-4 pt-6">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newVideo.isPopular}
                    onChange={(e) =>
                      setNewVideo({ ...newVideo, isPopular: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-[#3441d6]"
                  />
                  Mark as Popular / Most Viewed
                </label>
                <button
                  type="button"
                  onClick={addVideo}
                  className={`${btnPrimary} ml-auto`}
                >
                  Add Video
                </button>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0e1f4d] text-base">
                Campus Tour Videos on Homepage
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Filter type:</span>
                {(["All", ...SCHOOL_TYPES] as (SchoolType | "All")[]).map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFilterType(t)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        filterType === t ?
                          "bg-[#0e1f4d] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {t}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="pb-3">School Name</th>
                    <th className="pb-3">Location</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Views</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {videos
                    .filter(
                      (v) =>
                        filterType === "All" || v.schoolType === filterType,
                    )
                    .map((v, i) => (
                      <tr key={`${v.name}-${i}`} className="hover:bg-slate-50/60">
                        <td className="py-3 font-semibold text-[#0e1f4d]">
                          {v.name}
                        </td>
                        <td className="py-3 text-slate-600">{v.place}</td>
                        <td className="py-3">
                          <Badge value={v.schoolType || "Boarding School"} />
                        </td>
                        <td className="py-3 text-slate-600">
                          {v.views ? `${(v.views / 1000).toFixed(1)}k` : "12.5k"}
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => togglePopularVideo(i)}
                            className={`rounded px-2 py-0.5 text-xs font-bold cursor-pointer ${
                              v.isPopular ?
                                "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                            }`}
                          >
                            {v.isPopular ? "★ Popular" : "Standard"}
                          </button>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteVideo(i)}
                            className={btnDanger}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Parent Stories */}
      {tab === "stories" && (
        <div className="space-y-6">
          <Card>
            <h3 className="font-bold text-[#0e1f4d] text-base mb-3">
              Add Parent Experience / Story
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Parent Name(s)
                </label>
                <input
                  className={input}
                  placeholder="e.g. Dr. Rajesh & Meena Verma"
                  value={newStory.parentName}
                  onChange={(e) =>
                    setNewStory({ ...newStory, parentName: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  City
                </label>
                <input
                  className={input}
                  placeholder="e.g. Hyderabad"
                  value={newStory.city}
                  onChange={(e) =>
                    setNewStory({ ...newStory, city: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  School Name
                </label>
                <input
                  className={input}
                  placeholder="e.g. Oakridge International School"
                  value={newStory.school}
                  onChange={(e) =>
                    setNewStory({ ...newStory, school: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  School Type
                </label>
                <select
                  className={input}
                  value={newStory.schoolType}
                  onChange={(e) =>
                    setNewStory({
                      ...newStory,
                      schoolType: e.target.value as SchoolType,
                    })
                  }
                >
                  {SCHOOL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Quote / Story Summary
                </label>
                <input
                  className={input}
                  placeholder="Parent's perspective on admissions, verified fees, campus life..."
                  value={newStory.quote}
                  onChange={(e) =>
                    setNewStory({ ...newStory, quote: e.target.value })
                  }
                />
              </div>
              <div className="md:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={addStory}
                  className={btnPrimary}
                >
                  Add Parent Story
                </button>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-[#0e1f4d] text-base mb-4">
              Current Parent Stories
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stories.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200 p-4 bg-white flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-[#0e1f4d]">
                        {s.parentName}
                      </span>
                      <Badge value={s.schoolType || "Boarding School"} />
                    </div>
                    <p className="text-xs text-slate-500 mb-2">
                      {s.school} · {s.city}
                    </p>
                    <p className="text-sm text-slate-700 italic">
                      “{s.quote}”
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => deleteStory(s.id)}
                      className={btnDanger}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Press */}
      {tab === "press" && (
        <div className="space-y-6">
          <Card>
            <h3 className="font-bold text-[#0e1f4d] text-base mb-3">
              Add Press / News Outlet Coverage
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Media Outlet
                </label>
                <input
                  className={input}
                  placeholder="e.g. The Times of India / NDTV"
                  value={newPress.outlet}
                  onChange={(e) =>
                    setNewPress({ ...newPress, outlet: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Tag
                </label>
                <input
                  className={input}
                  placeholder="e.g. Education & Society"
                  value={newPress.tag}
                  onChange={(e) =>
                    setNewPress({ ...newPress, tag: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Article Link
                </label>
                <input
                  className={input}
                  placeholder="https://..."
                  value={newPress.url}
                  onChange={(e) =>
                    setNewPress({ ...newPress, url: e.target.value })
                  }
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Headline / Excerpt
                </label>
                <input
                  className={input}
                  placeholder="Coverage snippet regarding admissions, ranking, or boarding education..."
                  value={newPress.text}
                  onChange={(e) =>
                    setNewPress({ ...newPress, text: e.target.value })
                  }
                />
              </div>
              <div className="md:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={addPress}
                  className={btnPrimary}
                >
                  Add Press Coverage
                </button>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-[#0e1f4d] text-base mb-4">
              Press Articles on Homepage
            </h3>
            <div className="space-y-3">
              {press.map((p, i) => (
                <div
                  key={`${p.outlet}-${i}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-4 bg-white"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#0e1f4d]">
                        {p.outlet}
                      </span>
                      <Badge value={p.tag} />
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{p.text}</p>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#3441d6] hover:underline mt-1 inline-block"
                    >
                      {p.url}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePress(i)}
                    className={btnDanger}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Settings */}
      {tab === "settings" && (
        <Card>
          <h3 className="font-bold text-[#0e1f4d] text-base mb-4">
            Homepage Why Us Display Settings
          </h3>
          <div className="space-y-4 max-w-lg">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Default Sort Order for Videos
              </label>
              <select
                className={input}
                value={settings.displayMode}
                onChange={(e) =>
                  saveSettings({
                    displayMode: e.target.value as "popular" | "views" | "curated",
                  })
                }
              >
                <option value="popular">Most Popular (Marked by Admin)</option>
                <option value="views">Most Viewed (Highest View Count First)</option>
                <option value="curated">Curated Order</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Default School Type Tab
              </label>
              <select
                className={input}
                value={settings.activeTypeTab}
                onChange={(e) =>
                  saveSettings({
                    activeTypeTab: e.target.value as SchoolType | "All",
                  })
                }
              >
                <option value="All">All School Types</option>
                <option value="Boarding School">Boarding School</option>
                <option value="Day School">Day School</option>
                <option value="Play School">Play School</option>
              </select>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  if (confirm("Reset videos and stories to system defaults?")) {
                    localStorage.removeItem("gg_media_videos_v1");
                    localStorage.removeItem("gg_media_stories_v1");
                    localStorage.removeItem("gg_media_press_v1");
                    localStorage.removeItem("gg_media_settings_v1");
                    refresh();
                    notify("Reset to defaults!");
                  }
                }}
                className={btn}
              >
                Reset to Default Data
              </button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
