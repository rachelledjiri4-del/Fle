// =============================================
// SOLUTION AU BLOCAGE NETLIFY
// =============================================

if (window.performance && window.performance.navigation.type === 2) {
    console.log('🔄 Détection retour navigation - Réinitialisation...');
    window.location.reload();
}

if (window.performance && performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
    console.log('🔄 Retour détecté via Performance API');
    setTimeout(() => {
        if (document.visibilityState === 'visible') {
            window.location.reload();
        }
    }, 100);
}

window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        console.log('🔄 Page restaurée depuis cache - Rechargement...');
        window.location.reload();
    }
});

// =============================================
// FIN DE LA SOLUTION NETLIFY
// =============================================

// Token Mapbox
mapboxgl.accessToken = 'pk.eyJ1IjoiZmxleC1kZXYiLCJhIjoiY21oMWY0dWg1MGE3ODJqcXo3ZmptbXpyayJ9.sJXGt5AdKospydyXfnEXog';

// Variables globales
let map;
let userMarker = null;
let userLocation = null;
let destinationMarker = null;
let routeLayer = null;
const bouakeCoords = [-5.0306, 7.6931];

// === VARIABLES POUR LE SUIVI DE POSITION ===
let watchPositionId = null;
let positionUpdateCount = 0;
let isFirstPosition = true;
let lastUserPosition = null;

// === VARIABLES POUR LE RECALCUL D'ITINÉRAIRE ===
let lastRouteCheckTime = 0;
const ROUTE_CHECK_INTERVAL = 5000;
let currentRouteCoordinates = [];
let routeRecalculationCount = 0;
let currentBestPrice = null;

// === CONFIGURATION DU SOLDE ===
let userBalance = 0;
const CACHE_KEYS = {
    BALANCE: 'userBalance',
    USER_ID: 'currentUserId'
};

// === VARIABLES POUR LE CHAUFFEUR ACCEPTÉ ===
let acceptedDriver = null;
let driverMarker = null;
let driverRouteLayer = null;
let driverPositionUpdateInterval = null;
let isTripActive = false;

// Éléments DOM
const permissionOverlay = document.getElementById('permissionOverlay');
const grantPermissionBtn = document.getElementById('grantPermission');
const denyPermissionBtn = document.getElementById('denyPermission');
const locationBtn = document.getElementById('locationBtn');
const commandBtn = document.getElementById('commandBtn');

// =============================================
// FONCTIONS DU SOLDE
// =============================================

function loadUserBalanceInstantly() {
    const balanceElement = document.getElementById('balanceAmount');
    if (!balanceElement) return;
    
    const cachedBalance = localStorage.getItem(CACHE_KEYS.BALANCE) || '0';
    balanceElement.textContent = cachedBalance + ' F';
    balanceElement.style.opacity = '1';
    
    console.log('💰 Solde instantané depuis cache:', cachedBalance + ' F');
}

// =============================================
// FONCTIONS DE GÉOLOCALISATION
// =============================================

function checkExistingPermission() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) {
            resolve(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            () => {
                console.log('✅ Permission déjà accordée');
                resolve(true);
            },
            (error) => {
                if (error.code === error.PERMISSION_DENIED) {
                    console.log('❌ Permission refusée précédemment');
                    resolve(false);
                } else {
                    resolve(false);
                }
            },
            {
                enableHighAccuracy: false,
                timeout: 1000,
                maximumAge: 60000
            }
        );
    });
}

async function initApp() {
    console.log('🗺️ Initialisation de l\'application carte...');
    
    loadUserBalanceInstantly();
    
    if (!navigator.geolocation) {
        showLocalizationError('Votre navigateur ne supporte pas la géolocalisation');
        initMap();
        return;
    }
    
    const hasPermission = await checkExistingPermission();
    
    if (hasPermission) {
        console.log('🚀 Localisation automatique...');
        getUserLocationAuto();
    } else {
        console.log('🔍 Demande de permission...');
        permissionOverlay.style.display = 'flex';
    }
}

// =============================================
// SUIVI EN TEMPS RÉEL - POINT VERT FIXE SUR LA POSITION
// =============================================

