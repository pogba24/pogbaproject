import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Globe } from 'lucide-react';
import { toast } from 'sonner';

const LoginPage = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(email, password);
    if (result.success) {
      toast.success('Login successful!');
      navigate('/');
    } else {
      toast.error(result.error || 'Login failed');
    }
    setLoading(false);
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'fr' : 'en';
    i18n.changeLanguage(newLang);
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Background image */}
      <div
        className="hidden lg:block lg:w-1/2 bg-cover bg-center relative"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1679653226697-2b0fbf7c17f7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjB1bml2ZXJzaXR5JTIwYXJjaGl0ZWN0dXJlfGVufDB8fHx8MTc3NTcyMzgxOXww&ixlib=rb-4.1.0&q=85)'
        }}
      >
        <div className="absolute inset-0 bg-[#002FA7] bg-opacity-40"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white px-8">
            <h1 className="text-5xl font-semibold tracking-tighter mb-4">JEMIMA</h1>
            <p className="text-xl tracking-tight">
              {i18n.language === 'fr'
                ? 'Gestion de Centre de Formation'
                : 'Training Center Management'}
            </p>
          </div>
        </div>
      </div>

      {/* Right side - Login form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <div className="flex justify-end mb-8">
            <Button
              onClick={toggleLanguage}
              variant="ghost"
              size="sm"
              data-testid="language-toggle-btn"
            >
              <Globe className="w-4 h-4 mr-2" />
              {i18n.language.toUpperCase()}
            </Button>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-semibold tracking-tight text-[#09090B] mb-2">
              {t('login')}
            </h2>
            <p className="text-sm text-[#71717A]">
              {i18n.language === 'fr'
                ? 'Connectez-vous à votre compte'
                : 'Sign in to your account'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6" data-testid="login-form">
            <div>
              <Label htmlFor="email" className="text-sm font-medium text-[#09090B]">
                {t('email')}
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1 rounded-sm border-[#E4E4E7] focus:ring-2 focus:ring-[#002FA7]"
                data-testid="login-email-input"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-sm font-medium text-[#09090B]">
                {t('password')}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="mt-1 rounded-sm border-[#E4E4E7] focus:ring-2 focus:ring-[#002FA7]"
                data-testid="login-password-input"
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-[#002FA7] hover:bg-[#002480] text-white rounded-sm"
              disabled={loading}
              data-testid="login-submit-btn"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                </div>
              ) : (
                t('login')
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-[#71717A]">
              {i18n.language === 'fr' ? 'Identifiants par défaut:' : 'Default credentials:'}
            </p>
            <p className="text-xs text-[#A1A1AA] mt-2">
              admin@jemima.com / admin123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;