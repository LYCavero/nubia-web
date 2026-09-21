

document.addEventListener('DOMContentLoaded', () => {
  const tarjetas = document.querySelectorAll('.tarjeta-categoria');

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add('mostrar');
       
        observador.unobserve(entrada.target);
      }
    });
  }, {
    threshold: 0.2 
  });

  tarjetas.forEach((tarjeta) => observador.observe(tarjeta));
});