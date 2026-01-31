// =============================================
// SOLUTION AU BLOCAGE NETLIFY - À AJOUTER EN HAUT DE CHAQUE FICHIER JS
// =============================================

// 1. Réinitialiser l'état de navigation
if (window.performance && window.performance.navigation.type === 2) {
    // Navigation par retour/avant
    console.log('🔄 Détection retour navigation - Réinitialisation...');
    window.location.reload();
}

// 2. Forcer le rechargement si la page est en cache
if (window.performance && performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
    console.log('🔄 Retour détecté via Performance API');
    setTimeout(() => {
        if (document.visibilityState === 'visible') {
            window.location.reload();
        }
    }, 100);
}

// 3. Gestion du cache pour éviter les problèmes
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.getRegistrations().then(function(registrations) {
            for(let registration of registrations) {
                registration.unregister();
            }
        });
    });
}

// 4. Solution pour le bouton retour du navigateur
window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        console.log('🔄 Page restaurée depuis cache - Rechargement...');
        window.location.reload();
    }
});

// 5. Détecter les changements de visibilité (onglet)
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') {
        // Vérifier si on est revenu d'une autre page
        if (sessionStorage.getItem('navigated') === 'true') {
            sessionStorage.removeItem('navigated');
            console.log('🔄 Retour détecté via visibilitychange');
            setTimeout(() => {
                // Vérifier si la page est bloquée
                if (document.body.style.opacity === '0.7') {
                    document.body.style.opacity = '1';
                    document.body.style.transition = 'none';
                }
                
                // Forcer un rechargement léger des composants
                forceComponentRefresh();
            }, 50);
        }
    }
});

// 6. Marquer la navigation
let navigationMarked = false;
function markNavigation() {
    if (!navigationMarked) {
        sessionStorage.setItem('navigated', 'true');
        navigationMarked = true;
    }
}

// 7. Fonction pour rafraîchir les composants
function forceComponentRefresh() {
    // Réinitialiser les variables globales
    if (typeof isInitialized !== 'undefined') isInitialized = false;
    if (typeof menuOpen !== 'undefined') menuOpen = false;
    if (typeof isNavigating !== 'undefined') isNavigating = false;
    if (typeof currentSlide !== 'undefined') currentSlide = 0;
    
    // Redémarrer les carousels
    if (typeof slideInterval !== 'undefined') {
        clearInterval(slideInterval);
        if (typeof startAutoSlide === 'function') {
            setTimeout(startAutoSlide, 100);
        }
    }
    
    // Réinitialiser l'UI
    document.body.style.opacity = '1';
    document.body.style.transition = 'opacity 0.3s ease';
    
    console.log('✅ Composants rafraîchis');
}

// 8. Gestion des liens de navigation
function setupNavigationLinks() {
    document.addEventListener('click', function(e) {
        const link = e.target.closest('a');
        if (link && link.href && !link.href.includes('#')) {
            markNavigation();
        }
    });
}

// 9. Initialiser la solution anti-blocage
function initAntiFreeze() {
    console.log('🛡️ Initialisation protection anti-blocage...');
    
    // Désactiver le cache agressif
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
            registration.unregister();
        }).catch(err => {
            console.log('ℹ️ Pas de Service Worker à désactiver');
        });
    }
    
    // Forcer le rechargement après 2 secondes si la page semble bloquée
    setTimeout(() => {
        const bodyOpacity = window.getComputedStyle(document.body).opacity;
        if (bodyOpacity === '0.7' || document.body.style.opacity === '0.7') {
            console.log('⚠️ Page bloquée détectée - Correction...');
            document.body.style.opacity = '1';
            document.body.style.transition = 'opacity 0.3s ease';
            
            // Recharger les composants dynamiques
            if (typeof initApp === 'function') {
                initApp();
            }
        }
    }, 2000);
    
    // Configurer les liens
    setupNavigationLinks();
}

// 10. Exécuter au chargement
document.addEventListener('DOMContentLoaded', function() {
    initAntiFreeze();
    
    // Réinitialiser l'état de navigation
    setTimeout(() => {
        sessionStorage.removeItem('navigated');
    }, 100);
});

// =============================================
// FIN DE LA SOLUTION NETLIFY
// =============================================

// Variables globales pour la page publicité
let currentUserData = null;
let isInitialized = false;
let menuOpen = false;
let isNavigating = false;
let currentFilter = 'top';
let currentSlide = 0;
let slideInterval;
let isLiked = false;
let viewsCount = 1254;
let likesCount = 342;
let publicationsData = [];
let bannersData = [];

// Configuration ULTRA-RAPIDE
const CACHE_KEYS = {
    BALANCE: 'userBalance',
    CART: 'cart',
    USER_ID: 'currentUserId',
    PUBLICATIONS: 'cachedPublications',
    BANNERS: 'cachedBanners',
    PUB_CACHE_TIME: 'publicationsCacheTime',
    BAN_CACHE_TIME: 'bannersCacheTime'
};

// Cache duration in milliseconds (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

// =============================================
// NAVIGATION ULTRA-RAPIDE
// =============================================

function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    // Sauvegarder l'état avant navigation
    if (page.includes('publicite-detail')) {
        console.log('💾 Navigation vers détails sauvegardée');
    }
    
    document.body.style.opacity = '0.7';
    document.body.style.transition = 'opacity 0.1s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 100);
}

// =============================================
// SOLDE ULTRA-RAPIDE
// =============================================

// Chargement INSTANTANÉ du solde
function loadBalanceUltraFast() {
    // ÉTAPE 1: Affichage IMMÉDIAT depuis le cache
    displayBalanceFromCache();
    
    // ÉTAPE 2: Chargement frais en arrière-plan
    loadFreshBalanceInBackground();
}

// Affichage INSTANTANÉ depuis le cache
function displayBalanceFromCache() {
    const balanceElement = document.getElementById('balanceAmount');
    if (!balanceElement) return;
    
    // Récupérer le solde du cache (très rapide)
    const cachedBalance = localStorage.getItem(CACHE_KEYS.BALANCE) || '0';
    
    // Formater et afficher IMMÉDIATEMENT
    balanceElement.textContent = cachedBalance + ' F';
    balanceElement.style.opacity = '1';
    balanceElement.style.transition = 'none'; // Pas de transition pour l'instant
    
    console.log('💰 Solde INSTANTANÉ depuis cache:', cachedBalance + ' F');
}

