import { useState } from "react";
import {
  Bookmark, Camera, Heart, ImagePlus, MessageCircle, MoreHorizontal, Pencil, Reply, Send, Trash2, X
} from "lucide-react";
import Avatar from "./Avatar.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import LocationName from "./LocationName.jsx";
import { getCurrentLocationName } from "../lib/location.js";
import { imageUrl } from "../lib/api.js";

// Mengubah waktu post menjadi format tanggal lokal yang mudah dibaca.
function formatTime(value) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

// Menampilkan satu komentar, termasuk like, editor balasan, dan balasan turunannya.
function CommentItem({ item, onLike, onReply, onEdit, onDelete, onViewProfile, currentUser, onNotice }) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [sending, setSending] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(item.content || "");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isOwner = String(item.userId) === String(currentUser.id);

  async function submitReply(event) {
    event.preventDefault();
    const content = replyContent.trim();
    if (!content) return;
    setSending(true);
    let location = "";
    let failedLocation = "";
    try {
      location = await getCurrentLocationName();
    } catch (error) {
      failedLocation = error.message;
    }
    const sent = await onReply(item.id, content, location);
    setSending(false);
    if (sent) {
      setReplyContent("");
      setReplyOpen(false);
      setLocationError(failedLocation);
    }
  }

  async function submitEdit(event) {
    event.preventDefault();
    const content = editContent.trim();
    if (!content && !item.image) return;
    setSavingEdit(true);
    const saved = await onEdit(item.id, content);
    setSavingEdit(false);
    if (saved) setEditing(false);
  }

  async function confirmDelete() {
    setDeleting(true);
    const deleted = await onDelete(item.id);
    setDeleting(false);
    if (deleted) setDeleteOpen(false);
  }

  return (
    <div>
      <ConfirmDialog
        open={deleteOpen}
        title="Hapus komentar?"
        message="Komentar dan seluruh balasan di dalamnya akan dihapus permanen."
        confirmLabel="Ya, hapus"
        danger
        busy={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onViewProfile?.(item.userId)}
          className="h-fit rounded-full focus:outline-none focus:ring-2 focus:ring-[#171717] focus:ring-offset-2"
          aria-label={`Lihat profil ${item.name}`}
        >
          <Avatar user={item} size="h-8 w-8" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="rounded-2xl bg-neutral-50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-baseline gap-2">
                <button
                  type="button"
                  onClick={() => onViewProfile?.(item.userId)}
                  className="text-xs font-bold text-neutral-800 hover:text-[#262626] hover:underline"
                >
                  {item.name}
                </button>
                {item.location && (
                  <LocationName location={item.location} className="text-[10px] font-semibold text-[#262626]" />
                )}
                <span className="text-[10px] text-neutral-400">{formatTime(item.createdAt)}</span>
              </div>
              {isOwner && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((open) => !open)}
                    aria-label="Opsi komentar"
                    aria-expanded={menuOpen}
                    className="grid h-7 w-7 place-items-center rounded-full text-neutral-400 transition hover:bg-neutral-200 hover:text-neutral-800"
                  >
                    <MoreHorizontal size={16} />
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-8 z-20 w-36 overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setEditContent(item.content || "");
                          setEditing(true);
                          setMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                      >
                        <Pencil size={14} /> Edit komentar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteOpen(true);
                          setMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} /> Hapus komentar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            {editing ? (
              <form onSubmit={submitEdit} className="mt-2">
                <textarea
                  autoFocus
                  value={editContent}
                  onChange={(event) => setEditContent(event.target.value)}
                  maxLength={2000}
                  rows={2}
                  aria-label="Edit komentar"
                  className="w-full resize-y rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-[#171717] focus:ring-2 focus:ring-[#171717]/10"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    disabled={savingEdit}
                    className="rounded-full px-3 py-1.5 text-[11px] font-bold text-neutral-500 hover:bg-neutral-200 disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit || (!editContent.trim() && !item.image)}
                    className="rounded-full bg-[#171717] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#262626] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {savingEdit ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </form>
            ) : (
              item.content && <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-neutral-700">{item.content}</p>
            )}
            {item.image && <img src={imageUrl(item.image)} alt="Lampiran komentar" className="mt-2 max-h-48 rounded-xl object-cover" />}
          </div>
          <div className="mt-1 flex items-center gap-3 px-2">
            <button
              type="button"
              onClick={() => onLike(item.id)}
              aria-label={item.likedByMe ? "Batalkan suka pada komentar" : "Suka komentar"}
              className={`inline-flex items-center gap-1 text-[11px] font-semibold transition ${item.likedByMe ? "text-[#dc3b66]" : "text-neutral-400 hover:text-[#dc3b66]"
                }`}
            >
              <Heart size={13} fill={item.likedByMe ? "currentColor" : "none"} />
              Suka{Number(item.likeCount) > 0 ? ` · ${item.likeCount}` : ""}
            </button>
            <button
              type="button"
              onClick={() => setReplyOpen((open) => !open)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-400 transition hover:text-[#262626]"
            >
              <Reply size={13} /> Balas
            </button>
          </div>
          {replyOpen && (
            <div className="mt-2 rounded-2xl border border-neutral-100 bg-white p-2.5">
              <form onSubmit={submitReply} className="flex items-center gap-2">
                <Avatar user={currentUser} size="h-7 w-7" />
                <input
                  autoFocus
                  value={replyContent}
                  onChange={(event) => setReplyContent(event.target.value)}
                  maxLength={2000}
                  placeholder={`Balas ${item.name}...`}
                  className="min-w-0 flex-1 rounded-full bg-neutral-50 px-3 py-2 text-xs outline-none transition focus:ring-2 focus:ring-[#171717]/10"
                />
                <button
                  type="submit"
                  disabled={sending || !replyContent.trim()}
                  className="rounded-full bg-[#171717] px-3 py-2 text-[11px] font-bold text-white transition hover:bg-[#262626] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {sending ? "..." : "Balas"}
                </button>
              </form>
              <p className="ml-9 mt-2 text-[10px] text-neutral-400">Lokasi perkiraan dicari otomatis saat membalas.</p>
            </div>
          )}
        </div>
      </div>
      {item.replies?.length > 0 && (
        <div className="ml-4 mt-2 space-y-3 border-l border-neutral-200 pl-3 sm:ml-5 sm:pl-4">
          {item.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              item={reply}
              onLike={onLike}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={onDelete}
              onViewProfile={onViewProfile}
              currentUser={currentUser}
              onNotice={onNotice}
            />
          ))}
        </div>
      )}
      {locationError && (
        <p role="status" className="ml-10 mt-1 text-[10px] text-amber-700">{locationError} Balasan tetap terkirim tanpa lokasi.</p>
      )}
    </div>
  );
}

