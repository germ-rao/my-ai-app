import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. 获取 Cookie 中的 token（Next.js 服务端 Middleware 主要读取 Cookie）
  const token = request.cookies.get('token')?.value;

  // 2. 定义不需要登录就能访问的白名单路由
  const isPublicRoute =
  pathname === '/' ||
  pathname === '/login' ||
  pathname.startsWith('/_next') ||
  pathname.startsWith('/api') ||
  pathname.includes('.');

  // 3. 如果未登录且访问的是受保护的后台页面 -> 强制重定向到 /login
  if (!token && !isPublicRoute) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // 4. 如果已登录但又试图去访问 /login 页面 -> 自动跳转到 /dashboard
  if (token && pathname === '/login') {
    const dashboardUrl = new URL('/dashboard', request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

// 配置匹配规则：拦截除了静态资源以外的所有路由
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};