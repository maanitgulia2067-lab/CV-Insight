function About() {
  return (
    <div className="main-container">
      <div className="card">
        <h2 className="card-title" style={{ fontSize: '1.2rem', marginBottom: '20px' }}>
          <span className="icon">ℹ️</span> About CV Insight
        </h2>

        <div style={{ lineHeight: '1.8', color: 'var(--text-body)', fontSize: '0.95rem' }}>
          <p style={{ marginBottom: '16px' }}>
            <strong>CV Insight</strong> is a smart tool designed to help job seekers optimize their resumes for Applicant Tracking Systems (ATS) and improve their chances of landing an interview.
          </p>

          <p style={{ marginBottom: '16px' }}>
            Many modern companies use automated software to filter through hundreds of applications. If your resume lacks the specific keywords found in the job description, it might never be seen by a human recruiter. Our platform bridges that gap.
          </p>

          <h3 style={{ fontSize: '1.05rem', color: 'var(--text-dark)', margin: '24px 0 12px 0' }}>How It Works:</h3>
          <ul style={{ paddingLeft: '24px', marginBottom: '16px' }}>
            <li style={{ marginBottom: '8px' }}><strong>1. Upload:</strong> Safely upload your resume in PDF format. We extract the text instantly.</li>
            <li style={{ marginBottom: '8px' }}><strong>2. Compare:</strong> Paste the target job description.</li>
            <li style={{ marginBottom: '8px' }}><strong>3. Analyze:</strong> Our engine scans for technical skills, soft skills, and exact keyword matches.</li>
            <li><strong>4. Improve:</strong> View your match score, see which skills are missing, and read actionable feedback.</li>
          </ul>

          <h3 style={{ fontSize: '1.05rem', color: 'var(--text-dark)', margin: '24px 0 12px 0' }}>Your Privacy</h3>
          <p style={{ marginBottom: '16px' }}>
            Your uploaded resumes and analysis history are securely tied to your personal account. We prioritize your data privacy, making sure your information is only accessible by you.
          </p>
        </div>
      </div>
    </div>
  );
}

export default About;
