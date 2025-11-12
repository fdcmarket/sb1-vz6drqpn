import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, Eye, EyeOff, Copy, Check, Loader2 } from 'lucide-react';

export function Login() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const validateEmail = (value: string) => {
    if (!value) {
      setEmailError('');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      setEmailError('Format email tidak valid');
    } else {
      setEmailError('');
    }
  };

  const validatePassword = (value: string) => {
    if (!value) {
      setPasswordError('');
      return;
    }
    if (value.length < 6) {
      setPasswordError('Password minimal 6 karakter');
    } else {
      setPasswordError('');
    }
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    validateEmail(value);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPassword(value);
    validatePassword(value);
  };

  const handleCopyCredentials = async () => {
    await navigator.clipboard.writeText('fedifdc@gmail.com / 123456');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (emailError || passwordError) {
      return;
    }

    setLoading(true);
    try {
      await signIn(email, password);
      navigate('/');
    } catch (error: any) {
      setError(error.message || 'Login gagal. Periksa email dan password Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-teal-700 via-teal-700/60 to-teal-700/20"></div>

      <div className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8 animate-fade-in">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 px-8 py-8">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <svg
                  className="w-8 h-8"
                  viewBox="0 0 100 100"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M30 32C28 28 26 24 28 20C30 16 34 14 38 16L42 18M70 32C72 28 74 24 72 20C70 16 66 14 62 16L58 18"
                    stroke="#0f766e"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <ellipse
                    cx="50"
                    cy="48"
                    rx="26"
                    ry="22"
                    stroke="#0f766e"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M24 48C22 54 22 62 26 68C30 74 36 78 44 78H56C64 78 70 74 74 68C78 62 78 54 76 48"
                    stroke="#0f766e"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M46 58C46 60 48 62 50 62C52 62 54 60 54 58C54 56 52 54 50 54C48 54 46 56 46 58Z"
                    stroke="#0f766e"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="40" cy="46" r="2" fill="#0f766e" />
                  <circle cx="60" cy="46" r="2" fill="#0f766e" />
                </svg>
                <h1 className="text-2xl font-bold text-gray-900">Ternakindo</h1>
              </div>
              <p className="text-sm text-gray-600">Sistem Manajemen Peternakan Cerdas</p>
            </div>

            <div className="mb-6">
              <h2 className="text-3xl leading-tight font-bold text-gray-900 mb-1">Masuk ke Akun</h2>
            </div>

            {error && (
              <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg animate-shake">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-900 mb-2">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" strokeWidth={2} />
                  </div>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={handleEmailChange}
                    className={`w-full pl-11 pr-4 py-3 text-base border ${
                      emailError ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-teal-700'
                    } rounded-lg focus:outline-none focus:ring-2 ${
                      emailError ? 'focus:ring-red-100' : 'focus:ring-teal-700/10'
                    } transition-all duration-200`}
                    placeholder="nama@email.com"
                    aria-label="Email"
                    aria-invalid={emailError ? 'true' : 'false'}
                  />
                </div>
                {emailError && (
                  <p className="mt-2 text-xs text-red-600">{emailError}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-900 mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" strokeWidth={2} />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={handlePasswordChange}
                    className={`w-full pl-11 pr-11 py-3 text-base border ${
                      passwordError ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-teal-700'
                    } rounded-lg focus:outline-none focus:ring-2 ${
                      passwordError ? 'focus:ring-red-100' : 'focus:ring-teal-700/10'
                    } transition-all duration-200`}
                    placeholder="Minimal 6 karakter"
                    aria-label="Password"
                    aria-invalid={passwordError ? 'true' : 'false'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" strokeWidth={2} />
                    ) : (
                      <Eye className="h-5 w-5" strokeWidth={2} />
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p className="mt-2 text-xs text-red-600">{passwordError}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !!emailError || !!passwordError}
                className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 text-white text-base font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md active:scale-95 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Memproses...' : 'Masuk'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-100">
              <p className="text-center text-base text-gray-700">
                Belum punya akun?{' '}
                <Link
                  to="/register"
                  className="text-teal-700 hover:text-teal-800 font-medium hover:underline transition-colors focus:outline-none focus:underline"
                >
                  Daftar Sekarang
                </Link>
              </p>
            </div>

            <div className="mt-5 p-3 bg-gray-50 rounded-lg border border-gray-100">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">Akun Demo Developer</p>
                  <p className="text-sm text-gray-700 font-mono">fedifdc@gmail.com / 123456</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="flex-shrink-0 p-2 text-gray-500 hover:text-teal-700 hover:bg-white rounded transition-all focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  aria-label="Salin kredensial demo"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" strokeWidth={2.5} />
                  ) : (
                    <Copy className="h-4 w-4" strokeWidth={2} />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