function startRealTimePositionTracking() {
    if (!navigator.geolocation) {
        console.error('❌ Géolocalisation non supportée');
        return;
    }
    
    console.log('📍 Démarrage suivi position - Point vert fixe...');
    
    const options = {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 10000
    };
    
    if (watchPositionId) {
        navigator.geolocation.clearWatch(watchPositionId);
    }
    
    watchPositionId = navigator.geolocation.watchPosition(
        (position) => {
            positionUpdateCount++;
            
            const newUserLocation = [position.coords.longitude, position.coords.latitude];
            const accuracy = position.coords.accuracy;
            
            console.log(`📍 Position ${positionUpdateCount}:`, {
                coords: newUserLocation,
                accuracy: accuracy + 'm'
            });
            
            let hasMoved = true;
            if (lastUserPosition) {
                const distance = calculateDistance(lastUserPosition, newUserLocation);
                if (distance < 5) {
                    hasMoved = false;
                }
            }
            
            userLocation = newUserLocation;
            
            if (isFirstPosition) {
                console.log('🎯 Premier positionnement - Centrage initial');
                initMap(userLocation);
                addUserMarker(userLocation, 'Votre position');
                locationBtn.classList.add('active');
                isFirstPosition = false;
                handleSelectedDestination();
                lastUserPosition = newUserLocation;
            } else if (hasMoved) {
                console.log('🚶 Mouvement détecté - Mise à jour du point vert');
                updateUserMarkerOnMap(newUserLocation);
                lastUserPosition = newUserLocation;
                
                checkAndRecalculateRoute(newUserLocation);
                
                // Mettre à jour la distance avec le chauffeur si présent
                if (acceptedDriver && acceptedDriver.livePosition) {
                    updateDriverDistance(acceptedDriver.livePosition);
                }
            }
        },
        
        (error) => {
            console.error('❌ Erreur suivi position:', error);
        },
        
        options
    );
    
    console.log('✅ Suivi position démarré - Point vert reste fixe sur votre position');
}

function updateUserMarkerOnMap(coordinates) {
    if (!userMarker) {
        addUserMarker(coordinates, 'Votre position');
        return;
    }
    
    userMarker.setLngLat(coordinates);
    
    console.log('📍 Point vert mis à jour à:', coordinates);
}

// =============================================
// FONCTIONS DE RECALCUL D'ITINÉRAIRE
// =============================================

function checkAndRecalculateRoute(currentPosition) {
    const now = Date.now();
    
    if (now - lastRouteCheckTime < ROUTE_CHECK_INTERVAL) {
        return;
    }
    
    lastRouteCheckTime = now;
    
    const selectedDestination = localStorage.getItem('selectedDestination');
    if (!selectedDestination || !userLocation) {
        return;
    }
    
    try {
        const destination = JSON.parse(selectedDestination);
        if (!destination || !destination.coordinates) {
            return;
        }
        
        if (currentRouteCoordinates.length > 0) {
            const distanceToRoute = getDistanceToNearestPointOnRoute(
                currentPosition,
                currentRouteCoordinates
            );
            
            console.log(`📏 Distance à la route: ${distanceToRoute.toFixed(1)}m`);
            
            if (distanceToRoute > 100) {
                console.log('🔄 Utilisateur hors route - Recalcul de l\'itinéraire...');
                routeRecalculationCount++;
                
                calculateAndDrawRoute(currentPosition, destination.coordinates, true);
                
                showStatus('Nouvel itinéraire calculé', 'info');
            }
        } else {
            calculateAndDrawRoute(currentPosition, destination.coordinates, false);
        }
        
    } catch (error) {
        console.error('❌ Erreur vérification route:', error);
    }
}

function getDistanceToNearestPointOnRoute(point, routeCoordinates) {
    if (routeCoordinates.length === 0) {
        return Infinity;
    }
    
    let minDistance = Infinity;
    
    for (let i = 0; i < routeCoordinates.length; i++) {
        const routePoint = routeCoordinates[i];
        const distance = calculateDistance(point, routePoint);
        
        if (distance < minDistance) {
            minDistance = distance;
        }
    }
    
    return minDistance;
}

function calculateDistance(point1, point2) {
    const R = 6371e3;
    const φ1 = point1[1] * Math.PI / 180;
    const φ2 = point2[1] * Math.PI / 180;
    const Δφ = (point2[1] - point1[1]) * Math.PI / 180;
    const Δλ = (point2[0] - point1[0]) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c;
}

// =============================================
// FONCTIONS PRINCIPALES
// =============================================

function getUserLocationAuto() {
    const options = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
        (position) => {
            console.log('📍 Position obtenue automatiquement');
            userLocation = [position.coords.longitude, position.coords.latitude];
            
            initMap(userLocation);
            updateDepartureLocation('Position actuelle');
            addUserMarker(userLocation, 'Votre position');
            locationBtn.classList.add('active');
            
            setTimeout(() => {
                startRealTimePositionTracking();
            }, 500);
            
            handleSelectedDestination();
            
            // NE PAS vérifier automatiquement les chauffeurs acceptés
            // Seulement vérifier si on a des paramètres dans l'URL
            checkIfComingFromChauffeurAcceptation();
        },
        (error) => {
            console.error('Erreur localisation auto:', error);
            initMap();
            updateDepartureLocation('Bouaké (Position par défaut)');
            addUserMarker(bouakeCoords, 'Bouaké');
            
            // Vérifier uniquement si URL contient des paramètres
            checkIfComingFromChauffeurAcceptation();
        },
        options
    );
}

