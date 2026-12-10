export { default } from "@/components/home/page";

// Rebuild in the background so new schools and changes appear quickly without caching stale empty states.
export const dynamic = "force-dynamic";
export const revalidate = 0;