// Chargement frais en arrière-plan
async function loadFreshBalanceInBackground() {
    try {
        const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
        if (!userId) {
            // Pas d'utilisateur connecté
            updateBalanceDisplay('0');
            return;
        }

        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            const balance = userData.balance || 0;
            
            // Mise à jour INSTANTANÉE avec animation
            updateBalanceDisplay(balance.toString());
            
            // Mettre en cache pour la prochaine fois
            localStorage.setItem(CACHE_KEYS.BALANCE, balance.toString());
            
            console.log('✅ Solde frais chargé:', balance + ' F');
            
            // Mettre à jour les autres infos utilisateur
            if (!currentUserData) {
                currentUserData = {
                    username: userData.username || 'Utilisateur',
                    balance: balance,
                    photoURL: userData.photoURL || null,
                    phone1: userData.phone1 || 'Non renseigné'
                };
                updateUserProfile(currentUserData);
            }
        }
    } catch (error) {
        console.log('⚠️ Solde non mis à jour (utilise cache)');
        // On garde l'affichage du cache, pas d'erreur visible
    }
}

// Mise à jour de l'affichage du solde avec animation fluide
function updateBalanceDisplay(balance) {
    const balanceElement = document.getElementById('balanceAmount');
    if (!balanceElement) return;
    
    const currentDisplay = balanceElement.textContent.replace(' F', '');
    if (currentDisplay === balance) return;
    
    // Animation fluide
    balanceElement.style.transition = 'all 0.3s ease';
    
    // Flasher brièvement pour indiquer la mise à jour
    balanceElement.style.color = '#2E8B57';
    balanceElement.style.fontWeight = '600';
    
    // Mettre à jour la valeur
    balanceElement.textContent = balance + ' F';
    
    // Retour à l'apparence normale
    setTimeout(() => {
        balanceElement.style.color = '';
        balanceElement.style.fontWeight = '';
        
        // Mettre l'opacité selon le solde
        balanceElement.style.opacity = balance > 0 ? '1' : '0.7';
    }, 500);
}

// =============================================
// PUBLICATIONS ULTRA-RAPIDES
// =============================================

// Chargement INSTANTANÉ des publications depuis le cache
function loadPublicationsInstantly() {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    console.log('📰 Chargement INSTANTANÉ des publications...');
    
    // ÉTAPE 1: Afficher IMMÉDIATEMENT depuis le cache
    displayCachedPublications();
    
    // ÉTAPE 2: Charger les données fraîches en arrière-plan
    loadFreshPublicationsInBackground();
}

// Afficher les publications en cache
function displayCachedPublications() {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    try {
        const cachedData = localStorage.getItem(CACHE_KEYS.PUBLICATIONS);
        const cacheTime = localStorage.getItem(CACHE_KEYS.PUB_CACHE_TIME);
        
        if (!cachedData || !cacheTime) {
            // Pas de cache, afficher le skeleton
            showPublicationsSkeleton();
            return;
        }
        
        const cacheAge = Date.now() - parseInt(cacheTime);
        if (cacheAge > CACHE_DURATION) {
            // Cache expiré, afficher skeleton + recharger
            showPublicationsSkeleton();
            return;
        }
        
        publicationsData = JSON.parse(cachedData);
        
        // Afficher IMMÉDIATEMENT sans délai
        updatePublicationsDisplay(true);
        console.log(`📰 ${publicationsData.length} publications chargées depuis cache (${Math.round(cacheAge/1000)}s)`);
        
    } catch (error) {
        console.error('❌ Erreur lecture cache publications:', error);
        showPublicationsSkeleton();
    }
}

