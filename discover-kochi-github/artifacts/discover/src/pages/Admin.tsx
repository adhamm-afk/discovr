import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Check, CircleAlert, EyeOff, Pencil, ShieldCheck, Trash2, X } from "lucide-react";
import {
  getListAdminPlacesQueryKey, getListAdminReviewsQueryKey, useListAdminPlaces, useListAdminReviews,
  useModerateAdminReview, useRemoveAdminPlace, useRemoveAdminReviewPhoto, useUpdateAdminPlace, useVerifyAdminPlace,
} from "@workspace/api-client-react";
import type { AdminPlace, PlaceUpdate } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { usePageMeta } from "@/lib/meta";

export default function Admin() {
  usePageMeta("Guide desk", "Manage Kochi place listings and moderate published visitor notes.");
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = !!user?.isAdmin;
  const queryClient = useQueryClient();
  const placesQuery = useListAdminPlaces({ query: { enabled: isAdmin, queryKey: getListAdminPlacesQueryKey() } });
  const reviewsQuery = useListAdminReviews({ query: { enabled: isAdmin, queryKey: getListAdminReviewsQueryKey() } });
  const updatePlace = useUpdateAdminPlace();
  const removePlace = useRemoveAdminPlace();
  const verifyPlace = useVerifyAdminPlace();
  const moderateReview = useModerateAdminReview();
  const removePhoto = useRemoveAdminReviewPhoto();
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const refreshPlaces = () => queryClient.invalidateQueries({ queryKey: getListAdminPlacesQueryKey() });
  const refreshReviews = () => queryClient.invalidateQueries({ queryKey: getListAdminReviewsQueryKey() });
  const runAction = async (id: string, action: () => Promise<unknown>, success: string, refresh: () => Promise<unknown>) => {
    setError(""); setNotice(""); setBusyId(id);
    try { await action(); await refresh(); setNotice(success); }
    catch (reason) { setError(readError(reason)); }
    finally { setBusyId(""); }
  };
  const savePlace = (id: string, data: PlaceUpdate) => runAction(id, async () => {
    await updatePlace.mutateAsync({ id, data });
    setEditing(null);
  }, "Place changes saved.", refreshPlaces);
  const toggleVerified = (place: AdminPlace) => runAction(place.id, () => verifyPlace.mutateAsync({ id: place.id, data: { verified: !place.verifiedAt } }), place.verifiedAt ? "Place marked as needing a fresh check." : "Place verified.", refreshPlaces);
  const deletePlace = (place: AdminPlace) => {
    if (!window.confirm(`Remove “${place.name}” from public discovery?`)) return;
    void runAction(place.id, () => removePlace.mutateAsync({ id: place.id }), "Place removed from the guide.", refreshPlaces);
  };
  const moderate = (id: string, action: "check" | "hide" | "remove") => {
    const confirmation = action === "remove" && !window.confirm("Remove this review from public view?") ;
    if (confirmation) return;
    void runAction(id, () => moderateReview.mutateAsync({ id, data: { action } }), action === "check" ? "Review checked." : action === "hide" ? "Review hidden." : "Review removed.", refreshReviews);
  };
  const deleteReviewPhoto = (id: string) => {
    if (!window.confirm("Remove this photo from the review?")) return;
    void runAction(id, () => removePhoto.mutateAsync({ id }), "Review photo removed.", refreshReviews);
  };

  if (authLoading) return <div className="dx-admin-loading"><div className="dx-skeleton" /><div className="dx-skeleton" /></div>;
  if (!user) return <section className="dx-access"><ShieldCheck size={28} /><span className="dx-kicker">Guide desk</span><h1>Sign in to continue.</h1><p>The guide desk is reserved for approved editors.</p><Link href="/login" className="dx-btn">Log in</Link></section>;
  if (!isAdmin) return <section className="dx-access" role="alert"><CircleAlert size={28} /><span className="dx-kicker">Guide desk</span><h1>Admin access required.</h1><p>Your account doesn’t have permission to manage this guide. If you think this is a mistake, ask a guide administrator.</p><Link href="/" className="dx-btn ghost">Back to discovery</Link></section>;

  return <main className="dx-admin">
    <header className="dx-admin-heading"><div><span className="dx-kicker">Kochi · guide desk</span><h1>Keep the guide useful.</h1><p>Check listing details and care for published visitor notes.</p></div><span className="dx-admin-badge"><ShieldCheck size={15} /> Editor access</span></header>
    {notice && <p className="dx-admin-message success" role="status"><Check size={15} />{notice}<button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={14} /></button></p>}
    {error && <div className="dx-admin-message error" role="alert"><CircleAlert size={16} /><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={14} /></button></div>}
    <section className="dx-admin-section"><div className="dx-admin-section-title"><div><span className="dx-kicker">01 / Listings</span><h2>Place validity & details</h2></div><span>{placesQuery.data?.length ?? 0} listings</span></div>
      {placesQuery.isLoading ? <AdminSkeleton /> : placesQuery.isError ? <QueryError message={readError(placesQuery.error)} onRetry={() => placesQuery.refetch()} /> : placesQuery.data?.length ? <div className="dx-admin-list">{placesQuery.data.map((place) => <article className="dx-admin-place" key={place.id}>
        <div className="dx-admin-place-info"><div className="dx-admin-place-heading"><h3>{place.name}</h3><span className={`dx-status ${place.verifiedAt ? "verified" : ""}`}>{place.verifiedAt ? "Verified" : "Needs a check"}</span>{place.isSample && <span className="dx-status sample">Sample</span>}</div><p>{place.area} · {place.reviewCount} {place.reviewCount === 1 ? "review" : "reviews"} · {place.isActive ? "Active" : "Inactive"}</p><small>{place.headline}</small></div>
        <div className="dx-admin-actions"><button className="dx-admin-button" onClick={() => setEditing(editing === place.id ? null : place.id)} aria-expanded={editing === place.id}><Pencil size={14} />{editing === place.id ? "Close edit" : "Edit"}</button><button className={`dx-admin-button ${place.verifiedAt ? "" : "accent"}`} disabled={busyId === place.id} onClick={() => void toggleVerified(place)}><ShieldCheck size={14} />{place.verifiedAt ? "Mark unchecked" : "Mark verified"}</button><button className="dx-admin-button danger" disabled={busyId === place.id} onClick={() => deletePlace(place)}><Trash2 size={14} />Remove</button></div>
        {editing === place.id && <PlaceEditor place={place} saving={updatePlace.isPending} onCancel={() => setEditing(null)} onSave={(changes) => void savePlace(place.id, changes)} />}
      </article>)}</div> : <div className="dx-admin-empty">No place listings to manage yet.</div>}
    </section>
    <section className="dx-admin-section"><div className="dx-admin-section-title"><div><span className="dx-kicker">02 / Community notes</span><h2>Reviews & photos</h2></div><span>{reviewsQuery.data?.length ?? 0} reviews</span></div>
      {reviewsQuery.isLoading ? <AdminSkeleton /> : reviewsQuery.isError ? <QueryError message={readError(reviewsQuery.error)} onRetry={() => reviewsQuery.refetch()} /> : reviewsQuery.data?.length ? <div className="dx-admin-reviews">{reviewsQuery.data.map((review) => <article className="dx-admin-review" key={review.id}>
        <div className="dx-admin-review-head"><div><h3>{review.authorName} <span>on {review.placeName ?? "a Kochi place"}</span></h3><p>{review.rating} / 5 · {new Date(review.createdAt).toLocaleDateString()} · <span className={`dx-status ${review.visibility}`}>{review.visibility}</span></p></div><div className="dx-admin-actions compact">
          <button className="dx-admin-button" disabled={busyId === review.id} onClick={() => moderate(review.id, "check")}><Check size={14} />Mark checked</button>
          {review.visibility !== "hidden" && <button className="dx-admin-button" disabled={busyId === review.id} onClick={() => moderate(review.id, "hide")}><EyeOff size={14} />Hide</button>}
          <button className="dx-admin-button danger" disabled={busyId === review.id} onClick={() => moderate(review.id, "remove")}><Trash2 size={14} />Remove</button>
        </div></div><p className="dx-admin-review-body">{review.body}</p>
        {review.photos.length > 0 && <div className="dx-admin-photos">{review.photos.map((photo) => <div key={photo.id}><img src={`/api/storage${photo.objectPath}`} alt="Review attachment" /><button className="dx-admin-button danger" disabled={busyId === photo.id} onClick={() => deleteReviewPhoto(photo.id)}><Trash2 size={13} />Remove photo</button></div>)}</div>}
      </article>)}</div> : <div className="dx-admin-empty">No visitor reviews to moderate yet.</div>}
    </section>
  </main>;
}

