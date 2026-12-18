import { useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Clock3, Compass, MapPin, Navigation, Sun, Ticket, Wallet, Star, Camera, CircleAlert } from "lucide-react";
import { getGetPlaceQueryKey, useCreatePlaceReview, useGetPlace } from "@workspace/api-client-react";
import type { Review } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useUpload } from "@workspace/object-storage-web";
import { usePageMeta } from "@/lib/meta";

const imageSrc = (image: string) => image.startsWith("http") || image.startsWith("/") ? image : `${import.meta.env.BASE_URL}images/${image}`;
const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
const imageUrl = (path: string) => `/api/storage${path}`;

export default function Destination() {
  const { id = "" } = useParams<{ id: string }>();
  const { data, isLoading, isError, refetch } = useGetPlace(id, { query: { enabled: !!id, queryKey: getGetPlaceQueryKey(id) } });
  const { user, isAuthenticated, login } = useAuth();
  const createReview = useCreatePlaceReview();
  const queryClient = useQueryClient();
  const { uploadFile, isUploading, error: uploadError } = useUpload();
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<{ fileName: string; objectPath: string }[]>([]);
  const [formError, setFormError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const place = data?.place;
  usePageMeta(place?.name ?? "Place details", place ? `${place.headline} ${place.area}. Visitor details, directions and local reviews.` : "Useful details and directions for Kochi places.");

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    if (photos.length + incoming.length > 3) { setFormError("You can add up to three photos."); return; }
    for (const file of incoming) {
      if (!acceptedTypes.includes(file.type)) { setFormError("Choose JPEG, PNG or WebP images."); return; }
      if (file.size > 5 * 1024 * 1024) { setFormError("Each image must be 5 MB or smaller."); return; }
    }
    setFormError("");
    for (const file of incoming) {
      const result = await uploadFile(file);
      if (!result) { setFormError("A photo could not be uploaded. Please try again."); return; }
      setPhotos((current) => [...current, { fileName: file.name, objectPath: result.objectPath }]);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const submitReview = (event: FormEvent) => {
    event.preventDefault();
    if (body.trim().length < 1) { setFormError("Add a few words about your visit."); return; }
    setFormError("");
    createReview.mutate({ id, data: { rating, body: body.trim(), objectPaths: photos.map((photo) => photo.objectPath) } }, {
      onSuccess: async () => {
        setSubmitted(true);
        setBody("");
        setPhotos([]);
        await queryClient.invalidateQueries({ queryKey: getGetPlaceQueryKey(id) });
      },
      onError: (error) => setFormError(getErrorMessage(error, "Your review could not be submitted. Please try again.")),
    });
  };

  if (isLoading) return <div className="dx-detail-loading"><div className="dx-skeleton hero" /><div className="dx-skeleton" /></div>;
  if (isError) return <div className="dx-empty page" role="alert"><CircleAlert size={24} /><h3>Place details aren’t available.</h3><p>We couldn’t load this listing. It may have been removed or is temporarily unavailable.</p><div className="dx-empty-actions"><button className="dx-btn ghost" onClick={() => refetch()}>Try again</button><Link href="/" className="dx-btn">Back to discovery</Link></div></div>;
  if (!place || !data) return <div className="dx-empty page" data-testid="state-not-found"><Compass size={26} /><h3>This place wandered off.</h3><p>It isn’t available in the Kochi guide.</p><Link href="/" className="dx-btn">Back to discovery</Link></div>;

  const maps = `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
  const reviews = data.reviews.filter((review) => review.visibility === "published");
  return (
    <article className="dx-detail">
      <section className="dx-hero">
        <img src={imageSrc(place.image)} alt={place.name} style={{ objectPosition: place.imagePosition ?? "center" }} />
        <div className="dx-hero-nav"><Link href="/" className="dx-icon-btn" aria-label="Back to discovery" data-testid="link-back"><ArrowLeft size={17} /></Link></div>
        <div className="dx-hero-title"><span className="dx-kicker lime">{place.area} · Kerala{place.isSample ? " · sample listing" : ""}</span><h1>{place.headline}</h1><p>{place.name}</p></div>
      </section>
      <div className="dx-detail-grid">
        <div className="dx-detail-main">
          {place.isSample && <div className="dx-notice">Sample listing · Details may be illustrative. Confirm local timings and entry information before visiting.</div>}
          <p className="dx-summary">{place.description}</p>
          <section className="dx-sec"><h2>Make a day of it</h2><div className="dx-things">{place.thingsToDo.map((thing, index) => <div className="dx-thing" key={`${thing.title}-${index}`}><span className="dx-num">0{index + 1}</span><b>{thing.title}</b><span>{thing.text}</span></div>)}</div></section>
          <section className="dx-sec dx-reviews" aria-labelledby="reviews-heading">
            <div className="dx-review-head"><div><span className="dx-kicker">From people who went</span><h2 id="reviews-heading">Local notes</h2></div><div className="dx-review-score">{data.averageRating !== null ? <><Star size={16} fill="currentColor" /> <b>{data.averageRating.toFixed(1)}</b></> : <span>No ratings yet</span>}<small>{data.reviewCount} {data.reviewCount === 1 ? "review" : "reviews"}</small></div></div>
            {reviews.length ? <div className="dx-review-list">{reviews.map((review) => <ReviewCard key={review.id} review={review} />)}</div> : <div className="dx-review-empty"><span className="dx-kicker">A page waiting for its first note</span><p>No published reviews yet. Visited? Leave the first useful tip.</p></div>}
          </section>
          <section className="dx-sec dx-review-form-section">
            <span className="dx-kicker">Help the next visitor</span><h2>Leave a local note</h2>
            {!isAuthenticated ? <div className="dx-login-prompt"><p>Sign in to share a rating, a few practical details, or photos from your visit.</p><button className="dx-btn" onClick={login} data-testid="button-login-review">Log in to write a review</button></div>
              : <form className="dx-review-form" onSubmit={submitReview}>
                <label className="dx-label">Your rating</label><div className="dx-stars" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((value) => <button type="button" role="radio" aria-checked={rating === value} aria-label={`${value} ${value === 1 ? "star" : "stars"}`} key={value} onClick={() => setRating(value)} data-testid={`button-rating-${value}`}><Star size={24} fill={value <= rating ? "currentColor" : "none"} /></button>)}
                </div>
                <label className="dx-label" htmlFor="review-body">What should another visitor know?</label><textarea id="review-body" rows={5} maxLength={2000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="A detail that made your visit easier…" data-testid="input-review-body" /><small className="dx-count">{body.length} / 2000</small>
                <div className="dx-photo-row"><div><b>Photos <span>(optional)</span></b><small>JPEG, PNG or WebP · up to 3 images · max 5 MB each</small></div><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={isUploading || photos.length >= 3} onChange={(event) => void handleFiles(event.target.files)} aria-label="Add review photos" data-testid="input-review-photos" /><button type="button" className="dx-btn ghost" onClick={() => fileRef.current?.click()} disabled={isUploading || photos.length >= 3}><Camera size={15} />{isUploading ? "Uploading…" : "Add photos"}</button></div>
                {photos.length > 0 && <div className="dx-uploaded-list" aria-live="polite">{photos.map((photo) => <span key={photo.objectPath}>{photo.fileName}<button type="button" aria-label={`Remove ${photo.fileName}`} onClick={() => setPhotos((list) => list.filter((item) => item.objectPath !== photo.objectPath))}>Remove</button></span>)}</div>}
                {(formError || uploadError) && <p className="dx-form-error" role="alert">{formError || uploadError?.message}</p>}
                {submitted && <p className="dx-success" role="status">Thanks. Your note is live on this place page.</p>}
                <button className="dx-btn" type="submit" disabled={createReview.isPending || isUploading} data-testid="button-submit-review">{createReview.isPending ? "Sending your note…" : "Submit review"}</button>
              </form>}
          </section>
        </div>
        <aside className="dx-detail-side">
          <div className="dx-actions"><a className="dx-action primary" href={maps} target="_blank" rel="noopener noreferrer" data-testid="link-directions"><Navigation size={15} /> Directions</a></div>
          <div className="dx-info-grid"><Info icon={<Clock3 size={13} />} label="Hours" value={place.hours} /><Info icon={<Sun size={13} />} label="Best time" value={place.bestTime} /><Info icon={<Ticket size={13} />} label="Entry" value={place.entryFee} /><Info icon={<Wallet size={13} />} label="Budget" value={place.budget} /><Info icon={<MapPin size={13} />} label="Area" value={place.area} /><Info icon={<Compass size={13} />} label="Getting there" value={place.gettingThere} /></div>
          <div className="dx-coords"><span className="dx-kicker">Coordinates</span><code data-testid="text-coordinates">{place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}</code><p>Directions open Google Maps in a new tab.</p></div>
          {place.isSample && <p className="dx-note">Sample coordinates and visitor information are illustrative. Check details locally before you go.</p>}
        </aside>
      </div>
    </article>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return <article className="dx-review-card">
    <div className="dx-review-author"><span className="dx-review-avatar">{review.authorName.trim().slice(0, 1).toUpperCase()}</span><div><b>{review.authorName}</b><time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</time></div><span className="dx-review-rating"><Star size={13} fill="currentColor" /> {review.rating}</span></div>
    <p>{review.body}</p>
    {review.photos.length > 0 && <div className="dx-review-photos">{[...review.photos].sort((a, b) => a.displayOrder - b.displayOrder).map((photo) => <a key={photo.id} href={imageUrl(photo.objectPath)} target="_blank" rel="noreferrer" aria-label="Open visitor photo"><img src={imageUrl(photo.objectPath)} alt="Visitor-submitted photo" loading="lazy" /></a>)}</div>}
  </article>;
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="dx-info"><span>{icon}{label}</span><b>{value}</b></div>;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return fallback;
}