// Charger les publications fraîches en arrière-plan
async function loadFreshPublicationsInBackground() {
    try {
        console.log('🔄 Chargement frais des publications en arrière-plan...');
        
        const snapshot = await db.collection('publications').get();
        
        const allData = [];
        if (!snapshot.empty) {
            snapshot.forEach(doc => {
                allData.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
        }
        
        // Filtrer et trier les publications
        publicationsData = allData.filter(item => {
            const isPublication = item.type === 'publicite-top';
            const isPublished = item.status === 'published';
            return isPublication && isPublished;
        });
        
        // Trier par date
        publicationsData.sort((a, b) => {
            const dateA = convertFirebaseDate(a.publishedAt || a.createdAt || a.updatedAt);
            const dateB = convertFirebaseDate(b.publishedAt || b.createdAt || b.updatedAt);
            return dateB - dateA;
        });
        
        // Limiter
        publicationsData = publicationsData.slice(0, 10);
        
        // Sauvegarder dans le cache
        localStorage.setItem(CACHE_KEYS.PUBLICATIONS, JSON.stringify(publicationsData));
        localStorage.setItem(CACHE_KEYS.PUB_CACHE_TIME, Date.now().toString());
        
        // Mettre à jour l'affichage
        updatePublicationsDisplay(false);
        
        console.log(`✅ ${publicationsData.length} publications fraîches chargées`);
        
    } catch (error) {
        console.error('❌ Erreur chargement publications:', error);
        // On garde l'affichage du cache, pas d'erreur visible
    }
}

// Skeleton loading pour publications
function showPublicationsSkeleton() {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    container.innerHTML = `
        <div class="skeleton-publication-card">
            <div class="skeleton-header">
                <div class="skeleton-avatar"></div>
                <div class="skeleton-info">
                    <div class="skeleton-line short"></div>
                    <div class="skeleton-line shorter"></div>
                </div>
            </div>
            <div class="skeleton-preview"></div>
            <div class="skeleton-description">
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line half"></div>
            </div>
            <div class="skeleton-stats">
                <div class="skeleton-stat"></div>
                <div class="skeleton-stat"></div>
            </div>
        </div>
        
        <div class="skeleton-publication-card">
            <div class="skeleton-header">
                <div class="skeleton-avatar"></div>
                <div class="skeleton-info">
                    <div class="skeleton-line short"></div>
                    <div class="skeleton-line shorter"></div>
                </div>
            </div>
            <div class="skeleton-preview"></div>
            <div class="skeleton-description">
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line half"></div>
            </div>
            <div class="skeleton-stats">
                <div class="skeleton-stat"></div>
                <div class="skeleton-stat"></div>
            </div>
        </div>
    `;
    
    // Ajouter le CSS pour les skeletons
    const skeletonStyles = document.createElement('style');
    skeletonStyles.textContent = `
        .skeleton-publication-card {
            background: var(--white);
            border-radius: 16px;
            padding: 16px;
            margin-bottom: 20px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.05);
            animation: skeletonPulse 1.5s ease-in-out infinite;
        }
        
        .skeleton-header {
            display: flex;
            align-items: center;
            margin-bottom: 16px;
        }
        
        .skeleton-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: skeletonShimmer 1.5s ease-in-out infinite;
        }
        
        .skeleton-info {
            flex: 1;
            margin-left: 12px;
        }
        
        .skeleton-line {
            height: 12px;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            border-radius: 6px;
            margin-bottom: 8px;
            animation: skeletonShimmer 1.5s ease-in-out infinite;
        }
        
        .skeleton-line.short {
            width: 60%;
        }
        
        .skeleton-line.shorter {
            width: 40%;
        }
        
        .skeleton-line.half {
            width: 50%;
        }
        
        .skeleton-preview {
            height: 180px;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            border-radius: 12px;
            margin-bottom: 16px;
            animation: skeletonShimmer 1.5s ease-in-out infinite;
        }
        
        .skeleton-description {
            margin-bottom: 16px;
        }
        
        .skeleton-stats {
            display: flex;
            justify-content: space-between;
        }
        
        .skeleton-stat {
            width: 100px;
            height: 24px;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            border-radius: 12px;
            animation: skeletonShimmer 1.5s ease-in-out infinite;
        }
        
        @keyframes skeletonPulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.8; }
        }
        
        @keyframes skeletonShimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
        }
    `;
    
    if (!document.querySelector('#skeleton-styles')) {
        skeletonStyles.id = 'skeleton-styles';
        document.head.appendChild(skeletonStyles);
    }
}

// =============================================
// FONCTION CRÉATION CARTE PUBLICATION - VERSION AMÉLIORÉE POUR TRANSMISSION
// =============================================

function createPublicationCard(publication, index) {
    const card = document.createElement('div');
    card.className = 'publication-card';
    card.dataset.id = publication.id;
    
    // Pré-calculer les données
    const categoryLabel = getCategoryLabel(publication.category);
    const sousCategoryLabel = getSousCategoryLabel(publication.sousCategory);
    const pubDate = publication.publishedAt ? convertFirebaseDate(publication.publishedAt) : new Date();
    const timeAgo = getTimeAgo(pubDate);
    
    card.innerHTML = `
        <div class="publication-header">
            <div class="publication-avatar">
                F
            </div>
            <div class="publication-info">
                <div class="publication-author">
                    FLEX
                    <i class="fas fa-check-circle"></i>
                </div>
                <div class="publication-meta">
                    <span class="publication-time">${timeAgo}</span>
                    <span class="publication-category">${categoryLabel}</span>
                    ${sousCategoryLabel ? `<span class="publication-subcategory">${sousCategoryLabel}</span>` : ''}
                </div>
            </div>
        </div>
        
        <div class="publication-title-section">
            <h3 class="publication-title">${publication.title || 'TOP 3'}</h3>
            <p class="publication-subtitle">${getSubtitle(publication.category, publication.sousCategory)} ${publication.ville || ''}</p>
        </div>
        
        <div class="publication-content">
            <div class="publication-preview" style="background-image: url('${publication.image || 'https://baab.ci/wp-content/uploads/2020/09/Afia1-3.jpg'}')">
                <!-- Image seulement, pas de texte -->
            </div>
            
            <p class="publication-description">
                ${publication.description || 'Notre équipe a testé et évalué les meilleurs établissements.'}
            </p>
        </div>
        
        <div class="publication-stats">
            <div class="stat-item view-count">
                <i class="fas fa-eye"></i>
                <span class="views-count">${formatNumber(publication.views || 0)}</span> vues
            </div>
            <button class="like-btn" data-publication="${publication.id}">
                <i class="far fa-heart"></i>
                <span class="likes-count">${formatNumber(publication.likes || 0)}</span> likes
            </button>
        </div>
    `;
    
    // ============ GESTION DU CLIC - TRANSMISSION COMPLÈTE ============
    card.addEventListener('click', function(e) {
        // Ne pas déclencher si on clique sur le bouton like
        if (e.target.closest('.like-btn')) {
            return;
        }
        
        const publicationId = this.dataset.id;
        
        console.log('🖱️ Clic sur publication:', {
            id: publicationId,
            title: publication.title,
            type: publication.type,
            category: publication.category,
            hasRestaurants: publication.restaurants ? publication.restaurants.length : 0
        });
        
        // ============ STOCKER TOUTES LES DONNÉES ============
        // 1. Stocker dans SESSIONSTORAGE (principal - temporaire)
        sessionStorage.setItem('currentPublicationId', publicationId);
        sessionStorage.setItem('publicationFullData', JSON.stringify(publication));
        sessionStorage.setItem('publicationSource', 'publicite');
        sessionStorage.setItem('clickTimestamp', Date.now().toString());
        
        // 2. Stocker dans LOCALSTORAGE (backup - persistant)
        localStorage.setItem('lastViewedPublicationId', publicationId);
        localStorage.setItem('lastViewedPublicationTitle', publication.title || '');
        localStorage.setItem('lastPublicationFullData', JSON.stringify(publication));
        
        // 3. Stocker dans un cookie (sécurité supplémentaire)
        document.cookie = `currentPublicationId=${publicationId}; path=/; max-age=3600`;
        document.cookie = `publicationData=${encodeURIComponent(JSON.stringify(publication))}; path=/; max-age=3600`;
        
        // Animation de clic
        this.style.transform = 'scale(0.98)';
        this.style.transition = 'transform 0.15s ease';
        
        setTimeout(() => {
            this.style.transform = '';
        }, 150);
        
        // Incrémenter les vues en arrière-plan
        incrementViews(publicationId);
        
        // Rediriger vers la page détail
        setTimeout(() => {
            console.log('➡️ Redirection vers publicite-detail.html avec données complètes');
            window.location.href = 'publicite-detail.html';
        }, 200);
    });
    
    const likeBtn = card.querySelector('.like-btn');
    likeBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        handleLike(publication.id, this);
    });
    
    return card;
}

