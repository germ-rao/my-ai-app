'use client'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import type React from 'react'
import { useState } from 'react'
import { Eye, EyeOff, Lock, User, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await axios.post('/api/admin/employee/login', {
        username,
        password,
      })
      
      if (res.data.code === 1) {
        alert('登录成功！JWT Token: ' + res.data.data.token)
        localStorage.setItem('token', res.data.data.token)
  
        // 新增这行：将 token 写入 Cookie 供路由守卫读取
        document.cookie = `token=${res.data.data.token}; path=/; max-age=${7 * 24 * 60 * 60}`
  
        router.push('/dashboard')
      } else {
        alert('登录失败：' + res.data.msg)
      }
    } catch (err) {
      alert('请求失败，请检查后端服务是否启动！')
    } finally {
      setLoading(false)
    }
  }
  return (
    <main className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      {/* 左侧美食海报 */}
      <aside className="relative hidden overflow-hidden lg:block">
        <img
          src="/images/food-poster.png"
          alt="精选美食拼盘展示"
          className="absolute inset-0 size-full object-cover"
        />
        {/* 深色渐变遮罩，保证文字可读性 */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/40" />

        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <span className="w-fit rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm font-medium backdrop-blur-sm">
            饭点儿 · 商家平台
          </span>

          <div className="max-w-md">
            <h2 className="font-serif text-4xl font-bold leading-tight text-balance">
              让每一单生意，都更简单
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/80 text-pretty">
              实时订单管理、智能菜单编辑、经营数据洞察，一个后台掌控你的整个门店。
            </p>

            <div className="mt-8 flex gap-8">
              <div>
                <p className="font-serif text-2xl font-bold">120万+</p>
                <p className="text-sm text-white/70">入驻商家</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold">98.6%</p>
                <p className="text-sm text-white/70">准时出餐率</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* 右侧登录表单 */}
      <LoginForm
        username={username}
        password={password}
        loading={loading}
        setUsername={setUsername}
        setPassword={setPassword}
        onSubmit={handleLogin}
      />
    </main>
  )
}

function LoginForm({
  username,
  password,
  loading,
  setUsername,
  setPassword,
  onSubmit,
}: {
  username: string
  password: string
  loading: boolean
  setUsername: (value: string) => void
  setPassword: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)

  return (
    <div className="flex w-full flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
      <div className="mx-auto w-full max-w-sm">
        {/* 品牌标识 */}
        <div className="mb-10 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <UtensilsCrossed className="size-6" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="font-serif text-lg font-bold text-foreground">饭点儿</p>
            <p className="text-xs text-muted-foreground">商家管理后台</p>
          </div>
        </div>

        <header className="mb-8">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground text-balance">
            欢迎回来
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
            登录你的商家账户，管理订单、菜单与门店营业数据。
          </p>
        </header>

        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="username">用户名</Label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                placeholder="请输入商家账号"
                className="h-11 pl-9"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">密码</Label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="请输入密码"
                className="h-11 pl-9 pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                aria-label={showPassword ? '隐藏密码' : '显示密码'}
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Checkbox
                checked={remember}
                onCheckedChange={(v) => setRemember(v === true)}
                aria-label="记住密码"
              />
              记住密码
            </label>
            <a
              href="#"
              className="text-sm font-medium text-primary transition-opacity hover:opacity-80"
            >
              忘记密码？
            </a>
          </div>

          <Button type="submit" disabled={loading} className="mt-2 h-11 text-base font-semibold">
            {loading ? '登录中…' : '登录'}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          还没有商家账户？{' '}
          <a href="#" className="font-medium text-primary transition-opacity hover:opacity-80">
            立即入驻
          </a>
        </p>
      </div>
    </div>
  )
}
