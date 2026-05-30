// ==========================================================================
// AURA CENTRAL WEB FRONTEND CONTROLLER
// ==========================================================================

// 1. Global Application State
const AppState = {
  currentUser: null,
  posts: [],
  selectedCategory: 'All',
  searchQuery: '',
  theme: 'dark' // Default theme
};

// 2. Initial Application Bootstrapping
document.addEventListener('DOMContentLoaded', async () => {
  console.log('Bootstrapping Aura Platform Front-end...');
  
  // A. Load Visual Theme
  initTheme();

  // B. Load user session from local storage token
  try {
    const authData = await ApiService.getMe();
    if (authData && authData.user) {
      AppState.currentUser = authData.user;
    }
  } catch (err) {
    console.warn('Session restoration failed:', err);
  }

  // C. Render standard layout components (Navbar Auth badges)
  updateAuthHeader();

  // D. Bind global event handlers (Modals, logouts, themes)
  bindGlobalEvents();

  // E. Declare client-side SPA routes
  initAppRoutes();
});

// --- THEME HANDLING MODULE ---
function initTheme() {
  const savedTheme = localStorage.getItem('aura_theme');
  if (savedTheme) {
    AppState.theme = savedTheme;
  } else {
    // Check user OS system preferences
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    AppState.theme = prefersLight ? 'light' : 'dark';
  }
  document.documentElement.setAttribute('data-theme', AppState.theme);
}

function toggleTheme() {
  AppState.theme = AppState.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', AppState.theme);
  localStorage.setItem('aura_theme', AppState.theme);
  
  // Custom subtle sound or haptic alert could go here
  Toast.info(`Switched to ${AppState.theme} mode`);
}

// --- AUTHENTICATION HEADER RENDERER ---
function updateAuthHeader() {
  const container = document.getElementById('auth-header-area');
  if (!container) return;

  if (AppState.currentUser) {
    // Logged in visual badge
    const firstChar = AppState.currentUser.username.charAt(0).toUpperCase();
    container.innerHTML = `
      <div class="user-badge" id="btn-user-profile">
        <div class="user-avatar" style="background: ${AppState.currentUser.avatar_color}">
          ${firstChar}
        </div>
        <span class="user-name">${AppState.currentUser.username}</span>
      </div>
    `;

    // Dropdown/Logout interaction on click
    document.getElementById('btn-user-profile').addEventListener('click', (e) => {
      e.stopPropagation();
      showUserProfileMenu();
    });
  } else {
    // Logged out actions
    container.innerHTML = `
      <button class="primary-gradient-btn" id="btn-header-login" style="padding: 10px 20px; border-radius: 40px; font-size: 0.9rem;">
        <span>Join Sanctuary</span>
      </button>
    `;

    document.getElementById('btn-header-login').addEventListener('click', () => {
      openAuthModal('login');
    });
  }
}

