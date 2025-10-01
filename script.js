class GeospatialViewer {
    constructor() {
        this.map = null;
        this.layers = new Map();
        this.currentFilters = {
            brightness: 100,
            contrast: 100,
            saturation: 100
        };
        this.measureControl = null;
        this.init();
    }

    init() {
        this.initMap();
        this.bindEvents();
        this.setupControls();
    }

    initMap() {
        this.map = L.map('map').setView([39.8283, -98.5795], 4);
        
        // Add base layers
        const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        });
        
        const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles © Esri'
        });

        const baseLayers = {
            "OpenStreetMap": osm,
            "Satellite": satellite
        };

        osm.addTo(this.map);
        L.control.layers(baseLayers).addTo(this.map);

        // Update coordinates and zoom display
        this.map.on('mousemove', (e) => {
            document.getElementById('coordinates').textContent = 
                `Lat: ${e.latlng.lat.toFixed(6)}, Lng: ${e.latlng.lng.toFixed(6)}`;
        });

        this.map.on('zoomend', () => {
            document.getElementById('zoom').textContent = `Zoom: ${this.map.getZoom()}`;
        });
    }

    bindEvents() {
        document.getElementById('loadBtn').addEventListener('click', () => this.loadFiles());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearAll());
        document.getElementById('resetFilters').addEventListener('click', () => this.resetFilters());
        document.getElementById('measureTool').addEventListener('click', () => this.toggleMeasure());
        document.getElementById('areaTool').addEventListener('click', () => this.toggleAreaMeasure());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportView());
        
        // Filter controls
        ['brightness', 'contrast', 'saturation'].forEach(filter => {
            document.getElementById(filter).addEventListener('input', (e) => {
                this.currentFilters[filter] = parseInt(e.target.value);
                this.applyFilters();
            });
        });
    }

    setupControls() {
        // File input change event
        document.getElementById('fileInput').addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                document.getElementById('loadBtn').style.display = 'inline-block';
            }
        });
    }

    async loadFiles() {
        const fileInput = document.getElementById('fileInput');
        const files = Array.from(fileInput.files);
        
        if (files.length === 0) {
            alert('Please select files to load');
            return;
        }

        this.showLoading('Loading geospatial files...');

        for (const file of files) {
            try {
                await this.processFile(file);
            } catch (error) {
                console.error(`Error processing ${file.name}:`, error);
                alert(`Error loading ${file.name}: ${error.message}`);
            }
        }

        this.hideLoading();
        fileInput.value = '';
    }

    async processFile(file) {
        const extension = file.name.split('.').pop().toLowerCase();
        
        switch (extension) {
            case 'tif':
            case 'tiff':
                await this.loadGeoTIFF(file);
                break;
            case 'jpg':
            case 'jpeg':
            case 'png':
                await this.loadImageFile(file);
                break;
            case 'kml':
                await this.loadKML(file);
                break;
            case 'kmz':
                await this.loadKMZ(file);
                break;
            case 'geojson':
                await this.loadGeoJSON(file);
                break;
            default:
                throw new Error(`Unsupported file format: ${extension}`);
        }
    }

    async loadGeoTIFF(file) {
        const arrayBuffer = await file.arrayBuffer();
        const georaster = await parseGeoraster(arrayBuffer);
        
        const layer = new GeoRasterLayer({
            georaster: georaster,
            opacity: 0.8,
            pixelValuesToColorFn: values => {
                const [r, g, b] = values;
                return `rgb(${r},${g},${b})`;
            },
            resolution: 256
        });

        layer.addTo(this.map);
        this.addLayerToList(file.name, layer, 'raster');
        
        // Fit map to layer bounds
        const bounds = [[georaster.ymin, georaster.xmin], [georaster.ymax, georaster.xmax]];
        this.map.fitBounds(bounds);
    }

    async loadImageFile(file) {
        // For regular images, we'll display them as overlays
        // This is a simplified approach - in production you'd want proper georeferencing
        const url = URL.createObjectURL(file);
        const img = new Image();
        
        return new Promise((resolve, reject) => {
            img.onload = () => {
                // Create a simple overlay at current map bounds
                const bounds = this.map.getBounds();
                const imageOverlay = L.imageOverlay(url, bounds, {
                    opacity: 0.8,
                    interactive: true
                });
                
                imageOverlay.addTo(this.map);
                this.addLayerToList(file.name, imageOverlay, 'image');
                resolve();
            };
            img.onerror = reject;
            img.src = url;
        });
    }

    async loadKML(file) {
        const text = await file.text();
        const parser = new DOMParser();
        const kml = parser.parseFromString(text, 'text/xml');
        
        // Simple KML parsing - in production use a proper KML library
        const placemarks = kml.getElementsByTagName('Placemark');
        const group = L.layerGroup();
        
        for (let placemark of placemarks) {
            const coordinates = placemark.getElementsByTagName('coordinates')[0];
            if (coordinates) {
                const coords = coordinates.textContent.trim().split(' ');
                const latLngs = coords.map(coord => {
                    const [lng, lat] = coord.split(',').map(Number);
                    return [lat, lng];
                });
                
                if (latLngs.length > 1) {
                    L.polyline(latLngs, { color: 'red' }).addTo(group);
                } else if (latLngs.length === 1) {
                    L.marker(latLngs[0]).addTo(group);
                }
            }
        }
        
        group.addTo(this.map);
        this.addLayerToList(file.name, group, 'vector');
        
        // Fit to bounds if possible
        if (group.getLayers().length > 0) {
            this.map.fitBounds(group.getBounds());
        }
    }

    async loadKMZ(file) {
        const zip = new JSZip();
        const contents = await zip.loadAsync(file);
        
        // Look for KML files in the KMZ
        for (let filename in contents.files) {
            if (filename.endsWith('.kml')) {
                const kmlContent = await contents.files[filename].async('text');
                const kmlBlob = new Blob([kmlContent], { type: 'application/vnd.google-earth.kml+xml' });
                const kmlFile = new File([kmlBlob], filename);
                await this.loadKML(kmlFile);
                break;
            }
        }
    }

    async loadGeoJSON(file) {
        const text = await file.text();
        const geojson = JSON.parse(text);
        
        const layer = L.geoJSON(geojson, {
            style: {
                color: '#3388ff',
                weight: 2,
                opacity: 0.8
            },
            onEachFeature: (feature, layer) => {
                if (feature.properties) {
                    const popupContent = Object.entries(feature.properties)
                        .map(([key, value]) => `<b>${key}:</b> ${value}`)
                        .join('<br>');
                    layer.bindPopup(popupContent);
                }
            }
        });
        
        layer.addTo(this.map);
        this.addLayerToList(file.name, layer, 'vector');
        this.map.fitBounds(layer.getBounds());
    }

    addLayerToList(name, layer, type) {
        const layerId = Date.now().toString();
        this.layers.set(layerId, { layer, type, name });
        
        const layersList = document.getElementById('layersList');
        const layerItem = document.createElement('div');
        layerItem.className = 'layer-item';
        layerItem.innerHTML = `
            <span class="layer-name">${name}</span>
            <div class="layer-controls">
                <input type="range" min="0" max="100" value="80" 
                       onchange="viewer.setLayerOpacity('${layerId}', this.value)">
                <button onclick="viewer.removeLayer('${layerId}')">Remove</button>
            </div>
        `;
        
        layersList.appendChild(layerItem);
    }

    setLayerOpacity(layerId, opacity) {
        const layerData = this.layers.get(layerId);
        if (layerData) {
            layerData.layer.setOpacity(opacity / 100);
        }
    }

    removeLayer(layerId) {
        const layerData = this.layers.get(layerId);
        if (layerData) {
            this.map.removeLayer(layerData.layer);
            this.layers.delete(layerId);
            
            // Remove from UI
            const layersList = document.getElementById('layersList');
            const layerItems = layersList.getElementsByClassName('layer-item');
            for (let item of layerItems) {
                if (item.innerHTML.includes(layerId)) {
                    item.remove();
                    break;
                }
            }
        }
    }

    clearAll() {
        this.layers.forEach((layerData, layerId) => {
            this.map.removeLayer(layerData.layer);
        });
        this.layers.clear();
        document.getElementById('layersList').innerHTML = '';
    }

    applyFilters() {
        // Apply CSS filters to raster layers
        const mapPane = document.querySelector('.leaflet-map-pane');
        const { brightness, contrast, saturation } = this.currentFilters;
        
        mapPane.style.filter = `
            brightness(${brightness}%) 
            contrast(${contrast}%) 
            saturate(${saturation}%)
        `;
    }

    resetFilters() {
        this.currentFilters = { brightness: 100, contrast: 100, saturation: 100 };
        
        ['brightness', 'contrast', 'saturation'].forEach(filter => {
            document.getElementById(filter).value = 100;
        });
        
        this.applyFilters();
    }

    toggleMeasure() {
        // Simple distance measurement tool
        if (this.measureControl) {
            this.map.removeControl(this.measureControl);
            this.measureControl = null;
        } else {
            this.measureControl = L.control.measure({
                primaryLengthUnit: 'meters',
                secondaryLengthUnit: 'kilometers'
            });
            this.measureControl.addTo(this.map);
        }
    }

    toggleAreaMeasure() {
        // Area measurement would be implemented similarly
        alert('Area measurement tool - implementation depends on specific requirements');
    }

    exportView() {
        // Export current map view as image
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // This is a simplified export - in production you'd use libraries like leaflet-image
        alert('Export functionality - would generate downloadable image of current view');
    }

    showLoading(message) {
        const loading = document.createElement('div');
        loading.className = 'loading';
        loading.textContent = message;
        loading.id = 'loadingIndicator';
        document.body.appendChild(loading);
    }

    hideLoading() {
        const loading = document.getElementById('loadingIndicator');
        if (loading) {
            loading.remove();
        }
    }
}

// Initialize the application
const viewer = new GeospatialViewer();