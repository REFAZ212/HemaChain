import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';

const loginFormSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [rootError, setRootError] = useState<string | null>(null);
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
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <p className="text-2xl font-bold text-red-700">HemaChain</p>
          <p className="mt-1 text-sm text-slate-600">
            Masuk untuk mengelola rantai darah sesuai konfigurasi fasilitas.
          </p>
        </div>
        <form className="space-y-4" onSubmit={(event) => void onSubmit(event)} noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="username"
            placeholder="nama@fasilitas.id"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Kata sandi"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          {rootError ? (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {rootError}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Memproses...' : 'Masuk'}
          </Button>
        </form>
        <p className="mt-4 text-xs text-slate-500">
          Gunakan akun demo yang terdaftar pada README sesuai peran Anda.
        </p>
      </div>
    </div>
  );
}
