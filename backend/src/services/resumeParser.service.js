import { PDFParse } from "pdf-parse";

// Comprehensive catalog of common tech skills across domains
export const SKILL_PATTERNS = [
  // Programming Languages
  "JavaScript", "TypeScript", "Python", "Java", "C\\+\\+", "C#", "Golang|Go", "Rust", "PHP", "Ruby", "Swift", "Kotlin", "Dart",
  // Frontend
  "React(\\.js)?", "Next(\\.js)?", "Vue(\\.js)?", "Angular", "Tailwind( CSS)?", "Bootstrap", "HTML5?", "CSS3?", "Redux", "Svelte",
  // Backend & APIs
  "Node(\\.js)?", "Express(\\.js)?", "Nest(\\.js)?", "FastAPI", "Django", "Flask", "Spring Boot", "GraphQL", "REST(ful)? API", "gRPC",
  // Databases
  "MongoDB", "PostgreSQL", "MySQL", "Redis", "SQLite", "Firebase", "DynamoDB", "Cassandra", "Prisma", "Mongoose",
  // Cloud & DevOps
  "AWS|Amazon Web Services", "Azure", "Google Cloud|GCP", "Docker", "Kubernetes", "CI/CD", "GitHub Actions", "Terraform", "Linux", "Nginx",
  // AI, Machine Learning & Data
  "Gemini", "OpenAI", "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Pandas", "NumPy", "Scikit-Learn", "NLP", "LLM",
  // Version Control & Tooling
  "Git", "GitHub", "GitLab", "Jira", "Postman", "Webpack", "Vite", "Jest", "Mocha", "Cypress"
];

/**
 * Extracts skills from raw text by matching against catalog
 * @param {string} text - Raw extracted resume text
 * @returns {string[]} - Array of unique identified skill names
 */
export const extractSkillsFromText = (text) => {
  if (!text) return [];

  const detectedSkills = new Set();

  for (const pattern of SKILL_PATTERNS) {
    const regex = new RegExp(`\\b(${pattern})\\b`, "i");
    const match = text.match(regex);
    if (match) {
      // Standardize skill name (clean regex symbols)
      const cleanName = pattern.replace(/\\/g, "").replace(/\(\.js\)\?/g, "").split("|")[0];
      detectedSkills.add(cleanName);
    }
  }

  return Array.from(detectedSkills).sort();
};

/**
 * Extracts email and phone numbers from raw resume text
 */
export const extractContactInfo = (text) => {
  const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi;
  const phoneRegex = /(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}\b/g;

  const emails = text.match(emailRegex) || [];
  const phones = text.match(phoneRegex) || [];

  return {
    email: emails[0] || null,
    phone: phones[0] || null,
  };
};

/**
 * Parses PDF buffer into structured text and parsed features
 * @param {Buffer} buffer - Raw PDF buffer
 * @returns {Promise<object>} - Structured extraction object
 */
export const parsePdfBuffer = async (buffer) => {
  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const [textResult, infoResult] = await Promise.all([
      parser.getText(),
      parser.getInfo({ parsePageInfo: true }).catch(() => ({ total: 1 })),
    ]);

    const rawText = textResult.text || "";
    const cleanText = rawText.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();
    const wordCount = cleanText ? cleanText.split(/\s+/).length : 0;
    const skills = extractSkillsFromText(cleanText);
    const contact = extractContactInfo(cleanText);

    return {
      text: cleanText,
      pageCount: infoResult.total || 1,
      wordCount,
      characterCount: cleanText.length,
      skills,
      contact,
    };
  } finally {
    if (parser && typeof parser.destroy === "function") {
      await parser.destroy().catch(() => {});
    }
  }
};

