import type { MetadataRoute } from "next";
import { APP_NAME } from "@/lib/brand";

/** Lets a phone keep the app on its home screen. After that it stands in the list of apps to share to, so a message from any chat can be handed to the agent. */
export default function manifest(): MetadataRoute.Manifest {
  const icon = (size: number, purpose: "any" | "maskable") => ({ src: `/icons/${purpose}-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose });
  return {
    name: APP_NAME, short_name: APP_NAME, id: "/", start_url: "/", scope: "/", display: "standalone", background_color: "#f1f7f5", theme_color: "#08775a",
    description: "Explain things so that people really understand, in ten Indian languages.",
    icons: [icon(192, "any"), icon(512, "any"), icon(192, "maskable"), icon(512, "maskable")],
    shortcuts: [{ name: "Let the agent explain it", url: "/agent" }, { name: "My practice", url: "/practice" }],
    share_target: { action: "/agent/in", method: "POST", enctype: "multipart/form-data", params: { title: "title", text: "text", url: "url" } },
  };
}
