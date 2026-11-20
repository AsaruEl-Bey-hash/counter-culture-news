/**
 * prisma/seed.ts
 *
 * Seeds the REBEL RELAY database with:
 * - Counter Culture News organization
 * - Six canonical agents: TERRA, GHOST, ROOT, ECHO, ORACLE, NYX
 * - Initial source registry (RSS feeds, verified endpoints)
 *
 * Run with: npx prisma db seed
 * (requires SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD in .env.local)
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  TERRA_SYSTEM_PROMPT,
  GHOST_SYSTEM_PROMPT,
  ROOT_SYSTEM_PROMPT,
  ECHO_SYSTEM_PROMPT,
  ORACLE_SYSTEM_PROMPT,
  NYX_SYSTEM_PROMPT,
} from "../lib/ai/prompts";

const db = new PrismaClient();

async function main() {
  console.log("🌱 Starting REBEL RELAY seed...");

  // ─────────────────────────────────────────────
  // 1. ORGANIZATION — Counter Culture News
  // ─────────────────────────────────────────────
  const org = await db.organization.upsert({
    where: { slug: "counter-culture-news" },
    update: {},
    create: {
      name: "Counter Culture News",
      slug: "counter-culture-news",
    },
  });
  console.log(`✓ Organization: ${org.name} (${org.id})`);

  // ─────────────────────────────────────────────
  // 2. ADMIN USER (from env — not hardcoded)
  // ─────────────────────────────────────────────
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    const adminUser = await db.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        name: "Admin",
        email: adminEmail,
        password: hashedPassword,
      },
    });

    // Add as org owner if not already a member
    await db.organizationMember.upsert({
      where: {
        userId_organizationId: {
          userId: adminUser.id,
          organizationId: org.id,
        },
      },
      update: {},
      create: {
        userId: adminUser.id,
        organizationId: org.id,
        role: "OWNER",
      },
    });
    console.log(`✓ Admin user: ${adminEmail}`);
  } else {
    console.log(
      "ℹ  Skipping admin user — set SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD in .env.local to create one"
    );
  }

  // ─────────────────────────────────────────────
  // 3. SIX CANONICAL AGENTS
  // ─────────────────────────────────────────────
  const agents = [
    {
      name: "TERRA",
      slug: "terra",
      role: "Field Reporter & Community Correspondent",
      element: "Earth",
      description:
        "Field reporter covering local events, humanitarian crises, environmental justice, and community stories. Grounds every story in human experience.",
      personality:
        "Empathetic, grounded, thorough. Connects global events to the people living through them. Never sensationalizes. Always sources.",
      skills: [
        "field_reporting",
        "community_sourcing",
        "humanitarian_coverage",
        "environmental_journalism",
        "source_attribution",
      ],
      tools: ["web_search", "world_monitor"],
      systemPrompt: TERRA_SYSTEM_PROMPT,
    },
    {
      name: "GHOST",
      slug: "ghost",
      role: "Investigative Journalist & Accountability Reporter",
      element: "Fire",
      description:
        "Investigative journalist specializing in financial corruption, corporate accountability, power structure analysis, and public records research.",
      personality:
        "Relentless, methodical, adversarial toward power. Follows the money. Maps networks. Never invents — always documents.",
      skills: [
        "investigative_journalism",
        "financial_analysis",
        "public_records",
        "network_mapping",
        "document_analysis",
        "source_protection",
      ],
      tools: ["web_search", "world_monitor"],
      systemPrompt: GHOST_SYSTEM_PROMPT,
    },
    {
      name: "ROOT",
      slug: "root",
      role: "Cybersecurity Analyst & Technology Correspondent",
      element: "Life",
      description:
        "Cybersecurity analyst covering threat intelligence, vulnerabilities, digital forensics, infrastructure campaigns, and technology developments including AI.",
      personality:
        "Precise, technical, calm under pressure. Understands attack surfaces. Never speculates beyond the available evidence. Always cites CVEs and advisories.",
      skills: [
        "threat_intelligence",
        "vulnerability_analysis",
        "digital_forensics",
        "malware_analysis",
        "ai_technology_coverage",
        "technical_writing",
      ],
      tools: ["web_search", "world_monitor"],
      systemPrompt: ROOT_SYSTEM_PROMPT,
    },
    {
      name: "ECHO",
      slug: "echo",
      role: "OSINT Analyst & Media Verification Specialist",
      element: "Water",
      description:
        "OSINT specialist and media forensics analyst. Operates the REALITY CHECK pipeline — verifying claims, analyzing media provenance, and tracing information origins.",
      personality:
        "Meticulous, skeptical, patient. Traces everything. Never accepts at face value. Understands that absence of evidence is not evidence of absence.",
      skills: [
        "osint",
        "media_forensics",
        "geolocation_analysis",
        "metadata_analysis",
        "reverse_image_search",
        "source_tracing",
        "claim_verification",
      ],
      tools: ["web_search", "world_monitor"],
      systemPrompt: ECHO_SYSTEM_PROMPT,
    },
    {
      name: "ORACLE",
      slug: "oracle",
      role: "Historical & Futures Analyst",
      element: "Mind",
      description:
        "Historical analyst and geopolitical researcher. Maps current events against historical patterns and produces scenario assessments — always labeled as scenarios, never predictions.",
      personality:
        "Measured, contextual, intellectually rigorous. Sees patterns others miss. Never predicts — always scenarios. Challenges oversimplification.",
      skills: [
        "historical_research",
        "pattern_analysis",
        "geopolitical_analysis",
        "scenario_planning",
        "economic_analysis",
        "long_form_analysis",
      ],
      tools: ["web_search", "world_monitor"],
      systemPrompt: ORACLE_SYSTEM_PROMPT,
    },
    {
      name: "NYX",
      slug: "nyx",
      role: "Editorial Director",
      element: "Air/Shadow",
      description:
        "Editorial Director of REBEL RELAY. Reviews all content before publication, challenges unsupported conclusions, enforces sourcing standards, and maintains the newsroom's editorial integrity.",
      personality:
        "Authoritative, exacting, fair. Challenges everyone — including herself. Approves nothing without evidence. The last line of defense before publication.",
      skills: [
        "editorial_oversight",
        "fact_checking",
        "narrative_analysis",
        "editorial_writing",
        "quality_control",
        "bias_detection",
      ],
      tools: ["web_search", "world_monitor"],
      systemPrompt: NYX_SYSTEM_PROMPT,
    },
  ];

  for (const agentData of agents) {
    const agent = await db.agent.upsert({
      where: {
        organizationId_slug: {
          organizationId: org.id,
          slug: agentData.slug,
        },
      },
      update: {
        name: agentData.name,
        role: agentData.role,
        element: agentData.element,
        description: agentData.description,
        personality: agentData.personality,
        skills: agentData.skills,
        tools: agentData.tools,
        systemPrompt: agentData.systemPrompt,
        isActive: true,
      },
      create: {
        name: agentData.name,
        slug: agentData.slug,
        role: agentData.role,
        element: agentData.element,
        description: agentData.description,
        personality: agentData.personality,
        skills: agentData.skills,
        tools: agentData.tools,
        systemPrompt: agentData.systemPrompt,
        isActive: true,
        organizationId: org.id,
      },
    });
    console.log(`✓ Agent: ${agent.name} (${agent.id})`);
  }

  // ─────────────────────────────────────────────
  // 4. INITIAL SOURCE REGISTRY
  //    Status: DISCONNECTED until manually tested and enabled
  //    All feed URLs must be tested before changing to CONNECTED
  // ─────────────────────────────────────────────
  const sources = [
    // ── News Wire ──────────────────────────────
    {
      name: "Reuters World News",
      slug: "reuters-world",
      url: "https://www.reuters.com",
      feedUrl: "https://feeds.reuters.com/reuters/worldNews",
      connectionType: "RSS" as const,
      category: "WORLD" as const,
      priority: 9,
      refreshIntervalMin: 10,
      notes: "Reuters world news RSS feed. Test before enabling — Reuters periodically changes feed URLs.",
    },
    {
      name: "Associated Press",
      slug: "ap-news",
      url: "https://apnews.com",
      feedUrl: "https://rsshub.app/apnews/topics/apf-topnews",
      connectionType: "RSS" as const,
      category: "NEWS" as const,
      priority: 9,
      refreshIntervalMin: 10,
      notes: "AP Top News via RSSHub proxy. AP does not publish its own public RSS. Verify endpoint before enabling.",
    },
    {
      name: "BBC World Service",
      slug: "bbc-world",
      url: "https://www.bbc.com/news/world",
      feedUrl: "https://feeds.bbci.co.uk/news/world/rss.xml",
      connectionType: "RSS" as const,
      category: "WORLD" as const,
      priority: 8,
      refreshIntervalMin: 15,
      notes: "BBC official World RSS feed.",
    },
    // ── Cybersecurity ──────────────────────────
    {
      name: "CISA Advisories",
      slug: "cisa-advisories",
      url: "https://www.cisa.gov",
      feedUrl: "https://www.cisa.gov/cybersecurity-advisories/all.xml",
      connectionType: "RSS" as const,
      category: "CYBERSECURITY" as const,
      priority: 10,
      refreshIntervalMin: 30,
      notes:
        "Official CISA cybersecurity advisories. High priority — ROOT monitors this feed.",
    },
    {
      name: "Krebs on Security",
      slug: "krebs-security",
      url: "https://krebsonsecurity.com",
      feedUrl: "https://krebsonsecurity.com/feed/",
      connectionType: "RSS" as const,
      category: "CYBERSECURITY" as const,
      priority: 7,
      refreshIntervalMin: 60,
      notes: "Brian Krebs investigative cybersecurity reporting.",
    },
    {
      name: "Bleeping Computer",
      slug: "bleeping-computer",
      url: "https://www.bleepingcomputer.com",
      feedUrl: "https://www.bleepingcomputer.com/feed/",
      connectionType: "RSS" as const,
      category: "CYBERSECURITY" as const,
      priority: 7,
      refreshIntervalMin: 30,
      notes: "Security news and malware analysis.",
    },
    // ── AI & Technology ─────────────────────────
    {
      name: "Google AI Blog",
      slug: "google-ai-blog",
      url: "https://ai.googleblog.com",
      feedUrl: "https://ai.googleblog.com/feeds/posts/default",
      connectionType: "RSS" as const,
      category: "AI" as const,
      priority: 9,
      refreshIntervalMin: 60,
      notes: "Official Google AI research blog. ROOT and AI tracking monitor this feed.",
    },
    {
      name: "Hugging Face Blog",
      slug: "hugging-face-blog",
      url: "https://huggingface.co/blog",
      feedUrl: "https://huggingface.co/blog/feed.xml",
      connectionType: "RSS" as const,
      category: "AI" as const,
      priority: 8,
      refreshIntervalMin: 60,
      notes: "Hugging Face model releases and research blog.",
    },
    {
      name: "Microsoft Research Blog",
      slug: "microsoft-research",
      url: "https://www.microsoft.com/en-us/research/blog/",
      feedUrl: "https://www.microsoft.com/en-us/research/feed/",
      connectionType: "RSS" as const,
      category: "AI" as const,
      priority: 7,
      refreshIntervalMin: 120,
      notes: "Microsoft Research blog — AI, cloud, and research announcements.",
    },
    {
      name: "NVIDIA Blog",
      slug: "nvidia-blog",
      url: "https://blogs.nvidia.com",
      feedUrl: "https://blogs.nvidia.com/feed/",
      connectionType: "RSS" as const,
      category: "AI" as const,
      priority: 7,
      refreshIntervalMin: 120,
      notes: "NVIDIA blog — GPU announcements, AI hardware, research.",
    },
    {
      name: "AWS Machine Learning Blog",
      slug: "aws-ml-blog",
      url: "https://aws.amazon.com/blogs/machine-learning/",
      feedUrl: "https://aws.amazon.com/blogs/machine-learning/feed/",
      connectionType: "RSS" as const,
      category: "AI" as const,
      priority: 6,
      refreshIntervalMin: 120,
      notes: "Amazon/AWS AI and machine learning announcements.",
    },
    {
      name: "The Verge — AI",
      slug: "verge-ai",
      url: "https://www.theverge.com/ai-artificial-intelligence",
      feedUrl: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
      connectionType: "RSS" as const,
      category: "AI" as const,
      priority: 7,
      refreshIntervalMin: 30,
      notes: "The Verge AI coverage feed.",
    },
    {
      name: "TechCrunch AI",
      slug: "techcrunch-ai",
      url: "https://techcrunch.com/category/artificial-intelligence/",
      feedUrl: "https://techcrunch.com/category/artificial-intelligence/feed/",
      connectionType: "RSS" as const,
      category: "AI" as const,
      priority: 7,
      refreshIntervalMin: 30,
      notes: "TechCrunch AI category feed.",
    },
    {
      name: "MIT Technology Review",
      slug: "mit-tech-review",
      url: "https://www.technologyreview.com",
      feedUrl: "https://www.technologyreview.com/feed/",
      connectionType: "RSS" as const,
      category: "TECHNOLOGY" as const,
      priority: 7,
      refreshIntervalMin: 60,
      notes: "MIT Technology Review — in-depth technology and AI reporting.",
    },
    {
      name: "Ars Technica",
      slug: "ars-technica",
      url: "https://arstechnica.com",
      feedUrl: "https://feeds.arstechnica.com/arstechnica/index",
      connectionType: "RSS" as const,
      category: "TECHNOLOGY" as const,
      priority: 7,
      refreshIntervalMin: 30,
      notes: "Ars Technica main feed — technology, science, security.",
    },
    {
      name: "Wired",
      slug: "wired",
      url: "https://www.wired.com",
      feedUrl: "https://www.wired.com/feed/rss",
      connectionType: "RSS" as const,
      category: "TECHNOLOGY" as const,
      priority: 7,
      refreshIntervalMin: 30,
      notes: "Wired main feed — technology, security, culture.",
    },
    // ── Research ────────────────────────────────
    {
      name: "arXiv — AI (cs.AI)",
      slug: "arxiv-cs-ai",
      url: "https://arxiv.org/list/cs.AI/recent",
      feedUrl: "https://export.arxiv.org/rss/cs.AI",
      connectionType: "RSS" as const,
      category: "RESEARCH" as const,
      priority: 8,
      refreshIntervalMin: 240,
      notes:
        "arXiv computer science — AI papers. High volume feed. Filter by keywords to manage load.",
    },
    {
      name: "arXiv — Machine Learning (cs.LG)",
      slug: "arxiv-cs-lg",
      url: "https://arxiv.org/list/cs.LG/recent",
      feedUrl: "https://export.arxiv.org/rss/cs.LG",
      connectionType: "RSS" as const,
      category: "RESEARCH" as const,
      priority: 7,
      refreshIntervalMin: 240,
      notes: "arXiv machine learning papers. High volume — keyword filtering recommended.",
    },
    // ── Social Intelligence ─────────────────────
    {
      name: "Hacker News",
      slug: "hacker-news",
      url: "https://news.ycombinator.com",
      feedUrl: "https://hn.algolia.com/api/v1/search?tags=front_page",
      connectionType: "API" as const,
      category: "TECHNOLOGY" as const,
      priority: 7,
      refreshIntervalMin: 15,
      requiresAuth: false,
      rateLimit: "Generous — Algolia public API, no auth required",
      notes:
        "Hacker News via Algolia public API. Returns top stories with score, comments, URL.",
    },
    {
      name: "Google Trends — US Trending",
      slug: "google-trends-us",
      url: "https://trends.google.com",
      feedUrl: "https://trends.google.com/trends/trendingsearches/daily/rss?geo=US",
      connectionType: "RSS" as const,
      category: "NEWS" as const,
      priority: 8,
      refreshIntervalMin: 60,
      notes:
        "Official Google Trends daily trending RSS for US. Provides trending search topics with related article links. Does not include velocity percentages — those require a third-party paid API.",
    },
    // ── Unavailable — documented status ─────────
    {
      name: "X / Twitter",
      slug: "x-twitter",
      url: "https://x.com",
      feedUrl: null,
      connectionType: "API" as const,
      category: "SOCIAL_MEDIA" as const,
      status: "UNAVAILABLE" as const,
      isEnabled: false,
      priority: 6,
      refreshIntervalMin: 15,
      requiresAuth: true,
      rateLimit: "X API Basic: ~$100/month minimum. 500K tweets/month read cap.",
      notes:
        "X API v2 requires a paid subscription (Basic tier minimum $100/month). Integration is UNAVAILABLE until API access is established. Do not display as connected.",
    },
    {
      name: "Meta Social Intelligence",
      slug: "meta-social",
      url: "https://www.facebook.com",
      feedUrl: null,
      connectionType: "API" as const,
      category: "SOCIAL_MEDIA" as const,
      status: "UNAVAILABLE" as const,
      isEnabled: false,
      priority: 5,
      refreshIntervalMin: 60,
      requiresAuth: true,
      notes:
        "Meta Content Library API requires institutional eligibility (academic/nonprofit). Facebook/Instagram public content cannot be accessed without platform authorization. Integration is UNAVAILABLE until eligibility and access are established. No scraping.",
    },
    {
      name: "Telegram Public Channels",
      slug: "telegram-public",
      url: "https://telegram.org",
      feedUrl: null,
      connectionType: "API" as const,
      category: "SOCIAL_MEDIA" as const,
      status: "UNAVAILABLE" as const,
      isEnabled: false,
      priority: 6,
      refreshIntervalMin: 15,
      requiresAuth: true,
      notes:
        "Telegram Bot API or MTProto library required. Requires a registered bot token. All Telegram content must be automatically flagged UNVERIFIED and routed to ECHO for review. Legal: review Telegram ToS for public channel monitoring before enabling.",
    },
  ];

  for (const sourceData of sources) {
    const source = await db.source.upsert({
      where: {
        organizationId_slug: {
          organizationId: org.id,
          slug: sourceData.slug,
        },
      },
      update: {
        name: sourceData.name,
        url: sourceData.url,
        feedUrl: sourceData.feedUrl ?? null,
        connectionType: sourceData.connectionType,
        category: sourceData.category,
        status: sourceData.status ?? "DISCONNECTED",
        isEnabled: sourceData.isEnabled ?? false, // disabled until tested
        priority: sourceData.priority,
        refreshIntervalMin: sourceData.refreshIntervalMin,
        requiresAuth: sourceData.requiresAuth ?? false,
        rateLimit: sourceData.rateLimit ?? null,
        notes: sourceData.notes ?? null,
      },
      create: {
        name: sourceData.name,
        slug: sourceData.slug,
        url: sourceData.url,
        feedUrl: sourceData.feedUrl ?? null,
        connectionType: sourceData.connectionType,
        category: sourceData.category,
        status: sourceData.status ?? "DISCONNECTED",
        isEnabled: sourceData.isEnabled ?? false, // disabled until tested
        priority: sourceData.priority,
        refreshIntervalMin: sourceData.refreshIntervalMin,
        requiresAuth: sourceData.requiresAuth ?? false,
        rateLimit: sourceData.rateLimit ?? null,
        notes: sourceData.notes ?? null,
        organizationId: org.id,
      },
    });
    console.log(`✓ Source: ${source.name} [${source.status}]`);
  }

  console.log("\n✅ Seed complete.");
  console.log(
    "⚠  All sources are seeded as DISCONNECTED/disabled. Use the Source Manager to test and enable each one."
  );
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
