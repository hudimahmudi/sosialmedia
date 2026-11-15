import { useEffect, useState } from "react";
import { Bookmark, ImagePlus, MessageCircle } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import LocationPicker from "../components/LocationPicker.jsx";
import PostCard from "../components/PostCard.jsx";
import { api } from "../lib/api.js";

// Mengelola pembuatan post dan interaksi feed dengan API.
export default function FeedPage({ user, savedOnly = false, onNotice, onViewProfile }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);

  // Memuat post terbaru beserta status like dan komentar.
  async function loadPosts() {
    try {
      const result = await api(savedOnly ? "/saved-posts" : "/posts");
      setPosts(result.posts);
    } catch (error) {
      onNotice(error.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { loadPosts(); }, [savedOnly]);

  // Mengirim teks dan gambar post ke backend.
  async function createPost(event) {
    event.preventDefault();
    const trimmedContent = content.trim();
    if (!trimmedContent) {
      onNotice("Isi post terlebih dahulu sebelum membagikannya.", "error");
      return;
    }
    if (content.length > 500) {
      onNotice("Post tidak boleh lebih dari 500 karakter.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("content", trimmedContent);
    formData.append("imageUrl", imageUrlInput);
    formData.append("location", location);
    if (imageFile) formData.append("image", imageFile);

    setBusy(true);
    try {
      await api("/posts", { method: "POST", body: formData });
      setContent("");
      setImageFile(null);
      setImageUrlInput("");
      setLocation("");
      event.target.reset();
      await loadPosts();
      onNotice("Post berhasil dibagikan.");
    } catch (error) {
      onNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  // Mengubah status like lalu memuat jumlah terbaru dari backend.
  async function toggleLike(postId) {
    try {
      await api(`/posts/${postId}/like`, { method: "POST" });
      await loadPosts();
    } catch (error) {
      onNotice(error.message);
    }
  }

  // Menambah atau menghapus post dari koleksi tersimpan.
  async function toggleSave(postId) {
    try {
      await api(`/posts/${postId}/save`, { method: "POST" });
      await loadPosts();
    } catch (error) {
      onNotice(error.message, "error");
    }
  }

  // Mengubah like komentar dan memperbarui status serta jumlahnya di feed.
  async function toggleCommentLike(commentId) {
    try {
      await api(`/comments/${commentId}/like`, { method: "POST" });
      await loadPosts();
    } catch (error) {
      onNotice(error.message, "error");
    }
  }

  // Mengubah isi komentar milik pengguna lalu memuat ulang komentar terbaru.
  async function editComment(commentId, content) {
    try {
      await api(`/comments/${commentId}`, { method: "PUT", body: JSON.stringify({ content }) });
      await loadPosts();
      onNotice("Komentar berhasil diperbarui.");
      return true;
    } catch (error) {
      onNotice(error.message, "error");
      return false;
    }
  }

  // Menghapus komentar milik pengguna dan memperbarui jumlah di post.
  async function deleteComment(commentId) {
    try {
      await api(`/comments/${commentId}`, { method: "DELETE" });
      await loadPosts();
      onNotice("Komentar berhasil dihapus.");
      return true;
    } catch (error) {
      onNotice(error.message, "error");
      return false;
    }
  }

  // Menghapus post setelah pemilik menyetujui dialog konfirmasi.
  async function deletePost(postId) {
    setPostToDelete(postId);
  }

  async function confirmDeletePost() {
    if (postToDelete === null) return;
    setDeleteBusy(true);
    try {
      await api(`/posts/${postToDelete}`, { method: "DELETE" });
      await loadPosts();
      onNotice("Post berhasil dihapus.");
    } catch (error) {
      onNotice(error.message);
    } finally {
      setPostToDelete(null);
      setDeleteBusy(false);
    }
  }

  // Menyimpan perubahan post dan mempertahankan form jika gagal.
  async function editPost(postId, formData) {
    try {
      await api(`/posts/${postId}`, { method: "PUT", body: formData });
      await loadPosts();
      onNotice("Post berhasil diperbarui.");
      return true;
    } catch (error) {
      onNotice(error.message);
      return false;
    }
  }

  // Menambah komentar ke post dan memuat ulang daftar komentar.
  async function addComment(postId, formData) {
    try {
      await api(`/posts/${postId}/comments`, { method: "POST", body: formData });
      await loadPosts();
      onNotice("Komentar berhasil dikirim.");
      return true;
    } catch (error) {
      onNotice(error.message);
      return false;
    }
  }

  return (
    <main className="relative mx-auto w-full max-w-[1200px] px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-9">
      <section className="mx-auto w-full max-w-[680px]">
        <ConfirmDialog
          open={postToDelete !== null}
          title="Hapus postingan?"
          message="Postingan ini akan dihapus secara permanen dan tidak bisa dikembalikan."
          confirmLabel="Ya, hapus"
          danger
          busy={deleteBusy}
          onCancel={() => setPostToDelete(null)}
          onConfirm={confirmDeletePost}
        />
        <div className="mb-6 flex items-end justify-between gap-3">
          <div>
 
            <h1 className="mt-1 flex items-center gap-2 text-3xl font-black tracking-tight text-neutral-950 sm:text-[2.1rem]">
              {savedOnly && <Bookmark size={26} />}
              {savedOnly ? "Tersimpan" : "Beranda"}
            </h1>
            {/* <p className="mt-1 text-sm text-neutral-500">Cerita terbaru dari komunitas ConnectSpace.</p> */}
          </div>
          <span className="mb-1 inline-flex shrink-0 items-center gap-2 rounded-full border border-[#d4d4d8] bg-white px-3 py-2 text-xs font-bold text-neutral-600 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Terbaru
          </span>
        </div>

        {!savedOnly && <form onSubmit={createPost} className="mb-6 overflow-hidden rounded-[26px] border border-[#d4d4d8] bg-white shadow-[0_12px_34px_rgba(0,0,0,.07)] transition focus-within:border-[#a1a1aa] focus-within:shadow-[0_14px_38px_rgba(0,0,0,.11)]">
          <div className="h-1 bg-gradient-to-r from-[#171717] via-[#52525b] to-[#d4d4d8]" />
          <div className="p-4 sm:p-5">
          <div className="flex gap-3">
            <Avatar user={user} size="h-11 w-11" />
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Bagikan kabar baik atau ceritamu..."
              className="min-h-20 flex-1 resize-y rounded-2xl bg-neutral-50/70 px-4 py-3 text-[15px] leading-6 text-neutral-800 outline-none transition placeholder:text-neutral-400 focus:bg-[#fafafa]"
            />
          </div>
          <div className="ml-14 mt-2 flex items-center justify-between gap-3">
            <p className={`text-xs ${content.length > 500 ? "font-semibold text-red-600" : "text-neutral-400"}`}>
              {content.length}/500 karakter
            </p>
            {!content.trim() && <p className="text-right text-xs text-neutral-400">Tulis pesan untuk membagikan.</p>}
          </div>
          {imageFile && <p className="ml-14 mt-2 truncate text-xs text-neutral-500">Foto terpilih: {imageFile.name}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-neutral-100 pt-3">
            <LocationPicker value={location} onChange={setLocation} onNotice={onNotice} disabled={busy} />
            <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-transparent px-3 py-2 text-xs font-bold text-[#262626] transition hover:border-[#d4d4d8] hover:bg-[#f4f4f5]">
              <ImagePlus size={17} /> 
              <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={(event) => setImageFile(event.target.files?.[0] || null)} />
            </label>
            <button
              type="submit"
              disabled={busy || !content.trim() || content.length > 500}
              className="rounded-full bg-[#171717] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#171717]/20 transition hover:-translate-y-0.5 hover:bg-[#262626] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              {busy ? "Mengirim..." : "Bagikan"}
            </button>
          </div>
          </div>
        </form>}

        {loading ? (
          <div className="rounded-3xl border border-neutral-200 bg-white px-6 py-14 text-center text-sm text-neutral-400 shadow-sm">
            <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-[#d4d4d8] border-t-[#171717]" />
            Memuat postingan...
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-[28px] border border-[#d4d4d8] bg-white px-6 py-14 text-center shadow-[0_12px_34px_rgba(0,0,0,.06)]">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-gradient-to-br from-[#f4f4f5] to-[#d4d4d8] text-[#171717]">
              {savedOnly ? <Bookmark /> : <MessageCircle />}
            </div>
            <h2 className="mt-4 text-lg font-black text-neutral-900">{savedOnly ? "Belum ada postingan tersimpan" : "Belum ada cerita"}</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {savedOnly ? "Simpan postingan yang ingin kamu lihat kembali." : "Jadilah yang pertama berbagi kabar hari ini."}
            </p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={user}
              onLike={() => toggleLike(post.id)}
              onSave={() => toggleSave(post.id)}
              onDelete={() => deletePost(post.id)}
              onEdit={(formData) => editPost(post.id, formData)}
              onComment={(formData) => addComment(post.id, formData)}
              onCommentLike={toggleCommentLike}
              onCommentEdit={editComment}
              onCommentDelete={deleteComment}
              onNotice={onNotice}
              onViewProfile={onViewProfile}
            />
          ))
        )}
      </section>
    </main>
  );
}
// pada page ini mengelola pembuatan post dan interaksi feed dengan API. Pengguna dapat membuat post dengan teks, gambar, dan lokasi. Postingan terbaru ditampilkan di feed, dan pengguna dapat menyukai, menyimpan, mengedit, atau menghapus postingan mereka sendiri. Komentar juga dapat ditambahkan, disukai, diedit, atau dihapus. Semua interaksi ini diperbarui secara real-time melalui permintaan ke backend.