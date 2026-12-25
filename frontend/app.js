const API = "http://localhost:3000/api";
const SESSION_KEY = "xdemo_user_v1";

const state = {
  user: null,
  activeScreen: "home",
  previousScreen: "home",
  feedTab: "foryou",
  posts: [],
  trends: [],
  users: [],
  notifications: [],
  activeThreadPostId: null,
  dmActiveHandle: "@rahul_fc",
  dmThreads: {
    "@rahul_fc": [
      { from: "them", text: "Did you catch the stoppage-time winner last night?" },
      { from: "me", text: "Unreal pressing in the second half." }
    ],
    "@maya_style": [
      { from: "them", text: "Sending over the runway notes for this week." }
    ]
  }
};

function authHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (state.user && state.user._id) headers["x-user-id"] = state.user._id;
  if (state.user && state.user.handle) headers["x-user-handle"] = state.user.handle;
  return headers;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function saveUserSession(user) {
  state.user = user;
  if (user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
  renderUserChrome();
}

function renderUserChrome() {
  const name = state.user?.name || "Guest";
  const handle = state.user?.handle || "@guest";
  const avatar = state.user?.avatar || name.charAt(0).toUpperCase() || "G";

  document.getElementById("sidebarName").textContent = name;
  document.getElementById("sidebarHandle").textContent = handle;
  document.getElementById("sidebarAvatar").textContent = avatar;
  document.getElementById("composerAvatar").textContent = avatar;
  document.getElementById("openAuthBtn").textContent = state.user ? "Switch" : "Sign in";
  document.getElementById("logoutBtn").hidden = !state.user;

  document.getElementById("profileHeaderName").textContent = name;
  document.getElementById("profileName").textContent = name;
  document.getElementById("profileHandle").textContent = handle;
  document.getElementById("profileAvatar").textContent = avatar;
  document.getElementById("profileBio").textContent = state.user?.bio || "No bio yet.";
  document.getElementById("profileFollowingCount").textContent =
    Array.isArray(state.user?.following) ? state.user.following.length : 0;
  document.getElementById("profileFollowersCount").textContent =
    Array.isArray(state.user?.followers) ? state.user.followers.length : 0;
}

function switchScreen(screenName) {
  if (screenName !== "thread") {
    state.previousScreen = state.activeScreen;
  }
  state.activeScreen = screenName;

  document.querySelectorAll(".screen").forEach((s) => {
    s.classList.toggle("active", s.id === `screen-${screenName}`);
  });
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.screen === screenName);
  });
  document.querySelectorAll(".mobile-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.screen === screenName);
  });

  if (screenName === "home") loadFeed();
  if (screenName === "explore") loadExplore();
  if (screenName === "notifications") loadNotifications();
  if (screenName === "messages") renderMessages();
  if (screenName === "bookmarks") renderBookmarks();
  if (screenName === "profile") renderProfilePosts();
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return { status: res.status, data };
}

function renderPostCard(post, { clickable = true } = {}) {
  const card = document.createElement("article");
  card.className = "post-card";
  card.innerHTML = `
    <div class="avatar">${escapeHtml(post.avatar || "U")}</div>
    <div class="post-body">
      <div class="post-header">
        <span class="post-author">${escapeHtml(post.author)}</span>
        <span class="post-handle">${escapeHtml(post.handle)}</span>
        <span class="post-time">· ${escapeHtml(post.time || "now")}</span>
      </div>
      <p class="post-text">${escapeHtml(post.text)}</p>
      <div class="post-actions">
        <button class="action-btn" data-action="reply" type="button">💬 ${post.replies?.length || 0}</button>
        <button class="action-btn ${post.reposted ? "active" : ""}" data-action="repost" type="button">🔁 ${post.reposts || 0}</button>
        <button class="action-btn ${post.liked ? "liked" : ""}" data-action="like" type="button">♥ ${post.likes || 0}</button>
        <button class="action-btn ${post.bookmarked ? "active" : ""}" data-action="bookmark" type="button">🔖</button>
      </div>
    </div>
  `;

  if (clickable) {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".action-btn")) return;
      openThread(post.id);
    });
  }

  card.querySelector('[data-action="reply"]').addEventListener("click", () => openThread(post.id));
  card.querySelector('[data-action="like"]').addEventListener("click", () => togglePostAction(post.id, "like"));
  card.querySelector('[data-action="repost"]').addEventListener("click", () => togglePostAction(post.id, "repost"));
  card.querySelector('[data-action="bookmark"]').addEventListener("click", () => togglePostAction(post.id, "bookmark"));
  return card;
}

