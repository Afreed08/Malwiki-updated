Here is a well-structured README.md file tailored to your project (Malwiki-updated / Malwiki-Jawad) based on all the code and functionality you've shared throughout our conversation.
You can copy-paste it directly into the root of your repository.
README.md
Markdown# Malwiki – Malware Encyclopedia & Threat Intelligence Platform

![Malwiki Banner](https://via.placeholder.com/1200x400/0f172a/38bdf8?text=Malwiki+-+Malware+Intelligence+Platform)  
*(replace with actual banner/screenshot when available)*

**Malwiki** is a modern, full-stack web application designed to serve as an open-source encyclopedia and analysis platform for malware families, ransomware, and advanced threats.

It allows researchers, SOC teams, threat hunters, and administrators to:

- Browse and search malware families
- View detailed profiles (description, IOCs, MITRE ATT&CK, execution flow, artifacts, network activity)
- Upload and parse malware reports (DOCX/PDF → structured data via Python parser)
- Track decryptors & recovery tools (automatic monitoring + manual entry)
- Visualize execution flows, threat levels, and MITRE matrices
- Manage content with admin authentication

Current features include real-time AI-powered decryptor recommendations (via Groq + LangChain), Azure Blob Storage for artifacts, MongoDB persistence, and a cyberpunk-themed UI.

## Tech Stack

**Frontend**
- React 18 + Vite
- TypeScript
- Wouter (lightweight routing)
- TanStack Query (data fetching)
- Tailwind CSS + Shadcn/ui components
- Framer Motion (animations)
- Lucide Icons
- Sonner (toasts)

**Backend**
- Node.js + Express
- TypeScript
- MongoDB + Mongoose
- Azure Blob Storage (artifacts & parsed reports)
- JWT Authentication
- LangChain + Groq (AI decryptor recommendations)
- Cheerio (web scraping for decryptor monitoring)

**Other**
- Python parser (`malware_parser.py`) for DOCX/PDF report extraction
- 24-hour automatic decryptor source monitoring

## Project Structure

```text
Malwiki-Jawad/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── components/             # UI components (ui/, cyber/, dialogs/)
│   │   │   ├── cyber/              # Domain-specific: ThreatGauge, ExecutionFlowGraph, etc.
│   │   │   ├── dialogs/            # CreateMalwareDialog, AddDecryptorDialog, etc.
│   │   │   └── ui/                 # Shadcn components
│   │   ├── contexts/               # AuthContext
│   │   ├── lib/                    # utils (cn, etc.)
│   │   ├── pages/                  # MalwareIndex.tsx, MalwareProfile.tsx
│   │   └── App.tsx / main.tsx
│   ├── public/
│   └── vite.config.ts
│
├── server/                         # Express + TypeScript backend
│   ├── agents/                     # AI & monitoring logic
│   │   └── decryptorAgent.ts
│   ├── components/                 # (unused or shared types)
│   ├── db.ts                       # MongoDB connection
│   ├── index.ts                    # Server entry point
│   ├── routes.ts                   # All API routes
│   ├── storage.ts                  # Storage abstraction (Mongo / Mem)
│   ├── mongoStorage.ts             # MongoDB implementation
│   ├── models.ts                   # Mongoose schemas
│   ├── auth.ts                     # JWT + password utils
│   ├── azureStorage.ts             # Azure Blob client
│   └── malware_parser.py           # Python report parser
│
├── shared/                         # Shared types & schemas (zod)
│   └── schema.ts
│
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
