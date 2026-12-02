import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import ws from "ws";

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaNeon(pool);
const prisma = new PrismaClient({ adapter });

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

async function main() {
  console.log("Seeding Skillora V2 Request Room marketplace (INR / India)...");

  // 1. Seed 10 Primary Categories + Subcategories
  const categoriesData = [
    {
      name: "Graphics & Design",
      slug: "graphics-design",
      description: "Logo design, brand identity, UI/UX interfaces, social media kits, and pitch decks.",
      icon: "Palette",
      sortOrder: 1,
      subcategories: [
        "Logo Design",
        "Brand Identity",
        "UI/UX Design",
        "Social Media Design",
        "Presentation Design",
      ],
    },
    {
      name: "Video & Animation",
      slug: "video-animation",
      description: "YouTube edits, Reels & Shorts, motion graphics, 2D/3D animation, and event aftermovies.",
      icon: "Video",
      sortOrder: 2,
      subcategories: [
        "Video Editing",
        "Motion Graphics",
        "2D Animation",
        "3D Animation",
        "Short-form Video Editing",
      ],
    },
    {
      name: "Programming & Tech",
      slug: "programming-tech",
      description: "Full-stack web apps, mobile apps, REST APIs, database engineering, and bug fixes.",
      icon: "Code",
      sortOrder: 3,
      subcategories: [
        "Web Development",
        "Mobile App Development",
        "Backend Development",
        "API Development",
        "Database Development",
      ],
    },
    {
      name: "Digital Marketing",
      slug: "digital-marketing",
      description: "SEO audits, social media growth, Meta/Google ads, and campus brand campaigns.",
      icon: "Share2",
      sortOrder: 4,
      subcategories: [
        "Social Media Marketing",
        "Search Engine Optimization (SEO)",
        "Content Marketing",
        "Performance Ads",
      ],
    },
    {
      name: "Writing & Translation",
      slug: "writing-translation",
      description: "Technical docs, blog articles, SOP/resume writing, and multilingual translation.",
      icon: "PenTool",
      sortOrder: 5,
      subcategories: [
        "Technical Writing",
        "Blog & Article Writing",
        "Resume & SOP Editing",
        "Regional Translation",
      ],
    },
    {
      name: "AI Services",
      slug: "ai-services",
      description: "Custom LLM chatbots, prompt workflows, Python ML models, and data automation.",
      icon: "Sparkles",
      sortOrder: 6,
      subcategories: [
        "AI Chatbot Integration",
        "Prompt Engineering",
        "Machine Learning Models",
        "Data Analytics & Dashboards",
      ],
    },
    {
      name: "Music & Audio",
      slug: "music-audio",
      description: "Podcast cleanup, voiceovers, mixing & mastering, jingles, and sound effects.",
      icon: "Music",
      sortOrder: 7,
      subcategories: [
        "Podcast Editing",
        "Voiceover & Dubbing",
        "Mixing & Mastering",
        "Sound Design",
      ],
    },
    {
      name: "Business",
      slug: "business",
      description: "Startup pitch decks, market research, virtual assistance, and event coordination.",
      icon: "Briefcase",
      sortOrder: 8,
      subcategories: [
        "Market Research",
        "Business Plans & Pitch Decks",
        "Virtual Assistance",
        "Event Operations",
      ],
    },
    {
      name: "Finance",
      slug: "finance",
      description: "Financial modeling, bookkeeping spreadsheets, startup projections, and GST prep support.",
      icon: "IndianRupee",
      sortOrder: 9,
      subcategories: [
        "Financial Modeling",
        "Bookkeeping & Excel Automation",
        "Startup Valuation Prep",
        "Budget & Expense Dashboards",
      ],
    },
    {
      name: "Photography",
      slug: "photography",
      description: "Campus shoots, product photography, event coverage, and Lightroom retouching.",
      icon: "Camera",
      sortOrder: 10,
      subcategories: [
        "Portrait Photography",
        "Product Photography",
        "Event Coverage",
        "Photo Retouching",
      ],
    },
  ];

  const categoryBySlug = {};
  const subcategoryBySlug = {};

  for (const cat of categoriesData) {
    const savedCat = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      update: {
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
    });
    categoryBySlug[cat.slug] = savedCat;

    for (const subName of cat.subcategories) {
      const subSlug = slugify(`${cat.slug}-${subName}`);
      const savedSub = await prisma.subcategory.upsert({
        where: { slug: subSlug },
        create: {
          categoryId: savedCat.id,
          name: subName,
          slug: subSlug,
          description: `${subName} offered by skilled Indian college students.`,
          isActive: true,
        },
        update: {
          name: subName,
          isActive: true,
        },
      });
      subcategoryBySlug[subName] = savedSub;
    }
  }
  console.log("Seeded 10 primary categories and subcategories.");

  // 2. Seed Skills
  const skillNames = [
    "React",
    "Next.js",
    "TypeScript",
    "Node.js",
    "PostgreSQL",
    "Figma",
    "Adobe Illustrator",
    "Brand Strategy",
    "UI/UX Prototyping",
    "Premiere Pro",
    "After Effects",
    "DaVinci Resolve",
    "Python",
    "Machine Learning",
    "Prompt Engineering",
    "SEO",
    "Content Writing",
    "Social Media Ads",
    "Lightroom",
    "Photoshop",
    "Financial Modeling",
    "Microsoft Excel",
    "Audio Mixing",
    "Audacity",
  ];

  const skillByName = {};
  for (const name of skillNames) {
    const slug = slugify(name);
    const sk = await prisma.skill.upsert({
      where: { slug },
      create: { name, slug, isActive: true },
      update: { name, isActive: true },
    });
    skillByName[name] = sk;
  }
  console.log(`Seeded ${skillNames.length} skills.`);

  // 3. Seed Admin User
  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@skillora.edu" },
    create: {
      fullName: "Skillora Administrator",
      email: "admin@skillora.edu",
      passwordHash: adminHash,
      phone: "+91-9000000000",
      role: "ADMIN",
      isActive: true,
      isVerified: true,
      verificationStatus: "APPROVED",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=SkilloraAdminIN",
    },
    update: {
      role: "ADMIN",
      isActive: true,
    },
  });
  console.log("Admin ready: admin@skillora.edu / admin123");

  // 4. Seed Indian Students
  const demoPassHash = await bcrypt.hash("password123", 10);

  const studentsSeed = [
    {
      fullName: "Aarav Sharma",
      email: "aarav.sharma@lpu.in",
      phone: "+91-9876501001",
      university: "Lovely Professional University",
      degree: "B.Tech Computer Science & Engineering",
      department: "School of Computer Science",
      graduationYear: 2027,
      bio: "Full-stack Next.js and PostgreSQL developer from Jalandhar/Delhi. Built 12+ startup landing pages and SaaS dashboards.",
      experience: "2 years building production React/Next.js web apps and REST APIs for campus clubs and early-stage Indian startups.",
      portfolioUrl: "https://github.com/aarav-sharma-demo",
      githubUrl: "https://github.com/aarav-sharma-demo",
      linkedinUrl: "https://linkedin.com/in/aarav-sharma-demo",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["React", "Next.js", "TypeScript", "Node.js", "PostgreSQL"],
      services: [
        {
          subcategory: "Web Development",
          title: "Full-Stack Next.js & Tailwind Web Application",
          description: "Responsive business websites, SaaS MVPs, and landing pages with clean TypeScript architecture and SEO setup.",
          startingPrice: 4500,
        },
        {
          subcategory: "API Development",
          title: "Scalable REST APIs & PostgreSQL Integration",
          description: "Secure backend endpoints with Zod validation, Prisma ORM, and JWT authentication.",
          startingPrice: 3500,
        },
      ],
      portfolio: [
        {
          title: "CampusFest Ticket Portal",
          description: "Handled 3,500+ student registrations for LPU annual tech fest using Next.js and PostgreSQL.",
          imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
          projectUrl: "https://github.com/aarav-sharma-demo/campusfest",
        },
      ],
    },
    {
      fullName: "Priya Verma",
      email: "priya.verma@cuchd.in",
      phone: "+91-9876501002",
      university: "Chandigarh University",
      degree: "B.Des Visual Communication",
      department: "University Institute of Design",
      graduationYear: 2026,
      bio: "Brand identity and UI/UX designer based in Chandigarh. Helping D2C brands and student startups stand out visually.",
      experience: "1.5 years crafting minimal logos, brand guidelines, and Figma design systems for D2C brands.",
      portfolioUrl: "https://behance.net/priyaverma-demo",
      githubUrl: null,
      linkedinUrl: "https://linkedin.com/in/priya-verma-demo",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["Figma", "Adobe Illustrator", "Brand Strategy", "UI/UX Prototyping", "Photoshop"],
      services: [
        {
          subcategory: "Logo Design",
          title: "Minimal Brand Logo & Vector Guidelines",
          description: "3 original logo concepts with vector SVG/AI source files and color typography guide.",
          startingPrice: 2000,
        },
        {
          subcategory: "UI/UX Design",
          title: "Interactive Mobile & Web UI Prototypes in Figma",
          description: "Complete multi-screen wireframes and high-fidelity clickable Figma prototypes.",
          startingPrice: 5000,
        },
      ],
      portfolio: [
        {
          title: "ChaiCraft D2C Brand Identity",
          description: "Complete packaging, logo, and Instagram visual identity for a Chandigarh artisanal tea brand.",
          imageUrl: "https://images.unsplash.com/photo-1626785774573-4b799315345d?w=800&auto=format&fit=crop&q=80",
          projectUrl: "https://behance.net/priyaverma-demo",
        },
      ],
    },
    {
      fullName: "Arjun Reddy",
      email: "arjun.reddy@iith.ac.in",
      phone: "+91-9876501003",
      university: "IIT Hyderabad",
      degree: "B.Tech Artificial Intelligence",
      department: "Department of AI",
      graduationYear: 2027,
      bio: "AI engineer from Hyderabad building RAG chatbots, automated Python workflows, and custom ML pipelines.",
      experience: "Research intern building LLM document assistants and FastAPI/Next.js AI backends.",
      portfolioUrl: "https://github.com/arjun-reddy-ai",
      githubUrl: "https://github.com/arjun-reddy-ai",
      linkedinUrl: "https://linkedin.com/in/arjun-reddy-ai",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["Python", "Machine Learning", "Prompt Engineering", "Node.js", "PostgreSQL"],
      services: [
        {
          subcategory: "AI Chatbot Integration",
          title: "Custom Knowledge-Base AI Support Chatbot",
          description: "Deploy a domain-trained Q&A assistant connected to your docs or product catalog.",
          startingPrice: 6000,
        },
        {
          subcategory: "Backend Development",
          title: "Python & Node.js Automation Backends",
          description: "Data ingestion pipelines, scheduled scrapers, and clean API integrations.",
          startingPrice: 4000,
        },
      ],
      portfolio: [
        {
          title: "CampusGPT Academic Assistant",
          description: "RAG chatbot indexing 500+ syllabus PDFs for IIT Hyderabad students.",
          imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80",
          projectUrl: "https://github.com/arjun-reddy-ai",
        },
      ],
    },
    {
      fullName: "Ananya Iyer",
      email: "ananya.iyer@vit.ac.in",
      phone: "+91-9876501004",
      university: "VIT Vellore",
      degree: "B.Sc Multimedia & Animation",
      department: "School of Creative Arts",
      graduationYear: 2026,
      bio: "Video editor and motion graphics artist from Chennai/Vellore. Specializing in high-retention Reels, YouTube vlogs, and product promos.",
      experience: "Edited 150+ short-form videos and campus cultural fest aftermovies with over 4M cumulative views.",
      portfolioUrl: "https://vimeo.com/ananyaiyer-demo",
      githubUrl: null,
      linkedinUrl: "https://linkedin.com/in/ananya-iyer-demo",
      avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["Premiere Pro", "After Effects", "DaVinci Resolve", "Audio Mixing"],
      services: [
        {
          subcategory: "Video Editing",
          title: "YouTube Long-Form & Documentary Video Editing",
          description: "Clean pacing, color grading in DaVinci Resolve, custom lower-thirds, and background audio leveling.",
          startingPrice: 2500,
        },
        {
          subcategory: "Short-form Video Editing",
          title: "High-Retention Instagram Reels & YouTube Shorts",
          description: "Dynamic captions, sound effects, motion zooms, and hook-focused edits.",
          startingPrice: 1200,
        },
        {
          subcategory: "Motion Graphics",
          title: "SaaS Product Explainer & Kinetic Typography",
          description: "Crisp After Effects animations for app launches and pitch presentations.",
          startingPrice: 3500,
        },
      ],
      portfolio: [
        {
          title: "Riviera Cultural Fest Official Aftermovie",
          description: "3-minute dynamic edit shot on Sony FX3 and graded in DaVinci Resolve.",
          imageUrl: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=80",
          projectUrl: "https://vimeo.com/ananyaiyer-demo",
        },
      ],
    },
    {
      fullName: "Rahul Mehta",
      email: "rahul.mehta@lpu.in",
      phone: "+91-9876501005",
      university: "Lovely Professional University",
      degree: "BBA Marketing & Entrepreneurship",
      department: "Mittal School of Business",
      graduationYear: 2026,
      bio: "Growth marketer and pitch deck strategist from Mumbai/Punjab. Helping Indian founders refine go-to-market plans and ads.",
      experience: "Managed social ad budgets and created investor pitch decks for 8 college-incubated startups.",
      portfolioUrl: "https://linkedin.com/in/rahul-mehta-demo",
      githubUrl: null,
      linkedinUrl: "https://linkedin.com/in/rahul-mehta-demo",
      avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["Social Media Ads", "SEO", "Brand Strategy", "Financial Modeling"],
      services: [
        {
          subcategory: "Social Media Marketing",
          title: "Monthly Instagram & LinkedIn Growth Strategy",
          description: "Content calendar, reel hooks, hashtag taxonomy, and engagement reporting.",
          startingPrice: 3000,
        },
        {
          subcategory: "Business Plans & Pitch Decks",
          title: "Investor-Ready Startup Pitch Deck & Market Sizing",
          description: "12–15 slide narrative deck with TAM/SAM/SOM research tailored for Indian seed investors.",
          startingPrice: 4000,
        },
      ],
      portfolio: [],
    },
    {
      fullName: "Sneha Nair",
      email: "sneha.nair@vit.ac.in",
      phone: "+91-9876501006",
      university: "VIT Vellore",
      degree: "B.A. English & Media Studies",
      department: "Department of Languages",
      graduationYear: 2027,
      bio: "Technical & SEO writer based in Bengaluru/Vellore. Clear, human-written documentation, SaaS blogs, and voiceovers.",
      experience: "Published over 60 long-form tech tutorials and product guides for Indian SaaS startups.",
      portfolioUrl: "https://medium.com/@snehanair-demo",
      githubUrl: null,
      linkedinUrl: "https://linkedin.com/in/sneha-nair-demo",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["Content Writing", "SEO", "Audacity"],
      services: [
        {
          subcategory: "Blog & Article Writing",
          title: "SEO-Researched Long-Form Tech & SaaS Articles",
          description: "Well-structured 1,200+ word articles with keyword placement and original examples.",
          startingPrice: 1500,
        },
        {
          subcategory: "Technical Writing",
          title: "API & Product Documentation Writing",
          description: "Clean user onboarding guides, developer READMEs, and knowledge-base articles.",
          startingPrice: 2500,
        },
      ],
      portfolio: [],
    },
    {
      fullName: "Karthik Rao",
      email: "karthik.rao@iith.ac.in",
      phone: "+91-9876501007",
      university: "IIT Hyderabad",
      degree: "B.Tech Electrical Engineering",
      department: "Signal Processing & Audio Lab",
      graduationYear: 2027,
      bio: "Audio engineer and podcaster from Hyderabad. Crisp noise reduction, podcast mastering, and original video background scores.",
      experience: "Audio lead for campus radio and independent creator podcasts across India.",
      portfolioUrl: "https://soundcloud.com/karthikrao-demo",
      githubUrl: null,
      linkedinUrl: "https://linkedin.com/in/karthik-rao-demo",
      avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["Audio Mixing", "Audacity", "DaVinci Resolve"],
      services: [
        {
          subcategory: "Podcast Editing",
          title: "Full Podcast Cleanup, Mastering & Intro Mixing",
          description: "Echo removal, LUFS loudness normalization, filler-word trimming, and intro/outro stitching.",
          startingPrice: 1200,
        },
        {
          subcategory: "Sound Design",
          title: "Custom Sound Effects & Audio Polish for Videos",
          description: "Whooshes, risers, foley, and crisp dialogue balance for Reels and short films.",
          startingPrice: 1800,
        },
      ],
      portfolio: [],
    },
    {
      fullName: "Neha Patel",
      email: "neha.patel@cuchd.in",
      phone: "+91-9876501008",
      university: "Chandigarh University",
      degree: "B.Com Honours (Finance & Analytics)",
      department: "School of Commerce",
      graduationYear: 2026,
      bio: "Finance honors student and freelance photographer. Delivering clean Excel financial models as well as crisp campus/product photography.",
      experience: "Built automated revenue trackers for SMEs and shot 25+ campus lookbooks.",
      portfolioUrl: "https://instagram.com/nehapatel.studio",
      githubUrl: null,
      linkedinUrl: "https://linkedin.com/in/neha-patel-demo",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80",
      isVerified: true,
      skills: ["Financial Modeling", "Microsoft Excel", "Lightroom", "Photoshop"],
      services: [
        {
          subcategory: "Financial Modeling",
          title: "3-Statement Startup Projections & Unit Economics Sheet",
          description: "Clean Excel/Google Sheets forecasts with sensitivity tables in INR.",
          startingPrice: 3000,
        },
        {
          subcategory: "Photo Retouching",
          title: "Product & Portrait Lightroom Color Grading",
          description: "Natural skin retouching, background cleanup, and e-commerce product consistency.",
          startingPrice: 1000,
        },
      ],
      portfolio: [],
    },
  ];

  const studentProfileByEmail = {};

  for (const s of studentsSeed) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      create: {
        fullName: s.fullName,
        email: s.email,
        passwordHash: demoPassHash,
        phone: s.phone,
        role: "STUDENT",
        isActive: true,
        isVerified: s.isVerified,
        verificationStatus: s.isVerified ? "APPROVED" : "NOT_SUBMITTED",
        avatar: s.avatar,
      },
      update: {
        fullName: s.fullName,
        phone: s.phone,
        isVerified: s.isVerified,
      },
    });

    const sp = await prisma.studentProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        bio: s.bio,
        university: s.university,
        degree: s.degree,
        department: s.department,
        graduationYear: s.graduationYear,
        profileImageUrl: s.avatar,
        portfolioUrl: s.portfolioUrl,
        experience: s.experience,
        githubUrl: s.githubUrl,
        linkedinUrl: s.linkedinUrl,
        isPublic: true,
      },
      update: {
        bio: s.bio,
        university: s.university,
        degree: s.degree,
        department: s.department,
        graduationYear: s.graduationYear,
        profileImageUrl: s.avatar,
        portfolioUrl: s.portfolioUrl,
        experience: s.experience,
        githubUrl: s.githubUrl,
        linkedinUrl: s.linkedinUrl,
      },
    });

    studentProfileByEmail[s.email] = { user, sp };

    for (const skName of s.skills) {
      const sk = skillByName[skName];
      if (sk) {
        await prisma.studentSkill.upsert({
          where: {
            studentProfileId_skillId: {
              studentProfileId: sp.id,
              skillId: sk.id,
            },
          },
          create: { studentProfileId: sp.id, skillId: sk.id },
          update: {},
        });
      }
    }

    for (const svc of s.services) {
      const sub = subcategoryBySlug[svc.subcategory];
      if (sub) {
        await prisma.studentService.upsert({
          where: {
            studentProfileId_subcategoryId: {
              studentProfileId: sp.id,
              subcategoryId: sub.id,
            },
          },
          create: {
            studentProfileId: sp.id,
            subcategoryId: sub.id,
            title: svc.title,
            description: svc.description,
            startingPrice: svc.startingPrice,
            isActive: true,
          },
          update: {
            title: svc.title,
            description: svc.description,
            startingPrice: svc.startingPrice,
            isActive: true,
          },
        });
      }
    }

    if (s.portfolio.length > 0) {
      const existingPortCount = await prisma.portfolio.count({
        where: { studentProfileId: sp.id },
      });
      if (existingPortCount === 0) {
        await prisma.portfolio.createMany({
          data: s.portfolio.map((p) => ({
            studentProfileId: sp.id,
            title: p.title,
            description: p.description,
            imageUrl: p.imageUrl,
            projectUrl: p.projectUrl,
          })),
        });
      }
    }
  }
  console.log("Seeded 8 Indian student profiles with services, skills, and portfolios.");

  // 5. Seed Indian Clients
  const clientsSeed = [
    {
      fullName: "Vikram Malhotra",
      email: "vikram.malhotra@client.in",
      phone: "+91-9811102001",
      organizationName: "TechPulse Delhi Pvt. Ltd.",
      bio: "Founder of an early-stage SaaS product in New Delhi looking to collaborate with sharp engineering & video talent from Indian universities.",
      website: "https://techpulsedelhi.example.in",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
    },
    {
      fullName: "Meera Kapoor",
      email: "meera.kapoor@client.in",
      phone: "+91-9822202002",
      organizationName: "Blossom Organics Studio",
      bio: "D2C skincare & lifestyle studio based in Mumbai, India seeking creative brand designers and short-form video editors.",
      website: "https://blossomorganics.example.in",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    },
    {
      fullName: "Rohan Desai",
      email: "rohan.desai@client.in",
      phone: "+91-9833302003",
      organizationName: "FinEdge Labs Bengaluru",
      bio: "Product lead at a Bengaluru fintech startup outsourcing UI/UX sprints, financial sheets, and technical content.",
      website: "https://finedgelabs.example.in",
      avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    },
    {
      fullName: "Kavya Menon",
      email: "kavya.menon@client.in",
      phone: "+91-9844402004",
      organizationName: "CampusPulse Events Hyderabad",
      bio: "Coordinating corporate college workshops, podcasts, and community events across Hyderabad and Bengaluru.",
      website: "https://campuspulse.example.in",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    },
  ];

  const clientProfileByEmail = {};

  for (const c of clientsSeed) {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      create: {
        fullName: c.fullName,
        email: c.email,
        passwordHash: demoPassHash,
        phone: c.phone,
        role: "CLIENT",
        isActive: true,
        isVerified: true,
        avatar: c.avatar,
      },
      update: {
        fullName: c.fullName,
        phone: c.phone,
      },
    });

    const cp = await prisma.clientProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        organizationName: c.organizationName,
        bio: c.bio,
        website: c.website,
        profileImageUrl: c.avatar,
      },
      update: {
        organizationName: c.organizationName,
        bio: c.bio,
        website: c.website,
        profileImageUrl: c.avatar,
      },
    });

    clientProfileByEmail[c.email] = { user, cp };
  }
  console.log("Seeded 4 Indian client profiles.");

  // 6. Seed Sample Request Rooms & Proposals (Only if none exist yet)
  const existingRooms = await prisma.requestRoom.count();
  if (existingRooms === 0) {
    const now = new Date();
    const in5Days = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
    const in10Days = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const in21Days = new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000);

    const vikram = clientProfileByEmail["vikram.malhotra@client.in"];
    const meera = clientProfileByEmail["meera.kapoor@client.in"];
    const rohan = clientProfileByEmail["rohan.desai@client.in"];

    const aarav = studentProfileByEmail["aarav.sharma@lpu.in"];
    const priya = studentProfileByEmail["priya.verma@cuchd.in"];
    const ananya = studentProfileByEmail["ananya.iyer@vit.ac.in"];
    const arjun = studentProfileByEmail["arjun.reddy@iith.ac.in"];

    // Room 1: ALL_PROVIDERS - Video Editing
    const videoCat = categoryBySlug["video-animation"];
    const videoEditSub = subcategoryBySlug["Video Editing"];

    const room1 = await prisma.requestRoom.create({
      data: {
        clientProfileId: vikram.cp.id,
        categoryId: videoCat.id,
        subcategoryId: videoEditSub.id,
        title: "Product Launch Demo Video & 3 Highlight Cuts for SaaS App",
        description:
          "We need a crisp 90-second product walkthrough video edited from raw Loom screen recordings and founder talking-head clips for our Delhi tech launch.",
        detailedRequirements:
          "1. Clean up audio and remove silences.\n2. Add animated callouts highlighting 4 key dashboard screens.\n3. Deliver 1 landscape 16:9 master (MP4) + 3 vertical 9:16 teaser cuts for LinkedIn/Instagram.",
        maxBudget: 12000,
        currency: "INR",
        proposalDeadline: in10Days,
        workDeadline: in21Days,
        participationMode: "ALL_PROVIDERS",
        status: "OPEN",
        referenceLinks: ["https://techpulsedelhi.example.in/brand-kit"],
      },
    });

    if (skillByName["Premiere Pro"] && skillByName["After Effects"]) {
      await prisma.requestSkill.createMany({
        data: [
          { requestRoomId: room1.id, skillId: skillByName["Premiere Pro"].id },
          { requestRoomId: room1.id, skillId: skillByName["After Effects"].id },
        ],
      });
    }

    // Ananya submits proposal to Room 1
    await prisma.proposal.create({
      data: {
        requestRoomId: room1.id,
        studentProfileId: ananya.sp.id,
        proposedIdea:
          "Kinetic UI zoom transitions paired with subtle synth background scoring so your SaaS metrics pop in the first 5 seconds.",
        approach:
          "Day 1: Sync voiceover + select best founder takes. Day 2-3: Animate screen callouts in After Effects and grade in DaVinci Resolve. Day 4: Export 16:9 master and 3 vertical cuts.",
        quotation: 9500,
        currency: "INR",
        estimatedDurationDays: 4,
        portfolioLinks: ["https://vimeo.com/ananyaiyer-demo"],
        status: "SUBMITTED",
      },
    });

    // Room 2: DYNAMIC_SELECTION - Web Development (Invite Aarav & Arjun)
    const progCat = categoryBySlug["programming-tech"];
    const webSub = subcategoryBySlug["Web Development"];

    const room2 = await prisma.requestRoom.create({
      data: {
        clientProfileId: rohan.cp.id,
        categoryId: progCat.id,
        subcategoryId: webSub.id,
        title: "Next.js Investor Showcase & Waitlist Portal for FinEdge",
        description:
          "Looking for selected CS/AI engineering students to build a fast 5-page marketing & early-access waitlist site with PostgreSQL capture.",
        detailedRequirements:
          "Must use Next.js App Router + Tailwind CSS, score 95+ on Lighthouse mobile, and include an interactive INR SIP calculator section.",
        maxBudget: 18000,
        currency: "INR",
        proposalDeadline: in5Days,
        workDeadline: in14Days,
        participationMode: "DYNAMIC_SELECTION",
        status: "OPEN",
        referenceLinks: ["https://finedgelabs.example.in/figma-wireframe"],
      },
    });

    if (skillByName["Next.js"] && skillByName["TypeScript"]) {
      await prisma.requestSkill.createMany({
        data: [
          { requestRoomId: room2.id, skillId: skillByName["Next.js"].id },
          { requestRoomId: room2.id, skillId: skillByName["TypeScript"].id },
        ],
      });
    }

    await prisma.requestInvite.createMany({
      data: [
        { requestRoomId: room2.id, studentProfileId: aarav.sp.id },
        { requestRoomId: room2.id, studentProfileId: arjun.sp.id },
      ],
    });

    await prisma.proposal.create({
      data: {
        requestRoomId: room2.id,
        studentProfileId: aarav.sp.id,
        proposedIdea:
          "SSR Next.js 14 marketing site with an interactive real-time INR SIP & return visualizer built in modular React components.",
        approach:
          "Milestone 1: Responsive Tailwind layout + hero & SIP calculator. Milestone 2: PostgreSQL waitlist endpoint with Zod validation and Vercel optimization.",
        quotation: 15000,
        currency: "INR",
        estimatedDurationDays: 6,
        portfolioLinks: ["https://github.com/aarav-sharma-demo/campusfest"],
        status: "SUBMITTED",
      },
    });

    // Room 3: Already ACCEPTED example (Meera Kapoor accepts Priya Verma for Logo Design)
    const designCat = categoryBySlug["graphics-design"];
    const logoSub = subcategoryBySlug["Logo Design"];

    const room3 = await prisma.requestRoom.create({
      data: {
        clientProfileId: meera.cp.id,
        categoryId: designCat.id,
        subcategoryId: logoSub.id,
        title: "Minimalist Packaging & Brand Logo Refresh for Blossom Organics",
        description:
          "Refresh our Mumbai skincare brand emblem and create print-ready label typography for 4 botanical serum bottles.",
        detailedRequirements:
          "Need clean vector files (SVG/PDF), botanical line-art mark, and earthy emerald/cream palette specs.",
        maxBudget: 8000,
        currency: "INR",
        proposalDeadline: in5Days,
        workDeadline: in14Days,
        participationMode: "ALL_PROVIDERS",
        status: "ACCEPTED",
        referenceLinks: ["https://blossomorganics.example.in/moodboard"],
      },
    });

    const acceptedProposal = await prisma.proposal.create({
      data: {
        requestRoomId: room3.id,
        studentProfileId: priya.sp.id,
        proposedIdea:
          "Botanical monogram combining a lotus leaf silhouette with crisp serif packaging typography suited for amber dropper bottles.",
        approach:
          "Sketch 3 vector directions in Illustrator, test foil-print legibility on 30ml mockups, and finalize full brand color sheet.",
        quotation: 6500,
        currency: "INR",
        estimatedDurationDays: 5,
        portfolioLinks: ["https://behance.net/priyaverma-demo"],
        status: "ACCEPTED",
      },
    });

    await prisma.acceptance.create({
      data: {
        requestRoomId: room3.id,
        proposalId: acceptedProposal.id,
        clientProfileId: meera.cp.id,
        studentProfileId: priya.sp.id,
      },
    });

    // Notifications
    await prisma.notification.createMany({
      data: [
        {
          userId: vikram.user.id,
          type: "PROPOSAL_RECEIVED",
          title: "New Proposal Received",
          message: `Ananya Iyer submitted a proposal of ₹9,500 for "${room1.title}".`,
          link: `/dashboard/client/requests/${room1.id}`,
        },
        {
          userId: aarav.user.id,
          type: "REQUEST_INVITE",
          title: "Invited to Request Room",
          message: `Rohan Desai invited you to submit a proposal for "${room2.title}".`,
          link: `/dashboard/student/requests/${room2.id}`,
        },
        {
          userId: arjun.user.id,
          type: "REQUEST_INVITE",
          title: "Invited to Request Room",
          message: `Rohan Desai invited you to submit a proposal for "${room2.title}".`,
          link: `/dashboard/student/requests/${room2.id}`,
        },
        {
          userId: priya.user.id,
          type: "PROPOSAL_ACCEPTED",
          title: "Proposal Accepted & Contact Unlocked!",
          message: `Meera Kapoor accepted your proposal for "${room3.title}". You can now view their email and mobile number.`,
          link: `/dashboard/student/proposals`,
        },
      ],
    });

    console.log("Seeded 3 sample Request Rooms (ALL_PROVIDERS, DYNAMIC_SELECTION, ACCEPTED) + proposals + notifications.");
  }

  console.log("Seeding finished successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
