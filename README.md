# RiegoApp — La Oficina en el Predio

- **Producción Principal (Vercel Edge CDN):** https://riegoapp.vercel.app
- **Espejo Secundario (GitHub Pages):** https://antonioorellana.github.io/riegoapp/
- **Repositorio Fuente (CI/CD Conectado):** https://github.com/Antonioorellana/riegoapp

Plataforma **Cloud & Mobile-First (PWA Responsive y Offline-First)** para el diseño, trazado geoespacial y simulación hidráulica de sistemas de riego agrícola presurizado. Desarrollada como proyecto de **Examen de Grado** para modernizar flujos legados de escritorio (tipo WCADI 2004 / AutoCAD R12) hacia estándares físicos, móviles y de experiencia de usuario de **2026**.

## Características Principales (v2.0)

- **Importador y Exportador Nativo AutoCAD `.DWG` / `.DXF` / GIS y Topografía:**
  - Apertura directa en el navegador de planos **`.DWG` binarios nativos de AutoCAD** (vía *LibreDWG WebAssembly*), **`.DXF` ASCII y binarios (R12–R2026)**, **`.GeoJSON`**, **`.KML` (Google Earth)** y levantamientos topográficos **`.CSV` / `.TXT` (`X, Y, Z`)**.
  - **Mapeador interactivo de capas CAD** (Sectores/Cuarteles, Matriz Principal, Terciarias, Curvas de Nivel o Referencia) con selector de escala (`m`, `cm`, `mm`, `ft`) y cálculo automático de hectáreas por fórmula de Gauss.
  - **Herramienta de dibujo de polígonos en lienzo** (`+ Dibujar Bloque`), Zoom/Paneo táctil y con rueda, **Nuevo Lienzo en Blanco** y exportación de la red diseñada a **`.DXF` para AutoCAD**.
- **Ingreso Libre de Todas las Variables Hidráulicas, Agronómicas y Económicas:**
  - Campos numéricos abiertos y editables para **todas** las variables de diseño: cota y presión de bomba, pérdidas en filtros, eficiencia electromecánica, tarifa `USD/kWh`, temperatura del agua, fertirriego, selector **Darcy-Weisbach 2026 vs. Hazen-Williams**, diámetro interno `DI`, rugosidad absoluta $\varepsilon$, coeficiente $C$, celeridad $a$, caudal nominal $q$, exponente $x$, $CV_m$, espaciamientos, $ET_0$, $K_c$ y costos unitarios, respaldados por **17 tuberías comerciales, 11 emisores y 10 cultivos** (+ modo *Personalizado*).
  - **Tabla Editable Multi-Bloque y Turnos de Riego:** Edición libre por fila de nombre de bloque, superficie (`ha`), cota (`m`), desnivel de lateral (`ΔZ`), largo de lateral (`m`), diámetro terciaria (`mm`) y **turno de riego**, con adición/eliminación dinámica de bloques.
- **Diseño Responsive Multi-Postura (Campo Solar + Estudio GIS 3D):**
  - **Modo Campo Solar (Claro WCAG AAA):** Interfaz táctil de alto contraste para operar con una mano bajo luz solar directa en el predio.
  - **Asistente Guiado de 4 Pasos:** Flujo intuitivo (*1. Terreno 3D → 2. Cultivo y Emisor → 3. Trazado de Red → 4. Simulación EPANET y BOM*).
  - **Modo Estudio GIS 3D Pro (Oscuro):** Panel de capas GIS, bloques coloreados por presión y **Perfil Piezométrico Longitudinal** en vivo.
- **Motor Físico e Hidráulico Actualizado (2026):**
  - **Darcy-Weisbach + Swamee-Jain (Colebrook-White explícito)** con corrección dinámica de viscosidad cinemática $\nu(T, C_f)$ por temperatura del agua (`5–45 °C`) e inyección de **fertirriego**, más modo comparativo **Hazen-Williams**.
  - **Pérdida local por protrusión de gotero integrado** (*Bagarello-Provenzano*) y factor de salidas múltiples de *Christiansen-Scaloppi*.
  - **Análisis Dirigido por Presión (PDA — EPANET 2.2):** Curva real de descarga $q(P) = k \cdot P^x$, relación `Qmin/Qmax (%)` y Uniformidad de Emisión de *Keller-Karmeli* (`EU%`).
  - **Transientes y Agronomía:** Verificación automática de **Golpe de Ariete** (*Ecuación de Joukowsky*), potencia de bombeo (`kW`), costo energético diario (`USD/día`) y demanda climática **FAO-56 Penman-Monteith** (`ETc`).
- **Itinerancia de Datos Offline-First:**
  - Service Worker (`sw.js`) + persistencia local y cola diferencial de mutaciones (*Outbox* con eventos `UUIDv7`) para trabajo rural sin cobertura 4G/5G.
- **Entregables Reales de Ingeniería:**
  - Exportación directa a **`.DXF` AutoCAD**, modelo **`.INP` compatible con US EPA EPANET 2.2**, cartografía **`GeoJSON`** y **Memoria/Cotización `BOM` lista para PDF**.

## Estructura del Proyecto

```text
riegoapp/
├── index.html                 # Aplicación principal PWA semántica, formularios abiertos y modales <dialog>
├── manifest.webmanifest       # Manifiesto instalable en iOS / Android / Desktop
├── sw.js                      # Service Worker Offline-First (Network-First + Cache Fallback)
├── icons/icon.svg             # Ícono vectorial de marca
├── styles/
│   ├── tokens.css             # Sistema de diseño (tokens CSS light-dark() desde Stitch DESIGN.md)
│   └── app.css                # Layout responsive, tabla editable, container queries y @media print
├── js/
│   ├── cad-importer.js        # Importador universal .DWG (LibreDWG WASM), .DXF, .GeoJSON, .KML, .CSV y exportador .DXF
│   ├── project-data.js        # Catálogo ampliado 2026 (17 tuberías, 11 emisores, 10 cultivos + parámetros abiertos)
│   ├── hydraulics-engine.js   # Motor paramétrico Darcy-Weisbach / Hazen-Williams, PDA, Joukowsky y exportador .INP
│   └── app.js                 # Controlador interactivo SVG, dibujo de polígonos, zoom/pan, tabla multi-bloque y Outbox
├── tests/
│   └── hydraulics.test.mjs    # Suite automatizada de regresión hidráulica y CAD (node:test)
├── vercel.json                # Configuración lista para deploy en Vercel con cabeceras OWASP
├── _headers                   # Cabeceras de seguridad para Cloudflare Pages / Netlify
├── render.yaml                # Blueprint IaC para Render Static Hosting
├── Dockerfile                 # Contenedor Nginx non-root (puerto 8080) para Google Cloud Run / AWS
└── docker-compose.yml         # Orquestación local en contenedor
```

## Ejecución Local y Pruebas

```bash
# Ejecutar suite de validación física e hidráulica
npm test

# Iniciar servidor local en http://localhost:8090
npm start
```

## Despliegue en Nube (Gratis y Empresarial)

1. **GitHub Pages / Vercel / Cloudflare Pages (Costo $0/mes):** Conectado directamente a la rama `main` de este repositorio sin pasos de compilación pesados.
2. **Contenedor Docker (Google Cloud Run / AWS ECS Fargate / Oracle Cloud):**
   ```bash
   docker build -t riegoapp:latest .
   docker run -p 8080:8080 riegoapp:latest
   ```
