import { Link } from "wouter";
import { Compass } from "lucide-react";
import { usePageMeta } from "@/lib/meta";

export default function NotFound() {
  usePageMeta("Off the map", "This page isn't part of Discover.");
  return (
    <div className="dx-empty page">
      <Compass size={26} />
      <h3>Off the map.</h3>
      <p>This path doesn't lead anywhere in the sample.</p>
      <Link href="/" className="dx-btn">Back to discovery</Link>
    </div>
  );
}
