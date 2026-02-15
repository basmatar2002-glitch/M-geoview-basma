document.addEventListener('DOMContentLoaded', () => {
    const map = L.map('map').setView([31.7917, -7.0926], 6);
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors'
    });
    const esriSatellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles © Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    });
    const cartoDark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    });
    osm.addTo(map);
    // Add a visible scale on the main map (metric only)
    L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 200 }).addTo(map);
    const featureInfoDiv = document.getElementById('feature-info');
    const infoPanel = document.getElementById('info-panel');
    function updateInfoPanel(props) {
        if (props) {
            const name = props.nom || props.Nom || props.Name || props.name || props.nom_region || "Sans nom";
            const nameAr = props.nom_arabe || props.Nom_Arabe || props.name_ar || "";
            const population = props.Population || props.Populatio || props.population || 0;
            const menages = props.Menages_ || props.menages || 0;
            const popFormatted = population !== 0 ? population.toLocaleString('fr-FR') : "N/A";
            const menagesFormatted = menages !== 0 ? menages.toLocaleString('fr-FR') : "N/A";
            const avgHouseholdSize = (population && menages) ? (population / menages).toFixed(2) : "N/A";
            const description = props.description ? `<p>${props.description}</p>` : '';
            const type = props.type ? `<p><strong>Type :</strong> ${props.type}</p>` : '';
            featureInfoDiv.innerHTML = `
                <div class="info-header">
                    <h3>${name}</h3>
                    ${nameAr ? `<p class="name-ar" style="color: #666; font-size: 0.9em; margin-top: -8px;">${nameAr}</p>` : ''}
                </div>
                ${type}
                <div class="stat-item" style="margin: 12px 0;">
                    <strong>Population :</strong> <span style="font-weight: bold;">${popFormatted}</span>
                </div>
                ${menages !== 0 ? `
                <div class="stat-item" style="margin: 12px 0;">
                    <strong>Ménages :</strong> ${menagesFormatted}
                </div>
                ` : ''}
                ${avgHouseholdSize !== "N/A" ? `
                <div class="stat-item" style="margin: 12px 0;">
                    <strong>Taille moyenne :</strong> ${avgHouseholdSize} pers/ménage
                </div>
                ` : ''}
                ${description}
            `;
        } else {
            featureInfoDiv.innerHTML = '<p style="text-align: center; color: #666;">Cliquez sur un élément de la carte pour afficher les détails.</p>';
        }
    }
    let selectedLayer = null;
    function highlightFeature(e) {
        var layer = e.target;
        layer.setStyle({
            weight: 5,
            color: '#666',
            dashArray: '',
            fillOpacity: 0.7
        });
        if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge && !layer.bringToFront) {
            layer.bringToFront();
        }
    }
    function resetHighlight(e) {
        const layer = e.target;
        if (provincesLayer && provincesLayer.hasLayer(layer)) {
            provincesLayer.resetStyle(layer);
        } else if (regionsLayer && regionsLayer.hasLayer(layer)) {
            regionsLayer.resetStyle(layer);
        } else if (communesLayer && communesLayer.hasLayer(layer)) {
            communesLayer.resetStyle(layer);
        }
    }
    function zoomToFeature(e) {
        map.fitBounds(e.target.getBounds());
    }
    function onEachFeature(feature, layer) {
        if (feature.properties) {
            const props = feature.properties;
            const name = props.name || props.nom || props.Nom || "Sans nom";
            layer.bindPopup(name);
        }
        layer.on({
            click: (e) => {
                if (selectedLayer && selectedLayer !== e.target) {
                    resetHighlight({ target: selectedLayer });
                }
                highlightFeature(e);
                selectedLayer = e.target;
                zoomToFeature(e);
                updateInfoPanel(feature.properties);
                infoPanel.classList.remove('hidden');
            }
        });
    }
    function getRegionColor(population) {
        return population > 5000000 ? '#800026' :
            population > 4000000 ? '#BD0026' :
                population > 3000000 ? '#E31A1C' :
                    population > 2000000 ? '#FC4E2A' :
                        population > 1000000 ? '#FD8D3C' :
                            population > 500000 ? '#FEB24C' :
                                population > 200000 ? '#FED976' :
                                    '#FFEDA0';
    }
    function getProvinceColor(population) {
        return population > 2000000 ? '#4a148c' :
            population > 1500000 ? '#6a1b9a' :
                population > 1000000 ? '#8e24aa' :
                    population > 500000 ? '#ab47bc' :
                        population > 200000 ? '#ce93d8' :
                            population > 100000 ? '#e1bee7' :
                                '#f3e5f5';
    }
    let regionsLayer;
    if (typeof regionsData !== 'undefined') {
        regionsLayer = L.geoJSON(regionsData, {
            style: function (feature) {
                const pop = feature.properties.Populatio || feature.properties.Population || 0;
                return {
                    fillColor: getRegionColor(pop),
                    weight: 3,
                    opacity: 1,
                    color: '#ffffff',
                    dashArray: '',
                    fillOpacity: 0.7
                };
            },
            onEachFeature: onEachFeature
        });
    }
    let provincesLayer;
    if (typeof provincesData !== 'undefined') {
        provincesLayer = L.geoJSON(provincesData, {
            style: function (feature) {
                const pop = feature.properties.Population || feature.properties.Populatio || 0;
                return {
                    fillColor: getProvinceColor(pop),
                    weight: 2,
                    opacity: 1,
                    color: '#ffffff',
                    dashArray: '',
                    fillOpacity: 0.7
                };
            },
            onEachFeature: onEachFeature
        }).addTo(map);
    }
    let communesLayer;
    if (typeof communesData !== 'undefined') {
        communesLayer = L.geoJSON(communesData, {
            style: {
                fillColor: '#FED976',
                weight: 1,
                opacity: 1,
                color: 'white',
                dashArray: '3',
                fillOpacity: 0.4
            },
            onEachFeature: onEachFeature
        });
    }
    let roadsLayer;
    if (typeof roadsData !== 'undefined') {
        roadsLayer = L.geoJSON(roadsData, {
            style: function (feature) {
                return { color: "#ff0000", weight: 2, opacity: 0.7 };
            },
            onEachFeature: function (feature, layer) {
                if (feature.properties) {
                    let name = feature.properties.name || feature.properties.nom || feature.properties.ref || "Route";
                    layer.bindPopup(name);
                }
            }
        });
    }
    let placesLayer;
    if (typeof placesData !== 'undefined') {
        placesLayer = L.geoJSON(placesData, {
            pointToLayer: function (feature, latlng) {
                return L.circleMarker(latlng, {
                    radius: 6,
                    fillColor: "#FFA500",
                    color: "#fff",
                    weight: 1,
                    opacity: 1,
                    fillOpacity: 0.8
                });
            },
            onEachFeature: function (feature, layer) {
                if (feature.properties) {
                    const name = feature.properties.name || feature.properties.nom || "Lieu";
                    const type = feature.properties.fclass || feature.properties.type || "";
                    const population = feature.properties.population || "";
                    let popupContent = `<strong>${name}</strong>`;
                    if (type) popupContent += `<br><em>${type}</em>`;
                    if (population) popupContent += `<br>Population: ${population}`;
                    layer.bindPopup(popupContent);
                }
            }
        });
    }
    const wmsLayer = L.tileLayer.wms('https://ows.mundialis.de/services/service?', {
        layers: 'TOPO-WMS',
        format: 'image/png',
        transparent: true,
        attribution: "Données Mundialis"
    });
    const baseMaps = {
        "OpenStreetMap": osm,
        "Satellite (Esri)": esriSatellite,
        "Mode Sombre": cartoDark
    };
    const overlayMaps = {
        "Régions": regionsLayer,
        "Provinces": provincesLayer,
        "Communes": communesLayer,
        "Routes (Principales)": roadsLayer,
        "Lieux Habités": placesLayer,
        "Couche WMS (GeoServer)": wmsLayer
    };
    L.control.layers(baseMaps, overlayMaps, { collapsed: false }).addTo(map);
    var drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);
    var drawControl = new L.Control.Draw({
        edit: {
            featureGroup: drawnItems
        },
        draw: {
            polygon: true,
            polyline: true,
            rectangle: true,
            circle: true,
            marker: true,
            circlemarker: false
        }
    });
    map.addControl(drawControl);
    map.on(L.Draw.Event.CREATED, function (e) {
        var type = e.layerType,
            layer = e.layer;
        drawnItems.addLayer(layer);
    });
    var measureControl = new L.Control.Measure({
        position: 'topright',
        primaryLengthUnit: 'meters',
        secondaryLengthUnit: 'kilometers',
        primaryAreaUnit: 'sqmeters',
        activeColor: '#ff0000',
        completedColor: '#00ff00'
    });
    map.addControl(measureControl);
    
    // Enhanced Print Control
    L.Control.PrintMap = L.Control.extend({
        options: {
            position: 'topright'
        },
        onAdd: function(map) {
            const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
            const button = L.DomUtil.create('a', '', container);
            button.href = '#';
            button.title = 'Imprimer la carte';
            button.innerHTML = '<i class="fa-solid fa-print"></i>';
            button.style.width = '36px';
            button.style.height = '36px';
            button.style.lineHeight = '36px';
            button.style.textAlign = 'center';
            button.style.color = '#334155';
            button.style.textDecoration = 'none';
            button.style.backgroundColor = 'white';
            button.style.cursor = 'pointer';
            button.style.fontSize = '16px';
            
            button.on = function(event, callback) {
                this.addEventListener(event, callback);
            };
            
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                printMap(map);
            });
            
            return container;
        }
    });
    
    L.control.printMap = function(opts) {
        return new L.Control.PrintMap(opts);
    };
    
    function printMap(mapInstance) {
        const center = mapInstance.getCenter();
        const zoom = mapInstance.getZoom();
        
        // Calculate scale (approximate)
        const metersPerPixel = (40075017 / Math.pow(2, zoom + 8));
        const scale = Math.round((metersPerPixel * 100) / 0.02645833);
        
        // Check which layers are visible and get their data
        const regionsVisible = map.hasLayer(regionsLayer);
        const provincesVisible = map.hasLayer(provincesLayer);
        const communesVisible = map.hasLayer(communesLayer);
        const roadsVisible = map.hasLayer(roadsLayer);
        const placesVisible = map.hasLayer(placesLayer);
        
        // Detect active base map
        let activeBasemap = 'osm';
        if (map.hasLayer(esriSatellite)) activeBasemap = 'satellite';
        else if (map.hasLayer(cartoDark)) activeBasemap = 'dark';
        
        // Serialize the data
        const regionsGeoJSON = (regionsVisible && typeof regionsData !== 'undefined') ? JSON.stringify(regionsData) : 'null';
        const provincesGeoJSON = (provincesVisible && typeof provincesData !== 'undefined') ? JSON.stringify(provincesData) : 'null';
        const communesGeoJSON = (communesVisible && typeof communesData !== 'undefined') ? JSON.stringify(communesData) : 'null';
        const roadsGeoJSON = (roadsVisible && typeof roadsData !== 'undefined') ? JSON.stringify(roadsData) : 'null';
        const placesGeoJSON = (placesVisible && typeof placesData !== 'undefined') ? JSON.stringify(placesData) : 'null';
        
        // Get current date
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        const timeStr = now.toLocaleTimeString('fr-FR');
        
        // Create print window
        const printWindow = window.open('', '_blank', 'width=1600,height=1000');
        
        const printContent = `
            <!DOCTYPE html>
            <html lang="fr">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>M-GeoView - Carte Exportée</title>
                <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: 'Inter', 'Outfit', sans-serif;
                        background: white;
                        height: 100vh;
                    }
                    .print-container {
                        display: flex;
                        flex-direction: column;
                        height: 100%;
                    }
                    .print-header {
                        background: white;
                        padding: 30px 40px;
                        border-bottom: 3px solid #0f172a;
                        box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                    }
                    .print-header h1 {
                        font-size: 28px;
                        font-weight: 700;
                        color: #0f172a;
                        margin: 0 0 8px 0;
                        letter-spacing: -0.5px;
                    }
                    .print-header .subtitle {
                        font-size: 13px;
                        color: #64748b;
                        margin: 0;
                        font-weight: 500;
                    }
                    .print-main {
                        flex: 1;
                        position: relative;
                        display: flex;
                        flex-direction: column;
                    }
                    #print-map {
                        flex: 1;
                        width: 100%;
                        position: relative;
                    }
                    .legend-box {
                        position: absolute;
                        bottom: 30px;
                        right: 30px;
                        background: white;
                        padding: 20px;
                        border-radius: 8px;
                            .legend-gradient-2 {
                                background: linear-gradient(to right, #f3e5f5, #4a148c);
                                height: 12px;
                            border-radius: 3px;
                            margin-bottom: 4px;
                            border: 1px solid #e2e8f0;
                        }
                    .legend-box h3 {
                        font-size: 14px;
                        font-weight: 700;
                        color: #0f172a;
                        margin: 0 0 12px 0;
                        padding-bottom: 10px;
                        border-bottom: 2px solid #0ea5e9;
                    }
                    .legend-section {
                        margin-bottom: 12px;
                    }
                    .legend-section:last-child {
                        margin-bottom: 0;
                    }
                    .legend-title {
                        font-size: 12px;
                        font-weight: 600;
                        color: #334155;
                        margin-bottom: 6px;
                    }
                    .legend-gradient {
                        background: linear-gradient(to right, #FFEDA0, #800026);
                        height: 12px;
                        border-radius: 3px;
                        margin-bottom: 4px;
                        border: 1px solid #e2e8f0;
                    }
                    .legend-labels {
                        display: flex;
                        justify-content: space-between;
                        font-size: 10px;
                        color: #64748b;
                    }
                    .legend-gradient-2 {
                        background: linear-gradient(to right, #f3e5f5, #4a148c);
                        height: 12px;
                        border-radius: 3px;
                        margin-bottom: 4px;
                        border: 1px solid #e2e8f0;
                    }
                    .legend-item {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        margin-bottom: 6px;
                        font-size: 11px;
                        color: #475569;
                    }
                    .legend-item:last-child {
                        margin-bottom: 0;
                    }
                    .legend-icon {
                        width: 14px;
                        height: 14px;
                        border-radius: 2px;
                        flex-shrink: 0;
                    }
                    .legend-line {
                        width: 14px;
                        height: 2px;
                        flex-shrink: 0;
                    }
                    .legend-circle {
                        width: 10px;
                        height: 10px;
                        border-radius: 50%;
                        flex-shrink: 0;
                    }
                    .info-bar {
                        background: #f8fafc;
                        padding: 12px 30px;
                        border-top: 1px solid #e2e8f0;
                        display: flex;
                        justify-content: space-between;
                        font-size: 11px;
                        color: #64748b;
                    }
                    .info-item {
                        display: flex;
                        gap: 8px;
                    }
                    .info-label {
                        font-weight: 600;
                        color: #334155;
                    }
                    .leaflet-control {
                        display: none !important;
                    }
                    @media print {
                        body, html, .print-container {
                            margin: 0;
                            padding: 0;
                            height: 100%;
                        }
                        .print-header, .info-bar {
                            page-break-inside: avoid;
                        }
                        #print-map {
                            height: 100%;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="print-container">
                    <div class="print-header">
                        <h1>carte de densite de population du maroc</h1>
                    </div>
                    
                    <div class="print-main">
                        <div id="print-map">
                            <div class="legend-box">
                                <h3>Légende</h3>
                                
                                ${regionsGeoJSON !== 'null' ? `
                                <div class="legend-section">
                                    <div class="legend-title">Régions (Population)</div>
                                    <div class="legend-gradient"></div>
                                    <div class="legend-labels">
                                        <span>Faible</span><span>Élevé</span>
                                    </div>
                                </div>
                                ` : ''}
                                
                                ${provincesGeoJSON !== 'null' ? `
                                <div class="legend-section">
                                    <div class="legend-title">Provinces (Population)</div>
                                    <div class="legend-gradient-2"></div>
                                    <div class="legend-labels">
                                        <span>Faible</span><span>Élevé</span>
                                    </div>
                                </div>
                                ` : ''}
                                
                                ${communesGeoJSON !== 'null' ? `
                                <div class="legend-section">
                                    <div class="legend-item">
                                        <div class="legend-icon" style="background: #FED976; border: 1px solid #ddd;"></div>
                                        <span>Communes</span>
                                    </div>
                                </div>
                                ` : ''}
                                
                                ${roadsGeoJSON !== 'null' ? `
                                <div class="legend-section">
                                    <div class="legend-item">
                                        <div class="legend-line" style="background: #ff0000;"></div>
                                        <span>Routes</span>
                                    </div>
                                </div>
                                ` : ''}
                                
                                ${placesGeoJSON !== 'null' ? `
                                <div class="legend-section">
                                    <div class="legend-item">
                                        <div class="legend-circle" style="background: #FFA500; border: 1px solid #fff;"></div>
                                        <span>Lieux</span>
                                    </div>
                                </div>
                                ` : ''}
                                
                                <div class="legend-section">
                                    <div class="legend-title">Échelle</div>
                                    <div style="font-size:12px; color: #475569; margin-top:6px;">1:${scale.toLocaleString('fr-FR')}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="info-bar">
                        <div class="info-item">
                            <span class="info-label">Zoom :</span>
                            <span>${zoom}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Centre :</span>
                            <span>${center.lat.toFixed(4)}, ${center.lng.toFixed(4)}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Échelle :</span>
                            <span>1:${scale.toLocaleString('fr-FR')}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">© M-GeoView - OpenStreetMap contributors</span>
                        </div>
                    </div>
                </div>
                
                <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
                <script>
                    // Parse data from parent window
                    const regionsData = ${regionsGeoJSON};
                    const provincesData = ${provincesGeoJSON};
                    const communesData = ${communesGeoJSON};
                    const roadsData = ${roadsGeoJSON};
                    const placesData = ${placesGeoJSON};
                    
                    window.onload = function() {
                        setTimeout(() => {
                            const printMap = L.map('print-map', { zoomControl: false, attributionControl: false }).setView([${center.lat}, ${center.lng}], ${zoom});
                            
                            // Add base layer based on selection
                            const activeBasemap = '${activeBasemap}';
                            if (activeBasemap === 'satellite') {
                                L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                                    maxZoom: 19
                                }).addTo(printMap);
                                L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 200 }).addTo(printMap);
                            } else if (activeBasemap === 'dark') {
                                L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                                    subdomains: 'abcd',
                                    maxZoom: 20
                                }).addTo(printMap);
                                L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 200 }).addTo(printMap);
                            } else {
                                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                                    maxZoom: 19
                                }).addTo(printMap);
                                L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 200 }).addTo(printMap);
                            }
                            
                            // Add Regions layer
                            if (regionsData) {
                                L.geoJSON(regionsData, {
                                    style: function (feature) {
                                        const pop = feature.properties.Populatio || feature.properties.Population || 0;
                                        return {
                                            fillColor: pop > 5000000 ? '#800026' :
                                                       pop > 4000000 ? '#BD0026' :
                                                       pop > 3000000 ? '#E31A1C' :
                                                       pop > 2000000 ? '#FC4E2A' :
                                                       pop > 1000000 ? '#FD8D3C' :
                                                       pop > 500000 ? '#FEB24C' :
                                                       pop > 200000 ? '#FED976' : '#FFEDA0',
                                            weight: 2,
                                            opacity: 1,
                                            color: '#ffffff',
                                            fillOpacity: 0.75
                                        };
                                    }
                                }).addTo(printMap);
                            }
                            
                            // Add Provinces layer
                            if (provincesData) {
                                L.geoJSON(provincesData, {
                                    style: function (feature) {
                                        const pop = feature.properties.Population || feature.properties.Populatio || 0;
                                        return {
                                            fillColor: pop > 2000000 ? '#4a148c' :
                                                           pop > 1500000 ? '#6a1b9a' :
                                                           pop > 1000000 ? '#8e24aa' :
                                                           pop > 500000 ? '#ab47bc' :
                                                           pop > 200000 ? '#ce93d8' :
                                                           pop > 100000 ? '#e1bee7' : '#f3e5f5',
                                            weight: 2,
                                            opacity: 1,
                                            color: '#ffffff',
                                            fillOpacity: 0.75
                                        };
                                    }
                                }).addTo(printMap);
                            }
                            
                            // Add Communes layer
                            if (communesData) {
                                L.geoJSON(communesData, {
                                    style: {
                                        fillColor: '#FED976',
                                        weight: 1,
                                        opacity: 1,
                                        color: 'white',
                                        dashArray: '3',
                                        fillOpacity: 0.5
                                    }
                                }).addTo(printMap);
                            }
                            
                            // Add Roads layer
                            if (roadsData) {
                                L.geoJSON(roadsData, {
                                    style: { color: "#ff0000", weight: 2, opacity: 0.8 }
                                }).addTo(printMap);
                            }
                            
                            // Add Places layer
                            if (placesData) {
                                L.geoJSON(placesData, {
                                    pointToLayer: function (feature, latlng) {
                                        return L.circleMarker(latlng, {
                                            radius: 5,
                                            fillColor: "#FFA500",
                                            color: "#fff",
                                            weight: 1.5,
                                            opacity: 1,
                                            fillOpacity: 0.85
                                        });
                                    }
                                }).addTo(printMap);
                            }
                            
                            setTimeout(() => {
                                window.print();
                            }, 2000);
                        }, 500);
                    };
                <\/script>
            </body>
            </html>
        `;
        
        printWindow.document.write(printContent);
        printWindow.document.close();
    }
    
    L.control.printMap().addTo(map);
    const legend = L.control({ position: 'bottomright' });
    legend.onAdd = function (map) {
        const div = L.DomUtil.create('div', 'info legend');
        div.innerHTML = '<h4 style="margin-bottom: 10px; font-weight: 600;">Légende</h4>';

        // Gradient items
        const gradients = [
            { label: 'Régions (Hab)', colors: 'linear-gradient(to right, #FFEDA0, #800026)' },
            { label: 'Provinces (Hab)', colors: 'linear-gradient(to right, #f3e5f5, #4a148c)' }
        ];

        gradients.forEach(item => {
            div.innerHTML += `
                <div style="margin-bottom: 8px;">
                    <div style="font-size: 0.85em; margin-bottom: 2px;">${item.label}</div>
                    <div style="background: ${item.colors}; height: 8px; width: 100%; border-radius: 2px;"></div>
                    <div style="display: flex; justify-content: space-between; font-size: 0.7em; color: #666;">
                        <span>Faible</span><span>Élevé</span>
                    </div>
                </div>`;
        });

        div.innerHTML += '<div style="height: 1px; background: #eee; margin: 8px 0;"></div>';

        // Standard items
        const items = [
            { label: 'Communes', color: '#FED976', type: 'square' },
            { label: 'Routes', color: '#ff0000', type: 'line' },
            { label: 'Lieux', color: '#FFA500', type: 'circle' }
        ];

        items.forEach(item => {
            let icon = '';
            if (item.type === 'line') {
                icon = `<span style="background:${item.color}; width: 15px; height: 3px; display: inline-block; margin-right: 8px;"></span>`;
            } else if (item.type === 'circle') {
                icon = `<span style="background:${item.color}; width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-right: 8px;"></span>`;
            } else {
                icon = `<span style="background:${item.color}; width: 12px; height: 12px; display: inline-block; margin-right: 8px; opacity: 0.7;"></span>`;
            }

            div.innerHTML += `
                <div style="display: flex; align-items: center; margin-bottom: 4px; font-size: 0.85em;">
                    ${icon}
                    <span>${item.label}</span>
                </div>`;
        });

        return div;
    };
    legend.addTo(map);
    const btnInfo = document.getElementById('btn-info');
    const closeBtn = document.querySelector('.close-btn');
    if (btnInfo && infoPanel) {
        btnInfo.addEventListener('click', () => {
            infoPanel.classList.toggle('hidden');
        });
    }
    if (closeBtn && infoPanel) {
        closeBtn.addEventListener('click', () => {
            infoPanel.classList.add('hidden');
        });
    }
    console.log("M-GeoView Map initialized with interactive data.");
});