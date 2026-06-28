import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Video, Mail, Lock, Loader2 } from 'lucide-react'
import { loginWithEmail } from '@/lib/firebase/authService'
import { getUserProfile } from '@/lib/firebase/authService'
import { useAuthStore } from '@/stores/authStore'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils'

export const LoginPage = () => {
  const navigate = useNavigate()
  const setUser = useAuthStore((s) => s.setUser)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(undefined)
    setLoading(true)

    try {
      const firebaseUser = await loginWithEmail(email, password)
      const profile = await getUserProfile(firebaseUser.uid)

      if (!profile) {
        setError('Tài khoản chưa được cấu hình. Liên hệ Admin.')
        return
      }

      setUser(profile)

      // Route based on role
      const routes: Record<string, string> = {
        admin: '/admin',
        seller: '/seller',
        media: '/media',
      }
      navigate(routes[profile.role] ?? '/')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập thất bại'
      if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        setError('Email hoặc mật khẩu không đúng')
      } else if (msg.includes('user-not-found')) {
        setError('Tài khoản không tồn tại')
      } else if (msg.includes('too-many-requests')) {
        setError('Quá nhiều lần thử. Vui lòng thử lại sau.')
      } else {
        setError('Đăng nhập thất bại. Vui lòng thử lại.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative">
        {/* Logo */}
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Video size={22} className="text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-semibold text-zinc-100">POD Manager</h1>
            <p className="text-sm text-zinc-500 mt-1">Hệ thống quản lý Order Video</p>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleLogin}
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4"
        >
          <Input
            label="Email"
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail size={14} />}
            required
            autoComplete="email"
          />
          <Input
            label="Mật khẩu"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock size={14} />}
            required
            autoComplete="current-password"
          />

          {error && (
            <div className="px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20">
              <p className="text-xs text-red-400">{error}</p>
            </div>
          )}

          <Button type="submit" loading={loading} className="w-full mt-1">
            Đăng nhập
          </Button>
        </form>

        <p className="text-center text-xs text-zinc-700 mt-6">
          POD Video Manager © {new Date().getFullYear()}
        </p>
      </div>
    </div>
  )
}
