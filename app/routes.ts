import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
	index("routes/home.tsx"),
	route("acceso", "routes/acceso.tsx"),
	route("mascotas/:petId", "routes/mascotas.$petId.tsx"),
	route("publicar", "routes/publicar.tsx"),
	route("mis-publicaciones", "routes/mis-publicaciones.tsx"),
] satisfies RouteConfig;
