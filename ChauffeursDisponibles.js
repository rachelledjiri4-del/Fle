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

if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.getRegistrations().then(function(registrations) {
            for(let registration of registrations) {
                registration.unregister();
            }
        });
    });
}

window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        console.log('🔄 Page restaurée depuis cache - Rechargement...');
        window.location.reload();
    }
});

document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        sessionStorage.removeItem('navigated');
    }, 100);
});

// =============================================
// FIN DE LA SOLUTION NETLIFY
// =============================================

// Récupérer les données de course depuis localStorage
function getCourseData() {
    const courseData = localStorage.getItem('currentCourse');
    if (courseData) {
        return JSON.parse(courseData);
    }
    return null;
}

// Variables globales
let userLocation = null;
let availableDrivers = [];
let currentPrice = 0;
let basePrice = 0;
let canDecrease = false;
let orderId = null;
let responsesUnsubscribe = null;

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚗 Page chauffeurs disponibles démarrée');
    
    // Initialiser le prix depuis les données de course
    initPrice();
    
    // Récupérer la position utilisateur
    getUserLocation();
    
    // Initialiser les événements
    initEvents();
});

function initPrice() {
    const courseData = getCourseData();
    if (courseData && courseData.price) {
        currentPrice = courseData.price;
        basePrice = courseData.price;
        
        // Déterminer si on peut diminuer selon les règles
        updateDecreasePermission();
        
        updatePriceDisplay();
        console.log('💰 Prix initialisé:', currentPrice);
    } else {
        currentPrice = 500;
        basePrice = 500;
        
        // Déterminer si on peut diminuer selon les règles
        updateDecreasePermission();
        
        updatePriceDisplay();
    }
}

// Fonction pour déterminer si on peut diminuer selon les règles
function updateDecreasePermission() {
    // RÈGLES:
    // 1. Si prix entre 150 et 350: CANNOT decrease (canDecrease = false)
    // 2. Si prix >= 400: CAN decrease jusqu'à 100F (minimum 100F)
    
    if (currentPrice >= 150 && currentPrice <= 350) {
        canDecrease = false;
        console.log('🔒 Prix entre 150-350F: Diminution désactivée');
    } else if (currentPrice >= 400) {
        canDecrease = true;
        console.log('🔓 Prix >= 400F: Diminution activée');
    } else {
        canDecrease = false;
    }
}

function updatePriceDisplay() {
    const priceElement = document.getElementById('currentPrice');
    const decreaseBtn = document.getElementById('decreasePrice');
    const increaseBtn = document.getElementById('increasePrice');
    const driversCount = document.getElementById('driversCount');
    
    if (priceElement) {
        priceElement.textContent = currentPrice;
        
        // Ajouter une indication visuelle si diminution désactivée
        if (currentPrice >= 150 && currentPrice <= 350) {
            priceElement.style.color = '#ff6b6b'; // Rouge pour indiquer blocage
            priceElement.title = 'Diminution désactivée pour ce prix';
        } else if (currentPrice >= 400) {
            priceElement.style.color = '#2E8B57'; // Vert normal
            priceElement.title = 'Diminution possible jusqu\'à 100F';
        } else {
            priceElement.style.color = '#FF6B35'; // Orange normal
            priceElement.title = '';
        }
    }
    
    if (decreaseBtn) {
        // Vérifier les conditions pour désactiver le bouton
        const isDisabled = !canDecrease || currentPrice <= 100;
        
        decreaseBtn.disabled = isDisabled;
        
        // Ajouter un tooltip explicatif
        if (currentPrice >= 150 && currentPrice <= 350) {
            decreaseBtn.title = 'Diminution désactivée pour les prix entre 150F et 350F';
        } else if (currentPrice <= 100) {
            decreaseBtn.title = 'Minimum 100F atteint';
        } else {
            decreaseBtn.title = 'Diminuer de 100F';
        }
        
        // Style visuel différent si désactivé
        if (isDisabled) {
            decreaseBtn.style.opacity = '0.5';
            decreaseBtn.style.cursor = 'not-allowed';
        } else {
            decreaseBtn.style.opacity = '1';
            decreaseBtn.style.cursor = 'pointer';
        }
    }
    
    if (increaseBtn) {
        // Toujours activer le bouton d'augmentation
        increaseBtn.disabled = false;
        increaseBtn.title = 'Augmenter de 100F';
        increaseBtn.style.opacity = '1';
        increaseBtn.style.cursor = 'pointer';
    }
    
    if (driversCount) {
        driversCount.textContent = availableDrivers.length;
    }
}

