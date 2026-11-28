"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const MAX_PHOTOS = 10;
const BUCKET = "item-images";
const CATEGORIES = ["Electronics", "Fashion", "Home & Living", "Books", "Sports", "Tickets & Vouchers", "Other"];

type Photo = { file: File; preview: string };

export default function AddItemForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [dragging, setDragging] = useState(false);
  const [what, setWhat] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Free the object URLs used for thumbnails when they're no longer shown.
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const images = Array.from(list).filter((f) => f.type.startsWith("image/"));
    setPhotos((prev) => {
      const room = MAX_PHOTOS - prev.length;
      const added = images.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }));
      return [...prev, ...added];
    });
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (photos.length === 0) {
      setError("Please add at least one photo.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();

    const { data: userData, error: userError } = await supabase.auth.getUser();
    const user = userData?.user;
    // Anonymous sessions: the typed email lives in user_metadata, not user.email.
    const sellerEmail = (user?.user_metadata?.email as string | undefined) ?? user?.email;
    if (userError || !user || !sellerEmail) {
      setSubmitting(false);
      setError("Your session has expired. Please log in again.");
      return;
    }

    // 1. Upload each image, collect public URLs.
    const imageUrls: string[] = [];
    for (const { file } of photos) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });

      if (uploadError) {
        setSubmitting(false);
        setError(`Photo upload failed: ${uploadError.message}`);
        return;
      }

      imageUrls.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    }

    // 2. Insert the item row.
    const { error: insertError } = await supabase.from("items").insert({
      what: what.trim(),
      price: Number(price),
      category,
      description: description.trim(),
      contact: contact.trim(),
      image_urls: imageUrls,
      seller_email: sellerEmail,
    });

    if (insertError) {
      setSubmitting(false);
      setError(`Could not save listing: ${insertError.message}`);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="add-layout">
      {/* Left: photos */}
      <section className="panel">
        <div
          className={`dropzone${dragging ? " dropzone-active" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.5-3.5L9 20" />
          </svg>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => fileInput.current?.click()}
            disabled={photos.length >= MAX_PHOTOS}
          >
            Select photos
          </button>
          <p className="dropzone-text">or drag photos here</p>
          <p className="dropzone-sub">(Up to {MAX_PHOTOS} photos)</p>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <p className="tip">Tip: the first photo is used as the cover.</p>

        {photos.length > 0 && (
          <div className="thumbs">
            {photos.map((p, i) => (
              <div key={p.preview} className="thumb">
                {i === 0 && <span className="thumb-cover">COVER</span>}
                <img src={p.preview} alt={`Photo ${i + 1}`} />
                <button
                  type="button"
                  className="thumb-remove"
                  onClick={() => removePhoto(i)}
                  aria-label={`Remove photo ${i + 1}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Right: details */}
      <section className="panel panel-form">
        <label className="field">
          <span className="field-label">Category</span>
          <select required value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="" disabled>
              Choose a category
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Listing title</span>
          <input
            required
            maxLength={120}
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            placeholder="What are you selling?"
          />
        </label>

        <label className="field">
          <span className="field-label">Description</span>
          <textarea
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Condition, size, why you're selling…"
          />
        </label>

        <div className="section-title">Price</div>
        <div className="price-row">
          <span className="price-prefix">S$</span>
          <input
            required
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            className="price-input"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price of your listing"
          />
        </div>

        <label className="field">
          <span className="field-label">Contact</span>
          <input
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Phone, Teams handle, desk location…"
          />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Listing…" : "List now"}
          </button>
        </div>
      </section>
    </form>
  );
}
