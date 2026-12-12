import { NextResponse, type NextRequest } from 'next/server';

/** Telas de autenticação: abertas para quem não está logado. */
const AUTH_ROUTES = ['/login', '/cadastro', '/esqueci-senha', '/redefinir-senha', '/confirmar-email'];
/** Quem já está logado não precisa ver estas. */
const GUEST_ONLY = ['/login', '/cadastro'];
/** Páginas de texto: abertas para todos, logado ou não (as lojas de apps pedem os links públicos). */
const PUBLIC_PAGES = ['/privacidade', '/termos', '/excluir-conta'];
/** Ícones do app (sem extensão na URL): o navegador busca antes do login. */
const PUBLIC_ROUTES = ['/icon', '/apple-icon'];

function isPublicAsset(pathname: string) {
    return PUBLIC_ROUTES.includes(pathname) || pathname.startsWith('/icons/');
}

export function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    if (isPublicAsset(pathname) || PUBLIC_PAGES.includes(pathname)) return NextResponse.next();

    // O cookie cc_session marca que há sessão (vale enquanto o refresh token valer);
    // o access token vence em 15 min e é renovado pelo interceptor do Axios.
    // cc_refresh_token: cookie das versões antigas, aceito até a próxima renovação trocá-lo.
    const hasSession =
        request.cookies.has('cc_session') || Boolean(request.cookies.get('cc_refresh_token')?.value);
    const isAuthRoute = AUTH_ROUTES.includes(pathname);

    // Página de apresentação: aberta para todos; quem já entrou vai direto para o app
    if (pathname === '/') {
        return hasSession ? NextResponse.redirect(new URL('/inicio', request.url)) : NextResponse.next();
    }

    if (!hasSession && !isAuthRoute) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', pathname + search);
        return NextResponse.redirect(loginUrl);
    }

    if (hasSession && GUEST_ONLY.includes(pathname)) {
        return NextResponse.redirect(new URL('/inicio', request.url));
    }

    return NextResponse.next();
}

export const config = {
    // Tudo, menos arquivos estáticos e internos do Next
    matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};