// Modifie la fonction getUserLocation() pour utiliser les données de course :
function getUserLocation() {
    const courseData = getCourseData();
    
    if (courseData && courseData.userLocation) {
        // Utiliser la position depuis les données de course
        userLocation = {
            lat: courseData.userLocation[1], // [lng, lat] -> {lat, lng}
            lng: courseData.userLocation[0]
        };
        console.log('📍 Position depuis course:', userLocation);
        startRealTimeDriverListener();
    } else if (navigator.geolocation) {
        // Sinon, utiliser la géolocalisation
        navigator.geolocation.getCurrentPosition(
            // Succès
            (position) => {
                userLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                console.log('📍 Position utilisateur:', userLocation);
                startRealTimeDriverListener();
            },
            // Erreur
            (error) => {
                console.error('❌ Erreur géolocalisation:', error);
                userLocation = { lat: 7.6931, lng: -5.0306 };
                startRealTimeDriverListener();
                showStatus('Utilisation de la position par défaut', 'info');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 30000
            }
        );
    } else {
        console.error('❌ Géolocalisation non supportée');
        userLocation = { lat: 7.6931, lng: -5.0306 };
        startRealTimeDriverListener();
    }
}

// FONCTION PRINCIPALE - Écoute en temps réel des chauffeurs EN LIGNE
function startRealTimeDriverListener() {
    showLoading(true);
    
    console.log('🔍 Démarrage écoute temps réel des chauffeurs EN LIGNE...');
    
    // Démarrer l'écoute en temps réel sur la collection "chauffeurs_en_ligne"
    db.collection('chauffeurs_en_ligne')
        .onSnapshot(
            // Succès - Mise à jour en temps réel
            (snapshot) => {
                availableDrivers = [];
                
                snapshot.forEach((doc) => {
                    const driverData = doc.data();
                    const driverId = doc.id;
                    
                    console.log('🚗 Chauffeur en ligne trouvé:', driverData.nom || driverData.prenom);
                    
                    // Simuler une position aléatoire dans un rayon de 500m
                    const driverPosition = generateRandomPosition(userLocation, 500);
                    const distance = calculateDistance(userLocation, driverPosition);
                    
                    // Utiliser les données du chauffeur
                    const driverInfo = {
                        id: driverId,
                        name: driverData.nom || driverData.prenom || "Chauffeur FLEX",
                        phone: driverData.telephone || "Non renseigné",
                        vehicle: driverData.vehicleType || "Moto",
                        matricule: driverData.matricule || "Non renseigné",
                        rating: driverData.note || 4.5,
                        totalRides: driverData.totalCourses || 0,
                        position: driverPosition,
                        distance: distance,
                        price: calculatePrice(distance),
                        responseTime: Math.floor(Math.random() * 5) + 1 // 1-5 minutes
                    };
                    
                    availableDrivers.push(driverInfo);
                });

                console.log(`🔄 ${availableDrivers.length} chauffeur(s) en ligne (temps réel)`);
                
                // Mettre à jour l'affichage du nombre de chauffeurs
                updatePriceDisplay();
                
                showLoading(false);
            },
            // Erreur
            (error) => {
                console.error('💥 Erreur écoute temps réel:', error);
                showStatus('Erreur de connexion temps réel', 'error');
                showNoResults();
                showLoading(false);
            }
        );
}

