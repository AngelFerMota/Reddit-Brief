import { useState, useEffect, useCallback } from 'react';
import { api, type IngestionRun } from '../api/client';
import styles from './IngestionHistory.module.css';

export function IngestionHistory() {
  const [runs, setRuns] = useState<IngestionRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setRuns(await api.ingestion.list());
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Ingestion History</h1>
        <button onClick={load}>↻ Refresh</button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {loading ? (
        <div className={styles.loading}>Loading history...</div>
      ) : runs.length === 0 ? (
        <div className={styles.empty}>No ingestion runs yet.</div>
      ) : (
        <div className={styles.list}>
          {runs.map((run) => (
            <div key={run.id} className={`${styles.run} ${styles[run.status] ?? ''}`}>
              <div className={styles.runHeader}>
                <span className={styles.status}>{run.status.toUpperCase()}</span>
                <span>{new Date(run.startedAt).toLocaleString()}</span>
              </div>
              <div className={styles.stats}>
                <span>Fetched: {run.fetched}</span>
                <span>Saved: {run.saved}</span>
                <span>Skipped: {run.skipped}</span>
                {run.finishedAt && (
                  <span>
                    Duration: {Math.round((new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime()) / 1000)}s
                  </span>
                )}
              </div>
              {run.errors && run.errors !== '[]' && (
                <details className={styles.errors}>
                  <summary>Errors</summary>
                  <pre>{(() => { try { return (JSON.parse(run.errors) as string[]).join('\n'); } catch { return run.errors; } })()}</pre>
                </details>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
