// Reveal-on-scroll
const revealEls = document.querySelectorAll('.reveal');

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

revealEls.forEach((el, i) => {
  // slight stagger for elements that share a parent grid
  el.style.transitionDelay = `${(i % 3) * 90}ms`;
  observer.observe(el);
});

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();