// Show a sleek popup context menu for user actions
function showUserProfileMenu() {
  // Remove existing dropdown if any
  const existingMenu = document.getElementById('user-profile-menu');
  if (existingMenu) {
    existingMenu.remove();
    return;
  }

  const dropdown = document.createElement('div');
  dropdown.id = 'user-profile-menu';
  dropdown.className = 'glass-element card-glow';
  dropdown.style.position = 'absolute';
  dropdown.style.top = '74px';
  dropdown.style.right = '24px';
  dropdown.style.zIndex = '500';
  dropdown.style.padding = '12px';
  dropdown.style.borderRadius = 'var(--border-radius-md)';
  dropdown.style.minWidth = '200px';
  dropdown.style.display = 'flex';
  dropdown.style.flexDirection = 'column';
  dropdown.style.gap = '6px';
  dropdown.style.boxShadow = '0 10px 30px rgba(0,0,0,0.3)';
  dropdown.style.animation = 'fadeInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)';

  dropdown.innerHTML = `
    <div style="padding: 6px 12px; font-size: 0.8rem; color: var(--text-muted); border-bottom: 1px solid var(--border-glass); margin-bottom: 6px;">
      Logged in as <strong>${AppState.currentUser.username}</strong>
    </div>
    <a href="#/create" class="glass-btn" style="justify-content: flex-start; padding: 10px 12px; font-size: 0.9rem; border-radius: var(--border-radius-sm); border: none; background: none;">
      ✍️ Write Story
    </a>
    <button id="btn-logout" class="glass-btn" style="justify-content: flex-start; padding: 10px 12px; font-size: 0.9rem; border-radius: var(--border-radius-sm); border: none; background: none; color: #ef4444; text-align: left;">
      🔒 Log Out
    </button>
  `;

  document.body.appendChild(dropdown);

  // Bind click-away and handlers
  const clickAway = () => {
    dropdown.remove();
    document.removeEventListener('click', clickAway);
  };
  
  setTimeout(() => {
    document.addEventListener('click', clickAway);
  }, 50);

  document.getElementById('btn-logout').addEventListener('click', () => {
    ApiService.clearToken();
    AppState.currentUser = null;
    updateAuthHeader();
    Toast.success('Successfully logged out.');
    
    // Redirect if we are on writing/editing page
    const currentHash = window.location.hash;
    if (currentHash === '#/create' || currentHash.startsWith('#/edit')) {
      Router.navigate('#/');
    } else {
      Router.resolve(); // Re-render current feed/details with logged out states
    }
  });
}

// --- GLOBAL MODAL CONTROLLERS ---
let activeModalTab = 'login';

function openAuthModal(tab = 'login') {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;

  modal.classList.remove('hidden');
  document.getElementById('modal-error-message').classList.add('hidden');
  switchAuthTab(tab);
}

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;

  modal.classList.add('hidden');
}

function switchAuthTab(tab) {
  activeModalTab = tab;
  
  const loginTabBtn = document.getElementById('tab-login-btn');
  const registerTabBtn = document.getElementById('tab-register-btn');
  const loginForm = document.getElementById('form-login');
  const registerForm = document.getElementById('form-register');

  if (tab === 'login') {
    loginTabBtn.classList.add('active');
    registerTabBtn.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
  } else {
    loginTabBtn.classList.remove('active');
    registerTabBtn.classList.add('active');
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
  }
}

function bindGlobalEvents() {
  // Theme Toggle click
  document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);

  // Close Modal triggers
  document.getElementById('btn-modal-close').addEventListener('click', closeAuthModal);
  document.getElementById('auth-modal').addEventListener('click', (e) => {
    if (e.target.id === 'auth-modal') {
      closeAuthModal();
    }
  });

  // Esc key closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAuthModal();
  });

  // Modal Tab switches
  document.getElementById('tab-login-btn').addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('tab-register-btn').addEventListener('click', () => switchAuthTab('register'));

  // Bind forms submissions
  document.getElementById('form-login').addEventListener('submit', handleLoginSubmit);
  document.getElementById('form-register').addEventListener('submit', handleRegisterSubmit);

  // Desktop category navigation updates
  const navLinks = document.querySelectorAll('#desktop-nav .nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const cat = link.getAttribute('data-category');
      AppState.selectedCategory = cat;

      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      Router.navigate('#/'); // Navigate home which triggers full feed re-fetch
    });
  });

  // Brand Logo click resets filter
  document.getElementById('btn-logo').addEventListener('click', (e) => {
    e.preventDefault();
    AppState.selectedCategory = 'All';
    AppState.searchQuery = '';
    
    // De-activate all nav items and activate "All Stories"
    navLinks.forEach(l => l.classList.remove('active'));
    document.getElementById('nav-all').classList.add('active');
    
    Router.navigate('#/');
  });
}

