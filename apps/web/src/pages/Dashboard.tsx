import { useState, useEffect, useCallback } from 'react';
import { api, type Digest } from '../api/client';
import styles from './Dashboard.module.css';

export function Dashboard() {
  const [digest, setDigest] = useState<Digest | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLatestDigest = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const digests = await api.digests.list();
      setDigest(digests[0] ?? null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadLatestDigest(); }, [loadLatestDigest]);

  const handleRunIngestion = async () => {
    try {
      setRunning(true);
      setError(null);
      await api.ingestion.run();
      // Reload digest after successful ingestion
      void loadLatestDigest();
    } catch (e) {
      setError(String(e));
    } finally {
      setRunning(false);
    }
  };

  const handleGenerateDigest = async () => {
    try {
      setGenerating(true);
      setError(null);
      const d = await api.digests.generate();
      setDigest(d);
    } catch (e) {
      setError(String(e));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Dashboard</h1>
        <div className={styles.actions}>
          <button onClick={handleRunIngestion} disabled={running}>
            {running ? 'Running...' : '▶ Run Ingestion'}
          </button>
          <button onClick={handleGenerateDigest} disabled={generating}>
            {generating ? 'Generating...' : '📋 Generate Digest'}
          </button>
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {loading ? (
        <div className={styles.loading}>Loading digest...</div>
      ) : digest === null ? (
        <div className={styles.empty}>
          No digest yet. Run ingestion and then generate a digest.
        </div>
      ) : (
        <div className={styles.digest}>
          <p className={styles.meta}>
            Generated: {new Date(digest.generatedAt).toLocaleString()}
          </p>
          <div className={styles.summary}>{digest.summary}</div>
          <div className={styles.items}>
            {digest.items.map((item) => (
              <div key={item.id} className={styles.item}>
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  {item.title}
                </a>
                <span className={styles.subreddit}>r/{item.subreddit}</span>
                <p className={styles.itemSummary}>{item.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
