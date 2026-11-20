// REBEL RELAY Demo — Shared navigation router
(function() {
  'use strict';

  function navigate(pageId) {
    document.querySelectorAll('.rr-page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const page = document.getElementById('page-' + pageId);
    if (page) page.classList.add('active');
    const link = document.querySelector('[data-page="' + pageId + '"]');
    if (link) link.classList.add('active');
    window.scrollTo(0, 0);
    // Update URL hash without reload
    history.replaceState(null, '', '#' + pageId);
    // Trigger page-specific init
    if (window['init_' + pageId]) window['init_' + pageId]();
  }

  window.navigate = navigate;

  document.addEventListener('DOMContentLoaded', function() {
    // Wire all nav links
    document.querySelectorAll('[data-page]').forEach(el => {
      el.addEventListener('click', function(e) {
        e.preventDefault();
        navigate(this.getAttribute('data-page'));
      });
    });
    // Load from hash or default to home
    const hash = window.location.hash.replace('#', '');
    navigate(hash || 'home');
  });
})();
