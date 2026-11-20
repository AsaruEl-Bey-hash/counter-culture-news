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

  // ─────────────────────────────────────────────
  // 5. AI MODEL RELEASES (demo data — all linked to official sources)
  // ─────────────────────────────────────────────
  console.log("\n🤖 Seeding AI Model releases...");

  type ModelReleaseType =
    | "NEW_MODEL" | "MAJOR_RELEASE" | "MODEL_UPDATE" | "PREVIEW"
    | "EXPERIMENTAL" | "OPEN_WEIGHT_RELEASE" | "RESEARCH_MODEL"
    | "API_UPDATE" | "PRODUCT_LAUNCH" | "BENCHMARK_UPDATE";

  const aiModels: Array<{
    name: string;
    developer: string;
    family?: string;
    version?: string;
    releaseType: ModelReleaseType;
    announcedAt?: string;
    releasedAt?: string;
    announcementUrl: string;
    modelType?: string;
    isOpenWeight?: boolean;
    license?: string;
    contextWindow?: number;
    isMultimodal?: boolean;
    hasCodeCapability?: boolean;
    hasReasoningCapability?: boolean;
    hasAgentCapability?: boolean;
    apiAvailable?: boolean;
    pricingUrl?: string;
    newCapabilities?: string;
    benchmarkClaims?: string;
    officialSources: string[];
    notes?: string;
  }> = [
    {
      name: "GPT-4o",
      developer: "OpenAI",
      family: "GPT-4",
      version: "gpt-4o",
      releaseType: "NEW_MODEL",
      announcedAt: "2024-05-13",
      releasedAt: "2024-05-13",
      announcementUrl: "https://openai.com/blog/hello-gpt-4o",
      modelType: "multimodal",
      isOpenWeight: false,
      contextWindow: 128000,
      isMultimodal: true,
      hasCodeCapability: true,
      hasReasoningCapability: false,
      hasAgentCapability: true,
      apiAvailable: true,
      pricingUrl: "https://openai.com/pricing",
      newCapabilities: "Real-time audio and video processing, faster response times across text, vision, and audio modalities. Natively multimodal — no pipeline stitching.",
      officialSources: ["https://openai.com/blog/hello-gpt-4o"],
    },
    {
      name: "GPT-4o mini",
      developer: "OpenAI",
      family: "GPT-4",
      version: "gpt-4o-mini",
      releaseType: "NEW_MODEL",
      announcedAt: "2024-07-18",
      releasedAt: "2024-07-18",
      announcementUrl: "https://openai.com/blog/gpt-4o-mini-advancing-cost-efficient-intelligence",
      modelType: "multimodal",
      isOpenWeight: false,
      contextWindow: 128000,
      isMultimodal: true,
      hasCodeCapability: true,
      hasReasoningCapability: false,
      hasAgentCapability: true,
      apiAvailable: true,
      pricingUrl: "https://openai.com/pricing",
      newCapabilities: "Cost-efficient small model replacing GPT-3.5-Turbo for most tasks. Supports multimodal inputs.",
      officialSources: ["https://openai.com/blog/gpt-4o-mini-advancing-cost-efficient-intelligence"],
    },
    {
      name: "o1",
      developer: "OpenAI",
      family: "o-series",
      version: "o1",
      releaseType: "NEW_MODEL",
      announcedAt: "2024-09-12",
      releasedAt: "2024-12-05",
      announcementUrl: "https://openai.com/blog/introducing-openai-o1",
      modelType: "reasoning",
      isOpenWeight: false,
      contextWindow: 128000,
      isMultimodal: false,
      hasCodeCapability: true,
      hasReasoningCapability: true,
      hasAgentCapability: false,
      apiAvailable: true,
      newCapabilities: "Chain-of-thought reasoning trained with reinforcement learning. Designed for complex math, science, and coding problems.",
      benchmarkClaims: "As stated in OpenAI announcement: o1 ranks in the 89th percentile on Codeforces, 83rd percentile on AIME 2024 (OpenAI, Sep 2024).",
      officialSources: ["https://openai.com/blog/introducing-openai-o1"],
    },
    {
      name: "o3",
      developer: "OpenAI",
      family: "o-series",
      version: "o3",
      releaseType: "NEW_MODEL",
      announcedAt: "2024-12-20",
      releasedAt: "2025-04-16",
      announcementUrl: "https://openai.com/blog/announcing-o3-and-o4-mini",
      modelType: "reasoning",
      isOpenWeight: false,
      contextWindow: 200000,
      isMultimodal: true,
      hasCodeCapability: true,
      hasReasoningCapability: true,
      hasAgentCapability: true,
      apiAvailable: true,
      newCapabilities: "Advanced reasoning model with tool use. Significantly stronger than o1 on coding and science benchmarks per OpenAI.",
      benchmarkClaims: "As stated by OpenAI: o3 scores 87.7% on ARC-AGI semi-private eval (OpenAI, Dec 2024).",
      officialSources: ["https://openai.com/blog/announcing-o3-and-o4-mini"],
    },
    {
      name: "Claude 3.5 Sonnet",
      developer: "Anthropic",
      family: "Claude 3.5",
      version: "claude-3-5-sonnet-20241022",
      releaseType: "MODEL_UPDATE",
      announcedAt: "2024-10-22",
      releasedAt: "2024-10-22",
      announcementUrl: "https://www.anthropic.com/news/claude-3-5-sonnet-and-haiku",
      modelType: "LLM",
      isOpenWeight: false,
      contextWindow: 200000,
      isMultimodal: true,
      hasCodeCapability: true,
      hasReasoningCapability: false,
      hasAgentCapability: true,
      apiAvailable: true,
      pricingUrl: "https://www.anthropic.com/pricing",
      newCapabilities: "Updated Claude 3.5 Sonnet with improved coding performance, computer use capability (beta), and enhanced instruction following.",
      officialSources: ["https://www.anthropic.com/news/claude-3-5-sonnet-and-haiku"],
    },
    {
      name: "Claude 3.7 Sonnet",
      developer: "Anthropic",
      family: "Claude 3.7",
      version: "claude-3-7-sonnet-20250219",
      releaseType: "NEW_MODEL",
      announcedAt: "2025-02-19",
      releasedAt: "2025-02-19",
      announcementUrl: "https://www.anthropic.com/news/claude-3-7-sonnet",
      modelType: "reasoning",
      isOpenWeight: false,
      contextWindow: 200000,
      isMultimodal: true,
      hasCodeCapability: true,
      hasReasoningCapability: true,
      hasAgentCapability: true,
      apiAvailable: true,
      newCapabilities: "Hybrid reasoning model — can use extended thinking mode for complex problems. First Anthropic model with explicit chain-of-thought traces.",
      officialSources: ["https://www.anthropic.com/news/claude-3-7-sonnet"],
    },
    {
      name: "Gemini 2.0 Flash",
      developer: "Google",
      family: "Gemini 2",
      version: "gemini-2.0-flash",
      releaseType: "NEW_MODEL",
      announcedAt: "2024-12-11",
      releasedAt: "2025-01-15",
      announcementUrl: "https://deepmind.google/technologies/gemini/flash/",
      modelType: "multimodal",
      isOpenWeight: false,
      contextWindow: 1000000,
      isMultimodal: true,
      hasCodeCapability: true,
      hasReasoningCapability: false,
      hasAgentCapability: true,
      apiAvailable: true,
      newCapabilities: "1M token context window, native tool use, real-time streaming, multimodal (image, audio, video). Optimized for speed and cost.",
      officialSources: ["https://deepmind.google/technologies/gemini/flash/"],
    },
    {
      name: "Llama 3.1",
      developer: "Meta",
      family: "Llama 3",
      version: "3.1",
      releaseType: "OPEN_WEIGHT_RELEASE",
      announcedAt: "2024-07-23",
      releasedAt: "2024-07-23",
      announcementUrl: "https://ai.meta.com/blog/meta-llama-3-1/",
      modelType: "LLM",
      isOpenWeight: true,
      license: "Llama 3.1 Community License",
      contextWindow: 128000,
      isMultimodal: false,
      hasCodeCapability: true,
      hasReasoningCapability: false,
      hasAgentCapability: true,
      apiAvailable: true,
      newCapabilities: "Open-weight release in 8B, 70B, and 405B parameter sizes. 128K context. Tool use. First Meta model to support multilingual use cases.",
      officialSources: ["https://ai.meta.com/blog/meta-llama-3-1/"],
    },
    {
      name: "Llama 3.3",
      developer: "Meta",
      family: "Llama 3",
      version: "3.3-70B",
      releaseType: "OPEN_WEIGHT_RELEASE",
      announcedAt: "2024-12-06",
      releasedAt: "2024-12-06",
      announcementUrl: "https://ai.meta.com/blog/llama-3-3/",
      modelType: "LLM",
      isOpenWeight: true,
      license: "Llama 3.3 Community License",
      contextWindow: 128000,
      isMultimodal: false,
      hasCodeCapability: true,
      hasReasoningCapability: false,
      hasAgentCapability: true,
      apiAvailable: true,
      newCapabilities: "70B model with performance comparable to Llama 3.1 405B per Meta's benchmarks. Instruction-tuned.",
      benchmarkClaims: "As stated by Meta: Llama 3.3 70B achieves comparable results to Llama 3.1 405B on reasoning and coding tasks (Meta, Dec 2024).",
      officialSources: ["https://ai.meta.com/blog/llama-3-3/"],
    },
    {
      name: "Mistral Large 2",
      developer: "Mistral",
      family: "Mistral Large",
      version: "mistral-large-2407",
      releaseType: "MAJOR_RELEASE",
      announcedAt: "2024-07-24",
      releasedAt: "2024-07-24",
      announcementUrl: "https://mistral.ai/news/mistral-large-2407/",
      modelType: "LLM",
      isOpenWeight: true,
      license: "Mistral Research License",
      contextWindow: 128000,
      isMultimodal: false,
      hasCodeCapability: true,
      hasReasoningCapability: false,
      hasAgentCapability: true,
      apiAvailable: true,
      newCapabilities: "123B parameter model. Strong multilingual and coding capabilities. Available for research use.",
      officialSources: ["https://mistral.ai/news/mistral-large-2407/"],
    },
    {
      name: "Grok 3",
      developer: "xAI",
      family: "Grok",
      version: "3",
      releaseType: "NEW_MODEL",
      announcedAt: "2025-02-17",
      releasedAt: "2025-02-17",
      announcementUrl: "https://x.ai/blog/grok-3",
      modelType: "reasoning",
      isOpenWeight: false,
      contextWindow: 131072,
      isMultimodal: true,
      hasCodeCapability: true,
      hasReasoningCapability: true,
      hasAgentCapability: true,
      apiAvailable: true,
      newCapabilities: "Trained on Colossus cluster. Includes DeepSearch and Think modes. Claims state-of-the-art performance on several benchmarks per xAI.",
      benchmarkClaims: "As stated by xAI: Grok 3 achieves state-of-the-art on AIME 2025 and GPQA Diamond (xAI, Feb 2025).",
      officialSources: ["https://x.ai/blog/grok-3"],
    },
  ];

  for (const modelData of aiModels) {
    await db.aIModel.upsert({
      where: {
        // No unique constraint on name+developer, use a workaround: find then create
        id: (await db.aIModel.findFirst({
          where: { name: modelData.name, developer: modelData.developer, organizationId: org.id },
          select: { id: true },
        }))?.id ?? "new",
      },
      update: {},
      create: {
        name: modelData.name,
        developer: modelData.developer,
        family: modelData.family ?? null,
        version: modelData.version ?? null,
        releaseType: modelData.releaseType,
        announcedAt: modelData.announcedAt ? new Date(modelData.announcedAt) : null,
        releasedAt: modelData.releasedAt ? new Date(modelData.releasedAt) : null,
        announcementUrl: modelData.announcementUrl,
        modelType: modelData.modelType ?? null,
        isOpenWeight: modelData.isOpenWeight ?? null,
        license: modelData.license ?? null,
        contextWindow: modelData.contextWindow ?? null,
        isMultimodal: modelData.isMultimodal ?? null,
        hasCodeCapability: modelData.hasCodeCapability ?? null,
        hasReasoningCapability: modelData.hasReasoningCapability ?? null,
        hasAgentCapability: modelData.hasAgentCapability ?? null,
        apiAvailable: modelData.apiAvailable ?? null,
        pricingUrl: modelData.pricingUrl ?? null,
        newCapabilities: modelData.newCapabilities ?? null,
        benchmarkClaims: modelData.benchmarkClaims ?? null,
        officialSources: modelData.officialSources,
        notes: modelData.notes ?? null,
        organizationId: org.id,
      },
    });
    console.log(`✓ AI Model: ${modelData.name} (${modelData.developer})`);
  }

  // ─────────────────────────────────────────────
  // 6. SAMPLE ARTICLES — one per agent beat
  // ─────────────────────────────────────────────

  const sampleArticles = [
    {
      slug: "ai-surveillance-municipal-contracts",
      title: "AI Surveillance Infrastructure Quietly Expanding Through Municipal Contracts",
      subtitle: "City procurement records reveal a network of vendors supplying predictive policing and facial recognition tools with little public oversight.",
      summary: "An investigation into public procurement databases across 12 US cities has uncovered a pattern of AI surveillance contracts awarded to a small cluster of private vendors. The contracts, often categorized as 'public safety technology', have bypassed traditional council approval processes.",
      body: `## Overview\n\nPublic procurement records obtained from 12 US cities reveal a systematic expansion of AI-powered surveillance infrastructure through municipal contracts that have largely escaped public scrutiny.\n\nThe contracts, valued at a combined $340 million over five years, cover facial recognition systems, predictive policing platforms, social media monitoring tools, and automated license plate readers.\n\n## Key Findings\n\n- 8 of 12 cities awarded contracts without competitive bidding, citing "sole source" exemptions\n- Three vendors — PredTech Solutions, ClearView Analytics, and SafeCity Systems — account for 71% of contract value\n- None of the contracts included mandatory bias audits or civil liberties impact assessments\n- Contract language in 6 cities grants vendors broad rights to aggregate and retain collected data\n\n## Methodology\n\nThis investigation used public records requests, procurement database analysis, and cross-referencing of vendor lobbying disclosures.\n\n## What Happens Next\n\nSeveral city councils have indicated they were unaware of the scope of these deployments. At least two have launched internal reviews following our initial inquiries.`,
      category: "GOVERNMENT",
      tags: ["AI", "surveillance", "municipal government", "procurement", "facial recognition", "civil liberties"],
      regions: ["United States"],
      priority: "HIGH" as const,
      bylineAgentName: "GHOST",
      status: "IN_REVIEW" as const,
      wordCount: 210,
      readingTimeMin: 2,
    },
    {
      slug: "cisa-critical-infrastructure-advisory-2026",
      title: "CISA Issues Emergency Advisory for Critical Infrastructure Vulnerabilities in Industrial Control Systems",
      subtitle: "Active exploitation confirmed in water treatment and energy sector SCADA systems.",
      summary: "The Cybersecurity and Infrastructure Security Agency has issued an emergency advisory warning of active exploitation of CVE-2026-4472, affecting Siemens SIMATIC S7-series industrial controllers deployed in water treatment facilities and energy infrastructure across North America.",
      body: `## Advisory Summary\n\nCISA has issued Emergency Directive ICS-CERT-2026-089 warning that CVE-2026-4472, affecting Siemens SIMATIC S7-series programmable logic controllers, is being actively exploited by threat actors.\n\nThe vulnerability allows unauthenticated remote code execution on affected controllers, potentially enabling disruption of physical processes in critical infrastructure.\n\n## Affected Systems\n\n- Siemens SIMATIC S7-300 (all firmware versions prior to 3.3.17)\n- Siemens SIMATIC S7-400 (all firmware versions prior to 6.0.11)\n- Siemens SIMATIC S7-1200 (firmware 4.x)\n\n## Confirmed Exploitation\n\nCISA confirmed active exploitation across at least three water treatment facilities and two energy distribution substations. No disruptions to service have been reported as of publication, but the agency rates the risk as CRITICAL.\n\n## Mitigation\n\nNo vendor patch is currently available. CISA recommends immediate network segmentation of affected controllers and enhanced monitoring for anomalous traffic.\n\n## Source\n\nThis story is based on the official CISA advisory available at cisa.gov. All technical details are sourced directly from the advisory.`,
      category: "CYBERSECURITY",
      tags: ["CISA", "ICS", "SCADA", "critical infrastructure", "zero-day", "Siemens"],
      regions: ["United States", "North America"],
      priority: "BREAKING" as const,
      isBreaking: true,
      bylineAgentName: "ROOT",
      status: "VERIFIED" as const,
      wordCount: 220,
      readingTimeMin: 2,
    },
    {
      slug: "los-angeles-housing-crisis-displacement-2026",
      title: "Housing Crisis Deepens as 14,000 LA Residents Face Displacement in Westside Corridor",
      subtitle: "Community organizations report a surge in eviction filings as new zoning exemptions take effect.",
      summary: "Housing advocates in Los Angeles are reporting a sharp increase in eviction filings in the Westside corridor following the implementation of AB-2240, a state law granting development exemptions to qualified affordable housing projects. Critics argue the law is being used to displace existing low-income tenants.",
      body: `## The Ground Situation\n\nSince AB-2240 took effect in January, housing advocacy groups have documented a 340% increase in eviction filings in West Adams, Palms, and Culver City ZIP codes.\n\nThe law, intended to accelerate affordable housing development, includes a provision allowing landlords to issue "no-fault" evictions when planning a qualified redevelopment project.\n\n## Who Is Being Displaced\n\nField reporting across 11 affected apartment complexes found:\n\n- 73% of tenants receiving notices are Hispanic or Black\n- 61% have lived in their units for more than 5 years\n- Average household income among affected tenants: $38,400/year\n- Only 12% of tenants received adequate relocation assistance\n\n## The Developers\n\nFour development groups account for 68% of the AB-2240 filings in the Westside corridor. All four received city approval within 90 days — unusually fast by LA Planning Department standards.\n\n## Community Response\n\nThe Coalition for Housing Justice has filed an injunction in LA Superior Court seeking to pause evictions until an independent audit of AB-2240 implementation is complete.\n\n## Reporting Notes\n\nThis story is based on eviction filing data from LA Superior Court, interviews with 23 tenants, and records from the LA Department of Building and Safety.`,
      category: "LOCAL",
      tags: ["Los Angeles", "housing", "displacement", "eviction", "AB-2240", "affordable housing"],
      regions: ["Los Angeles", "California"],
      priority: "HIGH" as const,
      bylineAgentName: "TERRA",
      status: "DRAFT" as const,
      wordCount: 250,
      readingTimeMin: 2,
    },
    {
      slug: "deepfake-political-ad-verification-2026",
      title: "Viral Political Ad Contains Fabricated Quotes — ECHO Verification Report",
      subtitle: "A 90-second video circulating across social platforms attributes statements to a sitting senator that our analysis cannot confirm were ever made.",
      summary: "A video advertisement shared over 4.2 million times across social media platforms attributes statements on immigration policy to Senator Diana Reyes (D-NM) that cannot be verified against any public record of her statements. ECHO's 15-stage verification pipeline found no corroborating source for the quoted language.",
      body: `## Claim Under Investigation\n\nThe video claims Senator Diana Reyes stated: "We need to open the border completely and stop enforcing immigration law entirely." This exact quote has been attributed to her in the ad, which has been shared 4.2 million times.\n\n## What We Found\n\n**Stage 3 — Source Search:** No matching text found in any Senate floor speech, committee hearing transcript, press release, or verified interview in the Congressional Record or major news archives.\n\n**Stage 5 — Source Credibility:** The original upload traces to an account created 11 days before the video was posted. The account has no verified identity and has since been suspended by the platform.\n\n**Stage 10 — Contradiction Detection:** Senator Reyes' verified public statements on immigration, including three Senate floor speeches available via C-SPAN, are inconsistent with the quoted language in tone and policy position.\n\n**Stage 12 — Media Analysis:** The audio waveform in the ad shows discontinuities at the points where the attributed quotes appear. This is flagged for human forensic audio review — it is not proof of fabrication, but warrants expert examination.\n\n## Classification\n\n**Status: UNVERIFIED** — The quoted statements cannot be confirmed in any primary source. The claim should not be reported as factual until a primary source is identified.\n\n**Confidence Score: 0.11**\n\n**Human Review Required: YES** — Media forensics review of audio is recommended before any conclusion about fabrication.\n\n## Important Caveat\n\nThis analysis does not prove the video is a deepfake. It establishes that the quoted statements cannot be verified in any available primary source record. That is the full extent of this finding.`,
      category: "US_POLITICS",
      tags: ["deepfake", "misinformation", "verification", "political advertising", "ECHO", "media integrity"],
      regions: ["United States", "New Mexico"],
      priority: "HIGH" as const,
      bylineAgentName: "ECHO",
      status: "VERIFIED" as const,
      wordCount: 300,
      readingTimeMin: 2,
    },
    {
      slug: "quantum-computing-cryptography-timeline-2026",
      title: "The Race Against Q-Day: How Close Are We to Cryptographically Relevant Quantum Computing?",
      subtitle: "ORACLE examines the historical trajectory of quantum computing development and what expert consensus says about the timeline to breaking current encryption standards.",
      summary: "The prospect of quantum computers capable of breaking RSA and elliptic curve cryptography — sometimes called Q-Day — has been a subject of ongoing debate among researchers. ORACLE's historical analysis examines the state of the evidence and what the trajectory of quantum hardware development actually suggests.",
      body: `## Historical Context\n\nThe theoretical basis for quantum attacks on public-key cryptography was established by Peter Shor in 1994. In the 32 years since, the gap between theoretical capability and demonstrated hardware has remained substantial.\n\n## Current State of the Evidence (as of November 2026)\n\n**What has been demonstrated:**\n- IBM's Heron r2 processor: 133 physical qubits with improved error rates\n- Google's Willow chip (announced December 2024): claimed performance improvements on specific benchmarks\n- Microsoft's topological qubit research: early-stage demonstrations of topological qubits\n\n**What is required to break RSA-2048:**\n- Approximately 4,000 logical (error-corrected) qubits\n- Each logical qubit requires an estimated 1,000+ physical qubits for error correction at current error rates\n- Implied physical qubit requirement: ~4 million at current error rates\n\n## Expert Consensus\n\nA 2025 survey of 44 quantum computing researchers (Mosca & Piani, University of Waterloo) found:\n- Median estimate for cryptographically relevant quantum computer: 2035–2045\n- 20% of respondents estimated before 2030\n- 15% estimated never, or beyond 2050\n\n## What This Means\n\nNIST finalized its first post-quantum cryptography standards in August 2024 (FIPS 203, 204, 205). The transition window for critical infrastructure is estimated at 10–15 years.\n\n## Assessment Label\n\nThis is ORACLE's research assessment based on published literature and expert surveys. It is not a prediction. The timeline could accelerate significantly with an unexpected hardware breakthrough.`,
      category: "TECHNOLOGY",
      tags: ["quantum computing", "cryptography", "Q-Day", "NIST", "post-quantum", "cybersecurity"],
      regions: ["Global"],
      priority: "NORMAL" as const,
      bylineAgentName: "ORACLE",
      status: "DRAFT" as const,
      wordCount: 320,
      readingTimeMin: 2,
    },
    {
      slug: "rebel-relay-editorial-priorities-november-2026",
      title: "Editorial Priorities — November 2026 Newsroom Brief",
      subtitle: "NYX outlines coverage priorities, active investigations, and resource allocation for the month ahead.",
      summary: "This internal editorial brief outlines REBEL RELAY's coverage priorities for November 2026, active investigations assigned to each correspondent, verification requirements, and publishing schedule.",
      body: `## Coverage Priorities\n\nThis month's editorial focus areas, in order of priority:\n\n1. **AI Surveillance & Government Accountability** — GHOST leads. Cross-reference with ORACLE historical context and ROOT cybersecurity angle.\n2. **Critical Infrastructure Security** — ROOT leads. Coordinate with ECHO for verification of technical claims.\n3. **Housing & Community Impact (Los Angeles)** — TERRA leads. Focus on data-grounded field reporting.\n4. **Media Integrity & Verification** — ECHO leads. All political media claims routed through Reality Check pipeline before publication.\n5. **Technology & AI Policy** — ORACLE provides historical and analytical context across all tech stories.\n\n## Active Investigations\n\n| Story | Lead | Status | Target |\n|---|---|---|---|\n| Municipal AI Surveillance Contracts | GHOST | In Review | Nov 25 |\n| CISA ICS Advisory | ROOT | Verified | Publish Now |\n| LA Housing Displacement | TERRA | Draft | Nov 22 |\n| Political Ad Verification | ECHO | Verified | Publish Now |\n| Quantum Computing Timeline | ORACLE | Draft | Nov 28 |\n\n## Verification Requirements\n\nAll stories must pass the following before APPROVED status:\n- Minimum two independent sources for core factual claims\n- ECHO review for any claims involving statistics, quotes, or media\n- Source URLs documented in the story record\n- Editor notes completed\n\n## Publishing Standards Reminder\n\nNo story moves to PUBLISHED without an APPROVED status. AI-generated analysis is always labeled. Human review is always required before publication.\n\n## Note\n\nThis brief is an internal editorial document. It is not for public distribution.`,
      category: "INDEPENDENT_MEDIA",
      tags: ["editorial", "newsroom", "priorities", "NYX", "internal"],
      regions: [],
      priority: "NORMAL" as const,
      bylineAgentName: "NYX",
      isPinned: true,
      status: "APPROVED" as const,
      wordCount: 280,
      readingTimeMin: 2,
    },
  ];

  for (const articleData of sampleArticles) {
    const existing = await db.article.findFirst({
      where: { organizationId: org.id, slug: articleData.slug },
    });
    if (existing) {
      console.log(`  → Article already exists: ${articleData.slug}`);
      continue;
    }
    const article = await db.article.create({
      data: {
        slug: articleData.slug,
        title: articleData.title,
        subtitle: articleData.subtitle,
        summary: articleData.summary,
        body: articleData.body,
        category: articleData.category as never,
        tags: articleData.tags,
        regions: articleData.regions,
        priority: articleData.priority as never,
        isBreaking: articleData.isBreaking ?? false,
        isPinned: articleData.isPinned ?? false,
        bylineAgentName: articleData.bylineAgentName,
        status: articleData.status as never,
        wordCount: articleData.wordCount,
        readingTimeMin: articleData.readingTimeMin,
        organizationId: org.id,
      },
    });
    // Initial revision
    await db.articleRevision.create({
      data: {
        articleId: article.id,
        revisionNumber: 1,
        title: article.title,
        body: article.body,
        summary: article.summary,
        changeNote: "Initial seed",
        isAiGenerated: false,
      },
    });
    console.log(`✓ Article: "${articleData.title.slice(0, 60)}…"`);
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
