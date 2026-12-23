import { useState } from 'react';
import Accounts from './pages/Accounts';
import Dashboard from './pages/Dashboard';
import Review from './pages/Review';
import Transfer from './pages/Transfer';

const PAGES = ['Dashboard', 'Accounts', 'Transfer', 'Review'];

export default function App() {
  const [page, setPage] = useState('Dashboard');

  return (
    <>
      <header>
        <span className="brand">Traceon</span>
        <nav>
          {PAGES.map((name) => (
            <button
              key={name}
              aria-current={page === name ? 'page' : undefined}
              onClick={() => setPage(name)}
            >
              {name}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {page === 'Dashboard' && <Dashboard onReview={() => setPage('Review')} />}
        {page === 'Accounts' && <Accounts />}
        {page === 'Transfer' && <Transfer />}
        {page === 'Review' && <Review />}
      </main>
      <footer>Simulation with demo data. No real money or bank accounts.</footer>
    </>
  );
}
