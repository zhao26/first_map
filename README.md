# Geospatial Image Viewer

A web-based application for loading, visualizing, and processing geospatial images and data.

## Features

- **Multi-format Support**: Load GeoTIFF, KML, KMZ, GeoJSON, and standard image files
- **Interactive Map**: Pan, zoom, and explore geospatial data with Leaflet
- **Layer Management**: Add, remove, and control opacity of multiple layers
- **Image Processing**: Real-time brightness, contrast, and saturation adjustments
- **Analysis Tools**: Distance and area measurement capabilities
- **Export Functionality**: Save current map views
- **Responsive Design**: Works on desktop and mobile devices

## Supported File Formats

- **Raster Images**: GeoTIFF (.tif, .tiff), JPEG (.jpg), PNG (.png)
- **Vector Data**: KML (.kml), KMZ (.kmz), GeoJSON (.geojson)

## Quick Start

1. Open `index.html` in a modern web browser
2. Click "Choose Files" to select geospatial files
3. Click "Load Images" to add them to the map
4. Use the sidebar controls to manage layers and apply processing

## Deployment

### Local Development
Simply open `index.html` in your browser - no server required for basic functionality.

### Web Server Deployment
For production deployment, serve the files through any web server:

```bash
# Using Python's built-in server
python -m http.server 8000

# Using Node.js http-server
npx http-server

# Using PHP
php -S localhost:8000
```

### Static Hosting
Deploy to any static hosting service:
- GitHub Pages
- Netlify
- Vercel
- AWS S3 + CloudFront

## Browser Compatibility

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Dependencies

All dependencies are loaded via CDN:
- Leaflet 1.9.4 (mapping library)
- GeoRaster (GeoTIFF support)
- JSZip (KMZ file handling)

## Usage Examples

### Loading GeoTIFF Files
1. Select one or more .tif/.tiff files
2. Click "Load Images"
3. The map will automatically zoom to fit the imagery
4. Adjust opacity and filters as needed

### Working with KML/KMZ
1. Load KML or KMZ files containing vector data
2. Features will be displayed with popups showing attributes
3. Use layer controls to manage visibility

### Image Processing
- Use the brightness slider to lighten/darken imagery
- Adjust contrast to enhance feature visibility
- Modify saturation for better color representation
- Click "Reset Filters" to return to original appearance

## Limitations

- Large files may take time to process
- Some advanced GeoTIFF features may not be fully supported
- KML parsing is simplified (complex geometries may not render perfectly)
- Export functionality requires additional implementation for production use

## Future Enhancements

- Advanced raster analysis tools
- Support for more file formats (Shapefile, GeoPackage)
- Cloud-optimized GeoTIFF (COG) streaming
- Advanced measurement and annotation tools
- User authentication and data persistence