// Fonction pour incrémenter les vues
async function incrementViews(publicationId) {
    try {
        await db.collection('publications').doc(publicationId).update({
            views: firebase.firestore.FieldValue.increment(1)
        });
        
        // Mettre à jour localement
        const publication = publicationsData.find(p => p.id === publicationId);
        if (publication) {
            publication.views = (publication.views || 0) + 1;
            
            // Mettre à jour l'affichage
            const card = document.querySelector(`.publication-card[data-id="${publicationId}"]`);
            if (card) {
                const viewsCount = card.querySelector('.views-count');
                if (viewsCount) {
                    viewsCount.textContent = formatNumber(publication.views);
                }
            }
        }
    } catch (error) {
        console.error('❌ Erreur incrément vues:', error);
    }
}

// =============================================
// BANNIÈRES ULTRA-RAPIDES - VERSION MODIFIÉE POUR "JUSTE PHOTO"
// =============================================

// Chargement INSTANTANÉ des bannières
function loadBannersInstantly() {
    console.log('🎨 Chargement INSTANTANÉ des bannières...');
    
    // ÉTAPE 1: Afficher IMMÉDIATEMENT depuis le cache
    displayCachedBanners();
    
    // ÉTAPE 2: Charger les données fraîches en arrière-plan
    loadFreshBannersInBackground();
}

// Afficher les bannières en cache
function displayCachedBanners() {
    try {
        const cachedData = localStorage.getItem(CACHE_KEYS.BANNERS);
        const cacheTime = localStorage.getItem(CACHE_KEYS.BAN_CACHE_TIME);
        
        if (!cachedData || !cacheTime) {
            // Pas de cache, afficher les bannières par défaut
            loadDefaultBanners();
            return;
        }
        
        const cacheAge = Date.now() - parseInt(cacheTime);
        if (cacheAge > CACHE_DURATION) {
            // Cache expiré, recharger
            loadFreshBannersInBackground();
            return;
        }
        
        bannersData = JSON.parse(cachedData);
        updateBannersDisplay(true);
        
        console.log(`🎨 ${bannersData.length} bannières chargées depuis cache (${Math.round(cacheAge/1000)}s)`);
        
    } catch (error) {
        console.error('❌ Erreur lecture cache bannières:', error);
        loadDefaultBanners();
    }
}

// Charger les bannières fraîches en arrière-plan
async function loadFreshBannersInBackground() {
    try {
        console.log('🔄 Chargement frais des bannières en arrière-plan...');
        
        const snapshot = await db.collection('publications').get();
        
        const allData = [];
        if (!snapshot.empty) {
            snapshot.forEach(doc => {
                allData.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
        }
        
        // Filtrer les bannières
        bannersData = allData.filter(item => {
            const isBanner = item.type === 'banniere-image' || item.type === 'banniere-texte';
            const isPublished = item.status === 'published';
            const isActive = item.active !== false;
            const isDurationValid = !item.duration || item.duration === 0 || isBannerActive(item);
            
            return isBanner && isPublished && isActive && isDurationValid;
        });
        
        // Trier par ordre
        bannersData.sort((a, b) => {
            const orderA = a.order || 999;
            const orderB = b.order || 999;
            return orderA - orderB;
        });
        
        // Limiter
        bannersData = bannersData.slice(0, 6);
        
        // Sauvegarder dans le cache
        localStorage.setItem(CACHE_KEYS.BANNERS, JSON.stringify(bannersData));
        localStorage.setItem(CACHE_KEYS.BAN_CACHE_TIME, Date.now().toString());
        
        // Mettre à jour l'affichage
        updateBannersDisplay(false);
        
        console.log(`✅ ${bannersData.length} bannières fraîches chargées`);
        
    } catch (error) {
        console.error('❌ Erreur chargement bannières:', error);
        // Garder les bannières actuelles
    }
}

// =============================================
// FONCTIONS EXISTANTES OPTIMISÉES
// =============================================

// Menu latéral
function openSideMenu() {
    if (menuOpen) return;
    menuOpen = true;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) sideMenu.classList.add('open');
    if (menuOverlay) menuOverlay.classList.add('active');
    
    document.body.style.overflow = 'hidden';
}

function closeSideMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) sideMenu.classList.remove('open');
    if (menuOverlay) menuOverlay.classList.remove('active');
    
    document.body.style.overflow = '';
}

// Mettre à jour le profil utilisateur
function updateUserProfile(userData) {
    // Mettre à jour le cercle de profil
    const profileCircle = document.getElementById('profileCircle');
    if (profileCircle) {
        if (userData.photoURL) {
            profileCircle.innerHTML = `<img src="${userData.photoURL}" alt="Photo de profil">`;
        } else {
            const initial = userData.username ? userData.username.charAt(0).toUpperCase() : 'U';
            profileCircle.textContent = initial;
            profileCircle.style.background = 'linear-gradient(135deg, #2E8B57, #3CB371)';
        }
    }
    
    // Mettre à jour les infos du menu
    setTimeout(() => {
        const userNameElement = document.getElementById('userName');
        const userPhoneElement = document.getElementById('userPhone');
        const profileImage = document.getElementById('profileImage');
        
        if (userNameElement) {
            userNameElement.textContent = userData.username || 'Utilisateur';
        }
        
        if (userPhoneElement) {
            userPhoneElement.textContent = userData.phone1 || 'Non renseigné';
        }
        
        if (profileImage && userData.photoURL) {
            profileImage.innerHTML = '';
            profileImage.style.backgroundImage = `url(${userData.photoURL})`;
            profileImage.style.backgroundSize = 'cover';
            profileImage.style.backgroundPosition = 'center';
        }
    }, 300);
}

