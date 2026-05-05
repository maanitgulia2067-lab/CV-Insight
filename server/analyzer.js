// Words that don't carry useful meaning for keyword matching
const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "by", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "must", "shall", "can", "need", "it", "its",
  "this", "that", "these", "those", "i", "me", "my", "we", "our", "you",
  "your", "he", "she", "they", "them", "his", "her", "their", "what",
  "which", "who", "whom", "how", "when", "where", "why", "not", "no",
  "so", "if", "then", "than", "too", "very", "just", "about", "above",
  "after", "again", "all", "also", "any", "as", "because", "before",
  "between", "both", "each", "from", "get", "got", "into", "more",
  "most", "other", "out", "over", "same", "some", "such", "through",
  "under", "up", "us", "want", "well", "work", "working", "using",
  "used", "use", "able", "etc", "e.g", "i.e", "like", "including",
  "include", "experience", "strong", "good", "excellent", "preferred",
  "required", "requirements", "responsibilities", "role", "position",
  "job", "looking", "seeking", "years", "year", "minimum", "plus",
  "knowledge", "understanding", "familiar", "familiarity", "ability",
]);

// Known technical skills — used to categorize matched/missing keywords
const TECH_SKILLS = new Set([
  "javascript", "typescript", "python", "java", "c++", "c#", "ruby",
  "go", "golang", "rust", "swift", "kotlin", "php", "scala", "r",
  "react", "reactjs", "react.js", "angular", "vue", "vuejs", "vue.js",
  "svelte", "nextjs", "next.js", "nuxt", "gatsby", "remix",
  "node", "nodejs", "node.js", "express", "expressjs", "fastify",
  "django", "flask", "spring", "springboot", "rails", "laravel",
  "html", "css", "sass", "scss", "less", "tailwind", "tailwindcss",
  "bootstrap", "jquery", "webpack", "vite", "babel", "eslint",
  "sql", "mysql", "postgresql", "postgres", "mongodb", "redis",
  "sqlite", "oracle", "dynamodb", "cassandra", "elasticsearch",
  "aws", "azure", "gcp", "docker", "kubernetes", "k8s", "terraform",
  "jenkins", "ci/cd", "cicd", "github", "gitlab", "bitbucket",
  "git", "linux", "unix", "bash", "powershell", "nginx", "apache",
  "graphql", "rest", "restful", "api", "apis", "microservices",
  "machine learning", "ml", "ai", "deep learning", "nlp", "tensorflow",
  "pytorch", "pandas", "numpy", "scikit-learn", "opencv",
  "figma", "sketch", "adobe", "photoshop", "illustrator",
  "agile", "scrum", "kanban", "jira", "confluence", "trello",
  "testing", "jest", "mocha", "cypress", "selenium", "junit",
  "firebase", "supabase", "heroku", "netlify", "vercel",
  "redux", "zustand", "mobx", "context api",
  "oauth", "jwt", "authentication", "authorization",
  "responsive", "mobile", "ios", "android", "flutter", "react native",
]);

// Known soft skills — used to categorize matched/missing keywords
const SOFT_SKILLS = new Set([
  "communication", "teamwork", "leadership", "problem-solving",
  "problem solving", "critical thinking", "adaptability", "creativity",
  "time management", "collaboration", "interpersonal", "presentation",
  "mentoring", "coaching", "negotiation", "conflict resolution",
  "decision making", "analytical", "detail-oriented", "self-motivated",
  "initiative", "multitasking", "organizational", "planning",
  "strategic", "innovative", "proactive", "flexible", "reliable",
]);

