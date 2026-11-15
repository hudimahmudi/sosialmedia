import { useEffect, useState } from "react";
import { Bookmark, CalendarDays, ImagePlus, Pencil, UserRound } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import PostCard from "../components/PostCard.jsx";
import { api } from "../lib/api.js";

// Menampilkan profil anggota dan post yang dapat dilihat komunitas.
export default function PublicProfilePage({
  userId,
  currentUser,
  initialTab = "posts",
  onEditProfile,
  onViewProfile,
  onNotice
}) {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);

  // Memuat detail profil dan post publik anggota dari backend.
  async function loadProfile() {
    setLoading(true);
    try {
      const result = await api(`/users/${userId}/profile`);
      setProfile(result.user);
      if (String(userId) === String(currentUser.id) && activeTab === "saved") {
        const savedResult = await api("/saved-posts");
        setPosts(savedResult.posts);
      } else {
        setPosts(result.posts);
      }
    } catch (error) {
      setProfile(null);
      onNotice(error.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { setActiveTab(initialTab); }, [initialTab]);
  useEffect(() => { loadProfile(); }, [userId, activeTab]);

  // Memperbarui status like post langsung tanpa memuat ulang seluruh profil.
  async function toggleLike(postId) {
    try {
      const result = await api(`/posts/${postId}/like`, { method: "POST" });
      setPosts((currentPosts) => currentPosts.map((post) => {
        if (String(post.id) !== String(postId)) return post;
        const wasLiked = Boolean(post.likedByMe);
        return {
          ...post,
          likedByMe: result.liked,
          likeCount: Math.max(0, Number(post.likeCount || 0) + (result.liked === wasLiked ? 0 : result.liked ? 1 : -1))
        };
      }));
    } catch (error) {
      onNotice(error.message);
    }
  }

  // Mengubah status tersimpan post tanpa memuat ulang profil.
  async function toggleSave(postId) {
    try {
      const result = await api(`/posts/${postId}/save`, { method: "POST" });
      setPosts((currentPosts) => activeTab === "saved" && !result.saved
        ? currentPosts.filter((post) => String(post.id) !== String(postId))
        : currentPosts.map((post) => (
          String(post.id) === String(postId) ? { ...post, savedByMe: result.saved } : post
        )));
    } catch (error) {
      onNotice(error.message, "error");
    }
  }

  // Memperbarui like komentar langsung tanpa memuat ulang seluruh profil.
  async function toggleCommentLike(commentId) {
    try {
      const result = await api(`/comments/${commentId}/like`, { method: "POST" });
      setPosts((currentPosts) => currentPosts.map((post) => ({
        ...post,
        comments: (post.comments || []).map((comment) => {
          if (String(comment.id) !== String(commentId)) return comment;
          const wasLiked = Boolean(comment.likedByMe);
          return {
            ...comment,
            likedByMe: result.liked,
            likeCount: Math.max(0, Number(comment.likeCount || 0) + (result.liked === wasLiked ? 0 : result.liked ? 1 : -1))
          };
        })
      })));
    } catch (error) {
      onNotice(error.message, "error");
    }
  }

  // Mengubah isi komentar dari profil dan memperbarui daftar post.
  async function editComment(commentId, content) {
    try {
      await api(`/comments/${commentId}`, { method: "PUT", body: JSON.stringify({ content }) });
      await loadProfile();
      onNotice("Komentar berhasil diperbarui.");
      return true;
    } catch (error) {
      onNotice(error.message, "error");
      return false;
    }
  }

  // Menghapus komentar dan memuat ulang isi profil.
  async function deleteComment(commentId) {
    try {
      await api(`/comments/${commentId}`, { method: "DELETE" });
      await loadProfile();
      onNotice("Komentar berhasil dihapus.");
      return true;
    } catch (error) {
      onNotice(error.message, "error");
      return false;
    }
  }

  // Menghapus post milik akun aktif setelah konfirmasi.
  async function deletePost(postId) {
    setPostToDelete(postId);
  }

  async function confirmDeletePost() {
    if (postToDelete === null) return;
    setDeleteBusy(true);
    try {
      await api(`/posts/${postToDelete}`, { method: "DELETE" });
      await loadProfile();
      onNotice("Post berhasil dihapus.");
    } catch (error) {
      onNotice(error.message);
    } finally {
      setPostToDelete(null);
      setDeleteBusy(false);
    }
  }

  // Menyimpan perubahan post dari profil akun sendiri.
  async function editPost(postId, formData) {
    try {
      await api(`/posts/${postId}`, { method: "PUT", body: formData });
      await loadProfile();
      onNotice("Post berhasil diperbarui.");
      return true;
    } catch (error) {
      onNotice(error.message);
      return false;
    }
  }

  // Mengirim komentar pada post profil dan memuat komentar terbarunya.
  async function addComment(postId, formData) {
    try {
      await api(`/posts/${postId}/comments`, { method: "POST", body: formData });
      await loadProfile();
      onNotice("Komentar berhasil dikirim.");
      return true;
    } catch (error) {
      onNotice(error.message);
      return false;
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="animate-pulse overflow-hidden rounded-3xl border border-neutral-200 bg-white">
          <div className="h-48 bg-neutral-200 sm:h-64" />
          <div className="px-6 pb-6">
            <div className="-mt-12 h-24 w-24 rounded-full bg-neutral-300 ring-4 ring-white" />
            <div className="mt-4 h-6 w-48 rounded bg-neutral-200" />
            <div className="mt-3 h-4 w-72 max-w-full rounded bg-neutral-100" />
          </div>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6">
        <div className="rounded-3xl border border-neutral-200 bg-white px-6 py-14">
          <h1 className="text-xl font-bold text-neutral-900">Profil tidak tersedia</h1>
          <p className="mt-2 text-sm text-neutral-500">Profil ini tidak ditemukan atau tidak dapat dimuat.</p>
        </div>
      </main>
    );
  }

  const isOwnProfile = String(profile.id) === String(currentUser.id);

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-9">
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
      <section className="overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-[0_12px_36px_rgba(30,25,55,.06)]">
        <div className="px-5 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Avatar user={profile} size="h-20 w-20 sm:h-28 sm:w-28" />
            <div className="min-w-0 flex-1">
              <h1 className="break-words text-2xl font-black tracking-tight text-neutral-950 sm:text-3xl">
                {profile.name}
              </h1>
              <p className="mt-1 text-sm text-neutral-500">
                {posts.length} {activeTab === "saved" ? "postingan tersimpan" : "postingan"} · Anggota ConnectSpace
              </p>
            </div>
            {isOwnProfile && (
              <button
                onClick={onEditProfile}
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#171717] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#262626] sm:px-5 sm:text-sm"
              >
                <Pencil size={16} /> Edit profil
              </button>
            )}
          </div>

          {profile.bio && (
            <p className="mt-6 max-w-2xl whitespace-pre-wrap border-t border-neutral-100 pt-5 text-sm leading-6 text-neutral-700">
              {profile.bio}
            </p>
          )}

          <div className={`${profile.bio ? "mt-5" : "mt-6 border-t border-neutral-100 pt-5"} flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-neutral-500`}>
            <span className="inline-flex items-center gap-1.5">
              <UserRound size={15} /> Profil komunitas
            </span>
            {profile.createdAt && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={15} /> Bergabung {new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(profile.createdAt))}
              </span>
            )}
          </div>
        </div>

        <div className="flex border-t border-neutral-200 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => setActiveTab("posts")}
            aria-current={activeTab === "posts" ? "page" : undefined}
            className={`flex items-center gap-2 border-b-[3px] px-2 py-3 text-sm font-bold transition ${
              activeTab === "posts" ? "border-[#171717] text-[#262626]" : "border-transparent text-neutral-500 hover:text-neutral-800"
            }`}
          >
            Postingan
          </button>
          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setActiveTab("saved")}
              aria-current={activeTab === "saved" ? "page" : undefined}
              className={`ml-5 flex items-center gap-2 border-b-[3px] px-2 py-3 text-sm font-bold transition ${
                activeTab === "saved" ? "border-[#171717] text-[#262626]" : "border-transparent text-neutral-500 hover:text-neutral-800"
              }`}
            >
              <Bookmark size={16} /> Tersimpan
            </button>
          )}
        </div>
      </section>

      <section className="mx-auto mt-6 max-w-[680px]">
        {posts.length === 0 ? (
          <div className="rounded-3xl border border-neutral-200/80 bg-white px-6 py-14 text-center shadow-[0_8px_28px_rgba(30,25,55,.04)]">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#f4f4f5] text-[#171717]">
              <ImagePlus />
            </div>
            <h2 className="mt-4 font-bold text-neutral-900">
              {activeTab === "saved" ? "Belum ada postingan tersimpan" : "Belum ada postingan"}
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {activeTab === "saved"
                ? "Postingan yang kamu simpan akan muncul di sini."
                : isOwnProfile
                  ? "Bagikan cerita pertamamu dari halaman Beranda."
                  : "Postingan anggota ini akan muncul di sini."}
            </p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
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
// Fungsi PublicProfilePage digunakan untuk menampilkan profil publik anggota dan daftar postingan yang dapat dilihat oleh komunitas. Halaman ini memuat detail profil dan postingan dari backend, serta menyediakan fitur untuk menyukai, menyimpan, mengedit, dan menghapus postingan dan komentar. Pengguna juga dapat beralih antara tab "Postingan" dan "Tersimpan" jika melihat profil mereka sendiri.