// Fonction utilitaire pour convertir les dates Firebase
function convertFirebaseDate(firebaseDate) {
    if (!firebaseDate) return new Date(0);
    
    if (typeof firebaseDate === 'object' && firebaseDate.toDate) {
        return firebaseDate.toDate();
    }
    
    if (typeof firebaseDate === 'object' && firebaseDate.seconds) {
        return new Date(firebaseDate.seconds * 1000);
    }
    
    if (typeof firebaseDate === 'string') {
        return new Date(firebaseDate);
    }
    
    return new Date(firebaseDate);
}

// Vérifier si une bannière est toujours active
function isBannerActive(bannerData) {
    if (!bannerData.publishedAt || !bannerData.duration || bannerData.duration === 0) {
        return true;
    }
    
    try {
        const publishedDate = convertFirebaseDate(bannerData.publishedAt);
        const now = new Date();
        const diffTime = Math.abs(now - publishedDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays <= bannerData.duration;
    } catch (error) {
        console.error('Erreur vérification durée bannière:', error);
        return true;
    }
}

// =============================================
// =============================================
// FONCTION MISE À JOUR DES BANNIÈRES - VERSION "JUSTE PHOTO" CLEAN
// =============================================

function updateBannersDisplay(fromCache = true) {
    const carousel = document.getElementById('brandsCarousel');
    const indicators = document.getElementById('carouselIndicators');
    
    if (!carousel || !indicators) return;
    
    carousel.innerHTML = '';
    indicators.innerHTML = '';
    
    if (bannersData.length === 0) {
        const slide = document.createElement('div');
        slide.className = 'carousel-slide default-slide';
        slide.innerHTML = `
            <div class="brand-logo">
                <i class="fas fa-ad"></i>
            </div>
            <div class="brand-content">
                <h3 class="brand-title">FLEX</h3>
                <p class="brand-description">Espace publicitaire disponible</p>
                <p class="brand-contact">Contactez-nous pour promouvoir votre marque</p>
            </div>
        `;
        carousel.appendChild(slide);
        
        const indicator = document.createElement('div');
        indicator.className = 'indicator active';
        indicators.appendChild(indicator);
        
        return;
    }
    
    // Créer les slides rapidement
    bannersData.forEach((banner, index) => {
        const slide = document.createElement('div');
        slide.className = `carousel-slide ${banner.type === 'banniere-image' ? 'banniere-image' : 'banniere-texte'}`;
        slide.dataset.index = index;
        
        // ============ MODIFICATION POUR "JUSTE PHOTO" CLEAN ============
        if (banner.type === 'banniere-image') {
            
            // MODE "JUSTE PHOTO" : image seule, propre, sans rien
            if (banner.justePhoto === true) {
                // Style pour l'image clean
                slide.style.cssText = `
                    background-image: url('${banner.banniereUrl}');
                    background-size: cover;
                    background-position: center;
                    background-repeat: no-repeat;
                    position: relative;
                    overflow: hidden;
                `;
                
                // RIEN D'AUTRE - juste l'image clean
                slide.innerHTML = '';
                
            } else {
                // MODE NORMAL : bannière avec logo et texte
                slide.style.backgroundImage = banner.banniereUrl ? `url('${banner.banniereUrl}')` : 'linear-gradient(135deg, #000000, #333333)';
                slide.innerHTML = `
                    <div class="brand-logo">
                        ${banner.logoUrl ? 
                            `<img src="${banner.logoUrl}" alt="${banner.marqueName}" style="width: 60px; height: 60px; border-radius: 12px; object-fit: cover;">` : 
                            `<i class="fas fa-image"></i>`
                        }
                    </div>
                    <div class="brand-content">
                        <h3 class="brand-title">${banner.marqueName || 'Marque'}</h3>
                        <p class="brand-description">${banner.description || ''}</p>
                    </div>
                `;
            }
            
        } else {
            // BANNIÈRE TEXTE (pas de changement)
            const colors = {
                orange: 'linear-gradient(135deg, #FF6B35, #FF8C42)',
                blue: 'linear-gradient(135deg, #007BFF, #0056B3)',
                green: 'linear-gradient(135deg, #2E8B57, #3CB371)',
                purple: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
                red: 'linear-gradient(135deg, #DC3545, #C82333)'
            };
            
            slide.style.background = colors[banner.couleur] || colors.orange;
            slide.innerHTML = `
                <div class="brand-logo">
                    ${banner.logoUrl ? 
                        `<img src="${banner.logoUrl}" alt="${banner.marqueName || banner.titre}" style="width: 60px; height: 60px; border-radius: 12px; object-fit: cover;">` : 
                        `<i class="fas fa-font"></i>`
                    }
                </div>
                <div class="brand-content">
                    <h3 class="brand-title">${banner.titre || banner.marqueName || 'Promotion'}</h3>
                    <p class="brand-description">${banner.description || ''}</p>
                </div>
            `;
        }
        
        carousel.appendChild(slide);
        
        const indicator = document.createElement('div');
        indicator.className = `indicator ${index === 0 ? 'active' : ''}`;
        indicator.dataset.index = index;
        indicator.addEventListener('click', () => goToSlide(index));
        indicators.appendChild(indicator);
    });
    
    // Démarrer l'auto-slide seulement si pas depuis cache
    if (!fromCache || bannersData.length > 0) {
        currentSlide = 0;
        startAutoSlide();
    }
}
// Carousel des bannières
function initBrandsCarousel() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            goToSlide(currentSlide - 1);
            resetAutoSlide();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            goToSlide(currentSlide + 1);
            resetAutoSlide();
        });
    }
}