function enableGeolocation() {
    console.log('👤 Utilisateur clique sur Autoriser');
    
    const options = {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
    };

    permissionOverlay.style.display = 'none';

    navigator.geolocation.getCurrentPosition(
        (position) => {
            console.log('🎉 Permission accordée définitivement');
            userLocation = [position.coords.longitude, position.coords.latitude];
            
            initMap(userLocation);
            updateDepartureLocation('Position actuelle');
            addUserMarker(userLocation, 'Votre position');
            locationBtn.classList.add('active');
            
            setTimeout(() => {
                startRealTimePositionTracking();
            }, 500);
            
            showSuccess('Localisation activée !');
            handleSelectedDestination();
        },
        (error) => {
            console.error('Erreur après autorisation:', error);
            initMap();
            updateDepartureLocation('Bouaké (Position par défaut)');
            addUserMarker(bouakeCoords, 'Bouaké');
            
            if (error.code === error.PERMISSION_DENIED) {
                showLocalizationError('Vous avez refusé la localisation');
            } else {
                showLocalizationError('Erreur de localisation');
            }
        },
        options
    );
}

function disableGeolocation() {
    console.log('👤 Utilisateur refuse la localisation');
    permissionOverlay.style.display = 'none';
    initMap();
    updateDepartureLocation('Bouaké (Position par défaut)');
    addUserMarker(bouakeCoords, 'Bouaké');
    showLocalizationError('Localisation désactivée');
}

function initMap(center = bouakeCoords) {
    if (map) return;
    
    console.log('🗺️ Initialisation de la carte...');
    
    map = new mapboxgl.Map({
        container: 'map',
        style: 'mapbox://styles/mapbox/streets-v11',
        center: center,
        zoom: center === bouakeCoords ? 12 : 15,
        pitch: 0,
        bearing: 0,
        antialias: true,
        interactive: true
    });

    map.addControl(new mapboxgl.NavigationControl());

    map.on('load', function() {
        console.log('✅ Carte chargée');
        // NE PAS vérifier automatiquement les chauffeurs acceptés ici
    });
}

function handleSelectedDestination() {
    const selectedDestination = localStorage.getItem('selectedDestination');
    
    if (selectedDestination) {
        const destination = JSON.parse(selectedDestination);
        console.log('📍 Destination chargée depuis localStorage:', destination.name);
        
        updateArrivalLocation(destination.name);
        addDestinationMarker(destination.coordinates, destination.name);
        
        if (userLocation) {
            calculateAndDrawRoute(userLocation, destination.coordinates, false);
        } else {
            calculateAndDrawRoute(bouakeCoords, destination.coordinates, false);
        }
    } else {
        console.log('ℹ️ Aucune destination sélectionnée');
    }
}

function updateDepartureLocation(locationName) {
    const departureElement = document.querySelector('.route-point:first-child .point-name');
    if (departureElement) {
        departureElement.textContent = locationName;
    }
}

function updateArrivalLocation(locationName) {
    const arrivalElement = document.querySelector('.route-point:nth-child(2) .point-name');
    if (arrivalElement) {
        arrivalElement.textContent = locationName;
    }
}

function addUserMarker(coordinates, locationName) {
    if (userMarker) {
        userMarker.remove();
    }
    
    const el = document.createElement('div');
    el.className = 'user-marker';
    el.style.width = '24px';
    el.style.height = '24px';
    el.style.background = '#2E8B57';
    el.style.border = '3px solid white';
    el.style.borderRadius = '50%';
    el.style.boxShadow = '0 0 0 3px #2E8B57, 0 0 15px rgba(46, 139, 87, 0.5)';
    
    userMarker = new mapboxgl.Marker({
        element: el,
        anchor: 'center'
    })
    .setLngLat(coordinates)
    .addTo(map);
}

function addDestinationMarker(coordinates, name) {
    if (destinationMarker) {
        destinationMarker.remove();
    }
    
    const el = document.createElement('div');
    el.className = 'destination-marker';
    el.style.width = '24px';
    el.style.height = '24px';
    el.style.background = '#FF6B35';
    el.style.border = '3px solid white';
    el.style.borderRadius = '50%';
    el.style.boxShadow = '0 0 0 3px #FF6B35, 0 0 15px rgba(255, 107, 53, 0.5)';
    
    destinationMarker = new mapboxgl.Marker({
        element: el,
        anchor: 'center'
    })
    .setLngLat(coordinates)
    .addTo(map);
}

