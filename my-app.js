var app = new Framework7({
  root: '#app',
  routes: routes,
  // Panel izquierdo siempre visible cuando la pantalla mide 960px o más
  panel: {
    leftBreakpoint: 960
  }
});

var leftView = app.views.create('.view-left');

// Vista derecha: empieza en la ruta '/' de routes.js
var mainView = app.views.create('.view-main', { url: '/' });

// Generaciones (izquierda) -> Pokémon (derecha)

var API = 'https://pokeapi.co/api/v2';
var generationList = document.getElementById('generation-list');
var resultsTitle = document.getElementById('results-title');
// Las imágenes se arman con el número del Pokémon: .../sprites/pokemon/25.png
var SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

// El número del Pokémon está al final de su url: .../pokemon-species/25/  ->  25
function getId(pokemon) {
  return Number(pokemon.url.split('/')[6]);
}

// HTML de una fila; la lista virtual lo llama solo para las filas visibles
function renderPokemon(pokemon) {
  var id = getId(pokemon);
  return '<li>' +
    '<a href="#" class="item-link item-content" data-id="' + id + '">' +
      '<div class="item-media"><img src="' + SPRITES + id + '.png" width="56" height="56" alt=""></div>' +
      '<div class="item-inner"><div class="item-title">#' + id + ' ' + pokemon.name + '</div></div>' +
    '</a>' +
  '</li>';
}

// height = alto de cada fila en píxeles
var pokemonList = app.virtualList.create({
  el: '#pokemon-list',
  items: [],
  height: 72,
  renderItem: renderPokemon
});

async function requestJson(url) {
  var response = await fetch(url);
  // fetch no falla con un 404 o 500, así que se convierte en error a mano
  if (!response.ok) {
    throw new Error('HTTP ' + response.status + ' en ' + url);
  }
  return await response.json();
}

async function loadGenerations() {
  try {
    generationList.innerHTML = '<li><div class="item-content"><div class="item-inner"><div class="item-title">Cargando...</div></div></div></li>';

    var data = await requestJson(API + '/generation/');

    var html = '<li><a href="#" data-gen="all">Todas</a></li>';
    data.results.forEach(function (gen) {
      var number = gen.url.split('/')[6];
      // "generation-i"  ->  "Generación I"
      var label = 'Generación ' + gen.name.replace('generation-', '').toUpperCase();
      html += '<li><a href="#" data-gen="' + number + '">' + label + '</a></li>';
    });
    generationList.innerHTML = html;
  } catch (error) {
    console.error('Could not load generations', error);
    generationList.innerHTML =
      '<li><div class="item-content"><div class="item-inner"><div class="item-title error">Error al cargar las generaciones</div></div></div></li>' +
      '<li><a href="#" data-retry="true">Reintentar</a></li>';
  }
}

// Si la vista derecha está en otra página (el login), vuelve a la lista.
// Framework7 ignora back() mientras anima, por eso se reintenta unas veces.
function showPokemonPage(attemptsLeft) {
  if (mainView.router.currentRoute.path === '/' || attemptsLeft <= 0) return;
  mainView.router.back();
  setTimeout(function () {
    showPokemonPage(attemptsLeft - 1);
  }, 300);
}

// Al hacer clic en una generación, pide sus Pokémon
generationList.addEventListener('click', async function (event) {
  var link = event.target.closest('a');
  if (!link) return;
  event.preventDefault();

  // "Reintentar" solo vuelve a pedir el menú
  if (link.dataset.retry) {
    loadGenerations();
    return;
  }

  showPokemonPage(5);

  var gen = link.dataset.gen;
  try {
    var pokemon;
    if (gen === 'all') {
      var allSpecies = await requestJson(API + '/pokemon-species/?limit=2000');
      pokemon = allSpecies.results;
    } else {
      var generation = await requestJson(API + '/generation/' + gen + '/');
      pokemon = generation.pokemon_species;
    }

    pokemon.sort(function (a, b) {
      return getId(a) - getId(b);
    });

    document.querySelector('.view-main .page-content').scrollTop = 0;
    pokemonList.replaceAllItems(pokemon);

    resultsTitle.classList.remove('error');
    resultsTitle.textContent = link.textContent + ': ' + pokemon.length + ' Pokémon';
  } catch (error) {
    console.error('Request failed', error);
    // Vaciar la lista para no dejar datos viejos
    pokemonList.replaceAllItems([]);
    resultsTitle.classList.add('error');
    resultsTitle.textContent = 'No se pudieron cargar los Pokémon. Revisa tu conexión e intenta de nuevo.';
  }
});

// Detalle de un Pokémon (popup)

// El popup lleva una vista adentro, igual que las otras dos
var detailView = app.views.create('#pokemon-popup .view');

var detailTitle = document.getElementById('detail-title');
var detailBody = document.getElementById('detail-body');
var ARTWORK = SPRITES + 'other/official-artwork/';
// Número del Pokémon cuyo detalle se está pidiendo (para ignorar respuestas viejas)
var currentDetailId = null;

// HTML de tipos, medidas y estadísticas (la imagen se pone al abrir el popup)
function renderInfo(data) {
  var types = data.types.map(function (item) {
    return '<div class="chip"><div class="chip-label">' + item.type.name + '</div></div>';
  }).join(' ');

  var stats = data.stats.map(function (item) {
    // 255 = estadística base máxima (barra llena)
    var width = Math.round(item.base_stat / 255 * 100);
    return '<div class="stat-row">' +
      '<span>' + item.stat.name + '</span>' +
      '<strong>' + item.base_stat + '</strong>' +
      '<div class="stat-bar"><div style="width: ' + width + '%"></div></div>' +
    '</div>';
  }).join('');

  // height viene en decímetros y weight en hectogramos
  return '<div>' + types + '</div>' +
    '<p>Altura: ' + (data.height / 10) + ' m &nbsp;·&nbsp; Peso: ' + (data.weight / 10) + ' kg</p>' +
    '<h4>Estadísticas base</h4>' +
    stats;
}

// Al tocar una fila de la lista, abrir el popup y pedir sus datos
document.getElementById('pokemon-list').addEventListener('click', async function (event) {
  var link = event.target.closest('a[data-id]');
  if (!link) return;
  event.preventDefault();

  var id = Number(link.dataset.id);
  currentDetailId = id;
  detailTitle.textContent = link.querySelector('.item-title').textContent;
  // La imagen solo necesita el número: se descarga mientras llegan los datos
  detailBody.innerHTML = '<div class="block detail">' +
    '<img class="detail-image" src="' + ARTWORK + id + '.png" alt="">' +
    '<div id="detail-info">Cargando...</div>' +
  '</div>';
  app.popup.open('#pokemon-popup');

  try {
    var data = await requestJson(API + '/pokemon/' + id + '/');
    if (id !== currentDetailId) return;
    document.getElementById('detail-info').innerHTML = renderInfo(data);
  } catch (error) {
    console.error('Detail request failed', error);
    if (id !== currentDetailId) return;
    document.getElementById('detail-info').innerHTML =
      '<div class="error">No se pudo cargar el detalle. Cierra e intenta de nuevo.</div>';
  }
});

loadGenerations();
