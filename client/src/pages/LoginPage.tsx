import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { Button } from '../components/ui/Button.js';
import { Icon } from '../components/ui/icons.js';
import { Input } from '../components/ui/Input.js';
import { LogoMark } from '../components/ui/Logo.js';

const loginFormSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

const ADVANTAGES = [
  {
    icon: 'layers' as const,
    title: 'Stok dan alokasi terpantau',
    description: 'Pantau komponen darah dan alokasikan sesuai FEFO atau manual.',
  },
  {
    icon: 'thermometer' as const,
    title: 'Cold chain terkendali',
    description: 'Catat suhu penyimpanan dan tangani penyimpangan lebih cepat.',
  },
  {
    icon: 'truck' as const,
    title: 'Distribusi dalam satu alur',
    description: 'Permintaan dan pengiriman ke rumah sakit tercatat rapi.',
  },
];

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [rootError, setRootError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setRootError(null);
    const parsed = loginFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'email' || field === 'password') {
          setError(field, { message: issue.message });
        }
      }
      return;
    }
    try {
      await login(parsed.data.email, parsed.data.password);
      navigate('/', { replace: true });
    } catch (error) {
      setRootError(errorMessage(error));
    }
  });

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/3 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          <LogoMark size={44} label="Logo HemaChain" />
          <div>
            <p className="text-lg font-bold tracking-tight text-white">HemaChain</p>
            <p className="text-xs text-sidebar-muted">Manajemen rantai darah terpadu</p>
          </div>
        </div>

        <div className="relative max-w-lg py-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-300">
            Donor hingga pasien
          </p>
          <p className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Setiap komponen darah, terkelola dalam satu alur kerja.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-sidebar-muted">
            HemaChain membantu UTD dan BDRS mengelola stok komponen darah, permintaan rumah sakit,
            cold chain, dan distribusi sesuai konfigurasi produk yang aktif.
          </p>
          <ul className="mt-8 space-y-4">
            {ADVANTAGES.map((advantage) => (
              <li key={advantage.title} className="flex gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sidebar-border bg-sidebar-raised text-brand-300">
                  <Icon name={advantage.icon} size={20} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{advantage.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-sidebar-muted">
                    {advantage.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-sidebar-muted">Satu basis kode untuk UTD dan BDRS.</p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-8 lg:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark size={40} label="Logo HemaChain" />
            <div>
              <p className="text-lg font-bold tracking-tight text-ink">HemaChain</p>
              <p className="text-xs text-ink-muted">Manajemen rantai darah terpadu</p>
            </div>
          </div>

          <div className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">
                Masuk
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
                Masuk ke HemaChain
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Gunakan akun fasilitas Anda untuk melanjutkan.
              </p>
            </div>

            <form className="mt-6 space-y-4" onSubmit={(event) => void onSubmit(event)} noValidate>
              <Input
                label="Email"
                type="email"
                autoComplete="username"
                placeholder="nama@fasilitas.id"
                error={errors.email?.message}
                required
                {...register('email')}
              />
              <Input
                label="Kata sandi"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                error={errors.password?.message}
                required
                trailingAction={
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                    }
                    aria-pressed={showPassword}
                    title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                  >
                    <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} />
                  </button>
                }
                {...register('password')}
              />

              {rootError ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-800"
                >
                  <Icon name="alert-triangle" size={16} className="mt-0.5 shrink-0" />
                  <span>{rootError}</span>
                </p>
              ) : null}

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={isSubmitting}
                className="mt-2"
              >
                {isSubmitting ? 'Memproses...' : 'Masuk'}
              </Button>
            </form>

            {import.meta.env.DEV ? (
              <div className="mt-6 rounded-lg border border-border bg-canvas px-3 py-2.5 text-xs text-ink-muted">
                <p className="font-semibold text-ink">Akun demo</p>
                <p className="mt-1 leading-relaxed">
                  Gunakan akun demo yang terdaftar pada README sesuai peran Anda.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