async function calculateAndDrawRoute(start, end, isRecalculation = false) {
    try {
        console.log('🔄 Calcul de l\'itinéraire avec le prix le plus bas...');
        
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start[0]},${start[1]};${end[0]},${end[1]}?geometries=geojson&alternatives=true&access_token=${mapboxgl.accessToken}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.routes && data.routes.length > 0) {
            const sortedRoutes = data.routes.sort((a, b) => a.distance - b.distance);
            const bestRoute = sortedRoutes[0];
            
            console.log(`📊 ${data.routes.length} itinéraires disponibles, sélection du plus court`);
            console.log(`🏆 Itinéraire sélectionné: ${(bestRoute.distance / 1000).toFixed(2)} km`);
            
            currentRouteCoordinates = bestRoute.geometry.coordinates;
            
            drawRouteOnMap(bestRoute.geometry);
            
            const price = calculatePriceFromRoute(bestRoute);
            
            if (isRecalculation && currentBestPrice !== null) {
                console.log(`💰 Comparaison prix: Actuel ${currentBestPrice}F vs Nouveau ${price}F`);
                
                if (price < currentBestPrice) {
                    console.log('✅ Nouveau prix plus bas, mise à jour');
                    currentBestPrice = price;
                    updateRouteInfo(bestRoute, price);
                } else {
                    console.log('⏭️ Ancien prix plus bas, on garde');
                    updatePriceDisplay(currentBestPrice);
                }
            } else {
                currentBestPrice = price;
                updateRouteInfo(bestRoute, price);
            }
            
            console.log(`💰 Prix fixé à: ${currentBestPrice}F`);
            
        } else {
            throw new Error('Aucun itinéraire trouvé');
        }
    } catch (error) {
        console.error('Erreur itinéraire:', error);
        drawStraightLine(start, end);
        const straightDistance = calculateDistance(start, end) / 1000;
        const price = calculatePrice(straightDistance, 0);
        
        if (!currentBestPrice || price < currentBestPrice) {
            currentBestPrice = price;
        }
        updatePriceDisplay(currentBestPrice);
    }
}

function calculatePriceFromRoute(route) {
    const distanceInKm = route.distance / 1000;
    const durationInMinutes = Math.round(route.duration / 60);
    
    return calculatePrice(distanceInKm, durationInMinutes);
}

function calculatePrice(distanceInKm, durationInMinutes) {
    const pricePerKm = 150;
    const basePrice = 200;
    const pricePerMinute = 10;
    
    let price = basePrice + (distanceInKm * pricePerKm);
    price += durationInMinutes * pricePerMinute;
    price = Math.ceil(price / 50) * 50;
    price = Math.max(price, 200);
    
    return price;
}

function drawRouteOnMap(routeGeometry) {
    if (routeLayer) {
        if (map.getSource('route')) {
            map.removeLayer('route');
            map.removeSource('route');
        }
    }
    
    map.addSource('route', {
        type: 'geojson',
        data: {
            type: 'Feature',
            properties: {},
            geometry: routeGeometry
        }
    });
    
    map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
            'line-join': 'round',
            'line-cap': 'round'
        },
        paint: {
            'line-color': '#FF6B35',
            'line-width': 6,
            'line-opacity': 0.9
        }
    });
    
    routeLayer = 'route';
}

function drawStraightLine(start, end) {
    if (routeLayer) {
        if (map.getSource('route')) {
            map.removeLayer('route');
            map.removeSource('route');
        }
    }
    
    map.addSource('route', {
        type: 'geojson',
        data: {
            type: 'Feature',
            properties: {},
            geometry: {
                type: 'LineString',
                coordinates: [start, end]
            }
        }
    });
    
    map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
            'line-join': 'round',
            'line-cap': 'round'
        },
        paint: {
            'line-color': '#FF6B35',
            'line-width': 6,
            'line-opacity': 0.8,
            'line-dasharray': [2, 2]
        }
    });
    
    routeLayer = 'route';
}

// =============================================
// SYSTÈME DE PRIX PAR KILOMÈTRE AVEC PRIX LE PLUS BAS
// =============================================

function updateRouteInfo(route, price) {
    const duration = Math.round(route.duration / 60);
    const distance = (route.distance / 1000).toFixed(1);
    
    const durationElement = document.querySelector('.duration-time');
    if (durationElement) {
        durationElement.textContent = `${duration} min`;
    }
    
    updatePriceDisplay(price);
    
    console.log(`📊 Itinéraire sélectionné: ${distance}km, ${duration}min, ${price}F (prix le plus bas)`);
}

function updatePriceDisplay(price) {
    const priceElement = document.querySelector('.price-amount');
    if (priceElement) {
        localStorage.setItem('selectedRoutePrice', price.toString());
        
        priceElement.textContent = `${price} F`;
        priceElement.style.fontWeight = 'bold';
        priceElement.style.color = '#2E8B57';
    }
}

