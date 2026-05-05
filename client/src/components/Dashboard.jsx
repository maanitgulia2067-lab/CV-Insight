import { useState, useRef } from "react";
import axios from "axios";
import History from "./History";
import About from "./About";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function Dashboard({ token, user, activeTab }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedResume, setUploadedResume] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);

  const [jobDescription, setJobDescription] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);

  const [error, setError] = useState("");

  const authHeaders = {
    headers: { Authorization: `Bearer ${token}` },
  };

  function handleFileSelect(file) {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file only.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File is too large. Maximum size is 5MB.");
      return;
    }
    setSelectedFile(file);
    setError("");
    setUploadedResume(null);
    setResults(null);
    setUploadProgress(0);
  }

  async function handleUpload() {
    if (!selectedFile) return;
    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("resume", selectedFile);

      setUploadProgress(30); // Show some progress while the request is in flight

      const response = await axios.post(`${API}/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setUploadProgress(100);
      setUploadedResume(response.data.resume);
    } catch (err) {
      setError(err.response?.data?.error || "Upload failed. Please try again.");
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    setDragOver(true);
  }

  function handleDragLeave() {
    setDragOver(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files[0]);
  }

  async function handleAnalyze() {
    if (!uploadedResume) {
      setError("Please upload a resume first.");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Please paste a job description.");
      return;
    }

    setAnalyzing(true);
    setError("");

    try {
      const response = await axios.post(
        `${API}/analyze`,
        { resumeId: uploadedResume.id, jobDescription: jobDescription },
        authHeaders
      );
      setResults(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  }

  function getScoreColor(score) {
    if (!score && score !== 0) return "#e8ecf1";
    if (score >= 75) return "var(--green)";
    if (score >= 50) return "var(--orange)";
    return "var(--red)";
  }

  function getScoreLabel(score) {
    if (!score && score !== 0) return "";
    if (score >= 75) return "GOOD MATCH";
    if (score >= 50) return "MODERATE MATCH";
    return "LOW MATCH";
  }

  if (activeTab === "history") {
    return (
      <div className="main-container">
        <History token={token} />
      </div>
    );
  }

  if (activeTab === "about") {
    return <About />;
  }

  return (
    <>
      <div className="hero-banner">
        <h1>🧠 CV Insight - Get Your Match Score & Detailed Feedback</h1>
      </div>

      <div className="main-container">
        {error && <div className="error-message">{error}</div>}

        <div className="dashboard-grid">

          {/* Step 1: Upload Resume */}
          <div className="card card-upload">
            <h2 className="card-title">
              <span className="icon">🎨</span> Step 1: Upload Your Resume (PDF)
            </h2>

            <div
              className={`upload-zone ${dragOver ? "drag-over" : ""} ${uploadedResume ? "has-file" : ""}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !uploadedResume && fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={(e) => handleFileSelect(e.target.files[0])}
              />

              <span className="upload-icon-img">☁️</span>
              <h3>Drag & Drop your Resume (PDF)</h3>

              {!selectedFile && (
                <button
                  className="btn-browse"
                  onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                >
                  BROWSE FILE
                </button>
              )}
            </div>

            {selectedFile && !uploadedResume && (
              <div style={{ textAlign: "center", marginTop: "10px" }}>
                <button className="btn btn-primary" onClick={handleUpload} disabled={uploading}>
                  {uploading ? "Uploading..." : "Upload Selected File"}
                </button>
              </div>
            )}

            {selectedFile && uploadProgress > 0 && (
              <div className="upload-progress">
                <div className="upload-progress-text">
                  Upload {uploadProgress === 100 ? "Complete" : "In Progress"} ({uploadProgress}%)
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }}></div>
                </div>
                <div className="upload-filename">
                  <span className="file-icon">📄</span> {selectedFile.name}
                </div>
              </div>
            )}
          </div>

          {/* Match Score */}
          <div className="card card-score">
            <h2 className="card-title">
              <span className="icon">📊</span> Your Resume Match Score
            </h2>

            {!results && !analyzing && (
              <div className="score-empty">
                <div className="empty-icon">📈</div>
                <p>Upload a resume and paste a job description to see your score.</p>
              </div>
            )}

            {analyzing && (
              <div className="spinner-overlay">
                <div className="spinner"></div>
                <div className="spinner-text">Analyzing match...</div>
              </div>
            )}

            {results && !analyzing && (
              <div className="score-card-content">
                <div className="gauge-container">
                  <svg viewBox="0 0 180 180">
                    <path className="gauge-bg" d="M 20 120 A 70 70 0 1 1 160 120" />
                    <path
                      className="gauge-fill"
                      d="M 20 120 A 70 70 0 1 1 160 120"
                      stroke={getScoreColor(results.score)}
                      style={{
                        strokeDasharray: "220",
                        strokeDashoffset: 220 - (results.score / 100) * 220,
                        transformOrigin: "center",
                      }}
                    />
                  </svg>
                  <div className="gauge-value">
                    <span className="score-number">{results.score}</span>
                    <span className="score-percent">%</span>
                  </div>
                </div>

                <div className="score-label">{getScoreLabel(results.score)}</div>
                <div className="score-detail">
                  Based on {results.totalKeywords} core skills and experiences found.
                </div>

                <div className="score-footer">
                  <svg width="180" height="20" style={{ marginTop: "8px" }}>
                    <path d="M0,10 Q20,20 40,10 T80,10 T120,10 T160,10" fill="none" stroke="var(--blue)" strokeWidth="1.5" opacity="0.6" />
                    <path d="M0,15 Q20,5 40,15 T80,15 T120,15 T160,15" fill="none" stroke="var(--teal)" strokeWidth="1.5" opacity="0.3" />
                  </svg>
                  <div>Historical Match</div>
                </div>
              </div>
            )}
          </div>

          {/* Feedback */}
          <div className="card card-feedback">
            <h2 className="card-title">
              <span className="icon">💡</span> Summary & Feedback
            </h2>

            {!results && (
              <div className="feedback-empty">
                <span>📝</span>
                <p>Feedback will appear here after analysis.</p>
              </div>
            )}

            {results && (
              <ul className="feedback-list">
                {results.suggestions.map((sugg, idx) => {
                  // Assign icon type based on the content of the suggestion
                  let iconType = "info";
                  let iconChar = "i";
                  if (sugg.includes("Excellent") || sugg.includes("Good match")) {
                    iconType = "success";
                    iconChar = "✓";
                  } else if (sugg.includes("⚠️") || sugg.includes("Consider")) {
                    iconType = "warning";
                    iconChar = "!";
                  } else if (sugg.includes("Add these") || sugg.includes("low match")) {
                    iconType = "error";
                    iconChar = "!";
                  }

                  // Strip emoji characters from the text since we use icon divs instead
                  const cleanText = sugg.replace(/[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/g, "").trim();

                  return (
                    <li key={idx} className="feedback-item">
                      <div className={`feedback-icon ${iconType}`}>{iconChar}</div>
                      <div>{cleanText || sugg}</div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Step 2: Job Description */}
          <div className="card card-jd">
            <h2 className="card-title">
              <span className="icon">🔧</span> Step 2: Paste Job Description
            </h2>

            <div className="jd-input-wrapper">
              <textarea
                placeholder={"Job Title or Paste Description here...\n\nWe are looking for a Software Engineer with experience in React.js, Node.js, Express.js, and PostgreSQL..."}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
            </div>

            <div className="jd-buttons">
              <button
                className="btn btn-outline"
                onClick={() => navigator.clipboard.readText().then((text) => setJobDescription(text))}
              >
                PASTE
              </button>
              <button
                className="btn btn-primary"
                onClick={handleAnalyze}
                disabled={analyzing || !jobDescription.trim() || !uploadedResume}
                style={{ flex: 1, justifyContent: "center" }}
              >
                SUBMIT FOR ANALYSIS
              </button>
            </div>
          </div>

          {/* Skills Match */}
          <div className="card card-skills">
            <h2 className="card-title">
              <span className="icon">📉</span> Missing Keywords & Skill Match
            </h2>

            {!results && (
              <div className="skills-empty">
                <span>🔍</span>
                <p>Detailed skill breakdown will be generated after analysis.</p>
              </div>
            )}

            {results && (
              <div>
                <div className="skills-header">
                  <span>Your Skills</span>
                  <span>Job Requirements</span>
                </div>

                {results.matched.slice(0, 4).map((skill, i) => (
                  <div className="skill-row" key={`match-${i}`}>
                    <div className="skill-name">{skill}</div>
                    <div className="skill-bar-container">
                      <div className="skill-bar-track">
                        <div className="skill-bar-fill match" style={{ width: "100%" }}></div>
                      </div>
                      <div className="skill-bar-track">
                        <div className="skill-bar-fill partial" style={{ width: "80%" }}></div>
                      </div>
                    </div>
                    <div className="skill-status match">Match</div>
                  </div>
                ))}

                {results.missing.slice(0, 4).map((skill, i) => (
                  <div className="skill-row" key={`miss-${i}`}>
                    <div className="skill-name">{skill}</div>
                    <div className="skill-bar-container">
                      <div className="skill-bar-track">
                        <div className="skill-bar-fill" style={{ width: "0%" }}></div>
                        <div className="skill-bar-fill missing" style={{ width: "60%" }}></div>
                      </div>
                      <div className="skill-bar-track">
                        <div className="skill-bar-fill missing" style={{ width: "30%" }}></div>
                        <div className="skill-bar-fill" style={{ width: "0%" }}></div>
                      </div>
                    </div>
                    <div className="skill-status missing">Missing</div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  );
}

export default Dashboard;