// Initialiser les événements
function initEvents() {
    // Boutons de prix
    const increaseBtn = document.getElementById('increasePrice');
    const decreaseBtn = document.getElementById('decreasePrice');
    const searchBtn = document.getElementById('searchDriverBtn');
    
    if (increaseBtn) {
        increaseBtn.addEventListener('click', increasePrice);
    }
    
    if (decreaseBtn) {
        decreaseBtn.addEventListener('click', decreasePrice);
    }
    
    if (searchBtn) {
        searchBtn.addEventListener('click', searchDriver);
    }
}

function increasePrice() {
    currentPrice += 100;
    
    // Mettre à jour la permission de diminution après augmentation
    updateDecreasePermission();
    
    updatePriceDisplay();
    console.log('➕ Prix augmenté:', currentPrice);
}

function decreasePrice() {
    // Vérifier toutes les conditions avant de diminuer
    if (!canDecrease) {
        console.log('🔒 Diminution désactivée selon les règles');
        showStatus('Diminution désactivée pour ce prix', 'warning');
        return;
    }
    
    if (currentPrice <= 100) {
        console.log('⛔ Minimum 100F atteint');
        showStatus('Le prix minimum est de 100F', 'warning');
        return;
    }
    
    // Vérifier si on est dans la plage 400+ (où on peut diminuer jusqu'à 100)
    if (currentPrice >= 400) {
        currentPrice -= 100;
        
        // Mettre à jour la permission de diminution après diminution
        updateDecreasePermission();
        
        updatePriceDisplay();
        console.log('➖ Prix diminué:', currentPrice);
    } else {
        console.log('🔒 Diminution non autorisée pour ce prix');
        showStatus('Diminution non autorisée', 'warning');
    }
}

async function searchDriver() {
    console.log('🔍 Recherche de chauffeur avec prix:', currentPrice);
    
    const courseData = getCourseData();
    if (!courseData) {
        showStatus('Erreur: Données de course manquantes', 'error');
        return;
    }
    
    // Afficher la section de recherche
    showSearching(true);
    
    // Générer un ID unique pour cette commande
    orderId = generateOrderId();
    
    // Préparer les données de la commande
    const orderData = {
        id: orderId,
        userLocation: courseData.userLocation,
        destination: courseData.destination,
        price: currentPrice,
        distance: calculateDistance(
            { lat: courseData.userLocation[1], lng: courseData.userLocation[0] },
            { lat: courseData.destination.coordinates[1], lng: courseData.destination.coordinates[0] }
        ),
        status: 'pending',
        createdAt: new Date(),
        userPhone: localStorage.getItem('userPhone') || 'Non renseigné',
        userName: localStorage.getItem('userName') || 'Client FLEX'
    };
    
    try {
        // Sauvegarder la commande dans Firestore
        await db.collection('commandes').doc(orderId).set(orderData);
        console.log('✅ Commande sauvegardée:', orderId);
        
        // Sauvegarder l'orderId pour la redirection
        localStorage.setItem('currentOrderId', orderId);
        
        // Démarrer l'écoute des réponses
        startResponsesListener();
        
        // Envoyer la notification à tous les chauffeurs disponibles
        await notifyAllDrivers(orderData);
        
    } catch (error) {
        console.error('❌ Erreur création commande:', error);
        showStatus('Erreur lors de l\'envoi de la commande', 'error');
        showSearching(false);
    }
}

async function notifyAllDrivers(orderData) {
    console.log('📢 Notification envoyée à', availableDrivers.length, 'chauffeurs');
    
    for (const driver of availableDrivers) {
        try {
            await db.collection('notifications_chauffeurs').doc().set({
                driverId: driver.id,
                orderId: orderId,
                orderData: orderData,
                status: 'sent',
                sentAt: new Date()
            });
            console.log(`📨 Notification envoyée à ${driver.name}`);
        } catch (error) {
            console.error(`❌ Erreur envoi notification à ${driver.name}:`, error);
        }
    }
}