function getCurrentPrice() {
    const storedPrice = localStorage.getItem('selectedRoutePrice');
    if (storedPrice) {
        return parseInt(storedPrice);
    }
    
    const priceElement = document.querySelector('.price-amount');
    if (priceElement && priceElement.textContent) {
        const priceText = priceElement.textContent.replace(' F', '');
        return parseInt(priceText) || 200;
    }
    return 200;
}

function centerOnUser() {
    if (userLocation) {
        map.flyTo({
            center: userLocation,
            zoom: 16,
            essential: true,
            duration: 1000
        });
        
        showStatus('Carte recentrée sur votre position', 'success');
    } else {
        getUserLocationAuto();
    }
}

function showSuccess(message) {
    showStatus(message, 'success');
}

function showLocalizationError(message) {
    showStatus(message, 'error');
}

function showStatus(message, type) {
    let statusEl = document.getElementById('statusMessage');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'statusMessage';
        statusEl.className = 'status-message';
        document.body.appendChild(statusEl);
    }
    
    statusEl.textContent = message;
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';
    
    setTimeout(() => {
        statusEl.style.display = 'none';
    }, 3000);
}

// =============================================
// CORRECTION : GESTION DU CHAUFFEUR ACCEPTÉ
// =============================================

function checkIfComingFromChauffeurAcceptation() {
    console.log('🔍 Vérification si on vient d\'une acceptation chauffeur...');
    
    // Vérifier UNIQUEMENT les paramètres URL
    const urlParams = new URLSearchParams(window.location.search);
    const driverId = urlParams.get('driverId');
    const orderId = urlParams.get('orderId');
    const driverName = urlParams.get('driverName');
    const driverVehicle = urlParams.get('driverVehicle');
    const driverRating = urlParams.get('driverRating');
    
    console.log('📋 Paramètres URL:', { driverId, orderId, driverName, driverVehicle, driverRating });
    
    // Si pas de paramètres URL, NE RIEN FAIRE
    if (!driverId || !orderId) {
        console.log('ℹ️ Pas de chauffeur dans l\'URL - État normal');
        return false;
    }
    
    console.log('🚗 Chauffeur accepté détecté depuis URL - Redirection depuis ChauffeursDisponibles');
    
    // Sauvegarder les données
    const tripData = {
        orderId: orderId,
        driverId: driverId,
        driverName: decodeURIComponent(driverName || "Chauffeur FLEX"),
        driverVehicle: decodeURIComponent(driverVehicle || "Moto"),
        driverRating: parseFloat(driverRating) || 4.5,
        status: 'accepted',
        acceptedAt: new Date().toISOString()
    };
    
    localStorage.setItem('acceptedDriver', JSON.stringify(tripData));
    
    // Nettoyer l'URL (IMPORTANT !)
    window.history.replaceState({}, document.title, window.location.pathname);
    
    // Afficher les informations du chauffeur
    showDriverInfoFromData(tripData);
    
    return true;
}

function showDriverInfoFromData(tripData) {
    console.log('🖥️ Affichage infos chauffeur depuis redirection:', tripData);
    
    acceptedDriver = {
        id: tripData.driverId,
        orderId: tripData.orderId,
        name: tripData.driverName,
        vehicle: tripData.driverVehicle,
        rating: tripData.driverRating,
        status: 'coming'
    };
    
    // Créer et afficher la bannière d'information
    createDriverInfoPanel();
    
    // Charger la position initiale du chauffeur
    loadDriverInitialPosition();
    
    // Changer le bouton commander en "Appeler le chauffeur"
    updateCommandButtonForDriver();
    
    // Afficher le bouton annuler
    showCancelButton();
    
    isTripActive = true;
    
    // Démarrer le suivi en temps réel du chauffeur
    startDriverPositionTracking();
}

function createDriverInfoPanel() {
    console.log('🎨 Création bannière chauffeur...');
    
    // Supprimer l'ancienne bannière si elle existe
    const oldPanel = document.getElementById('driverInfoPanel');
    if (oldPanel) oldPanel.remove();
    
    // Créer la nouvelle bannière
    const panel = document.createElement('div');
    panel.id = 'driverInfoPanel';
    panel.className = 'driver-info-panel';
    
    panel.innerHTML = `
        <div class="driver-panel-header">
            <div class="driver-avatar">
                <i class="fas fa-motorcycle"></i>
            </div>
            <div class="driver-info">
                <div class="driver-name">${acceptedDriver.name}</div>
                <div class="driver-details">
                    <span class="vehicle-type">${acceptedDriver.vehicle}</span>
                    <span class="driver-rating">${acceptedDriver.rating} ★</span>
                </div>
            </div>
        </div>
        <div class="driver-stats">
            <div class="stat-item">
                <i class="fas fa-road"></i>
                <div class="stat-info">
                    <div class="stat-value" id="driverDistance">-- m</div>
                    <div class="stat-label">Distance</div>
                </div>
            </div>
            <div class="stat-item">
                <i class="fas fa-clock"></i>
                <div class="stat-info">
                    <div class="stat-value" id="driverTime">-- min</div>
                    <div class="stat-label">Temps estimé</div>
                </div>
            </div>
            <div class="stat-item">
                <i class="fas fa-map-marker-alt"></i>
                <div class="stat-info">
                    <div class="stat-value" id="driverStatus">En route</div>
                    <div class="stat-label">Statut</div>
                </div>
            </div>
        </div>
    `;
    
    // Ajouter la bannière au DOM
    const mapContainer = document.getElementById('map');
    if (mapContainer) {
        mapContainer.parentNode.insertBefore(panel, mapContainer.nextSibling);
    } else {
        document.body.appendChild(panel);
    }
    
    // Animation d'apparition
    setTimeout(() => {
        panel.style.opacity = '1';
        panel.style.transform = 'translateY(0)';
    }, 100);
    
    console.log('✅ Bannière chauffeur créée');
}