function goToSlide(index) {
    const slides = document.querySelectorAll('.carousel-slide');
    const indicators = document.querySelectorAll('.indicator');
    
    if (!slides.length) return;
    
    if (index < 0) index = slides.length - 1;
    if (index >= slides.length) index = 0;
    
    currentSlide = index;
    
    const carousel = document.getElementById('brandsCarousel');
    if (carousel) {
        carousel.style.transform = `translateX(-${currentSlide * 100}%)`;
    }
    
    indicators.forEach((indicator, i) => {
        indicator.classList.toggle('active', i === currentSlide);
    });
}

function startAutoSlide() {
    clearInterval(slideInterval);
    if (bannersData.length > 1) {
        slideInterval = setInterval(() => {
            goToSlide(currentSlide + 1);
        }, 5000);
    }
}

function resetAutoSlide() {
    clearInterval(slideInterval);
    startAutoSlide();
}

// Mettre à jour l'affichage des publications (optimisée)
function updatePublicationsDisplay(fromCache = true) {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    // Effacer le contenu actuel
    container.innerHTML = '';
    
    if (publicationsData.length === 0) {
        container.innerHTML = `
            <div class="no-publication-message">
                <div class="message-icon">
                    <i class="fas fa-newspaper"></i>
                </div>
                <h3>Aucune publication disponible</h3>
                <p>Revenez plus tard pour découvrir nos sélections spéciales.</p>
            </div>
        `;
        return;
    }
    
    // Ajouter une animation si ce n'est pas depuis le cache
    if (!fromCache) {
        container.style.opacity = '0';
        container.style.transform = 'translateY(20px)';
        container.style.transition = 'all 0.3s ease';
    }
    
    // Afficher chaque publication avec animation échelonnée
    publicationsData.forEach((publication, index) => {
        const publicationCard = createPublicationCard(publication, index);
        
        if (!fromCache) {
            publicationCard.style.opacity = '0';
            publicationCard.style.transform = 'translateY(10px)';
            publicationCard.style.transition = `all 0.3s ease ${index * 0.05}s`;
            
            setTimeout(() => {
                publicationCard.style.opacity = '1';
                publicationCard.style.transform = 'translateY(0)';
            }, 50);
        }
        
        container.appendChild(publicationCard);
    });
    
    // Animer le conteneur si ce n'est pas depuis le cache
    if (!fromCache) {
        setTimeout(() => {
            container.style.opacity = '1';
            container.style.transform = 'translateY(0)';
        }, 100);
    }
}

// Charger les bannières par défaut (fallback)
function loadDefaultBanners() {
    bannersData = [
        {
            id: '1',
            type: 'banniere-image',
            marqueName: 'NIKE',
            description: 'Just Do It',
            logoUrl: '',
            banniereUrl: '',
            active: true,
            status: 'published',
            order: 1
        },
        {
            id: '2',
            type: 'banniere-texte',
            titre: 'FLEX',
            description: 'Découvrez les meilleurs établissements',
            couleur: 'orange',
            active: true,
            status: 'published',
            order: 2
        },
        {
            id: '3',
            type: 'banniere-texte',
            titre: 'PROMOTION',
            description: 'Nouveautés chaque semaine',
            couleur: 'blue',
            active: true,
            status: 'published',
            order: 3
        }
    ];
    
    updateBannersDisplay(true);
}

// Obtenir le label d'une catégorie
function getCategoryLabel(category) {
    const labels = {
        'immobilier': 'Immobilier',
        'top-special': 'Top Spécial',
        'evenement': 'Événement',
        'restaurant': 'Restaurants'
    };
    return labels[category] || 'Général';
}

// Obtenir le label d'une sous-catégorie
function getSousCategoryLabel(sousCategory) {
    const labels = {
        'restaurant': 'Restaurants',
        'spa': 'Spa',
        'hotel': 'Hôtels',
        'agences': 'Agences',
        'appartements': 'Appartements',
        'concerts': 'Concerts',
        'festivals': 'Festivals'
    };
    return labels[sousCategory] || sousCategory;
}

// Obtenir le temps écoulé
function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 60) {
        return `Il y a ${diffMins} min`;
    } else if (diffHours < 24) {
        return `Il y a ${diffHours} h`;
    } else if (diffDays < 7) {
        return `Il y a ${diffDays} j`;
    } else {
        return date.toLocaleDateString('fr-FR');
    }
}

// Obtenir le sous-titre selon la catégorie
function getSubtitle(category, sousCategory) {
    if (category === 'top-special') {
        if (sousCategory === 'restaurant') return 'des meilleurs restaurants';
        if (sousCategory === 'spa') return 'des meilleurs spas';
        if (sousCategory === 'hotel') return 'des meilleurs hôtels';
        return 'des meilleurs établissements';
    } else if (category === 'immobilier') {
        if (sousCategory === 'agences') return 'des meilleures agences';
        if (sousCategory === 'appartements') return 'des meilleurs appartements';
        return 'des meilleures offres';
    } else if (category === 'evenement') {
        if (sousCategory === 'concerts') return 'des meilleurs concerts';
        if (sousCategory === 'festivals') return 'des meilleurs festivals';
        return 'des meilleurs événements';
    }
    return 'des meilleures découvertes';
}

// Gérer les likes
async function handleLike(publicationId, button) {
    const heartIcon = button.querySelector('i');
    const likesCountSpan = button.querySelector('.likes-count');
    let currentLikes = parseInt(likesCountSpan.textContent.replace(/[^0-9]/g, '')) || 0;
    
    if (heartIcon.classList.contains('fas')) {
        heartIcon.classList.remove('fas');
        heartIcon.classList.add('far');
        currentLikes--;
        showStatus('Like retiré', 'info');
    } else {
        heartIcon.classList.remove('far');
        heartIcon.classList.add('fas');
        currentLikes++;
        
        heartIcon.style.transform = 'scale(1.3)';
        setTimeout(() => {
            heartIcon.style.transform = 'scale(1)';
        }, 300);
        
        showStatus('Publication aimée ❤️', 'success');
    }
    
    likesCountSpan.textContent = formatNumber(currentLikes);
    
    button.style.transform = 'scale(0.9)';
    setTimeout(() => {
        button.style.transform = '';
    }, 150);
    
    try {
        await db.collection('publications').doc(publicationId).update({
            likes: firebase.firestore.FieldValue.increment(heartIcon.classList.contains('fas') ? 1 : -1)
        });
        
        const publication = publicationsData.find(p => p.id === publicationId);
        if (publication) {
            publication.likes = currentLikes;
        }
    } catch (error) {
        console.error('❌ Erreur mise à jour like:', error);
    }
}