function startResponsesListener() {
    console.log('👂 Démarrage écoute des réponses...');
    
    if (responsesUnsubscribe) {
        responsesUnsubscribe();
    }
    
    responsesUnsubscribe = db.collection('reponses_commandes')
        .where('orderId', '==', orderId)
        .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    const response = change.doc.data();
                    handleDriverResponse(response);
                }
            });
        });
}

function handleDriverResponse(response) {
    console.log('📩 Réponse reçue:', response);
    
    // Afficher la section des réponses
    showResponsesSection(true);
    
    // Ajouter la réponse à la liste
    addResponseToDisplay(response);
}

function addResponseToDisplay(response) {
    const responsesList = document.getElementById('responsesList');
    if (!responsesList) return;
    
    const responseCard = document.createElement('div');
    responseCard.className = `response-card ${response.status}`;
    
    let statusText = '';
    let message = '';
    let actions = '';
    
    switch(response.status) {
        case 'accepted':
            statusText = 'Accepté';
            message = `${response.driverName} a accepté votre offre de ${response.price || currentPrice} F`;
            actions = `
                <div class="response-actions">
                    <button class="btn-accept-small" onclick="acceptDriverResponse('${response.driverId}', '${response.orderId}', ${response.price || currentPrice}, '${response.driverName}', '${response.driverPhone || ''}', '${response.driverVehicle || 'Moto'}', ${response.driverRating || 4.5})">
                        <i class="fas fa-check"></i>
                        Confirmer
                    </button>
                </div>
            `;
            break;
        case 'rejected':
            statusText = 'Refusé';
            message = `${response.driverName} a refusé votre offre`;
            break;
        case 'proposal':
            statusText = 'Proposition';
            message = `${response.driverName} propose ${response.proposedPrice} F`;
            actions = `
                <div class="response-actions">
                    <button class="btn-accept-small" onclick="acceptDriverProposal('${response.driverId}', ${response.proposedPrice}, '${response.driverName}', '${response.driverPhone || ''}', '${response.driverVehicle || 'Moto'}', ${response.driverRating || 4.5})">
                        <i class="fas fa-check"></i>
                        Accepter
                    </button>
                    <button class="btn-reject-small" onclick="rejectDriverProposal('${response.driverId}')">
                        <i class="fas fa-times"></i>
                        Refuser
                    </button>
                </div>
            `;
            break;
    }
    
    responseCard.innerHTML = `
        <div class="response-header">
            <span class="response-driver">${response.driverName}</span>
            <span class="response-status ${response.status}">${statusText}</span>
        </div>
        <div class="response-message">${message}</div>
        ${actions}
    `;
    
    responsesList.appendChild(responseCard);
}

// === MODIFICATIONS POUR LA REDIRECTION AVEC INFOS CHAUFFEUR ===

