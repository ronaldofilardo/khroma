/**
 * Script síncrono para <head>: resolve o tema antes da primeira pintura e
 * define data-theme no <html>, evitando flash de tema errado.
 * Mantém o nome do cookie em sincronia com THEME_COOKIE (theme.ts).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )khroma-theme=([^;]*)/);var p=m?decodeURIComponent(m[1]):'system';var r=(p==='light'||p==='dark')?p:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var d=document.documentElement;d.setAttribute('data-theme',r);d.style.colorScheme=r;}catch(e){}})();`;