// Gestion des filtres
function initFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            this.style.transform = 'translateY(-6px) scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'translateY(-4px)';
            }, 150);
            
            filterButtons.forEach(btn => {
                btn.classList.remove('active');
                btn.style.transform = 'translateY(2px)';
                btn.style.opacity = '0.8';
            });
            
            this.classList.add('active');
            this.style.transform = 'translateY(-4px)';
            this.style.opacity = '1';
            
            currentFilter = this.dataset.filter;
            updateSectionTitle(currentFilter);
            filterPublications(currentFilter);
        });
    });
    
    const topButton = document.querySelector('.filter-btn[data-filter="top"]');
    if (topButton) {
        topButton.classList.add('active');
        topButton.style.transform = 'translateY(-4px)';
        topButton.style.opacity = '1';
    }
}

// Filtrer les publications
function filterPublications(filter) {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    const cards = container.querySelectorAll('.publication-card');
    let visibleCount = 0;
    
    cards.forEach(card => {
        const category = card.querySelector('.publication-category').textContent.toLowerCase();
        let shouldShow = false;
        
        if (filter === 'all') {
            shouldShow = true;
        } else if (filter === 'top') {
            shouldShow = category.includes('top');
        } else if (filter === 'event') {
            shouldShow = category.includes('événement');
        } else if (filter === 'immobilier') {
            shouldShow = category.includes('immobilier');
        }
        
        if (shouldShow) {
            card.style.display = 'flex';
            visibleCount++;
            
            // Animation d'apparition
            card.style.opacity = '0';
            card.style.transform = 'translateY(10px)';
            card.style.transition = `all 0.3s ease ${visibleCount * 0.05}s`;
            
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, 50);
        } else {
            card.style.display = 'none';
        }
    });
    
    // Afficher message si aucun résultat
    if (visibleCount === 0) {
        const noResults = document.createElement('div');
        noResults.className = 'no-results-message';
        noResults.innerHTML = `
            <div class="message-icon">
                <i class="fas fa-search"></i>
            </div>
            <h3>Aucune publication dans cette catégorie</h3>
            <p>Essayez une autre catégorie ou revenez plus tard.</p>
        `;
        
        // S'assurer qu'il n'y a pas déjà un message
        const existingMessage = container.querySelector('.no-results-message');
        if (!existingMessage) {
            container.appendChild(noResults);
        }
    } else {
        // Supprimer le message si présent
        const existingMessage = container.querySelector('.no-results-message');
        if (existingMessage) {
            existingMessage.remove();
        }
    }
}

// Mettre à jour le titre de section
function updateSectionTitle(filter) {
    const sectionTitle = document.querySelector('.publications-section .section-title');
    if (!sectionTitle) return;
    
    const titles = {
        'all': 'Toutes les publications',
        'top': 'Top Spécial',
        'event': 'Événements',
        'immobilier': 'Immobilier'
    };
    
    sectionTitle.textContent = titles[filter] || 'Publications';
}

// Formater les nombres
function formatNumber(num) {
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
}

// Gestion du menu
function initMenuEvents() {
    const profileCircle = document.getElementById('profileCircle');
    const menuOverlay = document.getElementById('menuOverlay');
    const logoutBtn = document.getElementById('logoutBtn');
    const addPhotoBtn = document.getElementById('addPhotoBtn');
    
    if (profileCircle) {
        profileCircle.addEventListener('click', openSideMenu, { passive: true });
    }
    
    if (menuOverlay) {
        menuOverlay.addEventListener('click', closeSideMenu, { passive: true });
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout, { passive: true });
    }
    
    if (addPhotoBtn) {
        addPhotoBtn.addEventListener('click', addProfilePhoto, { passive: true });
    }
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && menuOpen) {
            closeSideMenu();
        }
    }, { passive: true });
}

// Ajouter une photo de profil
async function addProfilePhoto() {
    const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
    if (!userId) {
        showStatus('Veuillez vous reconnecter', 'error');
        return;
    }
    
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    
    fileInput.addEventListener('change', async function(event) {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                showStatus('L\'image est trop grande (max 5MB)', 'error');
                return;
            }
            
            showStatus('Téléchargement...', 'info');
            
            const reader = new FileReader();
            reader.onload = async function(e) {
                try {
                    const profileCircle = document.getElementById('profileCircle');
                    if (profileCircle) {
                        profileCircle.innerHTML = `<img src="${e.target.result}" alt="Photo de profil">`;
                    }
                    
                    const profileImage = document.getElementById('profileImage');
                    if (profileImage) {
                        profileImage.innerHTML = '';
                        profileImage.style.backgroundImage = `url(${e.target.result})`;
                        profileImage.style.backgroundSize = 'cover';
                        profileImage.style.backgroundPosition = 'center';
                    }
                    
                    await db.collection('users').doc(userId).update({
                        photoURL: e.target.result,
                        lastUpdate: new Date()
                    });
                    
                    localStorage.setItem('userPhoto_' + userId, e.target.result);
                    
                    showStatus('Photo mise à jour avec succès !', 'success');
                } catch (error) {
                    console.error('Erreur sauvegarde photo:', error);
                    showStatus('Erreur sauvegarde', 'error');
                }
            };
            
            reader.readAsDataURL(file);
        }
    });
    
    document.body.appendChild(fileInput);
    fileInput.click();
    setTimeout(() => document.body.removeChild(fileInput), 1000);
}

// Déconnexion
function logout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Déconnexion...';
        logoutBtn.disabled = true;
    }
    
    setTimeout(() => {
        const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
        
        // Nettoyer tout le cache
        Object.values(CACHE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });
        
        if (userId) {
            localStorage.removeItem('userPhoto_' + userId);
        }
        
        localStorage.removeItem('userPhone');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('welcomeEmailSent');
        
        showStatus('Déconnexion réussie', 'success');
        
        setTimeout(() => {
            navigateTo('ConnexionUser.html');
        }, 800);
    }, 500);
}

