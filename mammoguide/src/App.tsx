import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './i18n';
import { AuthProvider } from './hooks/useAuth';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import SignIn from './pages/SignIn';
import Register from './pages/Register';
import Symptoms from './pages/Symptoms';
import SymptomDetail from './pages/SymptomDetail';
import Detection from './pages/Detection';
import Videos from './pages/Videos';
import RiskAssessment from './pages/RiskAssessment';
import RiskResults from './pages/RiskResults';
import VoiceAssistant from './pages/VoiceAssistant';
import HospitalDiscovery from './pages/Hospitals';
import BookAppointment from './pages/BookAppointment';
import Appointments from './pages/Appointments';
import Reminders from './pages/Reminders';
import FollowUp from './pages/FollowUp';
import Dashboard from './pages/Dashboard';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  return (
    <AuthProvider>
      <BrowserRouter>
      <Routes>
        <Route path="/signin" element={<SignIn />} />
        <Route path="/register" element={<Register />} />
        <Route element={<Layout darkMode={darkMode} toggleDarkMode={() => setDarkMode(d => !d)} />}>
          <Route path="/" element={<Home />} />
          <Route path="/symptoms" element={<Symptoms />} />
          <Route path="/symptoms/:id" element={<SymptomDetail />} />
          <Route path="/detection" element={<Detection />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/risk" element={<RiskAssessment />} />
          <Route path="/risk/results" element={<RiskResults />} />
          <Route path="/voice" element={<VoiceAssistant />} />
          <Route path="/hospitals" element={<HospitalDiscovery />} />
          <Route path="/book-appointment" element={<BookAppointment />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/reminders" element={<Reminders />} />
          <Route path="/followup" element={<FollowUp />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
      </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