function loadDriverInitialPosition() {
    if (!acceptedDriver || !userLocation) {
        console.log('⏳ En attente position utilisateur pour charger chauffeur...');
        return;
    }
    
    // Position initiale du chauffeur (simulée)
    const driverCoords = [
        userLocation[0] + 0.005, // 500m à l'est
        userLocation[1] + 0.005  // 500m au nord
    ];
    
    acceptedDriver.livePosition = driverCoords;
    
    // Ajouter le marqueur du chauffeur
    addDriverMarker(driverCoords);
    
    // Tracer la route bleue
    drawDriverToUserRoute(driverCoords, userLocation);
    
    // Calculer et afficher la distance
    updateDriverDistance(driverCoords);
}

function addDriverMarker(coordinates) {
    if (driverMarker) {
        driverMarker.remove();
    }
    
    const el = document.createElement('div');
    el.className = 'driver-marker';
    el.style.width = '24px';
    el.style.height = '24px';
    el.style.background = '#007BFF';
    el.style.border = '3px solid white';
    el.style.borderRadius = '50%';
    el.style.boxShadow = '0 0 0 4px #007BFF, 0 0 15px rgba(0, 123, 255, 0.5)';
    
    driverMarker = new mapboxgl.Marker({
        element: el,
        anchor: 'center'
    })
    .setLngLat(coordinates)
    .addTo(map);
    
    console.log('📍 Marqueur chauffeur ajouté à:', coordinates);
}

function drawDriverToUserRoute(driverCoords, userCoords) {
    // Supprimer l'ancienne route
    if (driverRouteLayer && map.getSource(driverRouteLayer)) {
        map.removeLayer(driverRouteLayer);
        map.removeSource(driverRouteLayer);
    }
    
    try {
        // Tracer la ligne bleue
        map.addSource('driver-route', {
            type: 'geojson',
            data: {
                type: 'Feature',
                properties: {},
                geometry: {
                    type: 'LineString',
                    coordinates: [driverCoords, userCoords]
                }
            }
        });
        
        map.addLayer({
            id: 'driver-route',
            type: 'line',
            source: 'driver-route',
            layout: {
                'line-join': 'round',
                'line-cap': 'round'
            },
            paint: {
                'line-color': '#007BFF',
                'line-width': 6,
                'line-opacity': 0.8
            }
        });
        
        driverRouteLayer = 'driver-route';
        console.log('🛣️ Route bleue tracée');
        
    } catch (error) {
        console.error('Erreur traçage route chauffeur:', error);
    }
}

function updateDriverDistance(driverCoords) {
    if (!userLocation) return;
    
    const distance = calculateDistance(userLocation, driverCoords);
    const time = Math.round(distance / 250); // Estimation: 250m/min = 15km/h
    
    // Mettre à jour l'affichage
    const distanceElement = document.getElementById('driverDistance');
    const timeElement = document.getElementById('driverTime');
    const statusElement = document.getElementById('driverStatus');
    
    if (distanceElement) {
        if (distance < 1000) {
            distanceElement.textContent = `${Math.round(distance)} m`;
        } else {
            distanceElement.textContent = `${(distance / 1000).toFixed(1)} km`;
        }
    }
    
    if (timeElement) {
        timeElement.textContent = `${time} min`;
    }
    
    if (statusElement) {
        if (distance < 10) {
            statusElement.textContent = 'Arrivé';
            statusElement.style.color = '#2E8B57';
        } else if (distance < 100) {
            statusElement.textContent = 'Très proche';
            statusElement.style.color = '#3CB371';
        } else {
            statusElement.textContent = 'En route';
            statusElement.style.color = '#007BFF';
        }
    }
    
    // Mettre à jour la position du marqueur
    if (driverMarker && driverCoords) {
        driverMarker.setLngLat(driverCoords);
    }
}