// Contacter le support
function contactSupport() {
    const phoneNumber = "0555084758";
    const message = "Bonjour, je souhaite contacter le support FLEX";
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    
    window.open(whatappUrl, '_blank');
    closeSideMenu();
    showStatus('Redirection vers WhatsApp...', 'info');
}

// Affichage des messages
function showStatus(message, type) {
    const existingStatus = document.querySelector('.status-message');
    if (existingStatus) existingStatus.remove();
    
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(-20px);
        background: ${type === 'success' ? 'rgba(46, 139, 87, 0.95)' : 
                    type === 'error' ? 'rgba(220, 53, 69, 0.95)' : 
                    'rgba(255, 107, 53, 0.95)'};
        color: white;
        padding: 14px 24px;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-weight: 600;
        max-width: 300px;
        text-align: center;
        backdrop-filter: blur(10px);
        border: 2px solid rgba(255, 255, 255, 0.2);
        opacity: 0;
        animation: statusSlideIn 0.3s ease forwards;
    `;
    
    document.body.appendChild(statusEl);
    
    const style = document.createElement('style');
    style.textContent = `
        @keyframes statusSlideIn {
            to {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
        }
    `;
    document.head.appendChild(style);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.style.animation = 'statusSlideOut 0.3s ease forwards';
            setTimeout(() => {
                if (statusEl.parentNode) {
                    statusEl.parentNode.removeChild(statusEl);
                }
                if (style.parentNode) {
                    style.parentNode.removeChild(style);
                }
            }, 300);
        }
    }, 2500);
}

// Gestion des likes pour la publication FLEX
function initFlexPublicationLike() {
    const likeBtn = document.getElementById('likeBtn');
    const likesCount = document.getElementById('likesCount');
    
    if (likeBtn) {
        likeBtn.addEventListener('click', function() {
            const heartIcon = this.querySelector('i');
            let currentLikes = parseInt(likesCount.textContent.replace(/[^0-9]/g, '')) || 0;
            
            if (heartIcon.classList.contains('fas')) {
                heartIcon.classList.remove('fas');
                heartIcon.classList.add('far');
                currentLikes--;
                showStatus('Like retiré', 'info');
            } else {
                heartIcon.classList.remove('far');
                heartIcon.classList.add('fas');
                currentLikes++;
                
                heartIcon.style.transform = 'scale(1.3)';
                setTimeout(() => {
                    heartIcon.style.transform = 'scale(1)';
                }, 300);
                
                showStatus('Publication aimée ❤️', 'success');
            }
            
            likesCount.textContent = formatNumber(currentLikes);
            
            this.style.transform = 'scale(0.9)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        });
    }
}

// Initialisation principale ULTRA-RAPIDE
async function initApp() {
    if (isInitialized) return;
    isInitialized = true;
    
    console.log('🚀 Initialisation ULTRA-RAPIDE...');
    
    // ÉTAPE 1: Charger le solde INSTANTANÉMENT
    loadBalanceUltraFast();
    
    // ÉTAPE 2: Charger les publications et bannières INSTANTANÉMENT
    loadPublicationsInstantly();
    loadBannersInstantly();
    
    // ÉTAPE 3: Initialiser les composants UI IMMÉDIATEMENT
    initMenuEvents();
    initBrandsCarousel();
    initFilters();
    initFlexPublicationLike();
    updateSectionTitle('top');
    
    console.log('✅ Interface chargée INSTANTANÉMENT');
    
    // ÉTAPE 4: Effet de chargement ultra-rapide
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.1s ease';
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 10);
}

// Démarrer l'application IMMÉDIATEMENT
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM chargé - Démarrage IMMÉDIAT...');
    
    // Démarrer TOUT DE SUITE sans délai
    setTimeout(() => initApp(), 0); // setTimeout 0 pour priorité
});

// Gestionnaire d'erreurs
window.addEventListener('error', function(e) {
    console.error('Erreur globale:', e.error);
});

// Pause auto-slide
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        clearInterval(slideInterval);
    } else {
        startAutoSlide();
    }
});

// CSS supplémentaire
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    .no-publication-message, .no-results-message {
        text-align: center;
        padding: 40px 20px;
        background: var(--white);
        border-radius: var(--border-radius);
        box-shadow: var(--shadow);
    }
    
    .message-icon {
        width: 80px;
        height: 80px;
        margin: 0 auto 20px;
        background: var(--orange-very-light);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid var(--orange-light);
    }
    
    .message-icon i {
        font-size: 36px;
        color: var(--orange-primary);
    }
    
    .no-publication-message h3,
    .no-results-message h3 {
        color: var(--black);
        font-size: 18px;
        margin-bottom: 10px;
    }
    
    .no-publication-message p,
    .no-results-message p {
        color: var(--gray-dark);
        font-size: 14px;
        margin: 0;
    }
    
    .default-slide {
        background: linear-gradient(135deg, var(--orange-primary), var(--orange-secondary)) !important;
        color: white !important;
    }
    
    .brand-contact {
        font-size: 12px;
        opacity: 0.8;
        margin-top: 8px;
    }
    
    .publication-subcategory {
        background: var(--green-very-light);
        color: var(--green-primary);
        padding: 2px 8px;
        border-radius: 10px;
        font-weight: 700;
        font-size: 9px;
        text-transform: uppercase;
    }
    
    .publication-card {
        transition: transform 0.2s ease, opacity 0.3s ease !important;
    }
    
    .carousel-slide {
        transition: transform 0.4s ease !important;
    }
    
    @keyframes statusSlideOut {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
    }
    
    /* Styles pour les bannières "Juste photo" */
    .carousel-slide.banniere-image.juste-photo {
        background-size: cover !important;
        background-position: center !important;
        background-repeat: no-repeat !important;
    }
    
    .carousel-slide.banniere-image.juste-photo .brand-logo,
    .carousel-slide.banniere-image.juste-photo .brand-content {
        display: none !important;
    }
`;
document.head.appendChild(additionalStyles);