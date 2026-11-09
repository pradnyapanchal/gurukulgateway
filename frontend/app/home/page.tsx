export { default } from "@/components/home/page";

// Rebuild at most every 60 s in the background, so visitors never wait on the backend.
export const revalidate = 60;
