export { default } from "@/components/home/page";

// Rebuild this page in the background at most every 60 s, so a visitor never waits for the backend.
export const revalidate = 60;