async function acceptDriverResponse(driverId, orderId, price, driverName, driverPhone, driverVehicle, driverRating) {
    try {
        console.log('✅ Acceptation chauffeur:', driverId);
        
        // 1. Mettre à jour la commande
        await db.collection('commandes').doc(orderId).update({
            status: 'accepted',
            acceptedDriverId: driverId,
            acceptedDriverName: driverName,
            finalPrice: price,
            acceptedAt: new Date()
        });
        
        // 2. Marquer la réponse comme traitée
        await db.collection('reponses_commandes').doc(`${orderId}_${driverId}`).update({
            userResponse: 'accepted',
            acceptedAt: new Date()
        });
        
        // 3. RÉCUPÉRER LES INFOS COMPLÈTES DU CHAUFFEUR
        const driverDoc = await db.collection('Chauffeur').doc(driverId).get();
        const driverData = driverDoc.data();
        
        // 4. PRÉPARER LES DONNÉES À TRANSMETTRE
        const tripData = {
            orderId: orderId,
            driverId: driverId,
            driverName: driverName,
            driverPhone: driverPhone,
            driverVehicle: driverVehicle,
            driverRating: driverRating,
            driverMatricule: driverData.matricule || "Non renseigné",
            finalPrice: price,
            status: 'accepted',
            acceptedAt: new Date()
        };
        
        // 5. SAUVEGARDER DANS LOCALSTORAGE POUR LA CARTE
        localStorage.setItem('acceptedDriver', JSON.stringify(tripData));
        
        // 6. AFFICHER MESSAGE DE SUCCÈS
        showStatus(`✅ ${driverName} accepté ! Redirection...`, 'success');
        
        // 7. REDIRIGER VERS LA CARTE AVEC LES PARAMÈTRES
        setTimeout(() => {
            window.location.href = `FlexCarte.html?driverId=${driverId}&orderId=${orderId}&driverName=${encodeURIComponent(driverName)}&driverVehicle=${encodeURIComponent(driverVehicle)}&driverRating=${driverRating}`;
        }, 1500);
        
    } catch (error) {
        console.error('❌ Erreur acceptation offre:', error);
        showStatus('Erreur lors de l\'acceptation', 'error');
    }
}

async function acceptDriverProposal(driverId, proposedPrice, driverName, driverPhone, driverVehicle, driverRating) {
    try {
        console.log('✅ Acceptation proposition:', driverId, proposedPrice);
        
        const orderId = localStorage.getItem('currentOrderId');
        
        if (!orderId) {
            showStatus('Erreur: ID de commande manquant', 'error');
            return;
        }
        
        // 1. Mettre à jour la commande
        await db.collection('commandes').doc(orderId).update({
            status: 'accepted',
            acceptedDriverId: driverId,
            acceptedDriverName: driverName,
            finalPrice: proposedPrice,
            acceptedAt: new Date()
        });
        
        // 2. Marquer la réponse comme traitée
        await db.collection('reponses_commandes').doc(`${orderId}_${driverId}`).update({
            userResponse: 'accepted',
            acceptedAt: new Date()
        });
        
        // 3. RÉCUPÉRER LES INFOS COMPLÈTES DU CHAUFFEUR
        const driverDoc = await db.collection('Chauffeur').doc(driverId).get();
        const driverData = driverDoc.data();
        
        // 4. PRÉPARER LES DONNÉES À TRANSMETTRE
        const tripData = {
            orderId: orderId,
            driverId: driverId,
            driverName: driverName,
            driverPhone: driverPhone,
            driverVehicle: driverVehicle,
            driverRating: driverRating,
            driverMatricule: driverData.matricule || "Non renseigné",
            finalPrice: proposedPrice,
            status: 'accepted',
            acceptedAt: new Date()
        };
        
        // 5. SAUVEGARDER DANS LOCALSTORAGE POUR LA CARTE
        localStorage.setItem('acceptedDriver', JSON.stringify(tripData));
        
        // 6. AFFICHER MESSAGE DE SUCCÈS
        showStatus(`✅ Proposition acceptée ! Redirection...`, 'success');
        
        // 7. REDIRIGER VERS LA CARTE AVEC LES PARAMÈTRES
        setTimeout(() => {
            window.location.href = `FlexCarte.html?driverId=${driverId}&orderId=${orderId}&driverName=${encodeURIComponent(driverName)}&driverVehicle=${encodeURIComponent(driverVehicle)}&driverRating=${driverRating}`;
        }, 1500);
        
    } catch (error) {
        console.error('❌ Erreur acceptation offre:', error);
        showStatus('Erreur lors de l\'acceptation', 'error');
    }
}

