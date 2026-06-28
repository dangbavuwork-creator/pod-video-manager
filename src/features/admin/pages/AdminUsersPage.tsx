import { useEffect, useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { getAllUsers, updateUserProfile } from '@/lib/firebase/userService'
import { createUserProfile } from '@/lib/firebase/authService'
import { useUIStore } from '@/stores/uiStore'
import { Users, UserPlus, Shield, ShoppingBag, Video, Loader2 } from 'lucide-react'
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth'
import type { User, UserRole } from '@/types'

const roleIcon = { admin: <Shield size={14} />, seller: <ShoppingBag size={14} />, media: <Video size={14} /> }
const roleBadge: Record<UserRole, string> = {
  admin:  'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  seller: 'bg-teal-500/10 text-teal-400 border border-teal-500/20',
  media:  'bg-purple-500/10 text-purple-400 border border-purple-500/20',
}

export const AdminUsersPage = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const addToast = useUIStore(s => s.addToast)

  // New user form
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'media' as UserRole })
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    const list = await getAllUsers()
    setUsers(list)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.password) {
      addToast('Điền đầy đủ thông tin', 'error'); return
    }
    setCreating(true)
    try {
      // Create Firebase Auth user
      const auth = getAuth()
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password)
      // Create Firestore profile
      await createUserProfile(cred.user.uid, {
        name: form.name,
        email: form.email,
        role: form.role,
      })
      addToast(`Đã tạo tài khoản ${form.name}`, 'success')
      setForm({ name: '', email: '', password: '', role: 'media' })
      setShowForm(false)
      await load()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      if (msg.includes('email-already-in-use')) addToast('Email đã tồn tại', 'error')
      else addToast('Tạo tài khoản thất bại', 'error')
    } finally {
      setCreating(false)
    }
  }

  const handleRoleChange = async (uid: string, role: UserRole) => {
    await updateUserProfile(uid, { role })
    setUsers(prev => prev.map(u => u.uid === uid ? { ...u, role } : u))
    addToast('Đã cập nhật role', 'success')
  }

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full">
          <h1 className="text-sm font-semibold text-zinc-200">Quản lý User</h1>
          <Button size="sm" icon={<UserPlus size={14} />} onClick={() => setShowForm(s => !s)}>
            Thêm User
          </Button>
        </div>
      }
    >
      <div className="max-w-3xl flex flex-col gap-4">

        {/* Create form */}
        {showForm && (
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-zinc-200 mb-4">Tạo tài khoản mới</h2>
            <form onSubmit={handleCreate} className="grid grid-cols-2 gap-3">
              <Input label="Họ tên" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nguyễn Văn A" />
              <Input label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="user@pod.com" />
              <Input label="Mật khẩu" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Tối thiểu 6 ký tự" />
              <Select
                label="Role"
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))}
                options={[
                  { value: 'media',  label: 'Media' },
                  { value: 'seller', label: 'Seller' },
                  { value: 'admin',  label: 'Admin' },
                ]}
              />
              <div className="col-span-2 flex gap-2 pt-1">
                <Button type="button" variant="secondary" onClick={() => setShowForm(false)} className="flex-1">Hủy</Button>
                <Button type="submit" loading={creating} className="flex-1">Tạo tài khoản</Button>
              </div>
            </form>
          </Card>
        )}

        {/* Users list */}
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-zinc-600" /></div>
        ) : (
          <Card>
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="px-5 py-3 text-left text-[10px] font-medium text-zinc-600 uppercase">Tên</th>
                  <th className="px-4 py-3 text-left text-[10px] font-medium text-zinc-600 uppercase">Email</th>
                  <th className="px-4 py-3 text-left text-[10px] font-medium text-zinc-600 uppercase">Role</th>
                  <th className="px-5 py-3 text-left text-[10px] font-medium text-zinc-600 uppercase">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.uid} className="border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-600/30 flex items-center justify-center shrink-0">
                          <span className="text-xs font-medium text-indigo-400">{user.name.charAt(0).toUpperCase()}</span>
                        </div>
                        <span className="text-sm text-zinc-300">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-500">{user.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={user.role}
                        onChange={e => handleRoleChange(user.uid, e.target.value as UserRole)}
                        className="bg-transparent border-none text-xs cursor-pointer focus:outline-none"
                      >
                        <option value="admin">admin</option>
                        <option value="seller">seller</option>
                        <option value="media">media</option>
                      </select>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${roleBadge[user.role]}`}>
                        {roleIcon[user.role]}
                        {user.role}
                      </span>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-zinc-600">Chưa có user nào</td></tr>
                )}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </AppShell>
  )
}
