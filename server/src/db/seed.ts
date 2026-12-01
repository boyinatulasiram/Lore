import { ArticleCategory, ArticleStatus, EditionStatus } from '@prisma/client';
import { prisma } from './prisma.js';
import { env } from '../config/env.js';
import { createTopicFingerprint, hashPassword } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';
import { StructuredArticleContent, ArticleSource } from '../types/content.js';

interface SeedArticleInput {
  slug: string;
  title: string;
  category: ArticleCategory;
  displayOrder: number;
  summary: string;
  difficulty: string;
  estimatedReadingMinutes: number;
  tags: string[];
  sources: ArticleSource[];
  content: StructuredArticleContent;
}

const EDITION_1_ARTICLES: SeedArticleInput[] = [
  {
    slug: 'how-distributed-caches-handle-hot-keys',
    title: 'How Distributed Caches Handle Hot Keys and Thundering Herds',
    category: 'BLUEPRINT',
    displayOrder: 1,
    summary:
      'Explore how high-traffic systems prevent a single viral key from overwhelming a cache shard or cascading into the database.',
    difficulty: 'Intermediate',
    estimatedReadingMinutes: 6,
    tags: ['caching', 'system-design', 'redis', 'scalability'],
    sources: [
      {
        title: 'Scaling Memcache at Facebook (NSDI)',
        url: 'https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala',
        publisher: 'USENIX',
      },
      {
        title: 'Caching Strategies and How to Choose the Right One',
        url: 'https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html',
        publisher: 'AWS Documentation',
      },
    ],
    content: {
      introduction:
        'When a single item—a breaking news story, a celebrity profile, or a flash-sale product—receives millions of requests per second, consistent hashing routes every request for that key to the exact same cache shard. Left unchecked, that single node saturates and collapses.',
      mermaidDiagram: {
        title: 'Layered Cache Protection Against Hot Keys',
        code: `flowchart LR
    Client["Incoming Requests"] --> App["App Servers (In-Process L1 Cache)"]
    App -->|"L1 Miss (Coalesced)"| Proxy["Consistent Hash Ring"]
    Proxy --> ShardA["Redis Shard A (Replicated)"]
    Proxy --> ShardB["Redis Shard B"]
    ShardA -->|"Cache Miss + Lease"| DB[("Primary Database")]`,
      },
      bodyMarkdown: `## 1. Problem Statement
In a distributed cache partitioned by consistent hashing, key \`item:42\` lives on a single primary node. Even if your cluster has 100 nodes, 100% of reads for \`item:42\` hit that one node. Worse, if \`item:42\` expires, thousands of concurrent requests miss the cache simultaneously and stampede the backing database (a **thundering herd**).

## 2. Functional & Non-Functional Requirements
- **Functional:** Serve read-heavy key-value lookups with sub-10ms p99 latency; support TTL expiration and explicit invalidation.
- **Non-Functional:** Survive single-key traffic spikes (100k+ RPS on one key); avoid database overload on cache expiry; keep stale-read windows bounded.

## 3. High-Level Architecture & Components
1. **In-Process L1 Cache:** Each application server keeps a tiny, short-TTL (e.g., 1–5 seconds) local LRU cache for the hottest keys. This absorbs spikes before they even cross the network.
2. **Request Coalescing (Singleflight):** When a cache miss occurs on an app server, concurrent requests for the same key wait on a single in-flight promise rather than firing identical queries.
3. **Key Salting / Read Replicas:** For keys that still exceed a single Redis shard's NIC limit, systems append a random suffix (\`item:42#0\` .. \`item:42#9\`) or route reads to Redis read replicas.
4. **Probabilistic Early Expiration / Leases:** Rather than letting a key expire abruptly for all callers, one worker refreshes it slightly early or acquires a short lease while others serve slightly stale data.

## 4. Database & Storage Choices
- **Primary Cache (L2):** Redis or Memcached in-memory cluster for shared state across app instances.
- **Backing Store:** PostgreSQL or DynamoDB as the source of truth, protected by connection pooling and read replicas.

## 5. Bottlenecks, Failure Scenarios & Trade-offs
- **L1 Staleness vs. Throughput:** Local in-process caches introduce up to a few seconds of inconsistency across servers. If strict consistency is required (e.g., inventory counts), L1 caching is unsafe and you must rely on Redis read replicas or key-level rate limiting instead.
- **Key Salting Write Amplification:** Splitting one key into 10 salted copies means every write/invalidation must update 10 keys, increasing write latency.`,
      keyTakeaways: [
        'Consistent hashing balances average load, not single-key skew.',
        'A 1–5 second in-process L1 cache eliminates most hot-key network bottlenecks.',
        'Request coalescing (singleflight) and leases prevent thundering herds on expiration.',
        'Always weigh staleness tolerance before adding L1 caches or key replication.',
      ],
    },
  },
  {
    slug: 'understanding-b-trees-and-page-alignment',
    title: 'Why Databases Use B-Trees Instead of Binary Search Trees',
    category: 'CORE',
    displayOrder: 2,
    summary:
      'Discover how disk page sizes, cache lines, and branching factors make B-Trees the backbone of relational database indexes.',
    difficulty: 'Beginner',
    estimatedReadingMinutes: 5,
    tags: ['databases', 'data-structures', 'b-tree', 'storage'],
    sources: [
      {
        title: 'PostgreSQL Documentation: Index Types',
        url: 'https://www.postgresql.org/docs/current/indexes-types.html',
        publisher: 'PostgreSQL Global Development Group',
      },
    ],
    content: {
      introduction:
        'In algorithms class, balanced Binary Search Trees (BSTs) like Red-Black trees are celebrated for their O(log n) lookups. Yet almost every relational database—PostgreSQL, MySQL, SQLite—uses B-Trees or B+Trees instead. The reason lies in how hardware actually reads storage.',
      bodyMarkdown: `## The Hardware Reality: Pages, Not Pointers
SSDs and disks do not read 8 bytes at a time; they read fixed-size blocks called **pages** (typically 4 KB to 16 KB; PostgreSQL uses 8 KB pages). Even in RAM, CPU caches fetch 64-byte cache lines.

In a binary tree with 100 million keys, the tree height is roughly $\\log_2(10^8) \\approx 27$. Traversing 27 pointers means up to 27 random page reads—each potentially costing microseconds on NVMe or milliseconds on spinning disk.

## High Branching Factor Changes Everything
A **B+Tree** packs hundreds of keys and child pointers into a single 8 KB node (a branching factor of ~500). With 100 million rows:
- Level 1 (Root): 1 page (500 keys)
- Level 2: 500 pages (250,000 keys)
- Level 3: 250,000 pages (125,000,000 keys)

Finding *any* record among 125 million rows takes **at most 3–4 page reads**, and the top 2 levels usually stay pinned in memory.

\`\`\`sql
-- Inspecting an index scan in PostgreSQL
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title FROM articles WHERE slug = 'understanding-b-trees-and-page-alignment';
\`\`\`

## Common Misconceptions
- **"B-Tree stands for Binary Tree":** False. Rudolf Bayer and Edward McCreight never officially defined the "B" (often attributed to *Balanced*, *Bayer*, or *Boeing*), and B-Trees are explicitly *multi-way*, not binary.
- **"B-Trees are always faster than Hash Indexes":** Hash indexes can do O(1) equality lookups, but they cannot answer range queries (\`WHERE created_at > '2026-11-01'\`) or \`ORDER BY\` without sorting.`,
      keyTakeaways: [
        'Storage engines optimize for minimizing page reads, not CPU comparisons.',
        'A high branching factor keeps B+Tree depth around 3–4 even for hundreds of millions of rows.',
        'B+Trees store values only in leaf nodes, keeping internal nodes dense and cache-friendly.',
      ],
    },
  },
  {
    slug: 'what-happens-during-a-tls-13-handshake',
    title: 'Under the Surface: How TLS 1.3 Secures Your Connection in One Round Trip',
    category: 'UNDER_SURFACE',
    displayOrder: 3,
    summary:
      'Step-by-step walkthrough of how your browser and a server agree on encryption keys in a single network round trip.',
    difficulty: 'Intermediate',
    estimatedReadingMinutes: 5,
    tags: ['networking', 'tls', 'https', 'cryptography'],
    sources: [
      {
        title: 'RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3',
        url: 'https://datatracker.ietf.org/doc/html/rfc8446',
        publisher: 'IETF',
      },
    ],
    content: {
      introduction:
        'Every time you visit an HTTPS site, your browser and the server establish an encrypted tunnel before exchanging a single byte of HTML. TLS 1.3 cut this setup time in half compared to TLS 1.2.',
      bodyMarkdown: `## Step 1: ClientHello (with Key Share)
Unlike TLS 1.2, which waited to negotiate parameters before exchanging key material, TLS 1.3 **guesses** the most likely key-exchange curve (typically \`x25519\`) and sends its ephemeral public key right inside the very first \`ClientHello\` packet.

## Step 2: ServerHello + Encrypted Certificate
The server receives \`ClientHello\`, picks the cipher suite (e.g., \`TLS_AES_128_GCM_SHA256\`), generates its own ephemeral key pair, and immediately computes the shared secret using Diffie-Hellman.

Everything the server sends back after \`ServerHello\`—its X.509 certificate, signature, and \`Finished\` MAC—is **already encrypted**.

\`\`\`text
Client                                           Server
  | --- ClientHello + key_share (x25519) --------> |
  |                                                | (derives handshake keys)
  | <-- ServerHello + key_share + {Cert} + {Fin} - |
  | (verifies cert, derives app keys)              |
  | --- {Finished} + {HTTP GET /} ---------------> |
\`\`\`

## Step 3: Application Data Begins Immediately
Once the client verifies the server's certificate chain against its trusted root store, it sends its \`Finished\` message alongside the actual encrypted HTTP request—achieving **1-RTT** (one round-trip time) setup.`,
      keyTakeaways: [
        'TLS 1.3 removes legacy RSA key transport, guaranteeing forward secrecy on every connection.',
        'Sending the key_share in ClientHello reduces handshake latency from 2-RTT to 1-RTT.',
        'Server certificates are encrypted in TLS 1.3, protecting server identity from passive observers.',
      ],
    },
  },
  {
    slug: 'why-zero-point-one-plus-zero-point-two-is-not-zero-point-three',
    title: 'Why 0.1 + 0.2 !== 0.3 in Nearly Every Programming Language',
    category: 'CURIOSITY',
    displayOrder: 4,
    summary:
      'A gentle look inside IEEE 754 binary floating-point representation and why decimal fractions behave surprisingly in binary.',
    difficulty: 'Beginner',
    estimatedReadingMinutes: 4,
    tags: ['floating-point', 'ieee-754', 'computer-architecture'],
    sources: [
      {
        title: 'What Every Computer Scientist Should Know About Floating-Point Arithmetic',
        url: 'https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html',
        publisher: 'David Goldberg / Oracle',
      },
    ],
    content: {
      introduction:
        'Open a JavaScript, Python, or C++ console and type `0.1 + 0.2`. You will see `0.30000000000000004`. This is not a bug in the language—it is a fundamental property of base-2 arithmetic.',
      bodyMarkdown: `## Repeating Fractions in Base 2
In base 10, the fraction $1/3$ cannot be written with finitely many digits ($0.3333\\ldots$). Any fraction whose denominator has prime factors other than 2 and 5 repeats forever in decimal.

In **base 2 (binary)**, the only fractions that terminate are those whose denominators are powers of 2 ($1/2, 1/4, 1/8, \\ldots$). Since $1/10$ has a factor of 5 in its denominator, \`0.1\` in binary is an infinite repeating fraction:

\`0.0001100110011001100110011001100110011001100110011...\`

## Rounding Inside 64 Bits
IEEE 754 double-precision floats store 53 bits of significand. Both \`0.1\` and \`0.2\` are rounded to the nearest representable 53-bit binary fraction. When you add those two slightly rounded numbers together, the rounding errors accumulate just enough to land on \`0.30000000000000004\`.

## Practical Rule of Thumb
Never use binary floats for money. Store currency in integer minor units (cents) or use arbitrary-precision decimal types (\`Decimal\` in Python, \`NUMERIC\` in PostgreSQL).`,
      keyTakeaways: [
        'Base-10 terminating decimals like 0.1 are infinite repeating fractions in base-2.',
        'IEEE 754 rounding is deterministic and standardized across CPUs.',
        'Use integer cents or fixed-point Decimal types for financial calculations.',
      ],
    },
  },
  {
    slug: 'linux-kernel-6-12-preempt-rt-mainline',
    title: 'Real-Time Linux (PREEMPT_RT) Officially Enters the Mainline Kernel',
    category: 'DISPATCH',
    displayOrder: 5,
    summary:
      'After two decades of out-of-tree patches, real-time preemption support is now part of mainline Linux 6.12.',
    difficulty: 'Beginner',
    estimatedReadingMinutes: 4,
    tags: ['linux', 'open-source', 'operating-systems', 'kernel'],
    sources: [
      {
        title: 'Linux 6.12 Released with Mainline PREEMPT_RT',
        url: 'https://kernelnewbies.org/Linux_6.12',
        publisher: 'Linux Kernel Newbies',
        publishedDate: '2024-11-17',
      },
      {
        title: 'Real-time Linux is finally in the mainline kernel',
        url: 'https://lwn.net/Articles/990043/',
        publisher: 'LWN.net',
        publishedDate: '2024-09-18',
      },
    ],
    content: {
      introduction:
        'In November 2024, Linus Torvalds released Linux 6.12, marking the culmination of a 20-year engineering effort to merge the PREEMPT_RT real-time patchset directly into the mainline Linux kernel.',
      bodyMarkdown: `## What Happened
With the release of Linux 6.12 (November 17, 2024), the \`PREEMPT_RT\` configuration option became available on x86, ARM64, and RISC-V architectures without requiring external kernel patches.

## Who Is Involved
The effort was led over two decades by kernel maintainers including Thomas Gleixner, Ingo Molnar, Steven Rostedt, and Sebastian Andrzej Siewior, with backing from the Linux Foundation and industrial automation companies.

## Why It Matters
Standard operating systems optimize for average throughput. Real-time systems—such as robotics controllers, medical devices, audio workstations, and telecommunications gear—require **bounded worst-case latency** (deterministic response times in microseconds). \`PREEMPT_RT\` converts most kernel spinlocks into sleeping mutexes and moves interrupt handlers into schedulable kernel threads.

## Implications
Maintainers of embedded and industrial Linux distributions no longer have to rebase thousands of lines of out-of-tree patches for every kernel release, lowering maintenance costs and accelerating security updates.`,
      keyTakeaways: [
        'Linux 6.12 (Nov 2024) completed the 20-year merge of PREEMPT_RT into mainline.',
        'PREEMPT_RT prioritizes deterministic worst-case latency over raw throughput.',
        'Industrial, robotics, and audio platforms benefit from upstream security and stability.',
      ],
    },
  },
  {
    slug: 'daily-riddle-postgres-null-not-in',
    title: 'The Case of the Vanishing SQL Rows',
    category: 'RIDDLE',
    displayOrder: 6,
    summary:
      'Can you predict what this seemingly straightforward PostgreSQL query returns when a NULL sneaks into the subquery?',
    difficulty: 'Intermediate',
    estimatedReadingMinutes: 3,
    tags: ['sql', 'postgresql', 'riddle', 'three-valued-logic'],
    sources: [
      {
        title: 'PostgreSQL Documentation: Subquery Expressions',
        url: 'https://www.postgresql.org/docs/current/functions-subquery.html',
        publisher: 'PostgreSQL Global Development Group',
      },
    ],
    content: {
      introduction:
        'A classic SQL trap that has surprised even seasoned backend engineers. Inspect the two tables and predict the exact output.',
      bodyMarkdown: '',
      keyTakeaways: [
        'SQL uses three-valued logic: TRUE, FALSE, and UNKNOWN.',
        'NOT IN returns 0 rows if the subquery contains any NULL value.',
        'Prefer NOT EXISTS or LEFT JOIN ... WHERE IS NULL for anti-joins.',
      ],
      riddle: {
        promptMarkdown: `Suppose \`users\` has 3 rows with \`id\` values \`1, 2, 3\`, and \`banned_ids\` has 2 rows with \`user_id\` values \`2, NULL\`.

What does the following query return?`,
        codeSnippet: {
          language: 'sql',
          code: `SELECT id
FROM users
WHERE id NOT IN (SELECT user_id FROM banned_ids);`,
        },
        options: [
          { id: 'a', label: 'Rows 1 and 3' },
          { id: 'b', label: 'Rows 1, 2, and 3' },
          { id: 'c', label: '0 rows (empty result set)' },
          { id: 'd', label: 'A runtime NULL comparison error' },
        ],
        correctOptionId: 'c',
        explanationMarkdown: `**Answer: 0 rows (empty result set).**

In SQL, \`id NOT IN (2, NULL)\` is logically equivalent to:
\`id <> 2 AND id <> NULL\`

Because \`id <> NULL\` evaluates to \`UNKNOWN\` (never \`TRUE\`), the entire \`AND\` expression evaluates to \`UNKNOWN\` (for \`id = 1, 3\`) or \`FALSE\` (for \`id = 2\`). Since \`WHERE\` only keeps rows where the predicate is \`TRUE\`, **zero rows** are returned.

Use \`NOT EXISTS\` instead, which handles \`NULL\` values safely.`,
      },
    },
  },
];

