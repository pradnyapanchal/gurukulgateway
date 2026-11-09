export { default } from "@/components/home/page";

// Serve a cached copy; rebuild it in the background every 5 minutes (VidyaVista does the same every 60 s).
// Build this page once, serve it from the CDN, and rebuild it in the background every 5 minutes.
// force-static makes this true even if a data fetch is not cacheable (otherwise the page renders on every visit
// and the visitor sees the loader while the server waits for the backend).
export const dynamic = "force-static";
export const revalidate = 300;