// Main function: compares resume text against a job description and returns a score
function analyzeResume(resumeText, jobDescription) {
  const jdKeywords = extractKeywords(jobDescription);
  const resumeLower = resumeText.toLowerCase();

  const matched = [];
  const missing = [];

  jdKeywords.forEach((keyword) => {
    if (resumeLower.includes(keyword.toLowerCase())) {
      matched.push(keyword);
    } else {
      missing.push(keyword);
    }
  });

  const totalKeywords = jdKeywords.length;
  const score = totalKeywords > 0 ? Math.round((matched.length / totalKeywords) * 100) : 0;

  const categories = categorizeKeywords(matched, missing);
  const suggestions = generateSuggestions(missing, score, categories);

  return {
    score,
    matched,
    missing,
    suggestions,
    categories,
    totalKeywords,
    matchedCount: matched.length,
    missingCount: missing.length,
  };
}

// Extracts meaningful keywords from a block of text
function extractKeywords(text) {
  const lower = text.toLowerCase();

  // Check for multi-word skills first (e.g. "react native", "machine learning")
  const foundMultiWord = [];
  const allSkills = [...TECH_SKILLS, ...SOFT_SKILLS];
  allSkills.forEach((skill) => {
    if (skill.includes(" ") && lower.includes(skill)) {
      foundMultiWord.push(skill);
    }
  });

  // Split text into individual words, clean them, and filter out noise
  const words = lower
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1)
    .filter((word) => !STOP_WORDS.has(word))
    .filter((word) => isNaN(word));

  const uniqueWords = [...new Set([...words, ...foundMultiWord])];

  // Keep known skills and any other words longer than 2 characters
  const keywords = uniqueWords.filter((word) => {
    return TECH_SKILLS.has(word) || SOFT_SKILLS.has(word) || word.length > 2;
  });

  return [...new Set(keywords)].slice(0, 50);
}

// Sorts matched and missing keywords into technical, soft, and other buckets
function categorizeKeywords(matched, missing) {
  const categories = {
    technicalMatched: [],
    technicalMissing: [],
    softMatched: [],
    softMissing: [],
    otherMatched: [],
    otherMissing: [],
  };

  matched.forEach((kw) => {
    const kwLower = kw.toLowerCase();
    if (TECH_SKILLS.has(kwLower)) categories.technicalMatched.push(kw);
    else if (SOFT_SKILLS.has(kwLower)) categories.softMatched.push(kw);
    else categories.otherMatched.push(kw);
  });

  missing.forEach((kw) => {
    const kwLower = kw.toLowerCase();
    if (TECH_SKILLS.has(kwLower)) categories.technicalMissing.push(kw);
    else if (SOFT_SKILLS.has(kwLower)) categories.softMissing.push(kw);
    else categories.otherMissing.push(kw);
  });

  return categories;
}

// Builds a list of improvement tips based on the score and missing keywords
function generateSuggestions(missing, score, categories) {
  const suggestions = [];

  if (score < 30) {
    suggestions.push(
      "⚠️ Your resume has a low match with this job description. Consider tailoring it specifically for this role."
    );
  } else if (score < 60) {
    suggestions.push(
      "📝 Your resume is a partial match. Adding the missing keywords could significantly improve your chances."
    );
  } else if (score < 80) {
    suggestions.push(
      "👍 Good match! A few tweaks could make your resume even stronger for this position."
    );
  } else {
    suggestions.push(
      "🎯 Excellent match! Your resume aligns very well with this job description."
    );
  }

  if (categories.technicalMissing.length > 0) {
    const skills = categories.technicalMissing.slice(0, 5).join(", ");
    suggestions.push(`🔧 Add these technical skills if you have them: ${skills}`);
  }

  if (categories.softMissing.length > 0) {
    const skills = categories.softMissing.slice(0, 3).join(", ");
    suggestions.push(`🤝 Consider highlighting these soft skills: ${skills}`);
  }

  if (missing.length > 5) {
    suggestions.push(
      "📊 Try to include measurable achievements (e.g., 'Improved performance by 40%')"
    );
  }

  suggestions.push(
    "✨ Use action verbs like 'developed', 'implemented', 'designed', 'optimized' in your bullet points"
  );

  if (score < 70) {
    suggestions.push(
      "📋 Match the exact terminology used in the job description when possible"
    );
  }

  return suggestions;
}

module.exports = { analyzeResume };
