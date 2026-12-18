import { useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Compass, MapPin, RotateCcw, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useListPlaces } from "@workspace/api-client-react";
import type { PlaceSummary } from "@workspace/api-client-react";
import { usePageMeta } from "@/lib/meta";
import { PlaceCard } from "@/components/PlaceCard";

const ORIGIN = { lat: 9.9312, lng: 76.2673 };
const NEARBY_MAX_KM = 30;
const imageSrc = (image: string) => image.startsWith("http") || image.startsWith("/") ? image : `${import.meta.env.BASE_URL}images/${image}`;

function distanceKm(place: PlaceSummary) {
  const radians = (n: number) => n * Math.PI / 180;
  const dLat = radians(place.latitude - ORIGIN.lat);
  const dLng = radians(place.longitude - ORIGIN.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(ORIGIN.lat)) * Math.cos(radians(place.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function Discovery() {
  usePageMeta("Find your kind of day in Kochi", "A local field guide to useful places, practical visit details and directions around Kochi.");
  const { data: places, isLoading, isError, refetch } = useListPlaces();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const [radius, setRadius] = useState(15);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set((places ?? []).flatMap((place) => place.categories))).sort()],
    [places],
  );

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (places ?? [])
      .map((place) => ({ ...place, distanceKm: distanceKm(place) }))
      .filter((place) => category === "All" || place.categories.includes(category))
      .filter((place) => place.distanceKm <= radius)
      .filter((place) => !term || [place.name, place.area, place.headline, place.description, ...place.categories].join(" ").toLowerCase().includes(term))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [places, q, category, radius]);

  const spotlight = (places ?? []).find((place) => !place.isSample) ?? (places ?? [])[0];
  const hasActiveFilters = Boolean(q.trim()) || category !== "All" || radius !== 15;
  const reset = () => { setQ(""); setCategory("All"); setRadius(15); };

  return (
    <div className="dx-home">
      {/* Immersive Full-Width Scenic Hero */}
      <section className="dx-stage" aria-label="Kochi spotlight">
        <img
          className="dx-stage-bg"
          src={spotlight ? imageSrc(spotlight.image) : `${import.meta.env.BASE_URL}images/kochi-fishing-nets.jpg`}
          alt={spotlight ? spotlight.name : "Kochi backwaters at golden hour"}
          style={{ objectPosition: spotlight?.imagePosition ?? "center" }}
        />
        <div className="dx-stage-scrim" />

        <div className="dx-stage-top">
          <span className="dx-stage-pill">
            <Compass size={13} /> Kochi Field Guide · Kerala
          </span>
          <span className="dx-stage-pill soft">
            <MapPin size={13} /> {(places ?? []).length || 7} curated spots · Central Kochi
          </span>
        </div>

        <div className="dx-stage-body">
          <div className="dx-stage-copy">
            <h1>Find your kind<br className="dx-hide-sm" /> of day in Kochi.</h1>
            <p>Curated local spots, practical visit details, and one-tap Google Maps directions across the harbour and backwaters.</p>
          </div>

          {spotlight && (
            <Link href={`/destinations/${spotlight.id}`} className="dx-spotlight-glass" data-testid="link-featured">
              <div className="dx-spotlight-meta">
                <span className="dx-spotlight-tag">
                  <Sparkles size={11} /> {spotlight.isSample ? "Sample spotlight" : "Local pick"}
                </span>
                <span className="dx-spotlight-area">{spotlight.area}</span>
              </div>
              <h2>{spotlight.headline}</h2>
              <p>{spotlight.name}</p>
              <div className="dx-spotlight-foot">
                <span>Open place guide</span>
                <span className="dx-spotlight-arrow"><ArrowRight size={15} /></span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Organized Floating Frosted-Glass Filter Bar */}
      <section className="dx-dock" aria-label="Discovery filters">
        <div className="dx-dock-row">
          <label className="dx-search" htmlFor="place-search">
            <Search size={16} />
            <input
              id="place-search"
              type="search"
              placeholder="Search places, areas, or moods (e.g. Fort Kochi, food, sunset)…"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              data-testid="input-search"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" data-testid="button-clear-search">
                <X size={14} />
              </button>
            )}
          </label>

          <div className="dx-dock-control">
            <span className="dx-dock-label"><SlidersHorizontal size={13} /> Distance</span>
            <div className="dx-radius">
              <input
                type="range"
                min={2}
                max={NEARBY_MAX_KM}
                value={radius}
                onChange={(event) => setRadius(Number(event.target.value))}
                aria-label="Search radius in kilometres"
                data-testid="input-radius"
              />
              <strong>{radius} km</strong>
            </div>
          </div>

          <div className="dx-dock-origin dx-hide-sm">
            <MapPin size={14} />
            <div>
              <strong>Kochi, Kerala</strong>
              <small>From central Kochi</small>
            </div>
          </div>
        </div>

        <div className="dx-dock-cats">
          <div className="dx-cats">
            {categories.map((item) => (
              <button
                key={item}
                className={`dx-chip ${category === item ? "on" : ""}`}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                data-testid={`button-category-${item.toLowerCase()}`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="dx-dock-summary">
            <span className="dx-count-pill" data-testid="text-result-count">
              {String(results.length).padStart(2, "0")} {results.length === 1 ? "place" : "places"}
            </span>
            {hasActiveFilters && (
              <button type="button" className="dx-reset-link" onClick={reset}>
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Organized Places Section */}
      <section className="dx-results" aria-label="Place listings">
        <div className="dx-head flush">
          <div>
            <span className="dx-kicker">Explore Kochi</span>
            <h2>{category === "All" ? "Places worth the detour" : `${category} around Kochi`}</h2>
            <p>Sorted by nearest distance within {radius} km of central Kochi</p>
          </div>
        </div>

        {isLoading ? (
          <div className="dx-grid" aria-label="Loading places">
            {[0, 1, 2].map((item) => <div className="dx-skeleton" key={item}><i /><b /><span /></div>)}
          </div>
        ) : isError ? (
          <div className="dx-empty" role="alert">
            <MapPin size={24} />
            <h3>The guide is taking a moment.</h3>
            <p>We couldn’t load Kochi places just now.</p>
            <button className="dx-btn ghost" onClick={() => refetch()} data-testid="button-retry-places">Try again</button>
          </div>
        ) : results.length ? (
          <div className="dx-grid">
            {results.map((place, index) => (
              <PlaceCard key={place.id} place={place} distance={place.distanceKm} index={index} />
            ))}
          </div>
        ) : (
          <div className="dx-empty" data-testid="state-empty">
            <Search size={22} />
            <h3>Nothing in this circle yet.</h3>
            <p>Try widening the distance, changing your search, or choosing another category.</p>
            <button className="dx-btn" onClick={reset} data-testid="button-reset-filters">Reset filters</button>
          </div>
        )}

        <div className="dx-guide-note">
          <span>FIELD NOTE 01</span>
          <p>Distances are straight-line estimates from central Kochi. Sample listings are clearly marked; confirm local timings and entry details before setting out.</p>
        </div>
      </section>
    </div>
  );
}
