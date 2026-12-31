import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import type {
  CreateUserPayload,
  PublicUser,
  Role,
  UpdateUserPayload,
} from '../api/types.js';
import { createUserRequest, fetchUsers, updateUserRequest } from '../api/users.js';
import { useConfig } from '../config/ConfigContext.js';
import { Button } from '../components/ui/Button.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';

const roleSchema = z.enum([
  'ADMIN',
  'STOCK_OFFICER',
  'HOSPITAL_STAFF',
  'DONOR_OFFICER',
  'LAB_OFFICER',
]);

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Admin',
  STOCK_OFFICER: 'Petugas Stok',
  HOSPITAL_STAFF: 'Petugas RS',
  DONOR_OFFICER: 'Petugas Donor',
  LAB_OFFICER: 'Petugas Lab',
};

const ALL_ROLES: Role[] = [
  'ADMIN',
  'STOCK_OFFICER',
  'HOSPITAL_STAFF',
  'DONOR_OFFICER',
  'LAB_OFFICER',
];

const createFormSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  name: z.string().trim().min(1, 'Nama wajib diisi'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
  roles: z.array(roleSchema).min(1, 'Pilih minimal satu peran'),
  isActive: z.boolean(),
});

const updateFormSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi'),
  roles: z.array(roleSchema).min(1, 'Pilih minimal satu peran'),
  isActive: z.boolean(),
});

interface UserFormValues {
  email: string;
  name: string;
  password: string;
  roles: Role[];
  isActive: boolean;
}

interface UserFormProps {
  mode: 'create' | 'edit';
  user?: PublicUser;
  allowedRoles: Role[];
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>;
}

function UserForm({
  mode,
  user,
  allowedRoles,
  isSubmitting,
  onCancel,
  onSubmit,
}: UserFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<UserFormValues>({
    defaultValues: {
      email: user?.email ?? '',
      name: user?.name ?? '',
      password: '',
      roles: user?.roles ?? (allowedRoles[0] ? [allowedRoles[0]] : []),
      isActive: user?.isActive ?? true,
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const applyIssues = (issues: z.ZodIssue[]): void => {
      for (const issue of issues) {
        const field = issue.path[0];
        if (typeof field === 'string' && field in values) {
          setError(field as keyof UserFormValues, { message: issue.message });
        }
      }
    };

    if (mode === 'create') {
      const parsed = createFormSchema.safeParse(values);
      if (!parsed.success) {
        applyIssues(parsed.error.issues);
        return;
      }
      try {
        await onSubmit({
          email: parsed.data.email,
          name: parsed.data.name,
          password: parsed.data.password,
          roles: parsed.data.roles,
          isActive: parsed.data.isActive,
        });
      } catch (error) {
        setFormError(errorMessage(error));
      }
      return;
    }

    const parsed = updateFormSchema.safeParse(values);
    if (!parsed.success) {
      applyIssues(parsed.error.issues);
      return;
    }
    try {
      await onSubmit({
        name: parsed.data.name,
        roles: parsed.data.roles,
        isActive: parsed.data.isActive,
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  const roleOptions = ALL_ROLES.filter((role) => allowedRoles.includes(role));

  return (
    <form id="user-form" className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      {mode === 'create' ? (
        <>
          <Input
            label="Email"
            type="email"
            autoComplete="off"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Kata sandi"
            type="password"
            autoComplete="new-password"
            hint="Minimal 8 karakter"
            error={errors.password?.message}
            {...register('password')}
          />
        </>
      ) : null}
      <Input label="Nama" error={errors.name?.message} {...register('name')} />
      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Peran</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {roleOptions.map((role) => (
            <label key={role} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                value={role}
                className="h-4 w-4 rounded border-slate-300 text-red-700"
                {...register('roles')}
              />
              {ROLE_LABELS[role]}
            </label>
          ))}
        </div>
        {errors.roles?.message ? (
          <p className="mt-1 text-xs text-red-700">{errors.roles.message}</p>
        ) : null}
      </fieldset>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-red-700"
          {...register('isActive')}
        />
        Pengguna aktif
      </label>
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </div>
    </form>
  );
}

type ModalState = { mode: 'create' } | { mode: 'edit'; user: PublicUser };

export function UsersPage() {
  const { config } = useConfig();
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<ModalState | null>(null);
  const queryClient = useQueryClient();

  const usersQuery = useQuery({
    queryKey: ['users', page],
    queryFn: () => fetchUsers(page, 20),
  });

  const createMutation = useMutation({
    mutationFn: createUserRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setModal(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateUserPayload }) =>
      updateUserRequest(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setModal(null);
    },
  });

  if (!config) return null;

  const total = usersQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const columns: DataTableColumn<PublicUser>[] = [
    {
      key: 'name',
      header: 'Nama',
      render: (user) => (
        <div>
          <p className="font-medium text-slate-900">{user.name}</p>
          <p className="break-all text-xs text-slate-500">{user.email}</p>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Peran',
      render: (user) => (
        <div className="flex flex-wrap gap-1">
          {user.roles.map((role) => (
            <span
              key={role}
              className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700"
            >
              {ROLE_LABELS[role]}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-24',
      render: (user) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
            user.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'
          }`}
        >
          {user.isActive ? 'Aktif' : 'Nonaktif'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'w-24',
      render: (user) => (
        <Button
          variant="secondary"
          className="px-2 py-1 text-xs"
          onClick={() => setModal({ mode: 'edit', user })}
        >
          Ubah
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Pengguna</h1>
          <p className="text-sm text-slate-600">
            Kelola akun dan peran pengguna pada fasilitas ini.
          </p>
        </div>
        <Button onClick={() => setModal({ mode: 'create' })}>Tambah Pengguna</Button>
      </div>

      {usersQuery.isLoading ? (
        <p className="text-sm text-slate-600">Memuat pengguna...</p>
      ) : usersQuery.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(usersQuery.error)}</p>
          <Button
            variant="secondary"
            className="mt-2"
            onClick={() => void usersQuery.refetch()}
          >
            Coba lagi
          </Button>
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={usersQuery.data?.data ?? []}
            keyOf={(user) => user.id}
            emptyText="Belum ada pengguna"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <p>
              Halaman {page} dari {totalPages} ({total} pengguna)
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Sebelumnya
              </Button>
              <Button
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={modal !== null}
        title={modal?.mode === 'edit' ? 'Ubah Pengguna' : 'Tambah Pengguna'}
        onClose={() => setModal(null)}
      >
        {modal ? (
          <UserForm
            key={modal.mode === 'edit' ? `edit-${modal.user.id}` : 'create'}
            mode={modal.mode}
            user={modal.mode === 'edit' ? modal.user : undefined}
            allowedRoles={config.allowedRoles}
            isSubmitting={createMutation.isPending || updateMutation.isPending}
            onCancel={() => setModal(null)}
            onSubmit={async (payload) => {
              if (modal.mode === 'create') {
                await createMutation.mutateAsync(payload as CreateUserPayload);
              } else {
                await updateMutation.mutateAsync({
                  id: modal.user.id,
                  payload: payload as UpdateUserPayload,
                });
              }
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}