function startDriverPositionTracking() {
    console.log('📍 Démarrage suivi position chauffeur...');
    
    // Simuler le mouvement du chauffeur
    if (driverPositionUpdateInterval) {
        clearInterval(driverPositionUpdateInterval);
    }
    
    driverPositionUpdateInterval = setInterval(() => {
        if (!acceptedDriver || !userLocation) return;
        
        // Simuler un mouvement vers l'utilisateur
        if (acceptedDriver.livePosition) {
            const currentPos = acceptedDriver.livePosition;
            const targetPos = userLocation;
            
            // Réduire la distance de 10% chaque mise à jour
            const newLng = currentPos[0] + (targetPos[0] - currentPos[0]) * 0.1;
            const newLat = currentPos[1] + (targetPos[1] - currentPos[1]) * 0.1;
            
            const newPos = [newLng, newLat];
            acceptedDriver.livePosition = newPos;
            
            // Mettre à jour l'affichage
            updateDriverDistance(newPos);
            
            // Mettre à jour la route
            drawDriverToUserRoute(newPos, userLocation);
        }
    }, 3000);
}

function updateCommandButtonForDriver() {
    if (!commandBtn) return;
    
    // Changer le texte et l'icône
    commandBtn.innerHTML = '<i class="fas fa-phone"></i> APPELER LE CHAUFFEUR';
    commandBtn.classList.add('appeler');
    
    // Sauvegarder l'action originale
    window.originalCommandAction = commandBtn.onclick;
    
    // Changer l'action
    commandBtn.onclick = callDriver;
    
    console.log('📞 Bouton changé en "Appeler le chauffeur"');
}

function showCancelButton() {
    // Créer le bouton annuler s'il n'existe pas
    let cancelContainer = document.getElementById('cancelTripContainer');
    let cancelBtn = document.getElementById('cancelTripBtn');
    
    if (!cancelContainer) {
        cancelContainer = document.createElement('div');
        cancelContainer.id = 'cancelTripContainer';
        cancelContainer.className = 'cancel-trip-container';
        cancelContainer.innerHTML = `
            <button class="cancel-trip-btn" id="cancelTripBtn">
                <i class="fas fa-times"></i>
                Annuler la course
            </button>
        `;
        
        // Ajouter au DOM
        const commandContainer = document.querySelector('.command-btn-container');
        if (commandContainer) {
            commandContainer.parentNode.insertBefore(cancelContainer, commandContainer.nextSibling);
        } else {
            document.body.appendChild(cancelContainer);
        }
        
        cancelBtn = document.getElementById('cancelTripBtn');
    }
    
    // Afficher le bouton
    cancelContainer.style.display = 'block';
    
    // Ajouter l'événement
    if (cancelBtn) {
        cancelBtn.onclick = showCancelConfirmation;
    }
}

function showCancelConfirmation() {
    console.log('❌ Demande d\'annulation de course');
    
    // Créer la modal de confirmation
    let modal = document.getElementById('cancelConfirmationModal');
    
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'cancelConfirmationModal';
        modal.className = 'confirmation-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3>Annuler la course ?</h3>
                <p>Êtes-vous sûr de vouloir annuler cette course ?</p>
                <div class="modal-buttons">
                    <button class="btn-secondary" id="cancelNo">Non, continuer</button>
                    <button class="btn-primary" id="cancelYes">Oui, annuler</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Ajouter les événements
        document.getElementById('cancelNo').onclick = () => {
            modal.style.display = 'none';
        };
        
        document.getElementById('cancelYes').onclick = cancelTrip;
    }
    
    // Afficher la modal
    modal.style.display = 'flex';
}

async function cancelTrip() {
    console.log('🔄 Annulation de la course...');
    
    try {
        const tripData = JSON.parse(localStorage.getItem('acceptedDriver') || '{}');
        
        // Mettre à jour le statut dans Firestore
        if (window.db && tripData.orderId) {
            await window.db.collection('commandes').doc(tripData.orderId).update({
                status: 'cancelled_by_user',
                cancelledAt: new Date(),
                cancelledReason: 'Annulé par l\'utilisateur'
            });
            
            // Supprimer la réponse du chauffeur
            const responseId = `${tripData.orderId}_${tripData.driverId}`;
            await window.db.collection('reponses_commandes').doc(responseId).delete();
        }
        
        // Afficher le message
        showStatus('✅ Course annulée', 'success');
        
        // Réinitialiser l'interface
        resetAfterCancellation();
        
        // Fermer la modal
        const modal = document.getElementById('cancelConfirmationModal');
        if (modal) modal.style.display = 'none';
        
    } catch (error) {
        console.error('❌ Erreur annulation:', error);
        showStatus('Erreur lors de l\'annulation', 'error');
        
        // Réinitialiser quand même
        resetAfterCancellation();
    }
}

