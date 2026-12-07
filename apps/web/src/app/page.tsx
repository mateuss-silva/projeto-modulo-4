'use client';

import { useEffect, useState } from 'react';

interface Feedback {
  id: string;
  reaction: 'up' | 'down';
}

interface Finding {
  id: string;
  file: string;
  line: number;
  severity: 'blocker' | 'major' | 'minor';
  title: string;
  body: string;
  expert: string;
  feedbacks: Feedback[];
}

interface Review {
  id: string;
  owner: string;
  repo: string;
  prNumber: number;
  headSha: string;
  summary: string;
  durationMs: number;
  createdAt: string;
  findings: Finding[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export default function DashboardPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/reviews`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setReviews(await res.json());
      setError(null);
    } catch (err) {
      setError(`Não foi possível conectar em ${API_URL}/reviews (${String(err)})`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sendFeedback = async (findingId: string, reaction: 'up' | 'down') => {
    await fetch(`${API_URL}/reviews/findings/${findingId}/feedback`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reaction }),
    });
    await load();
  };

  const allFindings = reviews.flatMap((r) => r.findings);
  const countSeverity = (s: Finding['severity']) => allFindings.filter((f) => f.severity === s).length;

  return (
    <main>
      <h1>🤖 ReviewPilot Dashboard</h1>
      <p className="muted">Revisões automáticas com LangGraph Experts + RAG Weaviate</p>

      <div className="grid">
        <div className="card">
          <div className="muted">PRs Revisados</div>
          <h2>{reviews.length}</h2>
        </div>
        <div className="card">
          <div className="muted">Achados Totais</div>
          <h2>{allFindings.length}</h2>
        </div>
        <div className="card">
          <div className="muted">Blockers</div>
          <h2 style={{ color: 'var(--blocker)' }}>{countSeverity('blocker')}</h2>
        </div>
        <div className="card">
          <div className="muted">Majors / Minors</div>
          <h2>
            {countSeverity('major')} / {countSeverity('minor')}
          </h2>
        </div>
      </div>

      {loading && <p className="muted">Carregando revisões...</p>}
      {error && <div className="card">{error}</div>}
      {!loading && !error && reviews.length === 0 && (
        <div className="card">Nenhuma revisão registrada ainda. Envie um webhook de PR para começar.</div>
      )}

      {reviews.map((r) => (
        <section key={r.id} className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>
              {r.owner}/{r.repo}#{r.prNumber}
            </strong>
            <span className="muted">
              {r.headSha.slice(0, 7)} • {r.durationMs}ms
            </span>
          </div>
          <p className="muted" style={{ whiteSpace: 'pre-wrap' }}>
            {r.summary}
          </p>

          {r.findings.map((f) => (
            <div
              key={f.id}
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 10,
                marginTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <span className={`badge ${f.severity}`}>{f.severity}</span>{' '}
                <code>
                  {f.file}:{f.line}
                </code>{' '}
                <strong>{f.title}</strong> <span className="muted">({f.expert})</span>
                <div className="muted" style={{ marginTop: 4 }}>
                  {f.body}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                <button onClick={() => sendFeedback(f.id, 'up')}>
                  👍 {f.feedbacks.filter((x) => x.reaction === 'up').length}
                </button>
                <button onClick={() => sendFeedback(f.id, 'down')}>
                  👎 {f.feedbacks.filter((x) => x.reaction === 'down').length}
                </button>
              </div>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
