/**
 * One skill per block. The cube has 64 blocks, so keep this at 64 or fewer;
 * with fewer, the leftover blocks stay blank.
 */
export type SkillCategory = { title: string; skills: string[] };

export const skillCategories: SkillCategory[] = [
  {
    title: "Languages",
    skills: ["JavaScript", "TypeScript", "Python", "Java", "HTML5", "CSS3", "Rust"],
  },
  {
    title: "Frontend",
    skills: [
      "React.js", "React Native", "React Hooks", "Next.js", "Tailwind CSS", "Bootstrap", "Vercel v0",
      "Monaco Editor", "WebAssembly", "IndexedDB",
    ],
  },
  {
    title: "Backend and databases",
    skills: ["Node.js", "Express.js", "Flask", "Socket.IO", "Electron.js", "Zod", "MongoDB", "MySQL", "SQLite"],
  },
  {
    title: "AI, ML and LLMs",
    skills: [
      "Large Language Models", "RAG", "DeepSeek", "Deep Learning", "Neural Networks", "Machine Learning",
      "scikit-learn", "Vertex AI", "Google Cloud Run",
    ],
  },
  {
    title: "Data science",
    skills: ["Data Science", "Data Analysis", "pandas", "NumPy", "Matplotlib", "Seaborn", "Jupyter"],
  },
  {
    title: "Tools and DevOps",
    skills: ["Git", "GitHub", "Vercel", "WordPress", "VS Code", "Desktop App Dev", "Docker", "Nix"],
  },
  {
    title: "Distributed systems",
    skills: [
      "CRDTs", "Local-first Architecture", "Peer-to-peer Sync", "Offline-first Systems", "Eventual Consistency",
      "Conflict Resolution", "Storage Engine Design", "Distributed Systems", "Replication Protocols",
      "Vector Clocks", "Database Internals", "Property-based Testing", "Systems Programming", "OLTP Engine Design",
    ],
  },
];

/** Flat list in block order: the index here is the block's index in the cube. */
export const skills = skillCategories.flatMap((c, category) => c.skills.map((name) => ({ name, category })));
