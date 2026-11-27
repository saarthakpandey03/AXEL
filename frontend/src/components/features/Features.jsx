import {
  FileText,
  Code2,
  Globe,
  Image as ImageIcon,
  Folder,
  MessageCircle,
  Layers,
  Zap,
  ArrowRight,
} from "lucide-react";

import { FaYoutube } from "react-icons/fa";

const features = [
  {
    id: "chat-pdfs",
    title: "Chat with PDFs",
    description:
      "Upload any PDF and ask questions. AXEL extracts text, understands tables and answers instantly.",
    icon: FileText,
    iconColor: "#0F766E",
    iconBg: "#E6F2F0",
    darkIconColor: "#14B8A6",
    darkIconBg: "#182C29",
    grid: {
      colStart: 1,
      colSpan: 9,
      rowStart: 1,
      rowSpan: 1,
    },
  },

  {
    id: "github-repos",
    title: "GitHub repositories",
    description:
      "Understand codebases in depth. Get file-by-file explanations, architecture insights and summaries.",
    icon: Code2,
    iconColor: "#0F766E",
    iconBg: "#E6F2F0",
    darkIconColor: "#14B8A6",
    darkIconBg: "#182C29",
    grid: {
      colStart: 10,
      colSpan: 9,
      rowStart: 1,
      rowSpan: 1,
    },
  },

  {
    id: "websites",
    title: "Websites",
    description:
      "Analyze documentation, blogs and web pages. Extract structured takeaways in seconds.",
    icon: Globe,
    iconColor: "#0F766E",
    iconBg: "#E6F2F0",
    darkIconColor: "#14B8A6",
    darkIconBg: "#182C29",
    grid: {
      colStart: 19,
      colSpan: 6,
      rowStart: 1,
      rowSpan: 2,
    },
  },

  {
    id: "youtube",
    title: "YouTube videos",
    description:
      "Chat with long video transcripts without watching the entire video.",
    icon: FaYoutube,
    iconColor: "#991B1B",
    iconBg: "#FDF2F2",
    darkIconColor: "#F87171",
    darkIconBg: "#3A1B1B",
    grid: {
      colStart: 1,
      colSpan: 6,
      rowStart: 2,
      rowSpan: 1,
    },
  },

  {
    id: "images",
    title: "Images",
    description:
      "Extract insights from screenshots, diagrams and visual notes with multimodal vision.",
    icon: ImageIcon,
    iconColor: "#0F766E",
    iconBg: "#EAE6DF",
    darkIconColor: "#14B8A6",
    darkIconBg: "#2B2825",
    grid: {
      colStart: 7,
      colSpan: 6,
      rowStart: 2,
      rowSpan: 1,
    },
  },

  {
    id: "folders",
    title: "Folders",
    description:
      "Upload entire document directories and query across all your files simultaneously.",
    icon: Folder,
    iconColor: "#B45309",
    iconBg: "#FEF3C7",
    darkIconColor: "#FBBF24",
    darkIconBg: "#3D2B10",
    grid: {
      colStart: 13,
      colSpan: 6,
      rowStart: 2,
      rowSpan: 1,
    },
  },

  {
    id: "ai-chat",
    title: "AI Chat",
    description:
      "Multi-turn conversations with memory and context. AXEL remembers what you discussed.",
    icon: MessageCircle,
    iconColor: "#0F766E",
    iconBg: "#E6F2F0",
    darkIconColor: "#14B8A6",
    darkIconBg: "#182C29",
    grid: {
      colStart: 1,
      colSpan: 8,
      rowStart: 3,
      rowSpan: 1,
    },
  },

  {
    id: "rag-powered",
    title: "RAG Powered",
    description:
      "Hybrid semantic search and grounded retrieval to avoid hallucinations.",
    icon: Layers,
    iconColor: "#0F766E",
    iconBg: "#EAE6DF",
    darkIconColor: "#14B8A6",
    darkIconBg: "#2B2825",
    grid: {
      colStart: 9,
      colSpan: 8,
      rowStart: 3,
      rowSpan: 1,
    },
  },

  {
    id: "lightning-fast",
    title: "Fast Reasoning",
    description:
      "Optimized latency and stream-friendly responses designed for focused work.",
    icon: Zap,
    iconColor: "#0F766E",
    iconBg: "#E6F2F0",
    darkIconColor: "#14B8A6",
    darkIconBg: "#182C29",
    grid: {
      colStart: 17,
      colSpan: 8,
      rowStart: 3,
      rowSpan: 1,
    },
  },
];


