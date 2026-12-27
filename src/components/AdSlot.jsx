import { useEffect, useRef } from 'react';
import { ADS } from '../lib/ads.js';

// Renders nothing until src/lib/ads.js has a publisher and slot ID, then holds its space so pages never jump.
export default function AdSlot({ place }) {
  const slot = ADS.slots[place];
  const live = Boolean(ADS.client && slot);
  const filled = useRef(false);
  useEffect(() => {
    if (!live || filled.current) return;
    filled.current = true;
    if (!document.querySelector('script[data-ads]')) {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.ads = '';
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADS.client;
      document.head.append(script);
    }
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }, [live]);
  if (!live) return null;
  return <aside className="ad" aria-label="Advertisement"><small>Advertisement</small>
    <ins className="adsbygoogle" data-ad-client={ADS.client} data-ad-slot={slot} data-ad-format="horizontal" data-full-width-responsive="true" />
  </aside>;
}
