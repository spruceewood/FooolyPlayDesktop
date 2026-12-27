document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll('[title]').forEach(elemento => {
    const texto = elemento.getAttribute('title');
    elemento.setAttribute('data-tooltip', texto);
    elemento.removeAttribute('title');
    
    elemento.addEventListener('mouseenter', function() {
      const rect = this.getBoundingClientRect();
      
      const espacoAcima = rect.top;
      const espacoEsquerda = rect.left;
      const espacoDireita = window.innerWidth - rect.right;
      
      if (espacoAcima < 50) {
        this.setAttribute('data-position', 'bottom');
      } else if (espacoEsquerda < 80) {
        this.setAttribute('data-position', 'right');
      } else if (espacoDireita < 80) {
        this.setAttribute('data-position', 'left');
      } else {
        this.setAttribute('data-position', 'top');
      }
    });
  });
});