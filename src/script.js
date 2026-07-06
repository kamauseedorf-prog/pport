// Lightweight interactions: theme toggle, tilt, lazyload, contact handler
(() => {
  document.getElementById('year').textContent = new Date().getFullYear();

  const themeToggle = document.getElementById('theme-toggle');
  const root = document.documentElement;
  const saved = localStorage.getItem('theme');
  if (saved === 'light') root.classList.remove('dark');
  if (saved === 'dark') root.classList.add('dark');
  themeToggle.addEventListener('click', () => {
    root.classList.toggle('dark');
    localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light');
  });

  // Mobile menu
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const closeMobile = document.getElementById('close-mobile');
  function openMobile(){ mobileNav.hidden = false; menuToggle.setAttribute('aria-expanded','true'); }
  function closeMobileNav(){ mobileNav.hidden = true; menuToggle.setAttribute('aria-expanded','false'); }
  menuToggle && menuToggle.addEventListener('click', ()=>{
    if (mobileNav.hidden) openMobile(); else closeMobileNav();
  });
  closeMobile && closeMobile.addEventListener('click', (e)=>{ e.preventDefault(); closeMobileNav(); });

  // Simple tilt effect for elements with data-tilt
  const tiltable = document.querySelectorAll('[data-tilt]');
  tiltable.forEach(el => {
    el.addEventListener('pointermove', e => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - rect.left) / rect.width - 0.5;
      const dy = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.transform = `rotateX(${ -dy * 6 }deg) rotateY(${ dx * 8 }deg) translateZ(6px)`;
    });
    el.addEventListener('pointerleave', ()=> el.style.transform = 'none');
  });

  // Lazy load images
  const lazy = document.querySelectorAll('img.lazy');
  if ('IntersectionObserver' in window){
    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{
        if(e.isIntersecting){
          const img = e.target; img.src = img.dataset.src; img.classList.remove('lazy'); io.unobserve(img);
        }
      })
    },{rootMargin:'200px'});
    lazy.forEach(i=>io.observe(i));
  } else { lazy.forEach(i=>i.src=i.dataset.src); }

  // Contact form: try serverless endpoints (Vercel /api/contact or Netlify /.netlify/functions/contact), fallback to mailto
  const form = document.getElementById('contact-form');
  async function submitToEndpoint(url, payload){
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) throw new Error('Network response was not ok');
    return res.json();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = { name: fd.get('name'), email: fd.get('email'), message: fd.get('message') };
    const endpoints = ['/api/contact', '/.netlify/functions/contact'];
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending…';
    let sent = false;
    for (const ep of endpoints){
      try {
        await submitToEndpoint(ep, payload);
        sent = true; break;
      } catch (err) {
        // try next
      }
    }

    if (sent){
      btn.textContent = 'Sent'; form.reset(); setTimeout(()=>{btn.disabled=false; btn.textContent='Send'}, 1600);
    } else {
      // fallback: open mail client
      const subject = encodeURIComponent('Website inquiry from ' + payload.name);
      const body = encodeURIComponent(`Name: ${payload.name}\nEmail: ${payload.email}\n\n${payload.message}`);
      window.location.href = `mailto:hello@seedorfkamau.com?subject=${subject}&body=${body}`;
      btn.disabled = false; btn.textContent = 'Send';
    }
  });

  // Reveal on scroll for non-reduced-motion users
  if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches && 'IntersectionObserver' in window){
    const revealables = document.querySelectorAll('.card, .project, .hero-inner');
    const obs = new IntersectionObserver((entries)=>{
      entries.forEach(en=>{
        if(en.isIntersecting){ en.target.style.animationPlayState = 'running'; en.target.classList.add('revealed'); obs.unobserve(en.target); }
      });
    },{threshold:0.1});
    revealables.forEach(r=>{ r.style.animationPlayState='paused'; obs.observe(r); });
  }
})();
