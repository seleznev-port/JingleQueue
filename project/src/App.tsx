import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navigate, useLocation } from 'react-router-dom';
import PartyPage from './pages/PartyPage';
import JoinPage from './pages/JoinPage';
import PinGate from './components/PinGate';
import { isHostUnlocked } from './lib/hostAuth';

function ProtectedParty() {
  const [unlocked, setUnlocked] = useState(() => isHostUnlocked());
  const location = useLocation();

  if (!unlocked) {
    return <PinGate key={location.pathname} onSuccess={() => setUnlocked(true)} />;
  }
  return <PartyPage />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/join" replace />} />
        <Route path="/party" element={<ProtectedParty />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="*" element={<Navigate to="/join" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