export async function runSeed() {
  logger.info('Seeding LORE database...');

  // 1. Seed default AdminUser if not present
  const existingAdmin = await prisma.adminUser.findUnique({
    where: { username: env.ADMIN_USERNAME },
  });

  if (!existingAdmin) {
    await prisma.adminUser.create({
      data: {
        username: env.ADMIN_USERNAME,
        passwordHash: hashPassword(env.ADMIN_PASSWORD),
      },
    });
    logger.info({ username: env.ADMIN_USERNAME }, 'Created default admin user');
  }

  // 2. Seed Edition #1 for today (UTC)
  const todayStr = new Date().toISOString().slice(0, 10);
  const editionDate = new Date(`${todayStr}T00:00:00.000Z`);

  const existingEdition = await prisma.dailyEdition.findUnique({
    where: { editionDate },
  });

  if (existingEdition) {
    logger.info({ editionDate: todayStr }, 'Edition for today already exists; skipping seed');
    return;
  }

  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const edition = await tx.dailyEdition.create({
      data: {
        editionDate,
        editionNumber: 1,
        status: EditionStatus.PUBLISHED,
        publishedAt: now,
      },
    });

    for (const item of EDITION_1_ARTICLES) {
      const normalizedTopic = item.title.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
      const fingerprint = createTopicFingerprint(normalizedTopic);

      const article = await tx.article.create({
        data: {
          slug: item.slug,
          title: item.title,
          category: item.category,
          summary: item.summary,
          content: item.content as object,
          difficulty: item.difficulty,
          estimatedReadingMinutes: item.estimatedReadingMinutes,
          tags: item.tags,
          sources: item.sources as unknown as object,
          topicFingerprint: fingerprint,
          status: ArticleStatus.PUBLISHED,
          publishedAt: now,
        },
      });

      await tx.editionArticle.create({
        data: {
          editionId: edition.id,
          articleId: article.id,
          category: item.category,
          displayOrder: item.displayOrder,
        },
      });

      await tx.topicHistory.create({
        data: {
          normalizedTopic,
          originalTopic: item.title,
          category: item.category,
          articleId: article.id,
          topicFingerprint: fingerprint,
          tags: item.tags,
          publishedAt: now,
        },
      });
    }
  });

  logger.info({ editionDate: todayStr }, 'Seeded Edition #1 with 6 articles');
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seed.ts')) {
  runSeed()
    .then(async () => {
      await prisma.$disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      logger.error({ err }, 'Seed failed');
      await prisma.$disconnect();
      process.exit(1);
    });
}
