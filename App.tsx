
import React, { useState, useCallback } from 'react';
import Login from './components/Login';
import Onboarding from './components/Onboarding';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [studentName, setStudentName] = useState('');

  const handleLogin = useCallback((name: string) => {
    setStudentName(name);
    setIsAuthenticated(true);
  }, []);

  const handleOnboardingComplete = useCallback(() => {
    setIsAuthenticated(false);
    setStudentName('');
  }, []);

  return (
    <div className="min-h-screen w-full bg-gray-900">
      {isAuthenticated ? (
        <Onboarding studentName={studentName} onOnboardingComplete={handleOnboardingComplete} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  );
};

export default App;
