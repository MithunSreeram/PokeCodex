import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { NavBar } from './components/ui/NavBar';
import { PokedexPage } from './pages/PokedexPage';
import { TeamBuilderPage } from './pages/TeamBuilderPage';
import { BattleAdvisorPage } from './pages/BattleAdvisorPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen" style={{ background: 'var(--color-bg)', color: 'var(--color-ink)' }}>
        <NavBar />
        <Routes>
          <Route path="/" element={<PokedexPage />} />
          <Route path="/team-builder" element={<TeamBuilderPage />} />
          <Route path="/battle-advisor" element={<BattleAdvisorPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
