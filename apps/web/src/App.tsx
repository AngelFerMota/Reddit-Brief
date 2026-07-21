import { Routes, Route, NavLink } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { Posts } from './pages/Posts';
import { Settings } from './pages/Settings';
import { IngestionHistory } from './pages/IngestionHistory';
import styles from './App.module.css';

export default function App() {
  return (
    <div className={styles.app}>
      <nav className={styles.nav}>
        <span className={styles.brand}>Reddit Brief</span>
        <NavLink to="/" end className={({ isActive }) => isActive ? styles.active : ''}>Dashboard</NavLink>
        <NavLink to="/posts" className={({ isActive }) => isActive ? styles.active : ''}>Posts</NavLink>
        <NavLink to="/settings" className={({ isActive }) => isActive ? styles.active : ''}>Settings</NavLink>
        <NavLink to="/history" className={({ isActive }) => isActive ? styles.active : ''}>History</NavLink>
      </nav>
      <main className={styles.main}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/posts" element={<Posts />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/history" element={<IngestionHistory />} />
        </Routes>
      </main>
    </div>
  );
}