async function rejectDriverProposal(driverId) {
    try {
        const orderId = localStorage.getItem('currentOrderId');
        
        // Marquer la réponse comme refusée
        await db.collection('reponses_commandes').doc(`${orderId}_${driverId}`).update({
            userResponse: 'rejected'
        });
        
        showStatus('❌ Offre refusée', 'info');
        
    } catch (error) {
        console.error('❌ Erreur refus offre:', error);
        showStatus('Erreur lors du refus', 'error');
    }
}

// Fonctions d'affichage
function showSearching(show) {
    const searchingSection = document.getElementById('searchingSection');
    const priceSection = document.querySelector('.price-section');
    
    if (searchingSection) searchingSection.style.display = show ? 'block' : 'none';
    if (priceSection) priceSection.style.display = show ? 'none' : 'block';
}

function showResponsesSection(show) {
    const responsesSection = document.getElementById('responsesSection');
    if (responsesSection) responsesSection.style.display = show ? 'block' : 'none';
}

function showLoading(show) {
    const loadingSection = document.getElementById('loadingSection');
    const noResults = document.getElementById('noResults');
    
    loadingSection.style.display = show ? 'block' : 'none';
    if (!show) {
        noResults.style.display = availableDrivers.length === 0 ? 'block' : 'none';
    }
}

function showNoResults() {
    const loadingSection = document.getElementById('loadingSection');
    const noResults = document.getElementById('noResults');
    
    loadingSection.style.display = 'none';
    noResults.style.display = 'block';
}

// Fonctions utilitaires
function generateRandomPosition(center, radiusMeters) {
    const earthRadius = 6371000;
    const lat = center.lat * Math.PI / 180;
    const lng = center.lng * Math.PI / 180;
    const angle = Math.random() * 2 * Math.PI;
    const distance = Math.random() * radiusMeters;
    
    const newLat = lat + (distance / earthRadius) * Math.cos(angle);
    const newLng = lng + (distance / earthRadius) * Math.sin(angle) / Math.cos(lat);
    
    return {
        lat: newLat * 180 / Math.PI,
        lng: newLng * 180 / Math.PI
    };
}

function calculateDistance(pos1, pos2) {
    const earthRadius = 6371000;
    const lat1 = pos1.lat * Math.PI / 180;
    const lat2 = pos2.lat * Math.PI / 180;
    const deltaLat = (pos2.lat - pos1.lat) * Math.PI / 180;
    const deltaLng = (pos2.lng - pos1.lng) * Math.PI / 180;
    
    const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = earthRadius * c;
    
    return Math.round(distance); // en mètres
}

function calculatePrice(distance) {
    const basePrice = 200;
    const pricePer100m = 50;
    const distanceKm = distance / 1000;
    
    const totalPrice = basePrice + (distanceKm * 10 * pricePer100m);
    return Math.round(totalPrice / 50) * 50;
}

function generateOrderId() {
    return 'cmd_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function retrySearch() {
    showLoading(true);
    showNoResults();
    startRealTimeDriverListener();
}

function showStatus(message, type) {
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
        position: fixed;
        top: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(255, 255, 255, 0.95);
        padding: 12px 20px;
        border-radius: 16px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        font-weight: 500;
        backdrop-filter: blur(10px);
        max-width: 300px;
        text-align: center;
        border-left: 4px solid ${type === 'success' ? '#2E8B57' : type === 'error' ? '#dc3545' : type === 'warning' ? '#FF6B35' : '#FF6B35'};
    `;
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        statusEl.remove();
    }, 3000);
}

// Nettoyer les écouteurs quand on quitte la page
window.addEventListener('beforeunload', function() {
    if (responsesUnsubscribe) {
        responsesUnsubscribe();
    }
});

window.addEventListener('pagehide', function() {
    if (responsesUnsubscribe) {
        responsesUnsubscribe();
    }
});

// Exposer les fonctions globalement
window.acceptDriverResponse = acceptDriverResponse;
window.acceptDriverProposal = acceptDriverProposal;
window.rejectDriverProposal = rejectDriverProposal;