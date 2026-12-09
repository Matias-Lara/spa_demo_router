# SPA demo con Framework7 y router

SPA con Framework7 v3: un menú de generaciones a la izquierda, la lista de Pokémon a la derecha y una página de login con token.

## Cómo correrlo

Necesitas Node.js y Python (el servidor local usa `py -m http.server`).

```
npm install
npm start
```

Abre http://localhost:8000. Hace falta el servidor porque el router carga `pages/login.html` con una petición, y eso no funciona abriendo el HTML con doble clic.

## Lista virtual

La lista de Pokémon es una lista virtual de Framework7: solo dibuja las filas que se ven más unas de reserva, unas 36 a la vez (depende del alto de la ventana), aunque "Todas" traiga más de mil. Así se ahorra memoria y la página se mantiene liviana.

## APIs de los Pokémon

Se usa [PokeAPI](https://pokeapi.co/api/v2), sin token:

- `/generation/` y `/generation/{n}/`: el menú y los Pokémon de cada generación.
- `/pokemon-species/?limit=2000`: la opción "Todas".
- `/pokemon/{id}/`: el detalle del popup (tipos, medidas y estadísticas).
- Las imágenes salen de [PokeAPI/sprites](https://github.com/PokeAPI/sprites).

## Login

Se entra con "Verificar identidad", arriba a la derecha. Usa [DummyJSON](https://dummyjson.com):

- `POST /auth/login`: devuelve el token (vence en 30 minutos).
- `GET /auth/me` con `Authorization: Bearer <token>`: responde solo si el token es válido.

Cuenta de prueba pública de DummyJSON: `emilys` / `emilyspass`.

Pruebas que se pueden hacer:

1. Pulsar "Verificar identidad" sin iniciar sesión: da 401 porque la petición no lleva token.
2. Iniciar sesión con una clave incorrecta: muestra el error en rojo.
3. Iniciar sesión con la cuenta de prueba y luego verificar: muestra "Identidad verificada" en verde.
4. Recargar la página (F5) y verificar de nuevo: vuelve el 401, porque el token solo vive en memoria.

Debajo de cada resultado se ve la petición que se hizo (método, dirección, cabecera y estado).

## Referencias

- [Framework7 v3, documentación](https://v3.framework7.io/docs/)
- [Framework7 v3, lista virtual](https://v3.framework7.io/docs/virtual-list.html)
- [Plantilla split view de Framework7](https://framework7io.github.io/framework7-template-split-view/)
- [SharePoint: qué es, sitios, listas](https://learn.microsoft.com/en-us/sharepoint/introduction)
- [SharePoint: cómo hacer llamadas REST](https://learn.microsoft.com/en-us/sharepoint/dev/sp-add-ins/get-to-know-the-sharepoint-rest-service)
- [SharePoint: llamadas REST con listas e ítems](https://learn.microsoft.com/en-us/sharepoint/dev/sp-add-ins/working-with-lists-and-list-items-with-rest) (de ahí sale la cabecera `Authorization: Bearer <token>` que se prueba en el login)