function FeatureCard({ feature }) {

  const Icon = feature.icon;

  const {
    colStart,
    colSpan,
    rowStart,
    rowSpan,
  } = feature.grid;


  return (

    <div
      className="
        bento-card
        group
        relative
        flex
        min-h-[220px]
        flex-col
        overflow-hidden
        rounded-[26px]
        border
        border-[#E5E0D8]
        bg-white
        p-7
        transition-all
        duration-300

        hover:-translate-y-1
        hover:border-[#0F766E]/40
        hover:shadow-[0_12px_32px_rgba(28,25,23,0.06)]

        dark:border-[#36322E]
        dark:bg-[#242220]
        dark:hover:border-[#14B8A6]/40
        dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.3)]
      "
      style={{
        gridColumn: `${colStart} / span ${colSpan}`,
        gridRow: `${rowStart} / span ${rowSpan}`,
      }}
    >

      {/* Icon */}

      <div
        className="
          relative
          mb-5
          flex
          h-13
          w-13
          items-center
          justify-center
          rounded-xl
          transition-transform
          duration-200
          group-hover:scale-105
        "
        style={{
          backgroundColor: feature.iconBg,
        }}
      >

        <style>
          {`
            .feature-icon-${feature.id} {
              color: ${feature.iconColor};
            }

            .dark .feature-icon-${feature.id} {
              color: ${feature.darkIconColor};
            }

            .dark .feature-bg-${feature.id} {
              background-color: ${feature.darkIconBg};
            }
          `}
        </style>

        <div
          className={`feature-bg-${feature.id} absolute inset-0 rounded-xl`}
        />

        <Icon
          size={24}
          strokeWidth={2}
          className={`feature-icon-${feature.id} relative z-10`}
        />

      </div>


      {/* Title */}

      <h3
        className="
          relative
          mb-2
          text-xl
          font-bold
          text-[#1C1917]
          dark:text-[#F5F3EF]
        "
      >
        {feature.title}
      </h3>


      {/* Description */}

      <p
        className="
          relative
          flex-1
          text-sm
          leading-relaxed
          text-[#78716C]
          dark:text-[#9E9790]
        "
      >
        {feature.description}
      </p>


      {/* Learn More */}

      <div
        className="
          relative
          mt-6
          flex
          items-center
          gap-1.5
          text-xs
          font-semibold
          text-[#0F766E]
          opacity-0
          transition-all
          duration-200
          group-hover:opacity-100

          dark:text-[#14B8A6]
        "
      >

        <span>
          Explore
        </span>

        <ArrowRight size={14} />

      </div>

    </div>
  );
}


export default function AxelFeaturesGrid() {

  return (

    <section
      id="features"
      className="
        w-full
        bg-[#F3F1EC]
        px-5
        py-20
        transition-colors
        duration-300

        dark:bg-[#211F1D]

        sm:px-6
        sm:py-24
      "
    >

      <style>
        {`
          .bento-grid {
            display: grid;
            grid-template-columns: repeat(24, minmax(0, 1fr));
            grid-auto-rows: minmax(210px, auto);
            gap: 1.25rem;
          }

          @media (max-width: 1279px) {
            .bento-grid {
              grid-template-columns: repeat(3, 1fr);
            }

            .bento-card {
              grid-column: auto !important;
              grid-row: auto !important;
            }
          }

          @media (max-width: 900px) {
            .bento-grid {
              grid-template-columns: repeat(2, 1fr);
            }
          }

          @media (max-width: 640px) {
            .bento-grid {
              grid-template-columns: 1fr;
            }
          }
        `}
      </style>


      <div className="mx-auto max-w-7xl">

        {/* Badge */}

        <div className="flex justify-center">

          <span
            className="
              inline-flex
              items-center
              gap-2
              rounded-full
              border
              border-[#0F766E]/20
              bg-[#E6F2F0]
              px-4
              py-1.5
              text-xs
              font-semibold
              tracking-wider
              text-[#0F766E]

              dark:border-[#14B8A6]/25
              dark:bg-[#182C29]
              dark:text-[#14B8A6]
            "
          >
            <span
              className="
                h-1.5
                w-1.5
                rounded-full
                bg-[#0F766E]
                dark:bg-[#14B8A6]
              "
            />
            CAPABILITIES
          </span>

        </div>


        {/* Heading */}

        <h2
          className="
            mt-5
            text-center
            text-3xl
            font-black
            tracking-tight
            text-[#1C1917]
            transition-colors
            duration-300

            dark:text-[#F5F3EF]

            sm:text-4xl
            lg:text-5xl
          "
        >
          Everything you can do with{" "}

          <span className="text-[#0F766E] dark:text-[#14B8A6]">
            AXEL
          </span>

        </h2>


        {/* Description */}

        <p
          className="
            mx-auto
            mt-4
            max-w-2xl
            text-center
            text-base
            leading-relaxed
            text-[#78716C]

            dark:text-[#9E9790]

            sm:text-lg
          "
        >
          Chat with PDFs, GitHub repositories, websites,
          YouTube videos, images and folders in one calm,
          unified workspace.
        </p>


        {/* Bento Grid */}

        <div className="bento-grid mt-12 sm:mt-16">

          {features.map((feature) => (

            <FeatureCard
              key={feature.id}
              feature={feature}
            />

          ))}

        </div>

      </div>

    </section>
  );
}
