# RiegoApp — La Oficina en el Predio

- **Producción Principal (Vercel Edge CDN):** https://riegoapp.vercel.app
- **Espejo Secundario (GitHub Pages):** https://antonioorellana.github.io/riegoapp/
- **Repositorio Fuente (CI/CD Conectado):** https://github.com/Antonioorellana/riegoapp

Plataforma **Cloud & Mobile-First (PWA Responsive y Offline-First)** para el diseño, trazado geoespacial y simulación hidráulica de sistemas de riego agrícola presurizado. Desarrollada como proyecto de **Examen de Grado** para modernizar flujos legados de escritorio (tipo WCADI 2004 / AutoCAD R12) hacia estándares físicos, móviles y de experiencia de usuario de **2026**.

## Características Principales (v3.1 — Mapa Satelital Real, GPS en Vivo y Proyectos INDAP en `$ CLP` / `UF`)

- **Mapa Satelital Real Híbrido + GPS del Dispositivo + Conversión Exacta `Lat/Lon ↔ UTM WGS84`:**
  - Superposición georreferenciada 1:1 de los cuarteles de riego, matriz, terciarias, válvulas y planos `.DWG`/`.DXF` directamente sobre **ortofotos satelitales reales** (*Satélite HD Esri World Imagery*, *Google Maps Satélite Híbrido*, *Mapa de Caminos* y *Solo Lienzo CAD*), con enlace directo a **Google Maps Satelital** exigido por la Sección 2.1 de la Pauta INDAP.
  - **Ubicación Dual (Automática por GPS Real + Buscador Manual):** Detección real por sensor GPS (`navigator.geolocation`), buscador de comunas/direcciones de Chile + selector instantáneo de 20 valles agrícolas, consulta automática de **cota topográfica real (`m.s.n.m.`) vía modelo digital de elevación Copernicus DEM**, y conversión geodésica bidireccional **`Lat/Lon ↔ UTM WGS84` (Husos 18S y 19S)**.

- **Diseño Agronómico Oficial INDAP (Pautas RLAF y Aspersión) + INIA Intihuasi:**
  - Métodos oficiales Tabla 1 INDAP (*RLAF Goteo 90%, Cinta 90%, Microaspersión 85%, Microjet 85%, Aspersión 75%, Californiano 65%*), catálogo de **19 cultivos chilenos** (Tabla 2 / Tabla 4 INDAP con $K_c$, profundidad radicular $P_r$ y criterio $C_r$), doble fuente climática (**Cartografía CNR / eSIIR $ET_0$** o **Bandeja Clase A $EB \times K_p$**), texturas edafológicas CNR (*Capacidad de Estanque $H_r$, infiltración básica $V_{ib}$, bulbo húmedo y `% suelo mojado`*), precipitación $P_p$, frecuencia $FR$, tiempo de riego $TR$, posturas diarias $N_p$ y calendario fenológico mensual.
  - **Validación Normativa INDAP en Tiempo Real (6 Semáforos):** Infiltración ($P_p \le V_{ib}$), disponibilidad hídrica de la fuente ($Q \le Q_{\text{disp}}$), velocidad en matriz ($0.5\text{–}2.0\text{ m/s}$), variación máxima de caudal ($\le 10\%$), jornada máxima diaria ($\le 15\text{ h}$ riego manual) y tope en `UF`.
- **Presupuesto Itemizado en Pesos Chilenos (`$ CLP`) y `UF` + Bonificación INDAP / Ley N° 18.450:**
  - Catálogo chileno de tuberías, cintas, goteros, microaspersores, aspersores y partidas de impulsión, cabezal, zanjas y consultoría en **`$ CLP`**, con conversión automática a **`UF`** y cálculo de **Bonificación Estatal INDAP PRI/PROM y Ley N° 18.450 (modificada por Leyes 21.597 y 21.758, hasta 95% de subsidio)** + **Aporte Propio del Agricultor**.
  - **Carpeta Técnica Oficial INDAP Lista para PDF y Planos `.DXF`:** Genera automáticamente los **Cuadros Oficiales 1 al 7 de INDAP** en la Memoria PDF e incrusta los **Cuadros 1, 2 y 7, Flecha Norte y Coordenadas UTM WGS84** directamente dentro del archivo **`.DXF` para AutoCAD**.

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