function PlaceEditor({ place, saving, onCancel, onSave }: { place: AdminPlace; saving: boolean; onCancel: () => void; onSave: (changes: PlaceUpdate) => void }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tips = String(form.get("thingsToDo")).split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const [title, ...rest] = line.split("|");
      return { title: title.trim(), text: rest.join("|").trim() };
    });
    onSave({
      name: String(form.get("name")), area: String(form.get("area")), headline: String(form.get("headline")),
      description: String(form.get("description")), hours: String(form.get("hours")), bestTime: String(form.get("bestTime")),
      entryFee: String(form.get("entryFee")), gettingThere: String(form.get("gettingThere")), budget: String(form.get("budget")),
      latitude: Number(form.get("latitude")), longitude: Number(form.get("longitude")),
      categories: String(form.get("categories")).split(",").map((category) => category.trim()).filter(Boolean),
      thingsToDo: tips, image: String(form.get("image")), imagePosition: String(form.get("imagePosition")) || null,
    });
  };
  return <form className="dx-admin-editor" onSubmit={submit}><div className="dx-editor-fields">
    {([["name", "Place name", place.name], ["area", "Area", place.area], ["headline", "Short headline", place.headline], ["categories", "Categories · comma separated", place.categories.join(", ")], ["budget", "Budget", place.budget], ["hours", "Hours", place.hours], ["bestTime", "Best time", place.bestTime], ["entryFee", "Entry", place.entryFee], ["gettingThere", "Getting there", place.gettingThere], ["latitude", "Latitude", String(place.latitude)], ["longitude", "Longitude", String(place.longitude)], ["image", "Image URL or path", place.image], ["imagePosition", "Image position", place.imagePosition ?? ""] ] as const).map(([name, label, value]) => <label key={name}>{label}<input name={name} defaultValue={value} type={name === "latitude" || name === "longitude" ? "number" : "text"} step={name === "latitude" || name === "longitude" ? "any" : undefined} required={name !== "imagePosition"} /></label>)}
    <label className="wide">Description<textarea name="description" defaultValue={place.description} rows={4} required /></label>
    <label className="wide">Visit ideas · one per line as “Title | practical detail”<textarea name="thingsToDo" defaultValue={place.thingsToDo.map((tip) => `${tip.title} | ${tip.text}`).join("\n")} rows={4} /></label>
  </div><div className="dx-admin-actions"><button className="dx-btn" type="submit" disabled={saving}>{saving ? "Saving…" : "Save place details"}</button><button className="dx-admin-button" type="button" onClick={onCancel}>Cancel</button></div></form>;
}

function AdminSkeleton() { return <div className="dx-admin-skeleton"><div /><div /><div /></div>; }
function QueryError({ message, onRetry }: { message: string; onRetry: () => void }) { return <div className="dx-admin-empty error" role="alert"><CircleAlert size={18} /><div><b>Couldn’t load this admin list.</b><p>{message}</p><button className="dx-admin-button" onClick={onRetry}>Try again</button></div></div>; }
function readError(error: unknown) {
  if (error && typeof error === "object") {
    const candidate = error as { message?: string; status?: number; response?: { status?: number } };
    const status = candidate.status ?? candidate.response?.status;
    if (status === 403 || candidate.message?.includes("403")) return "The server denied this admin action (403). Your permissions may have changed; refresh your access or contact an administrator.";
    if (candidate.message) return candidate.message;
  }
  return "The request could not be completed. Please try again.";
}
