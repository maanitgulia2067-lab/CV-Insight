import { useState, useEffect } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function History({ token }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    try {
      const response = await axios.get(`${API}/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHistory(response.data.history);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setLoading(false);
    }
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getScoreClass(score) {
    if (score >= 75) return "high";
    if (score >= 50) return "medium";
    return "low";
  }

  if (loading) {
    return (
      <div className="spinner-overlay">
        <div className="spinner"></div>
        <div className="spinner-text">Loading history...</div>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="empty-state">
        <span>📋</span>
        <h3>No Analysis History Yet</h3>
        <p>Upload a resume and analyze it to see results here.</p>
      </div>
    );
  }

  return (
    <div className="history-card">
      <h3>📋 Analysis History ({history.length} results)</h3>

      <div className="history-table-wrapper">
        <table className="history-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Resume</th>
              <th>Score</th>
              <th>Matched</th>
              <th>Missing</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {history.map((item, index) => (
              <tr key={item.id}>
                <td>{index + 1}</td>
                <td>{item.filename || "Resume"}</td>
                <td>
                  <span className={`score-badge ${getScoreClass(item.score)}`}>
                    {item.score}%
                  </span>
                </td>
                <td style={{ color: "var(--green)" }}>
                  {item.matched_keywords?.length || 0}
                </td>
                <td style={{ color: "var(--red)" }}>
                  {item.missing_keywords?.length || 0}
                </td>
                <td>{formatDate(item.analyzed_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default History;
