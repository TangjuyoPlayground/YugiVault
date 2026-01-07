import { useState } from 'react';
import { Loader2, Mail, Lock, User, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';
import { LanguageSelector } from '../components/LanguageSelector';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AuthPage({ onLogin, onRegister, isLoading, error }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    displayName: '',
  });
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (mode === 'register') {
      if (formData.password !== formData.confirmPassword) {
        setFormError(t('passwordMismatch'));
        return;
      }
      if (formData.password.length < 6) {
        setFormError(t('passwordTooShort'));
        return;
      }
      if (!formData.displayName.trim()) {
        setFormError(t('displayNameRequired'));
        return;
      }
      const result = await onRegister(formData.email, formData.password, formData.displayName);
      if (!result.success) {
        setFormError(result.error);
      }
    } else if (mode === 'login') {
      const result = await onLogin(formData.email, formData.password);
      if (!result.success) {
        setFormError(result.error);
      }
    }
  };

  const handleInputChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
    setFormError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {/* Decorative Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-900/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-blue-900/30 rounded-full blur-3xl" />
      </div>

      {/* Language selector */}
      <div className="absolute top-4 right-4 z-20">
        <LanguageSelector />
      </div>

      {/* Auth Card */}
      <Card className="relative z-10 w-full max-w-md border-primary/30 bg-card/80 backdrop-blur-md shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="w-10 h-10 text-primary" />
            <h1 className="text-4xl font-bold text-gradient-gold">YugiVault</h1>
          </div>
          <CardTitle className="text-2xl">
            {mode === 'login' && t('welcomeBack')}
            {mode === 'register' && t('createAccount')}
            {mode === 'forgot' && t('resetPassword')}
          </CardTitle>
          <CardDescription>
            {mode === 'login' && t('loginDesc')}
            {mode === 'register' && t('registerDesc')}
            {mode === 'forgot' && t('resetPasswordDesc')}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Display Name (Register only) */}
            {mode === 'register' && (
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">{t('displayName')}</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    type="text"
                    value={formData.displayName}
                    onChange={handleInputChange('displayName')}
                    placeholder={t('displayNamePlaceholder')}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">{t('email')}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange('email')}
                  placeholder={t('emailPlaceholder')}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            {/* Password */}
            {mode !== 'forgot' && (
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">{t('password')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleInputChange('password')}
                    placeholder={t('passwordPlaceholder')}
                    className="pl-10 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            )}

            {/* Confirm Password (Register only) */}
            {mode === 'register' && (
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">{t('confirmPassword')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={handleInputChange('confirmPassword')}
                    placeholder={t('confirmPasswordPlaceholder')}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {/* Error Message */}
            {(formError || error) && (
              <div className="p-3 bg-destructive/20 border border-destructive/50 rounded-lg text-destructive text-sm">
                {formError || error}
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              variant="yugi"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 spinner" />
              ) : (
                <>
                  {mode === 'login' && t('login')}
                  {mode === 'register' && t('register')}
                  {mode === 'forgot' && t('sendResetLink')}
                </>
              )}
            </Button>

            {/* Forgot Password Link */}
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="w-full text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {t('forgotPassword')}
              </button>
            )}
          </form>

          {/* Mode Switch */}
          <div className="mt-6 pt-6 border-t border-border text-center">
            {mode === 'login' && (
              <p className="text-muted-foreground">
                {t('noAccount')}{' '}
                <button
                  onClick={() => setMode('register')}
                  className="text-primary hover:underline font-medium"
                >
                  {t('createOne')}
                </button>
              </p>
            )}
            {mode === 'register' && (
              <p className="text-muted-foreground">
                {t('haveAccount')}{' '}
                <button
                  onClick={() => setMode('login')}
                  className="text-primary hover:underline font-medium"
                >
                  {t('loginHere')}
                </button>
              </p>
            )}
            {mode === 'forgot' && (
              <button
                onClick={() => setMode('login')}
                className="text-primary hover:underline font-medium"
              >
                {t('backToLogin')}
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

