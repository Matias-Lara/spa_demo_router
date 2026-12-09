// Rutas de la app; my-app.js las recibe en la opción "routes"
var routes = [
  // Ya está en index.html (data-name="home")
  {
    path: '/',
    pageName: 'home'
  },
  // Se carga desde su archivo al visitarla
  {
    path: '/login/',
    url: './pages/login.html'
  }
];
