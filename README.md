# HTML5 Canvas - Partículas Interactivas (Vanilla JS)

Mini-aplicación web de una sola página usando **HTML5 Canvas 2D** y **JavaScript nativo**.

## Interacción elegida
1. **Repulsión/Atracción (repulsión)**: las partículas se alejan cuando el mouse pasa cerca.
2. **Colisión con el cursor**: si el cursor “toca” una partícula (entra dentro de su radio), cambia su tamaño y se ve más brillante.

## Cómo probarlo
1. Abre `index.html` en el navegador (doble clic o con Live Server).
2. Mueve el mouse cerca de las partículas para ver cómo se dispersan.
3. Deja el cursor encima de una partícula para ver el efecto de “colisión” (aumenta tamaño/brillo).
4. Cambia el tamaño de la ventana para comprobar el evento `resize` y el ajuste de resolución.

## Estructura del repositorio
- `index.html` - Estructura base
- `style.css` - Estilos básicos y canvas responsivo
- `script.js` - Lógica completa (clases, animación, eventos)
- `README.md` - Explicación breve del funcionamiento
