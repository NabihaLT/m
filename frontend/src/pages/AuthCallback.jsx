import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setToken, checkAuth } = useAuthStore();

  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');

    if (error) {
      navigate('/login?error=' + error);
      return;
    }

    if (token) {
      setToken(token);
      checkAuth().then(() => {
        navigate('/');
      });
    } else {
      navigate('/login');
    }
  }, [searchParams, setToken, checkAuth, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-police-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Verifierar inloggning...</p>
      </div>
    </div>
  );
}

export default AuthCallback;
