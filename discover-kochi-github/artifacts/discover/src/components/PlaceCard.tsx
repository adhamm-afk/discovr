import { Link } from "wouter";
import { MapPin, Star, ArrowUpRight } from "lucide-react";
import type { PlaceSummary } from "@workspace/api-client-react";

const imageSrc = (image: string) => image.startsWith("http") || image.startsWith("/") ? image : `${import.meta.env.BASE_URL}images/${image}`;
export const fmtKm = (km: number) => (km < 10 ? km.toFixed(1) : Math.round(km).toString()) + " km";

export function PlaceCard({ place, distance, index = 0 }: { place: PlaceSummary; distance: number; index?: number }) {
  return (
    <Link href={`/destinations/${place.id}`} className="dx-card" style={{ animationDelay: `${index * 45}ms` }} data-testid={`card-place-${place.id}`}>
      <div className="dx-card-img">
        <img src={imageSrc(place.image)} alt={place.name} style={{ objectPosition: place.imagePosition ?? "center" }} loading="lazy" />
        <span className="dx-budget">{place.budget}</span>
        {place.isSample && <span className="dx-sample-stamp">SAMPLE</span>}
      </div>
      <div className="dx-card-body">
        <div className="dx-card-top">
          <h3>{place.name}</h3>
          <span className="dx-card-arrow-wrap"><ArrowUpRight size={15} className="dx-card-arrow" /></span>
        </div>
        <p className="dx-card-headline">{place.headline}</p>
        <div className="dx-card-tags">
          {place.categories.slice(0, 3).map((cat) => (
            <span key={cat} className="dx-card-tag">{cat}</span>
          ))}
        </div>
        <div className="dx-card-foot">
          <div className="dx-card-meta">
            <MapPin size={12} /> <span>{place.area}</span> <span aria-hidden="true">·</span> <strong>{fmtKm(distance)}</strong>
          </div>
          {place.averageRating !== null && (
            <div className="dx-rating-line">
              <Star size={12} fill="currentColor" /> {place.averageRating.toFixed(1)} <span>({place.reviewCount})</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
