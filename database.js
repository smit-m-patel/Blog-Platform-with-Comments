const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Helper function to run database queries using Promises
const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

const dbGet = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbAll = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Initialize the database tables
const initDatabase = async () => {
  try {
    // Enable Foreign Keys
    await dbRun('PRAGMA foreign_keys = ON');

    // Create Users Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        avatar_color TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Posts Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        summary TEXT NOT NULL,
        category TEXT NOT NULL,
        cover_image TEXT,
        author_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Create Comments Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER NOT NULL,
        author_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
        FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Check if seeding is needed
    const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
    if (userCount.count === 0) {
      console.log('Database empty. Seeding starting...');
      await seedDatabase();
      console.log('Database successfully seeded!');
    }
  } catch (err) {
    console.error('Error initializing database:', err);
    process.exit(1);
  }
};

// Seed initial high-quality data
const seedDatabase = async () => {
  // Hash seed passwords
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Insert seed users with distinct warm/cool pastel gradient indicator values
  // These HSL values will be parsed by the frontend to render stunning avatars
  await dbRun(`
    INSERT INTO users (username, email, password_hash, avatar_color)
    VALUES 
      ('ElaraVance', 'elara@creativeblog.com', ?, 'linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)'),
      ('MarcusDev', 'marcus@codelabs.io', ?, 'linear-gradient(135deg, #4E65FF 0%, #92EFFD 100%)'),
      ('SophiaAesthetics', 'sophia@designers.hub', ?, 'linear-gradient(135deg, #B5179E 0%, #7209B7 100%)')
  `, [passwordHash, passwordHash, passwordHash]);

  // Get user IDs
  const elara = await dbGet('SELECT id FROM users WHERE username = ?', ['ElaraVance']);
  const marcus = await dbGet('SELECT id FROM users WHERE username = ?', ['MarcusDev']);
  const sophia = await dbGet('SELECT id FROM users WHERE username = ?', ['SophiaAesthetics']);

  // 2. Insert seed posts - 9 highly-polished educational blogs

  // --- POST 1: Glassmorphism (Design) ---
  const post1Content = `
# Designing with Light, Shadows, and Blur

In modern interface design, glassmorphism has evolved from a passing trend into a core design system pillar. By creating layers of dynamic, semi-transparent materials that sit elegantly over vibrant gradient meshes, we achieve a visual depth that standard flat design can never replicate.

## Key Principles of Glassmorphism

To make glassmorphism look exceptionally premium rather than amateurish, you must master three core components:

1. **The Glass Core**: A translucent background with high blur values. Use HSL styling like \`hsla(0, 0%, 100%, 0.08)\` and add \`backdrop-filter: blur(16px)\`.
2. **The Frost Border**: The secret sauce of realistic glass. A sub-pixel border (\`1px solid\`) with slightly higher opacity at the top and left to mimic light falling from above.
3. **Multi-layered Shadows**: Avoid harsh, single dark shadows. Combine a soft, wide ambient shadow with a tighter, darker shadow directly under the element to root it in physical space.

### Implementing CSS Glassmorphic Panels

Here is the precise custom CSS structure to achieve this breathtaking layout:

\`\`\`css
.glass-panel {
  background: rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  box-shadow: 
    0 4px 30px rgba(0, 0, 0, 0.1),
    0 1px 0 rgba(255, 255, 255, 0.1) inset;
}
\`\`\`

When executed correctly, your application gains an immediate feeling of premium tactile luxury. In the next section, we will discuss how to optimize browser paint performance when using extensive filter properties.
  `.trim();

  // --- POST 2: SQLite Power (Technology) ---
  const post2Content = `
# Relational Power at Local Speed

When prototyping full-stack websites, developers often default to heavy cloud databases, complicating local setups. Enter SQLite: a self-contained, serverless, zero-configuration, and transactional SQL database engine that stores your entire relational world in a single file.

## Why SQLite is a Secret Superpower

Contrary to popular belief, SQLite isn't just for small toy scripts. It powers database storage on billions of mobile devices, web browsers, and enterprise applications. Here is why it shines:

* **Zero Infrastructure Overhead**: No Docker containers to spin up, no database ports to map, and no environment variable struggles. Your project simply runs everywhere immediately.
* **ACID Compliance**: Full relational safety. If your server encounters an error mid-transaction, SQLite guarantees complete data safety and recovery.
* **Bazinga Speed**: Since SQLite executes within the application's memory space, it bypasses network latency entirely, achieving microsecond query executions.

### Modern Promise Integration in Node.js

Traditional SQLite node drivers use callbacks, which quickly leads to nested callback spaghetti. By wrapping database runs inside standard JavaScript Promises, we unlock the elegant syntax of \`async/await\`:

\`\`\`javascript
const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};
\`\`\`

With this simple wrapper, query executions integrate cleanly into standard modern Express routing. Let us leverage this power to build robust, scalable APIs!
  `.trim();

  // --- POST 3: Digital Sanctuaries (Community) ---
  const post3Content = `
# Designing Digital Sanctuaries

Over the past decade, internet spaces have shifted from rich, community-driven boards into massive, algorithmically curated feeds. As builders, how do we craft digital spaces that foster real human connection, creative conversations, and positive engagement?

## Core Pillars of a Great Digital Sanctuary

1. **Aesthetic Calming Design**: High cognitive load prevents thoughtful contribution. Interface choices featuring soft, warm typography, generous white space, and low-contrast borders encourage calm browsing.
2. **Frictionless Interaction**: Creating a comment should feel natural, responsive, and immediate. Avoid multi-step forms. A clean textbox directly below the article keeps the conversation flowing.
3. **Respectful Ownership**: Users should always feel in control of their digital footprint. Providing clear, visual tools to edit or permanently delete their opinions ensures a high degree of digital trust.

By focusing on these human-centric details, we shift software from standard toolsets into welcoming online living rooms.
  `.trim();

  // --- POST 4: CSS Variables (Design) ---
  const post4Content = `
# Mastering CSS Custom Properties

For years, developers relied on preprocessors like Sass or Less to manage design tokens. However, the runtime nature of native CSS custom properties introduces dynamic capabilities that static preprocessors could never achieve.

## The Power of CSS Variables at Runtime

Unlike compiled variables, CSS variables are preserved in the browser. This allows them to inherit values through the DOM hierarchy, participate in transitions, and be directly manipulated with vanilla JavaScript:

\`\`\`javascript
// Adjust card rounding on the fly!
document.documentElement.style.setProperty('--border-radius-lg', '32px');
\`\`\`

### Safe Themes and HSL Architecture

By combining HSL color declarations with custom variables, we create theme architectures that adjust hues, saturations, and brightnesses in response to user state:

\`\`\`css
:root {
  --primary-hue: 260;
  --bg-lightness: 8%;
  --bg-color: hsl(260, 20%, var(--bg-lightness));
}

[data-theme="light"] {
  --bg-lightness: 97%;
}
\`\`\`

With this simple structure, toggling themes is reduced to a single DOM class switch, avoiding CSS duplication or custom stylesheet swaps.
  `.trim();

  // --- POST 5: Node.js Memory Leaks (Technology) ---
  const post5Content = `
# Hunting Memory Leaks in Production

A common pitfall of Node.js services is the creeping memory leak. An API server starts running at 50MB, but over weeks of high traffic, it slowly expands until the system runs out of memory (OOM) and crashes.

## Isolating Common Leak Vectors

Most Node.js memory leaks stem from three classic anti-patterns:

1. **Accidental Global Variables**: Declaring variables without \`const\`, \`let\`, or \`var\` binds them to the global Node context, preventing trash collection.
2. **Uncleared Event Listeners**: Attaching observers inside recurring route calls without calling \`removeListener\` when the request terminates.
3. **Closure Scope Retainers**: Passing large context structures to callbacks stored in active, long-lived global timers.

### Isolating Leaks with Heap Snapshots

When analyzing a suspicious service, take sequential heap snapshots using Node's inspection tools:

\`\`\`bash
node --inspect server.js
\`\`\`

By comparing snapshots taken 10 minutes apart under simulated traffic, you quickly pinpoint exactly which constructors or closure structures are accumulating in active memory space.
  `.trim();

  // --- POST 6: Micro-interactions (Design) ---
  const post6Content = `
# The Psychology of UI Micro-interactions

Micro-interactions are the subtle animation feedback cues that happen when a user interacts with a system—like the bounce of a toggle button, the slide of a toast popup, or the shimmer of a loader.

## Why Tiny Details Drive Big Engagement

Humans are highly sensitive to physical mechanics. When digital products provide tactile feedback, they reduce user anxiety by answering a key cognitive question: *Did the system receive my instruction?*

* **Reducing Perceived Wait Times**: A smooth, customized shimmer skeleton loader makes the database fetch feel twice as fast as a static spinning circle.
* **Guiding Attention**: A gentle shake animation on an error box immediately points the user's eye to what needs corrections, avoiding dense instruction manuals.
* **Satisfying Triumphs**: A pleasant green slide-in notification on successful draft publishing releases a tiny micro-dose of dopamine, encouraging further write-ups.

Mastering these visual details transforms average software into premium, highly addictive sensory experiences.
  `.trim();

  // --- POST 7: Decentralized Publishing (Technology) ---
  const post7Content = `
# Cryptography and the Future of Digital Ownership

Traditional publishing relies on centralized corporate hosting hubs. If a platform changes its business model, creators risk losing their lifetime of writing, audience links, and digital index rankings.

## Enter Cryptographic Publishing

Modern architectures are moving toward decentralized networks powered by decentralized storage arrays and public-key cryptography:

* **IPFS Content Addressing**: Storing articles not on a specific server IP address, but under cryptographic content hashes. If an article exists anywhere on the web, it remains accessible.
* **Cryptographic Signatures**: Authors sign their writing using secure local private keys. Readers verify the signature against the author's public identity card, guaranteeing absolute digital trust.
* **Offline-First Synchronization**: Databases sync peer-to-peer, allowing articles and comment threads to flow between node mesh nets even without cloud connections.

By rooting publishing in relational client cryptography, we return ownership to the authors.
  `.trim();

  // --- POST 8: Healthy Communitites (Community) ---
  const post8Content = `
# Fostering Collaborative Digital Havens

Creating a collaborative workspace is about far more than just writing code; it is about building safe, respectful digital communities. How do we prevent toxic behaviors while keeping conversation lines open?

## Guidelines for Product Builders

1. **Aesthetic Influence**: Dark, aggressive colors combined with high-contrast sharp borders naturally raise stress metrics. Designing warm, rounded glass panels lowers user baseline anxiety.
2. **Transparent Administration**: Users must feel in control of their digital presence. Giving users visual buttons to edit or permanently delete their feedback creates high confidence.
3. **Structured Contextual Moderation**: Comments should relate explicitly to the host context. Clean, threaded structures centered on a single article naturally prevent off-topic arguments.

By applying these human-centric design architectures, we build digital living rooms where healthy, civil discourse flourishes.
  `.trim();

  // --- POST 9: Evolution of SPAs (Technology) ---
  const post9Content = `
# Rethinking Single-Page Applications

For the past decade, building web products meant adopting massive client-side JavaScript frameworks. While these tools brought rich interactions, they introduced significant downsides: heavy bundle loads, slow initial paint speeds, and complex SEO setups.

## The Return to Clean Core Principles

Today, developers are realizing that premium, reactive SPAs can be built using native HTML5, modern ES6+ vanilla modules, and modular CSS:

* **Native Template Engines**: Injecting dynamic DOM nodes using template literals (\`\${value}\`) keeps client code tiny and fast.
* **Lightweight Hash Routing**: Leveraging standard browser hash change listeners allows simple routing matrices without complex server setups.
* **Leveraging Browser Core Capabilities**: Native animations, flexible grids, and backdrop filters mean we can build breathtaking visual layouts without bloated third-party dependencies.

By scaling back on library layers and working directly with the web's core primitives, we achieve ultra-fast pages that are a joy to navigate.
  `.trim();

  // Insert all 9 posts
  await dbRun(`
    INSERT INTO posts (title, content, summary, category, cover_image, author_id)
    VALUES 
      (
        'The Art of Glassmorphism in Modern Web Design', 
        ?, 
        'Discover the secrets behind high-end semi-transparent layouts, frosty lighting borders, and multi-layered atmospheric drop shadows.',
        'Design',
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'Building High-Performance Full-Stack Applications with SQLite', 
        ?, 
        'Why SQLite is an absolute secret weapon for standard prototypes, localized development, and super-fast Promise-based database APIs.',
        'Technology',
        'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'The Future of Collaborative Blogging and Digital Communities', 
        ?, 
        'How styling, frictionless comments, and digital trust shape the online sanctuaries of tomorrow.',
        'Community',
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'Mastering CSS Variables: From Design Tokens to Dynamic Themes',
        ?,
        'Unleash the full potential of native Custom Properties. Learn dynamic runtime styling, HSL manipulation, and sub-pixel transition systems.',
        'Design',
        'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'Node.js Memory Leak Hunting: A Practical Field Guide',
        ?,
        'Creeping memory usage dragging down your backend servers? Learn how to capture heap snapshots, profile trash collections, and isolate closure traps.',
        'Technology',
        'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'The Psychology of Micro-interactions in Digital Products',
        ?,
        'Explore why spring physics, spring-back buttons, and visual notification alerts drive deep user engagement and improve digital comfort.',
        'Design',
        'https://images.unsplash.com/photo-1551434678-e076c223a692?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'The Architecture of Decentralized Publishing Platforms',
        ?,
        'An exploration of cryptographic content signatures, peer-to-peer data syncing, and decentralized storage systems.',
        'Technology',
        'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'Fostering Collaborative Digital Havens: Beyond Code',
        ?,
        'Practical product advice on designing healthy conversation sections, inclusive moderation tools, and secure user data controls.',
        'Community',
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&auto=format&fit=crop&q=80',
        ?
      ),
      (
        'Rethinking Single-Page Applications: Returning to Core Web Primitives',
        ?,
        'Is your frontend framework bundle holding you back? How clean semantic structures, custom hash routers, and Vanilla CSS power lighter websites.',
        'Technology',
        'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1000&auto=format&fit=crop&q=80',
        ?
      )
  `, [
    post1Content, sophia.id,
    post2Content, marcus.id,
    post3Content, elara.id,
    post4Content, sophia.id,
    post5Content, marcus.id,
    post6Content, sophia.id,
    post7Content, elara.id,
    post8Content, elara.id,
    post9Content, marcus.id
  ]);

  // 3. Insert seed comments - dynamic, nested-feeling commentary
  const post1 = await dbGet('SELECT id FROM posts WHERE title LIKE ?', ['%Glassmorphism%']);
  const post2 = await dbGet('SELECT id FROM posts WHERE title LIKE ?', ['%SQLite%']);
  const post3 = await dbGet('SELECT id FROM posts WHERE title LIKE ?', ['%Digital Communities%']);
  const post4 = await dbGet('SELECT id FROM posts WHERE title LIKE ?', ['%CSS Variables%']);
  const post5 = await dbGet('SELECT id FROM posts WHERE title LIKE ?', ['%Memory Leak%']);

  await dbRun(`
    INSERT INTO comments (post_id, author_id, content)
    VALUES
      (?, ?, 'This is an outstanding write-up! I struggled to get the border highlight working correctly on dark backgrounds, but adding a lighter inset shadow did wonders.'),
      (?, ?, 'Glad you enjoyed it! That frost-border highlight is truly what separates amateur glassmorphism from state-of-the-art interface design. Appreciate the support!'),
      (?, ?, 'A fantastic deep dive into SQLite. Too many teams add complex cloud configurations way too early. This is a great reminder of how elegant simplicity can be.'),
      (?, ?, 'Exactly! Keeping developer overhead low makes you ship 10x faster. Plus, hosting costs remain practically zero until scale!'),
      (?, ?, 'This article resonates deeply. We need more online spaces focused on thoughtful, slow conversation rather than endless algorithmic scrolling. Beautiful design too!'),
      (?, ?, 'Completely agree on using HSL architecture with CSS custom properties. It makes toggling dark mode literally five lines of code, and you can transition variables so smoothly.'),
      (?, ?, 'Excellent point on closure retainers. I spent three days tracking down a leak in our production push-service that turned out to be a forgotten setTimeout holding a massive context buffer.'),
      (?, ?, 'Great tip about simulated traffic profiling. It really makes the leaks stick out on memory graphs.')
  `, [
    post1.id, marcus.id,
    post1.id, sophia.id,
    post2.id, elara.id,
    post2.id, marcus.id,
    post3.id, sophia.id,
    post4.id, marcus.id,
    post5.id, elara.id,
    post5.id, marcus.id
  ]);
};

module.exports = {
  db,
  dbRun,
  dbGet,
  dbAll,
  initDatabase
};