function resetAfterCancellation() {
    console.log('🧹 Réinitialisation après annulation...');
    
    // Arrêter le suivi
    if (driverPositionUpdateInterval) {
        clearInterval(driverPositionUpdateInterval);
        driverPositionUpdateInterval = null;
    }
    
    // Supprimer les éléments d'affichage
    const panel = document.getElementById('driverInfoPanel');
    if (panel) panel.remove();
    
    const cancelContainer = document.getElementById('cancelTripContainer');
    if (cancelContainer) cancelContainer.remove();
    
    // Supprimer les marqueurs et routes
    if (driverMarker) {
        driverMarker.remove();
        driverMarker = null;
    }
    
    if (driverRouteLayer && map.getSource(driverRouteLayer)) {
        map.removeLayer(driverRouteLayer);
        map.removeSource(driverRouteLayer);
        driverRouteLayer = null;
    }
    
    // Rétablir le bouton commande original
    if (commandBtn && window.originalCommandAction) {
        commandBtn.innerHTML = '<i class="fas fa-motorcycle"></i> COMMANDER';
        commandBtn.classList.remove('appeler');
        commandBtn.onclick = window.originalCommandAction;
    }
    
    // Supprimer les données
    localStorage.removeItem('acceptedDriver');
    acceptedDriver = null;
    isTripActive = false;
    
    // Recharger la destination si elle existe
    setTimeout(() => {
        handleSelectedDestination();
    }, 500);
}

function callDriver() {
    if (!acceptedDriver) {
        showStatus('Aucun chauffeur disponible', 'error');
        return;
    }
    
    // Simuler un appel
    console.log('📞 Appel du chauffeur:', acceptedDriver.name);
    showStatus(`Appel de ${acceptedDriver.name}...`, 'info');
}

// =============================================
// COMMANDE (CODE ORIGINAL)
// =============================================

commandBtn.addEventListener('click', function() {
    console.log('🟡 Bouton COMMANDER cliqué');
    
    // Si un chauffeur est déjà accepté, ne pas permettre de commander
    if (acceptedDriver) {
        console.log('ℹ️ Une course est déjà en cours');
        return;
    }
    
    if (!userLocation) {
        console.log('🔴 Erreur: Pas de localisation utilisateur');
        showStatus('Localisation requise pour commander', 'error');
        return;
    }
    
    const selectedDestination = localStorage.getItem('selectedDestination');
    console.log('📋 Destination dans localStorage:', selectedDestination);
    
    if (!selectedDestination) {
        console.log('🔴 Erreur: Pas de destination sélectionnée');
        showStatus('Veuillez d\'abord sélectionner une destination', 'error');
        return;
    }
    
    const destination = JSON.parse(selectedDestination);
    console.log('📍 Destination parsée:', destination);
    
    if (!destination || !destination.coordinates) {
        console.log('🔴 Erreur: Destination invalide');
        showStatus('Destination invalide', 'error');
        return;
    }
    
    const currentPrice = getCurrentPrice();
    console.log('💰 Prix récupéré (le plus bas):', currentPrice);
    
    const courseData = {
        userLocation: userLocation,
        destination: destination,
        price: currentPrice,
        timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('currentCourse', JSON.stringify(courseData));
    console.log('💾 Données de course sauvegardées:', courseData);
    
    const successMessage = `Course vers ${destination.name} - ${currentPrice} F`;
    console.log('✅ ' + successMessage);
    showStatus(successMessage + ' - Recherche des chauffeurs...', 'success');
    
    setTimeout(() => {
        console.log('🎯 Redirection vers ChauffeursDisponibles.html');
        window.location.href = 'ChauffeursDisponibles.html';
    }, 1500);
});

// =============================================
// ÉVÉNEMENTS ET INITIALISATION
// =============================================

grantPermissionBtn.addEventListener('click', enableGeolocation);
denyPermissionBtn.addEventListener('click', disableGeolocation);
locationBtn.addEventListener('click', centerOnUser);

console.log('🚀 Démarrage de FlexCarte...');
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM chargé - Initialisation de l\'app');
    initApp();
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

window.addEventListener('beforeunload', function() {
    if (watchPositionId) {
        navigator.geolocation.clearWatch(watchPositionId);
        watchPositionId = null;
    }
    
    if (driverPositionUpdateInterval) {
        clearInterval(driverPositionUpdateInterval);
        driverPositionUpdateInterval = null;
    }
});

// Charger le prix sauvegardé au démarrage
window.addEventListener('load', function() {
    const savedPrice = localStorage.getItem('selectedRoutePrice');
    if (savedPrice) {
        const priceElement = document.querySelector('.price-amount');
        if (priceElement) {
            priceElement.textContent = `${savedPrice} F`;
        }
    }
});