// Form Handlers
async function handleLoginSubmit(e) {
  e.preventDefault();
  const identifier = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  const errorBox = document.getElementById('modal-error-message');
  const submitBtn = document.getElementById('btn-submit-login');

  // Trigger spinner
  submitBtn.querySelector('.btn-spinner').classList.remove('hidden');
  submitBtn.querySelector('span').textContent = 'Opening security vaults...';
  errorBox.classList.add('hidden');

  try {
    const authData = await ApiService.login(identifier, password);
    AppState.currentUser = authData.user;
    
    updateAuthHeader();
    closeAuthModal();
    Toast.success(`Welcome back, ${authData.user.username}!`);
    
    // Clear forms inputs
    e.target.reset();
    
    // Reload active view state
    Router.resolve();
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.remove('hidden');
    // Inline shake effect on validation error
    errorBox.style.animation = 'none';
    setTimeout(() => { errorBox.style.animation = 'shake 0.35s ease-in-out'; }, 10);
  } finally {
    submitBtn.querySelector('.btn-spinner').classList.add('hidden');
    submitBtn.querySelector('span').textContent = 'Unlocking access';
  }
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  const username = document.getElementById('register-username').value;
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;
  const errorBox = document.getElementById('modal-error-message');
  const submitBtn = document.getElementById('btn-submit-register');

  // Validate password length
  if (password.length < 6) {
    errorBox.textContent = 'Password must be at least 6 characters.';
    errorBox.classList.remove('hidden');
    return;
  }

  submitBtn.querySelector('.btn-spinner').classList.remove('hidden');
  submitBtn.querySelector('span').textContent = 'Generating sanctuary profile...';
  errorBox.classList.add('hidden');

  try {
    const authData = await ApiService.register(username, email, password);
    AppState.currentUser = authData.user;

    updateAuthHeader();
    closeAuthModal();
    Toast.success(`Account registered! Welcome to the hub, ${username}.`);
    
    e.target.reset();
    Router.resolve();
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.remove('hidden');
    errorBox.style.animation = 'none';
    setTimeout(() => { errorBox.style.animation = 'shake 0.35s ease-in-out'; }, 10);
  } finally {
    submitBtn.querySelector('.btn-spinner').classList.add('hidden');
    submitBtn.querySelector('span').textContent = 'Creating your sanctuary';
  }
}


