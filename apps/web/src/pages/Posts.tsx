import { useState, useEffect, useCallback } from 'react';
import { api, type Post, type PaginatedPosts } from '../api/client';
import styles from './Posts.module.css';

export function Posts() {
  const [data, setData] = useState<PaginatedPosts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subreddit, setSubreddit] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [orderBy, setOrderBy] = useState('relevance');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: Record<string, string> = { orderBy, page: String(page), limit: '20' };
      if (subreddit) params['subreddit'] = subreddit;
      if (readFilter !== '') params['read'] = readFilter;
      const result = await api.posts.list(params);
      setData(result);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [subreddit, readFilter, orderBy, page]);

  useEffect(() => { void load(); }, [load]);

  const toggleRead = async (post: Post) => {
    try {
      setError(null);
      await api.posts.updateReadStatus(post.id, !post.read);
      void load();
    } catch (e) {
      setError(String(e));
    }
  };

  const totalPages = data ? Math.ceil(data.total / data.limit) : 1;

  return (
    <div className={styles.container}>
      <h1>Posts</h1>
      <div className={styles.filters}>
        <input
          placeholder="Filter by subreddit"
          value={subreddit}
          onChange={(e) => { setSubreddit(e.target.value); setPage(1); }}
        />
        <select value={readFilter} onChange={(e) => { setReadFilter(e.target.value); setPage(1); }}>
          <option value="">All</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
        <select value={orderBy} onChange={(e) => { setOrderBy(e.target.value); setPage(1); }}>
          <option value="relevance">By Relevance</option>
          <option value="date">By Date</option>
          <option value="score">By Score</option>
        </select>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {loading ? (
        <div className={styles.loading}>Loading posts...</div>
      ) : !data || data.data.length === 0 ? (
        <div className={styles.empty}>No posts found. Run ingestion to collect posts.</div>
      ) : (
        <>
          <div className={styles.posts}>
            {data.data.map((post) => (
              <div key={post.id} className={`${styles.post} ${post.read ? styles.read : ''}`}>
                <div className={styles.postHeader}>
                  <a href={post.url} target="_blank" rel="noopener noreferrer">{post.title}</a>
                  <button onClick={() => toggleRead(post)} className={styles.readBtn}>
                    {post.read ? '✓ Read' : 'Mark read'}
                  </button>
                </div>
                <div className={styles.postMeta}>
                  <span>r/{post.subreddit}</span>
                  {post.author && <span>by u/{post.author}</span>}
                  <span>↑{post.score}</span>
                  <span>💬{post.numComments}</span>
                  <span>relevance: {post.relevanceScore.toFixed(2)}</span>
                  <span>{new Date(post.publishedAt).toLocaleDateString()}</span>
                </div>
                {post.body && <p className={styles.postBody}>{post.body.slice(0, 200)}{post.body.length > 200 ? '...' : ''}</p>}
              </div>
            ))}
          </div>
          <div className={styles.pagination}>
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span>Page {page} of {totalPages} ({data.total} total)</span>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        </>
      )}
    </div>
  );
}
