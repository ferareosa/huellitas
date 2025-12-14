https://huellitas-pearl.vercel.app/

# Huellitas · APX School Project

Huellitas es un proyecto desarrollado para la comunidad de **APX School** con la misión de acelerar la búsqueda de mascotas perdidas y facilitar procesos de adopción responsables. La plataforma integra un flujo completo: autenticación segura, carga de reportes georreferenciados, difusión mediante Algolia y un panel personal donde cada estudiante/usuario puede gestionar sus publicaciones.

## ¿De qué se trata el proyecto?

- **Red colaborativa**: Los usuarios autenticados reportan mascotas perdidas o en adopción, adjuntan fotos, ubicación aproximada y datos de contacto.
- **Mapa y contexto**: Cada reporte incluye coordenadas (capturadas desde Leaflet) para visualizar el último avistamiento.
- **Descubrimiento rápido**: El landing muestra un carrusel con los avisos más recientes y un mosaico filtrable que permite buscar por especie, estado, ciudad o texto libre.
- **Gestión personal**: El módulo `/mis-publicaciones` se alimenta de Supabase y permite editar o eliminar los reportes creados por el propio usuario.

Este flujo cubre los objetivos académicos de APX School: practicar SSR con React Router, manejar loaders/actions del servidor, integrar proveedores externos y aplicar buenas prácticas de UI/UX con Tailwind.

## Stack Técnico y propósito

| Tecnología                  | Uso principal                                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **React Router 7 (SSR)**    | Define rutas declarativas, loaders/actions server-side y renderizado híbrido.                                                       |
| **Vite**                    | Dev server con HMR y bundler para el cliente.                                                                                       |
| **TypeScript**              | Tipado estricto en componentes, loaders y servicios.                                                                                |
| **Tailwind CSS**            | Estilado basado en utilidades para el layout completo (landing, formularios, paneles).                                              |
| **Supabase**                | Autenticación (incluyendo OAuth), almacenamiento de sesiones y tabla `user_publications` para auditar los reportes de cada usuario. |
| **Algolia**                 | Índice `huellitas_pets` donde se almacenan los avisos; provee búsqueda instantánea y ordenamiento por frescura.                     |
| **Leaflet + React Leaflet** | Selector de ubicación en el formulario de publicación, incluyendo geolocalización inicial.                                          |

## Configuración rápida

1. Clonar el repositorio y crear un `.env` con:
   ```
   VITE_SUPABASE_URL=
   VITE_SUPABASE_ANON_KEY=
   VITE_ALGOLIA_APP_ID=
   VITE_ALGOLIA_SEARCH_KEY=
   VITE_ALGOLIA_INDEX_NAME=huellitas_pets
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Levantar el entorno local (SSR + HMR):
   ```bash
   npm run dev
   ```
   La app queda disponible en `http://localhost:3000`.

## Semillas y datos de ejemplo

Para popular Algolia con registros demo:

```bash
npm run seed:algolia
```

El script usa `ALGOLIA_SAMPLE_DATASET_URL` (por defecto el dataset público de contactos) y vuelca la información al índice definido en tu `.env`.

## Builds y despliegue

- **Build de producción**: `npm run build` genera `build/client` (assets estáticos) y `build/server` (bundle SSR).
- **Docker**: `docker build -t huellitas .` y luego `docker run -p 3000:3000 huellitas` para probar la versión productiva local.
- **Vercel u otro hosting**: deployea el resultado de `npm run build` respetando las variables de entorno y, si usas funciones serverless, apunta al archivo `build/server/index.js` como entrypoint.

## Notas finales

- Asegúrate de definir la **Site URL** correcta en Supabase (tu dominio de Vercel) y agrega `http://localhost:3000` como redirect adicional para pruebas locales.
- Ejecuta `npm run typecheck` antes de cada commit importante para garantizar que los loaders/actions siguen alineados con los tipos generados.
- El panel personal depende de la tabla `user_publications` en Supabase; revisa el README interno de APX School para las migraciones sugeridas.

Construido por la comunidad de APX School, con ❤️ y React Router.
