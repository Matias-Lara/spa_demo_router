// Login con token (DummyJSON). Se carga después de my-app.js porque usa "app"

var AUTH_API = 'https://dummyjson.com';

// Solo en memoria: se pierde al recargar la página
var accessToken = null;

// Muestra el mensaje y, debajo, la petición que se hizo
function showAuthResult(box, kind, message, requestLog) {
  box.innerHTML = '<div class="' + kind + '"></div><pre class="request-log"></pre>';
  box.children[0].textContent = message;
  box.children[1].textContent = requestLog;
}

// La página del login se carga al visitarla; pageInit avisa cuando ya existe
app.on('pageInit', function (page) {
  if (page.name !== 'login') return;

  var usernameInput = page.el.querySelector('[name="username"]');
  var passwordInput = page.el.querySelector('[name="password"]');
  var sessionStatus = page.el.querySelector('#session-status');
  var authResult = page.el.querySelector('#auth-result');

  // Paso 1: pedir el token
  page.el.querySelector('#login-button').addEventListener('click', async function (event) {
    event.preventDefault();
    sessionStatus.className = 'block';
    sessionStatus.textContent = 'Iniciando sesión...';

    try {
      var response = await fetch(AUTH_API + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.value.trim(),
          password: passwordInput.value,
          expiresInMins: 30
        })
      });
      if (!response.ok) {
        throw new Error('El servidor respondió ' + response.status);
      }
      var data = await response.json();
      accessToken = data.accessToken;
      sessionStatus.className = 'block success';
      sessionStatus.textContent = 'Sesión iniciada como ' + data.firstName + ' ' + data.lastName +
        ' (' + data.username + '). El token vence en 30 minutos.';
    } catch (error) {
      console.error('Login failed', error);
      accessToken = null;
      sessionStatus.className = 'block error';
      sessionStatus.textContent = 'No se pudo iniciar sesión. Revisa el usuario y la clave.';
    }
  });

  // Paso 2: pedir un dato protegido (sin token da 401)
  page.el.querySelector('#verify-button').addEventListener('click', async function (event) {
    event.preventDefault();
    var url = AUTH_API + '/auth/me';
    var headers = {};
    var headerLine = '(sin cabecera Authorization)';
    if (accessToken) {
      // La palabra Bearer, un espacio y el token
      headers.Authorization = 'Bearer ' + accessToken;
      headerLine = 'Authorization: Bearer ' + accessToken.slice(0, 20) + '...';
    }

    try {
      var response = await fetch(url, { headers: headers });
      var requestLog = 'GET ' + url + '\n' + headerLine + '\n→ ' + response.status;

      if (response.ok) {
        var user = await response.json();
        showAuthResult(authResult, 'success',
          '¡Identidad verificada! Hola, ' + user.firstName + ' ' + user.lastName + '.', requestLog);
      } else if (response.status === 401) {
        var reason = accessToken
          ? 'El servidor rechazó el token (venció o no es válido).'
          : 'No tienes autorización: la petición no llevó token.';
        showAuthResult(authResult, 'error', reason, requestLog);
      } else {
        showAuthResult(authResult, 'error', 'El servidor respondió ' + response.status + '.', requestLog);
      }
    } catch (error) {
      console.error('Verify request failed', error);
      showAuthResult(authResult, 'error', 'No se pudo conectar con el servidor.', 'GET ' + url);
    }
  });
});