// Merender post, komentar, dan menu tindakan untuk pemilik post.
export default function PostCard({
  post, currentUser, onLike, onSave, onDelete, onEdit, onComment, onCommentLike,
  onCommentEdit, onCommentDelete, onViewProfile, onNotice
}) {
  const [comment, setComment] = useState("");
  const [commentFile, setCommentFile] = useState(null);
  const [commentUrl, setCommentUrl] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [commentLocationError, setCommentLocationError] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || "");
  const [editFile, setEditFile] = useState(null);
  const [editImageUrl, setEditImageUrl] = useState("");
  const [removeCurrentImage, setRemoveCurrentImage] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const commentNodes = (post.comments || []).map((item) => ({ ...item, replies: [] }));
  const commentMap = new Map(commentNodes.map((item) => [String(item.id), item]));
  const rootComments = [];
  for (const item of commentNodes) {
    const parent = item.parentCommentId == null ? null : commentMap.get(String(item.parentCommentId));
    if (parent) parent.replies.push(item);
    else rootComments.push(item);
  }

  // Mengembalikan form edit ke nilai post terakhir yang berhasil tersimpan.
  function cancelEdit() {
    setEditing(false);
    setEditContent(post.content || "");
    setEditFile(null);
    setEditImageUrl("");
    setRemoveCurrentImage(false);
  }

  // Mengirim perubahan isi dan gambar post kepada backend.
  async function submitEdit(event) {
    event.preventDefault();
    const formData = new FormData();
    formData.append("content", editContent);
    formData.append("imageUrl", editImageUrl);
    formData.append("removeCurrentImage", String(removeCurrentImage));
    if (editFile) formData.append("image", editFile);

    setSavingEdit(true);
    const saved = await onEdit(formData);
    setSavingEdit(false);
    if (saved) cancelEdit();
  }

  // Mengirim komentar dan membersihkan form hanya jika request berhasil.
  async function submitComment(event) {
    event.preventDefault();
    setSendingComment(true);
    let location = "";
    let failedLocation = "";
    try {
      location = await getCurrentLocationName();
    } catch (error) {
      failedLocation = error.message;
    }
    const formData = new FormData();
    formData.append("content", comment);
    formData.append("imageUrl", commentUrl);
    formData.append("location", location);
    if (commentFile) formData.append("image", commentFile);
    const sent = await onComment(formData);
    setSendingComment(false);
    if (!sent) return;
    setComment("");
    setCommentFile(null);
    setCommentUrl("");
    setCommentLocationError(failedLocation);
    event.target.reset();
  }

  async function submitReply(parentCommentId, content, location) {
    const formData = new FormData();
    formData.append("content", content);
    formData.append("parentCommentId", String(parentCommentId));
    formData.append("location", location);
    return onComment(formData);
  }

  return (
    <article className="mb-4 rounded-[26px] border border-neutral-200/80 bg-white p-4 shadow-[0_8px_28px_rgba(30,25,55,.04)] transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_14px_38px_rgba(30,25,55,.08)] sm:p-5">
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onViewProfile?.(post.userId)}
          className="h-fit rounded-full focus:outline-none focus:ring-2 focus:ring-[#171717] focus:ring-offset-2"
          aria-label={`Lihat profil ${post.name}`}
        >
          <Avatar user={post} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onViewProfile?.(post.userId)}
                className="truncate text-left text-sm font-bold text-neutral-900 hover:text-[#262626] hover:underline"
              >
                {post.name}
              </button>
              {post.location && (
                <LocationName location={post.location} className="text-[11px] font-semibold text-[#262626]" />
              )}
              <span className="text-xs text-neutral-400">· {formatTime(post.createdAt)}</span>
            </div>
            {String(post.userId) === String(currentUser.id) && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="grid h-9 w-9 place-items-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-800"
                  title="Opsi post"
                  aria-label="Opsi post"
                  aria-expanded={menuOpen}
                >
                  <MoreHorizontal size={19} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-10 z-10 w-40 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl shadow-neutral-900/10">
                    <button
                      type="button"
                      onClick={() => {
                        setEditContent(post.content || "");
                        setEditFile(null);
                        setEditImageUrl("");
                        setRemoveCurrentImage(false);
                        setEditing(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
                    >
                      <Pencil size={16} /> Edit post
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); onDelete(); }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <X size={16} /> Hapus post
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          {editing ? (
            <form onSubmit={submitEdit} className="mt-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-3 sm:p-4">
              <textarea
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
                maxLength={5000}
                rows={4}
                placeholder="Apa yang sedang kamu pikirkan?"
                className="w-full resize-y rounded-xl border border-neutral-200 bg-white p-3 text-sm leading-6 outline-none transition focus:border-[#171717] focus:ring-4 focus:ring-[#171717]/10"
              />
              {post.image && !removeCurrentImage && !editFile && !editImageUrl && (
                <img src={imageUrl(post.image)} alt="Gambar post saat ini" className="mt-3 max-h-56 rounded-xl object-cover" />
              )}
              {editFile && <p className="mt-2 text-xs text-neutral-500">Gambar baru: {editFile.name}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[#171717] transition hover:bg-[#f4f4f5]">
                  <ImagePlus size={16} /> Ganti gambar
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={(event) => { setEditFile(event.target.files?.[0] || null); setRemoveCurrentImage(false); }}
                  />
                </label>
                <input
                  value={editImageUrl}
                  onChange={(event) => { setEditImageUrl(event.target.value); setRemoveCurrentImage(false); }}
                  placeholder="URL gambar baru"
                  className="min-w-[140px] flex-1 rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#171717]"
                />
              </div>
              {post.image && (
                <label className="mt-2 flex w-fit items-center gap-2 px-2 text-xs text-neutral-500">
                  <input
                    type="checkbox"
                    checked={removeCurrentImage}
                    onChange={(event) => {
                      setRemoveCurrentImage(event.target.checked);
                      if (event.target.checked) {
                        setEditFile(null);
                        setEditImageUrl("");
                      }
                    }}
                  />
                  Hapus gambar saat ini
                </label>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={cancelEdit} disabled={savingEdit} className="rounded-full px-4 py-2 text-xs font-bold text-neutral-600 transition hover:bg-neutral-200 disabled:opacity-50">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit || (!editContent.trim() && !post.image && !editFile && !editImageUrl.trim()) || (!editContent.trim() && removeCurrentImage && !editFile && !editImageUrl.trim())}
                  className="rounded-full bg-[#171717] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#262626] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingEdit ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
            </form>
          ) : (
            <>
              {post.content && <p className="mt-2 whitespace-pre-wrap text-[14px] leading-6 text-neutral-800">{post.content}</p>}
              {post.image && <img src={imageUrl(post.image)} alt="Lampiran post" className="mt-3 max-h-[460px] w-full rounded-2xl border border-neutral-100 object-cover" />}
            </>
          )}

          <div className="mt-4 flex items-center gap-5 border-t border-neutral-100 pt-3">
            <button onClick={onLike} className={`flex items-center gap-2 text-xs font-semibold transition ${post.likedByMe ? "text-[#dc3b66]" : "text-neutral-500 hover:text-[#dc3b66]"}`} aria-label={post.likedByMe ? "Batalkan suka" : "Suka"}>
              <Heart size={19} fill={post.likedByMe ? "currentColor" : "none"} /> {post.likeCount || ""}
            </button>
            <button onClick={() => setShowComments(!showComments)} className="flex items-center gap-2 text-xs font-semibold text-neutral-500 transition hover:text-[#171717]">
              <MessageCircle size={19} /> {post.commentCount || ""} <span>Komentar</span>
            </button>
            <button
              type="button"
              onClick={onSave}
              className={`ml-auto flex items-center gap-2 text-xs font-semibold transition ${post.savedByMe ? "text-[#171717]" : "text-neutral-500 hover:text-[#171717]"}`}
              aria-label={post.savedByMe ? "Hapus dari tersimpan" : "Simpan postingan"}
              aria-pressed={Boolean(post.savedByMe)}
            >
              <Bookmark size={18} fill={post.savedByMe ? "currentColor" : "none"} />
              <span>{post.savedByMe ? "Tersimpan" : "Simpan"}</span>
            </button>
          </div>

          {showComments && (
            <div className="mt-4 rounded-2xl border border-neutral-100 bg-[#fafafa] p-3 pt-4 sm:p-4">
              {rootComments.length > 0 ? (
                <div className="space-y-4">
                  {rootComments.map((item) => (
                    <CommentItem
                      key={item.id}
                      item={item}
                      onLike={onCommentLike}
                      onReply={submitReply}
                      onEdit={onCommentEdit}
                      onDelete={onCommentDelete}
                      onViewProfile={onViewProfile}
                      currentUser={currentUser}
                      onNotice={onNotice}
                    />
                  ))}
                </div>
              ) : (
                <p className="pb-3 text-center text-xs text-neutral-400">Belum ada komentar. Mulai percakapan!</p>
              )}
              <div className="mt-4 border-t border-neutral-100 pt-3">
                <form onSubmit={submitComment} className="flex items-center gap-2">
                  <Avatar user={currentUser} size="h-8 w-8" />
                  <input value={comment} onChange={(event) => setComment(event.target.value)} maxLength={2000} placeholder="Tulis komentar..." className="min-w-0 flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#171717]/20" />
                  {/* <input value={commentUrl} onChange={(event) => setCommentUrl(event.target.value)} placeholder="URL foto" className="hidden w-28 rounded-full bg-neutral-100 px-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#171717]/20 sm:block" /> */}
                  <label className="cursor-pointer rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100" title="Lampirkan gambar">
                    <Camera size={17} />
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={(event) => setCommentFile(event.target.files?.[0] || null)} />
                  </label>
                  <button disabled={sendingComment || (!comment.trim() && !commentFile && !commentUrl.trim())} className="rounded-full p-2 text-[#171717] transition hover:bg-[#f4f4f5] disabled:opacity-30" aria-label="Kirim komentar">
                    {sendingComment ? <span className="text-[10px]">...</span> : <Send size={17} />}
                  </button>
                </form>
                <p className="ml-10 mt-2 text-[10px] text-neutral-400">Lokasi perkiraan dicari otomatis saat mengirim komentar.</p>
                {commentLocationError && (
                  <p role="status" className="ml-10 mt-1 text-[10px] text-amber-700">
                    {commentLocationError} Komentar tetap terkirim tanpa lokasi.
                  </p>
                )}
              </div>
              {commentFile && <p className="ml-11 mt-1 text-[10px] text-neutral-400">{commentFile.name}</p>}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
// pada page ini menampilkan post, komentar, dan menu tindakan untuk pemilik post. Pengguna dapat menyukai, mengomentari, menyimpan, mengedit, dan menghapus post. Komentar dapat memiliki balasan bersarang, dan pengguna dapat menyukai, mengedit, dan menghapus komentar mereka sendiri. Formulir komentar dan balasan mendukung penambahan gambar dan pencarian lokasi perkiraan secara otomatis.