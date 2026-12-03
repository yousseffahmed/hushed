import type { Metadata, Viewport } from "next";
import { SecretGarden } from "@/components/secret-garden/SecretGarden";
import "./garden.css";

export const metadata: Metadata = { title: "yushef", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function SecretGardenPage() {
  return <SecretGarden />;
}
