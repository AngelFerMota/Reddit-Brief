import { useState, useEffect, useCallback } from 'react';
import { api, type Interest } from '../api/client';
import { parseKeywords } from '../utils/json-helpers';
import styles from './Settings.module.css';

export function Settings() {
  const [interests, setInterests] = useState<Interest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newSubreddit, setNewSubreddit] = useState('');
  const [newPriority, setNewPriority] = useState(3);
  const [newKeywords, setNewKeywords] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setInterests(await api.interests.list());
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleAdd = async () => {
    if (!newSubreddit.trim()) return;
    try {
      setAdding(true);
      setError(null);
      const keywords = newKeywords.split(',').map(k => k.trim()).filter(Boolean);
      await api.interests.create({ subreddit: newSubreddit.trim(), priority: newPriority, keywords });
      setNewSubreddit('');
      setNewKeywords('');
      setNewPriority(3);
      void load();
    } catch (e) {
      setError(String(e));
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (interest: Interest) => {
    try {
      setError(null);
      await api.interests.update(interest.id, { active: !interest.active });
      void load();
    } catch (e) {
      setError(String(e));
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this subreddit?')) return;
    try {
      setError(null);
      await api.interests.remove(id);
      void load();
    } catch (e) {
      setError(String(e));
    }
  };

  return (
    <div className={styles.container}>
      <h1>Settings</h1>

      <section className={styles.section}>
        <h2>Add Subreddit</h2>
        <div className={styles.addForm}>
          <input
            placeholder="subreddit name"
            value={newSubreddit}
            onChange={(e) => setNewSubreddit(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleAdd(); }}
          />
          <input
            placeholder="keywords (comma-separated)"
            value={newKeywords}
            onChange={(e) => setNewKeywords(e.target.value)}
          />
          <label>
            Priority:
            <select value={newPriority} onChange={(e) => setNewPriority(Number(e.target.value))}>
              {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button onClick={handleAdd} disabled={adding || !newSubreddit.trim()}>
            {adding ? 'Adding...' : '+ Add'}
          </button>
        </div>
      </section>

      {error && <div className={styles.error}>{error}</div>}

      <section className={styles.section}>
        <h2>Subreddits</h2>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : interests.length === 0 ? (
          <div className={styles.empty}>No subreddits added yet.</div>
        ) : (
          <div className={styles.list}>
            {interests.map((i) => (
              <div key={i.id} className={`${styles.item} ${!i.active ? styles.inactive : ''}`}>
                <div className={styles.itemInfo}>
                  <span className={styles.subreddit}>r/{i.subreddit}</span>
                  <span className={styles.meta}>Priority: {i.priority}</span>
                  {i.keywords !== '[]' && i.keywords !== '' && (
                    <span className={styles.meta}>
                      Keywords: {parseKeywords(i.keywords)}
                    </span>
                  )}
                </div>
                <div className={styles.itemActions}>
                  <button onClick={() => handleToggle(i)} className={styles.toggleBtn}>
                    {i.active ? 'Disable' : 'Enable'}
                  </button>
                  <button onClick={() => handleDelete(i.id)} className={styles.deleteBtn}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