function renderList(containerId, posts, emptyText) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  if (!posts.length) {
    container.innerHTML = `<p class="empty-msg">${escapeHtml(emptyText)}</p>`;
    return;
  }
  posts.forEach((p) => container.appendChild(renderPostCard(p)));
}

async function loadFeed() {
  try {
    const { data: posts } = await apiFetch(`/posts/feed?tab=${encodeURIComponent(state.feedTab)}`);
    state.posts = posts;
    renderList("homeFeedList", posts, "No posts in this feed yet.");
  } catch (err) {
    showToast(err.message);
  }
}

async function loadTrendsAndUsers() {
  try {
    const [trendsRes, usersRes] = await Promise.all([apiFetch("/trends"), apiFetch("/users")]);
    state.trends = trendsRes.data;
    state.users = usersRes.data;
    renderSidebarRail();
  } catch {
  }
}

function renderSidebarRail() {
  const trendsEl = document.getElementById("sidebarTrendsList");
  trendsEl.innerHTML = "";
  state.trends.slice(0, 5).forEach((t) => {
    const row = document.createElement("div");
    row.className = "trend-row";
    row.innerHTML = `<div><strong>${escapeHtml(t.tag)}</strong><div class="post-handle">${escapeHtml(t.count || "")}</div></div>`;
    row.addEventListener("click", () => {
      switchScreen("explore");
      document.getElementById("exploreSearchInput").value = t.tag;
      runSearch(t.tag);
    });
    trendsEl.appendChild(row);
  });

  const followEl = document.getElementById("whoToFollowList");
  followEl.innerHTML = "";
  state.users.slice(0, 4).forEach((u) => {
    const isFollowing = Array.isArray(state.user?.following) && state.user.following.includes(u.handle);
    const row = document.createElement("div");
    row.className = "follow-row";
    row.innerHTML = `
      <div><strong>${escapeHtml(u.name)}</strong><div class="post-handle">${escapeHtml(u.handle)}</div></div>
      <button class="${isFollowing ? "secondary-btn" : "primary-btn"}" type="button">${isFollowing ? "Following" : "Follow"}</button>
    `;
    row.querySelector("button").addEventListener("click", async () => {
      try {
        await apiFetch(`/users/${encodeURIComponent(u._id || u.handle)}/follow`, { method: "POST" });
        if (state.user?.handle) {
          const meRes = await apiFetch(`/users/${encodeURIComponent(state.user.handle)}`).catch(() => null);
          if (meRes?.data) saveUserSession(meRes.data);
        }
        await loadTrendsAndUsers();
        showToast(isFollowing ? `Unfollowed ${u.handle}` : `Following ${u.handle}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    followEl.appendChild(row);
  });
}

async function runSearch(query) {
  try {
    const { data: results } = await apiFetch(`/search?q=${encodeURIComponent(query)}`);
    renderList("exploreFeedList", results, "No matching posts found.");
  } catch (err) {
    showToast(err.message);
  }
}

async function loadExplore() {
  const el = document.getElementById("exploreTrendsList");
  el.innerHTML = "";
  state.trends.forEach((t) => {
    const row = document.createElement("div");
    row.className = "trend-row";
    row.innerHTML = `<div><div class="post-handle">${escapeHtml(t.category || "Trending")}</div><strong>${escapeHtml(t.tag)}</strong><div class="post-handle">${escapeHtml(t.count || "")}</div></div>`;
    row.addEventListener("click", () => {
      document.getElementById("exploreSearchInput").value = t.tag;
      runSearch(t.tag);
    });
    el.appendChild(row);
  });
  await runSearch(document.getElementById("exploreSearchInput").value.trim());
}

async function loadNotifications() {
  try {
    const { data: items } = await apiFetch("/notifications");
    state.notifications = items;
    const list = document.getElementById("notificationsList");
    list.innerHTML = "";
    if (!items.length) {
      list.innerHTML = `<p class="empty-msg">No notifications yet.</p>`;
      return;
    }
    items.forEach((n) => {
      const row = document.createElement("div");
      row.className = "notif-row";
      row.textContent = n.text;
      list.appendChild(row);
    });
  } catch (err) {
    showToast(err.message);
  }
}

function renderBookmarks() {
  const bookmarked = state.posts.filter((p) => p.bookmarked);
  renderList("bookmarksFeedList", bookmarked, "No bookmarked posts yet.");
}

function renderProfilePosts() {
  const handle = state.user?.handle;
  const mine = handle ? state.posts.filter((p) => p.handle === handle || p.isMine) : [];
  renderList("profilePostsList", mine, "No posts on this profile yet.");
}

function renderMessages() {
  const threadList = document.getElementById("dmThreadList");
  threadList.innerHTML = "";
  Object.keys(state.dmThreads).forEach((handle) => {
    const btn = document.createElement("button");
    btn.className = `dm-thread-btn ${handle === state.dmActiveHandle ? "active" : ""}`;
    btn.textContent = handle;
    btn.addEventListener("click", () => {
      state.dmActiveHandle = handle;
      renderMessages();
    });
    threadList.appendChild(btn);
  });

  document.getElementById("dmActiveHeader").textContent = state.dmActiveHandle;
  const msgsEl = document.getElementById("dmMessagesList");
  msgsEl.innerHTML = "";
  (state.dmThreads[state.dmActiveHandle] || []).forEach((m) => {
    const bubble = document.createElement("div");
    bubble.className = `bubble ${m.from === "me" ? "me" : ""}`;
    bubble.textContent = m.text;
    msgsEl.appendChild(bubble);
  });
}

async function createPost(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  try {
    await apiFetch("/posts", {
      method: "POST",
      body: JSON.stringify({
        author: state.user?.name || "Student",
        handle: state.user?.handle || "@student",
        avatar: state.user?.avatar || "S",
        text: trimmed
      })
    });
    showToast("Post published");
    await loadFeed();
  } catch (err) {
    showToast(err.message);
  }
}

async function togglePostAction(postId, action) {
  try {
    await apiFetch(`/posts/${postId}/${action}`, { method: "POST" });
    await loadFeed();
    if (state.activeScreen === "thread" && state.activeThreadPostId === postId) {
      await openThread(postId);
    }
    if (state.activeScreen === "bookmarks") renderBookmarks();
  } catch (err) {
    showToast(err.message);
  }
}

async function openThread(postId) {
  state.activeThreadPostId = postId;
  switchScreen("thread");
  try {
    const { data: post } = await apiFetch(`/posts/${postId}`);
    const mainEl = document.getElementById("threadMainPost");
    mainEl.innerHTML = "";
    mainEl.appendChild(renderPostCard(post, { clickable: false }));

    const repliesEl = document.getElementById("threadRepliesList");
    repliesEl.innerHTML = "";
    (post.replies || []).forEach((r) => {
      repliesEl.appendChild(renderPostCard({ ...r, likes: 0, reposts: 0 }, { clickable: false }));
    });
  } catch (err) {
    showToast(err.message);
  }
}

function bindEvents() {
  document.querySelectorAll("[data-screen]").forEach((btn) => {
    btn.addEventListener("click", () => switchScreen(btn.dataset.screen));
  });
  document.getElementById("brandHomeBtn").addEventListener("click", () => switchScreen("home"));
  document.getElementById("threadBackBtn").addEventListener("click", () => switchScreen(state.previousScreen || "home"));

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.feedTab = btn.dataset.tab;
      loadFeed();
    });
  });

  const inlineInput = document.getElementById("inlinePostInput");
  inlineInput.addEventListener("input", () => {
    document.getElementById("inlineCharCount").textContent = String(280 - inlineInput.value.length);
  });
  document.getElementById("inlineComposerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    await createPost(inlineInput.value);
    inlineInput.value = "";
    document.getElementById("inlineCharCount").textContent = "280";
  });

  const composerModal = document.getElementById("composerModal");
  document.getElementById("openComposerBtn").addEventListener("click", () => {
    composerModal.hidden = false;
    document.getElementById("modalPostInput").focus();
  });
  document.getElementById("closeComposerBtn").addEventListener("click", () => {
    composerModal.hidden = true;
  });
  document.getElementById("modalPostSubmitBtn").addEventListener("click", async () => {
    const input = document.getElementById("modalPostInput");
    await createPost(input.value);
    input.value = "";
    composerModal.hidden = true;
  });

  const authModal = document.getElementById("authModal");
  document.getElementById("openAuthBtn").addEventListener("click", () => {
    authModal.hidden = false;
  });
  document.getElementById("accountCardBtn").addEventListener("click", () => {
    authModal.hidden = false;
  });
  document.getElementById("closeAuthBtn").addEventListener("click", () => {
    authModal.hidden = true;
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    saveUserSession(null);
    authModal.hidden = true;
    showToast("Signed out");
    loadTrendsAndUsers();
    loadFeed();
  });

  document.getElementById("loginBtn").addEventListener("click", async (e) => {
    e.preventDefault();
    const handle = document.getElementById("authHandleInput").value.trim();
    if (!handle) {
      showToast("Enter a handle to log in.");
      return;
    }
    try {
      const { data: user } = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ handle })
      });
      saveUserSession(user);
      authModal.hidden = true;
      showToast(`Signed in as ${user.handle}`);
      loadTrendsAndUsers();
      loadFeed();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("signupBtn").addEventListener("click", async () => {
    const name = document.getElementById("authNameInput").value.trim();
    const handle = document.getElementById("authHandleInput").value.trim();
    const bio = document.getElementById("authBioInput").value.trim();
    if (!name || !handle) {
      showToast("Enter both Display Name and Handle to sign up.");
      return;
    }
    try {
      const { status, data: user } = await apiFetch("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, handle, bio })
      });
      saveUserSession(user);
      authModal.hidden = true;
      showToast(
        status === 201
          ? `Welcome, ${user.name}`
          : `Handle ${user.handle} already exists — signed in as ${user.name}`
      );
      loadTrendsAndUsers();
      loadFeed();
    } catch (err) {
      showToast(err.message);
    }
  });

  const profileModal = document.getElementById("editProfileModal");
  document.getElementById("editProfileBtn").addEventListener("click", () => {
    document.getElementById("editNameInput").value = state.user?.name || "";
    document.getElementById("editBioInput").value = state.user?.bio || "";
    profileModal.hidden = false;
  });
  document.getElementById("closeProfileModalBtn").addEventListener("click", () => {
    profileModal.hidden = true;
  });
  document.getElementById("editProfileForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const { data: updated } = await apiFetch("/users/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: document.getElementById("editNameInput").value.trim(),
          bio: document.getElementById("editBioInput").value.trim()
        })
      });
      saveUserSession(updated);
      profileModal.hidden = true;
      showToast("Profile updated");
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("threadReplyForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("threadReplyInput");
    const text = input.value.trim();
    if (!text || !state.activeThreadPostId) return;
    try {
      await apiFetch(`/posts/${state.activeThreadPostId}/reply`, {
        method: "POST",
        body: JSON.stringify({
          author: state.user?.name || "Student",
          handle: state.user?.handle || "@student",
          avatar: state.user?.avatar || "S",
          text
        })
      });
      input.value = "";
      await openThread(state.activeThreadPostId);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("exploreSearchInput").addEventListener("input", (e) => {
    runSearch(e.target.value.trim());
  });
  document.getElementById("railSearchInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const q = e.target.value.trim();
      switchScreen("explore");
      document.getElementById("exploreSearchInput").value = q;
      runSearch(q);
    }
  });

  document.getElementById("dmSendForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("dmInput");
    const text = input.value.trim();
    if (!text) return;
    state.dmThreads[state.dmActiveHandle] = state.dmThreads[state.dmActiveHandle] || [];
    state.dmThreads[state.dmActiveHandle].push({ from: "me", text });
    input.value = "";
    renderMessages();
  });

  document.getElementById("grokForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("grokInput");
    const prompt = input.value.trim();
    if (!prompt) return;
    const chat = document.getElementById("grokMessages");
    const empty = chat.querySelector(".empty-msg");
    if (empty) empty.remove();

    const userBubble = document.createElement("div");
    userBubble.className = "bubble me";
    userBubble.textContent = prompt;
    chat.appendChild(userBubble);

    const aiBubble = document.createElement("div");
    aiBubble.className = "bubble";
    aiBubble.textContent = `Grok note on "${prompt}": Top chatter is centered around late matchday comebacks, runway silhouettes, vinyl reissues, and luxury market flows.`;
    chat.appendChild(aiBubble);

    input.value = "";
    chat.scrollTop = chat.scrollHeight;
  });
}

(async function init() {
  const saved = localStorage.getItem(SESSION_KEY);
  if (saved) {
    try {
      state.user = JSON.parse(saved);
    } catch {
      state.user = null;
    }
  }
  renderUserChrome();
  bindEvents();
  await loadTrendsAndUsers();
  await loadFeed();
})();