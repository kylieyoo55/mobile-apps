// Web metadata & title for Jalan Korea v2.0 (jalan-korea.vercel.app)
import { Platform } from 'react-native';

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.title = 'Jalan Korea — Learn Korean';
  const add = (tag: string, attrs: Record<string, string>) => {
    const firstKey = Object.keys(attrs)[0];
    if (document.head.querySelector(`${tag}[${firstKey}="${attrs[firstKey]}"]`)) return;
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  };
  add('meta', { name: 'theme-color', content: '#F0F9FF' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Jalan Korea' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' });
}
