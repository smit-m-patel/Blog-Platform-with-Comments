// ==========================================================================
// AURA CLIENT SPA HASH ROUTER
// ==========================================================================

const Router = {
  routes: {},
  fallbackRoute: '#/',

  // Bind a route regex/pattern to a callback
  addRoute(pattern, callback) {
    this.routes[pattern] = callback;
  },

  // Navigate programmatically
  navigate(hashPath) {
    window.location.hash = hashPath;
  },

  // Parse current hash and execute the matching route callback
  resolve() {
    const hash = window.location.hash || '#/';
    
    // Check direct match
    if (typeof this.routes[hash] === 'function') {
      this.routes[hash]({});
      return;
    }

    // Check parameterized routes (e.g. #/post/123 or #/edit/456)
    for (const pattern in this.routes) {
      // Convert standard parameterized syntax like '/post/:id' to dynamic regex
      if (pattern.includes(':')) {
        const regexStr = '^' + pattern
          .replace(/\//g, '\\/')
          .replace(/:[a-zA-Z0-9_]+/g, '([a-zA-Z0-9_]+)') + '$';
        const regex = new RegExp(regexStr);
        const match = hash.match(regex);

        if (match) {
          // Extract parameter names
          const paramNames = (pattern.match(/:[a-zA-Z0-9_]+/g) || []).map(p => p.substring(1));
          const params = {};
          
          paramNames.forEach((name, idx) => {
            params[name] = match[idx + 1];
          });

          this.routes[pattern](params);
          return;
        }
      }
    }

    // Handle fallback route
    console.warn(`Route not found for hash: ${hash}. Redirecting to fallback.`);
    this.navigate(this.fallbackRoute);
  },

  // Initialize event listeners
  init() {
    window.addEventListener('hashchange', () => this.resolve());
    // Run resolution on first load
    this.resolve();
  }
};