// --- TOAST ENGINE MODULE ---
const Toast = {
  spawn(message, type = 'info', icon = '✨') {
    const container = document.getElementById('toast-root');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type} glass-element`;
    
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);

    // Fade out and remove after delay
    setTimeout(() => {
      toast.classList.add('toast-out');
      toast.addEventListener('animationend', () => {
        toast.remove();
      });
    }, 3500);
  },

  success(msg) { this.spawn(msg, 'success', '✅'); },
  error(msg) { this.spawn(msg, 'error', '🚨'); },
  info(msg) { this.spawn(msg, 'info', '💡'); }
};


// --- ROUTE DEFINITIONS & INITIALIZATION ---
function initAppRoutes() {
  Router.addRoute('#/', renderFeed);
  Router.addRoute('#/post/:id', (params) => renderPostDetail(params.id));
  Router.addRoute('#/create', () => {
    if (!AppState.currentUser) {
      Toast.error('Please log in to write an article.');
      Router.navigate('#/');
      openAuthModal('login');
      return;
    }
    renderEditor();
  });
  Router.addRoute('#/edit/:id', (params) => {
    if (!AppState.currentUser) {
      Toast.error('Please log in first.');
      Router.navigate('#/');
      return;
    }
    renderEditor(params.id);
  });

  // Start the engine!
  Router.init();
}


// ==========================================================================
// 3. PAGE VIEW RENDERING ENGINE
// ==========================================================================

// Helper to clear view container and inject content
function prepareViewContainer() {
  const view = document.getElementById('app-view');
  view.innerHTML = `
    <div class="initial-loader">
      <div class="loader-spinner"></div>
    </div>
  `;
  return view;
}

// ---------------------------------------------------------
// ROUTE 1: Main Landing Dashboard (Blog Cards Grid)
// ---------------------------------------------------------
async function renderFeed() {
  const view = prepareViewContainer();

  try {
    // Fetch posts filtered by active category & search queries
    const { posts } = await ApiService.getPosts({
      category: AppState.selectedCategory,
      search: AppState.searchQuery
    });

    // Make sure navbar indicator highlights correct link if navigate is programmatically driven
    const navLinks = document.querySelectorAll('#desktop-nav .nav-link');
    navLinks.forEach(l => {
      const cat = l.getAttribute('data-category');
      if (cat === AppState.selectedCategory) {
        l.classList.add('active');
      } else {
        l.classList.remove('active');
      }
    });

    // Clean viewport and inject dashboard container
    view.innerHTML = `
      <div class="container fade-in-up">
        
        <!-- Welcome Hero Panel -->
        <section class="hero-section">
          <div class="hero-tag">
            <span>✨</span> Creative Publishing & Community Conversations
          </div>
          <h1 class="hero-title">
            Where ideas find their <span>truest voice</span>.
          </h1>
          <p class="hero-subtitle">
            A beautiful aesthetic sanctuary built for designers, engineers, and digital writers to share articles and engage in high-fidelity conversations.
          </p>
          <a href="#/create" class="primary-gradient-btn">
            <span>Share your perspective</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </a>
        </section>

        <!-- Search + Filtering toolbar -->
        <div class="feed-toolbar glass-element">
          <div class="search-box">
            <input type="text" id="feed-search-field" class="search-input" placeholder="Search topics, summaries, tags..." value="${AppState.searchQuery}">
            <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>

          <div class="filter-group">
            <select class="filter-select" id="feed-category-filter">
              <option value="All" ${AppState.selectedCategory === 'All' ? 'selected' : ''}>📁 All Categories</option>
              <option value="Design" ${AppState.selectedCategory === 'Design' ? 'selected' : ''}>🎨 Design Aesthetics</option>
              <option value="Technology" ${AppState.selectedCategory === 'Technology' ? 'selected' : ''}>💻 Core Technology</option>
              <option value="Community" ${AppState.selectedCategory === 'Community' ? 'selected' : ''}>🤝 Community Spaces</option>
            </select>
          </div>
        </div>

        <!-- Post Grid Section -->
        <div class="posts-section">
          ${
            posts.length === 0 
            ? `
              <div class="empty-state glass-element">
                <div class="empty-icon">🏜️</div>
                <h3 class="empty-title">Silence in the Sanctuary</h3>
                <p class="empty-desc">No articles match your search criteria. Why not write the first story and fill this blank space?</p>
                <a href="#/create" class="primary-gradient-btn" style="margin-top: 20px;">
                  <span>Write First Story</span>
                </a>
              </div>
            `
            : `
              <div class="posts-grid">
                ${posts.map(post => renderPostCardHTML(post)).join('')}
              </div>
            `
          }
        </div>
      </div>
    `;

    // Bind Search Toolbar Handlers
    const searchField = document.getElementById('feed-search-field');
    let searchDebounce;
    searchField.addEventListener('input', (e) => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        AppState.searchQuery = e.target.value;
        Router.resolve(); // Fast re-render view with active search
      }, 500);
    });

    // Handle keypress Enter on search field to execute immediately
    searchField.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        clearTimeout(searchDebounce);
        AppState.searchQuery = e.target.value;
        Router.resolve();
      }
    });

    const categoryFilter = document.getElementById('feed-category-filter');
    categoryFilter.addEventListener('change', (e) => {
      AppState.selectedCategory = e.target.value;
      Router.resolve();
    });

  } catch (err) {
    view.innerHTML = `
      <div class="container" style="text-align: center; padding: 60px 0;">
        <h2>💥 Fetch Error</h2>
        <p style="color: var(--text-muted); margin: 20px 0;">Failed to establish communication database link: ${err.message}</p>
        <button class="primary-gradient-btn" onclick="Router.resolve()"><span>Retry Syncing</span></button>
      </div>
    `;
  }
}

// Generate single card layouts
function renderPostCardHTML(post) {
  const firstChar = post.author_name.charAt(0).toUpperCase();
  const dateFormatted = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Calculate generic reading time (200 WPM average)
  const wordCount = post.content.split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  return `
    <article class="post-card glass-element card-glow">
      <div class="post-image-wrapper">
        <span class="post-card-category">${post.category}</span>
        <img class="post-card-img" src="${post.cover_image}" alt="Article Cover detailing ${post.title}" loading="lazy">
      </div>
      <div class="post-card-body">
        <div class="post-card-date">${dateFormatted} &bull; ⏱️ ${readTime} min read</div>
        <h2 class="post-card-title">
          <a href="#/post/${post.id}">${post.title}</a>
        </h2>
        <p class="post-card-summary">${post.summary}</p>
        <div class="post-card-footer">
          <div class="author-info">
            <div class="author-avatar-small" style="background: ${post.author_avatar}">
              ${firstChar}
            </div>
            <span class="author-name-small">${post.author_name}</span>
          </div>
          <a href="#/post/${post.id}" class="read-more-link" aria-label="Read full article: ${post.title}">
            <span>Read</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </a>
        </div>
      </div>
    </article>
  `;
}

// ---------------------------------------------------------
// ROUTE 2: Full Post Details & Interactive Comments Threads
// ---------------------------------------------------------
async function renderPostDetail(postId) {
  const view = prepareViewContainer();

  try {
    // Parallel API call for Post and Comments to maximize performance
    const [postRes, commentsRes] = await Promise.all([
      ApiService.getPost(postId),
      ApiService.getComments(postId)
    ]);

    const post = postRes.post;
    const comments = commentsRes.comments;

    const firstChar = post.author_name.charAt(0).toUpperCase();
    const dateFormatted = new Date(post.created_at).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    const isAuthor = AppState.currentUser && AppState.currentUser.id === post.author_id;

    // Convert newlines/Markdown styles in content to clean HTML nodes
    const renderedBody = parseMarkdownToHTML(post.content);

    view.innerHTML = `
      <div class="container fade-in-up">
        <div class="post-detail-container">
          
          <!-- Back navigation button -->
          <a href="#/" class="back-btn glass-btn">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            <span>Back to Stories</span>
          </a>

          <!-- Article Header details -->
          <header class="post-header">
            <div class="post-meta-top">
              <span class="post-category-tag">${post.category}</span>
              <span class="post-date-tag">${dateFormatted}</span>
            </div>
            
            <h1 class="post-main-title">${post.title}</h1>
            
            <div class="post-author-bar">
              <div class="author-info">
                <div class="author-avatar" style="background: ${post.author_avatar}; width: 44px; height: 44px; font-size: 1.1rem;">
                  ${firstChar}
                </div>
                <div>
                  <div class="author-name-small" style="font-size: 1rem; color: var(--text-main);">${post.author_name}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted);">Author Columnist</div>
                </div>
              </div>

              <!-- Owner Control Toolbar -->
              ${
                isAuthor 
                ? `
                  <div class="article-owner-controls">
                    <a href="#/edit/${post.id}" class="glass-btn" style="padding: 10px 18px;" id="btn-edit-post">
                      <span>✏️ Edit Article</span>
                    </a>
                    <button class="glass-btn danger-btn" style="padding: 10px 18px;" id="btn-delete-post">
                      <span>🗑️ Delete</span>
                    </button>
                  </div>
                `
                : ''
              }
            </div>
          </header>

          <!-- Featured Cover Image -->
          <div class="post-cover-container">
            <img class="post-cover-img" src="${post.cover_image}" alt="Article Featured Graphic for ${post.title}">
          </div>

          <!-- Rich Text Article Body -->
          <article class="post-content">
            ${renderedBody}
          </article>

          <!-- Dynamic Comments Block -->
          <section class="comments-section">
            <h2 class="comments-header">
              <span>Conversational Hub</span> 
              <span class="comments-count-badge" id="comment-count-label">${comments.length} comments</span>
            </h2>

            <!-- Add Comment Form Container -->
            <div class="add-comment-box glass-element" id="add-comment-wrapper">
              ${
                AppState.currentUser
                ? `
                  <form class="comment-form" id="form-submit-comment">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                      <div class="comment-avatar" style="background: ${AppState.currentUser.avatar_color}; width: 28px; height: 28px; font-size: 0.75rem;">
                        ${AppState.currentUser.username.charAt(0).toUpperCase()}
                      </div>
                      <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">Share your perspective as ${AppState.currentUser.username}</span>
                    </div>
                    <textarea class="comment-textarea" id="comment-body-field" placeholder="Add constructive thoughts, ask clarifying questions, or give aesthetic feedback..." required></textarea>
                    <div class="comment-submit-row">
                      <button type="submit" class="primary-gradient-btn" style="padding: 10px 22px; font-size: 0.9rem; border-radius: var(--border-radius-sm);">
                        <span>Publish Comment</span>
                      </button>
                    </div>
                  </form>
                `
                : `
                  <div class="comment-prompt">
                    <p style="font-size: 0.95rem; color: var(--text-body);">
                      Have an opinion on this piece? 
                      <span class="comment-prompt-btn" id="comment-login-trigger">Log in to your account</span> to participate in the conversation.
                    </p>
                  </div>
                `
              }
            </div>

            <!-- List of Comments -->
            <div class="comments-list" id="comments-render-list">
              ${
                comments.length === 0
                ? `<p class="no-comments-placeholder" style="text-align: center; color: var(--text-muted); padding: 20px 0;">No comments published yet. Be the first to share your thoughts!</p>`
                : comments.map(comment => renderCommentHTML(comment, post.author_id)).join('')
              }
            </div>

          </section>
        </div>
      </div>
    `;

    // Bind comments trigger for nonlogged users
    if (!AppState.currentUser) {
      document.getElementById('comment-login-trigger').addEventListener('click', () => {
        openAuthModal('login');
      });
    } else {
      // Bind comment submit
      document.getElementById('form-submit-comment').addEventListener('submit', async (e) => {
        e.preventDefault();
        const contentField = document.getElementById('comment-body-field');
        const content = contentField.value;

        try {
          const res = await ApiService.createComment(post.id, content);
          Toast.success('Comment successfully published!');
          contentField.value = '';
          
          // Re-render single detail view to immediately reflect changes
          renderPostDetail(post.id);
        } catch (err) {
          Toast.error(`Failed to post comment: ${err.message}`);
        }
      });
    }

    // Bind owner actions
    if (isAuthor) {
      document.getElementById('btn-delete-post').addEventListener('click', async () => {
        const confirmDelete = confirm('⚠️ Absolute Danger: Are you sure you want to permanently delete this article? This action is irreversible and deletes all comments.');
        if (!confirmDelete) return;

        try {
          await ApiService.deletePost(post.id);
          Toast.success('Article deleted from directory.');
          Router.navigate('#/');
        } catch (err) {
          Toast.error(`Failed to delete: ${err.message}`);
        }
      });
    }

    // Bind comment delete buttons dynamically
    const deleteButtons = document.querySelectorAll('.comment-delete-btn');
    deleteButtons.forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const commentId = btn.getAttribute('data-id');
        const confirmDel = confirm('Delete comment?');
        if (!confirmDel) return;

        try {
          await ApiService.deleteComment(commentId);
          Toast.success('Comment removed.');
          renderPostDetail(post.id);
        } catch (err) {
          Toast.error(`Error: ${err.message}`);
        }
      });
    });

  } catch (err) {
    view.innerHTML = `
      <div class="container" style="text-align: center; padding: 60px 0;">
        <h2>🏜️ Article Missing</h2>
        <p style="color: var(--text-muted); margin: 20px 0;">Failed to find article: ${err.message}</p>
        <a href="#/" class="primary-gradient-btn"><span>Return Home</span></a>
      </div>
    `;
  }
}

// Generate single comment HTML row
function renderCommentHTML(comment, postAuthorId) {
  const firstChar = comment.author_name.charAt(0).toUpperCase();
  const dateFormatted = new Date(comment.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // Authorization check: Is current user comment owner OR post owner?
  const canDelete = AppState.currentUser && (
    AppState.currentUser.id === comment.author_id || 
    AppState.currentUser.id === postAuthorId
  );

  const isPostAuthor = comment.author_id === postAuthorId;

  return `
    <div class="comment-card glass-element">
      <div class="comment-avatar" style="background: ${comment.author_avatar}">
        ${firstChar}
      </div>
      <div class="comment-body">
        <div class="comment-meta">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="commenter-name">${comment.author_name}</span>
            ${isPostAuthor ? `<span style="font-size: 0.7rem; font-weight:600; padding: 2px 6px; border-radius: 10px; background: var(--primary-glow); color: var(--primary);">Author</span>` : ''}
          </div>
          <span class="comment-date">${dateFormatted}</span>
        </div>
        <p class="comment-text">${escapeHTML(comment.content)}</p>
        ${
          canDelete 
          ? `
            <div class="comment-actions">
              <span class="comment-delete-btn" data-id="${comment.id}">Delete</span>
            </div>
          `
          : ''
        }
      </div>
    </div>
  `;
}

// ---------------------------------------------------------
// ROUTE 3: Article Drafting Workspace (Create/Edit Card Form)
// ---------------------------------------------------------
async function renderEditor(postId = null) {
  const view = prepareViewContainer();
  const isEditMode = postId !== null;
  let post = null;

  if (isEditMode) {
    try {
      const res = await ApiService.getPost(postId);
      post = res.post;
      // Safety ownership checks
      if (!AppState.currentUser || AppState.currentUser.id !== post.author_id) {
        Toast.error('Forbidden. Access denied.');
        Router.navigate('#/');
        return;
      }
    } catch (err) {
      Toast.error('Failed to retrieve requested story.');
      Router.navigate('#/');
      return;
    }
  }

  const defaultTitle = isEditMode ? 'Modify Article Sanctuary' : 'Draft a New Story';
  const defaultSub = isEditMode 
    ? `Polishing your draft or updating your article to maintain premium educational relevance.`
    : `Spread your thoughts, showcase clean CSS hacks, or teach architectural paradigms. Markdown is supported.`;

  view.innerHTML = `
    <div class="container fade-in-up">
      <div class="editor-container">
        
        <a href="${isEditMode ? `#/post/${postId}` : '#/'}" class="back-btn glass-btn">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          <span>Cancel & Return</span>
        </a>

        <div class="editor-card glass-element card-glow">
          <h1 class="editor-title">${defaultTitle}</h1>
          <p class="editor-desc">${defaultSub}</p>

          <form class="editor-form" id="form-story-editor">
            
            <div class="editor-form-group">
              <label class="editor-label" for="editor-title-field">Article Title</label>
              <input type="text" id="editor-title-field" class="editor-input" placeholder="Type a compelling, magnetic headline..." required value="${isEditMode ? escapeAttr(post.title) : ''}">
            </div>

            <div class="editor-form-group">
              <label class="editor-label" for="editor-category-field">Category Column</label>
              <select id="editor-category-field" class="editor-select" required>
                <option value="" disabled selected>Select category...</option>
                <option value="Design" ${isEditMode && post.category === 'Design' ? 'selected' : ''}>🎨 Design Aesthetics</option>
                <option value="Technology" ${isEditMode && post.category === 'Technology' ? 'selected' : ''}>💻 Core Technology</option>
                <option value="Community" ${isEditMode && post.category === 'Community' ? 'selected' : ''}>🤝 Community Spaces</option>
              </select>
            </div>

            <div class="editor-form-group">
              <label class="editor-label" for="editor-cover-field">Featured Cover URL</label>
              <input type="url" id="editor-cover-field" class="editor-input" placeholder="https://images.unsplash.com/..." value="${isEditMode ? escapeAttr(post.cover_image) : ''}">
              <span class="input-hint">Unsplash or absolute image link. Leave empty for dynamic custom category matching.</span>
            </div>

            <div class="editor-form-group">
              <label class="editor-label" for="editor-summary-field">Abstract / Synopsis</label>
              <textarea id="editor-summary-field" class="editor-textarea" placeholder="Brief summary of the article appearing in directory feeds..." max-length="200">${isEditMode ? escapeHTML(post.summary) : ''}</textarea>
              <span class="input-hint">Max 200 characters. If left empty, a synopsis will be auto-generated from your body text.</span>
            </div>

            <div class="editor-form-group">
              <label class="editor-label" for="editor-content-field">Article Contents</label>
              <textarea id="editor-content-field" class="editor-textarea" placeholder="Write your hearts out... Write using Markdown syntax for header sections, quotes, code, bullet lists, etc." required>${isEditMode ? escapeHTML(post.content) : ''}</textarea>
              <span class="input-hint">💡 ProTip: Use standard Markdown formatting like # Heading, **bold**, *italic*, \`code\`, and [links](http://...).</span>
            </div>

            <div class="editor-actions-row">
              <button type="submit" class="primary-gradient-btn" id="btn-submit-editor">
                <span>${isEditMode ? 'Update Sanctuary Draft' : 'Publish Story'}</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  `;

  // Submit Handler
  document.getElementById('form-story-editor').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('btn-submit-editor');
    submitBtn.disabled = true;
    submitBtn.querySelector('span').textContent = 'Syncing nodes...';

    const title = document.getElementById('editor-title-field').value;
    const category = document.getElementById('editor-category-field').value;
    const cover_image = document.getElementById('editor-cover-field').value || null;
    const summary = document.getElementById('editor-summary-field').value || null;
    const content = document.getElementById('editor-content-field').value;

    const payload = { title, category, cover_image, summary, content };

    try {
      if (isEditMode) {
        await ApiService.updatePost(postId, payload);
        Toast.success('Article draft successfully updated!');
        Router.navigate(`#/post/${postId}`);
      } else {
        const res = await ApiService.createPost(payload);
        Toast.success('Congratulations! Your story has been published.');
        Router.navigate(`#/post/${res.post.id}`);
      }
    } catch (err) {
      Toast.error(`Publishing failure: ${err.message}`);
      submitBtn.disabled = false;
      submitBtn.querySelector('span').textContent = isEditMode ? 'Update Sanctuary Draft' : 'Publish Story';
    }
  });
}


// ==========================================================================
// 4. MICRO-UTILITIES (MARKDOWN PARSERS & SANITIZERS)
// ==========================================================================

// Parse markdown tags to structural HTML tags
function parseMarkdownToHTML(markdown) {
  let html = escapeHTML(markdown);

  // Parse Headings
  html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>');
  html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>');
  html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');

  // Parse Blockquotes
  html = html.replace(/^&gt; (.*?)$/gm, '<blockquote>$1</blockquote>');

  // Parse Code blocks (fenced)
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

  // Parse inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Parse bold and italics
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Parse Links: [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color: var(--primary); text-decoration: underline;">$1</a>');

  // Parse bullet lists
  html = html.replace(/^\* (.*?)$/gm, '<li>$1</li>');
  // Wrap sequential <li> tags inside a single <ul> list container
  // A simple hacky regex to fix listing tags
  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');

  // Fix multiple paragraph blocks
  html = html.split('\n\n').map(p => {
    // Avoid double wrapping standard tag elements
    const trimmed = p.trim();
    if (trimmed.startsWith('<h') || trimmed.startsWith('<blockquote') || trimmed.startsWith('<pre') || trimmed.startsWith('<ul') || trimmed.startsWith('<li')) {
      return trimmed;
    }
    return trimmed !== '' ? `<p>${trimmed.replace(/\n/g, '<br>')}</p>` : '';
  }).join('\n');

  return html;
}

// Basic HTML sanitizers
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(str) {
  if (!str) return '';
  return str.replace(/"/g, '&quot;');
}
