// =============================================
// SOLUTION AU BLOCAGE NETLIFY
// =============================================

// 1. Réinitialiser l'état de navigation
if (window.performance && window.performance.navigation.type === 2) {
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

// Variables globales pour la page tickets
let currentUserData = null;
let isInitialized = false;
let currentSlide = 0;
let slideInterval;
let publicationsData = [];
let loadingTimeout = null;
let menuOpen = false;
let isNavigating = false; // Variable manquante ajoutée

// Configuration du cache
const CACHE_KEYS = {
    BALANCE: 'userBalance',
    USER_ID: 'currentUserId',
    PUBLICATIONS: 'cachedEventPublications',
    PUB_CACHE_TIME: 'eventPublicationsCacheTime'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// =============================================
// GESTION UTILISATEUR (EXACTEMENT COMME PUBLICITE.JS)
// =============================================

async function loadUserData() {
    try {
        const userId = localStorage.getItem('currentUserId');
        
        if (!userId) {
            console.log('👤 Aucun utilisateur connecté');
            updateMenuForGuest();
            return;
        }
        
        // Charger depuis Firestore
        const userDoc = await db.collection('users').doc(userId).get();
        
        if (userDoc.exists) {
            currentUserData = userDoc.data();
            
            // Assurer que les champs existent (comme dans publicite.js)
            if (!currentUserData.username) {
                currentUserData.username = currentUserData.fullName || 
                                         currentUserData.displayName || 
                                         'Utilisateur';
            }
            
            if (!currentUserData.phone1) {
                currentUserData.phone1 = currentUserData.phone || '';
            }
            
            console.log('✅ Utilisateur chargé:', {
                nom: currentUserData.username,
                tel: currentUserData.phone1
            });
            
            // Mettre à jour le menu EXACTEMENT comme dans publicite.js
            updateUserProfile(currentUserData);
            
        } else {
            console.log('❌ Utilisateur non trouvé dans Firestore');
            updateMenuForGuest();
        }
        
    } catch (error) {
        console.error('Erreur chargement utilisateur:', error);
        updateMenuForGuest();
    }
}

// Mettre à jour le profil utilisateur (copié de publicite.js)
function updateUserProfile(userData) {
    // Mettre à jour le cercle de profil (si existant)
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

// Menu pour invité (non connecté)
function updateMenuForGuest() {
    const userNameElement = document.getElementById('userName');
    const userPhoneElement = document.getElementById('userPhone');
    const profileImage = document.getElementById('profileImage');
    
    if (userNameElement) {
        userNameElement.textContent = 'Connectez-vous';
    }
    
    if (userPhoneElement) {
        userPhoneElement.textContent = '';
    }
    
    if (profileImage) {
        profileImage.style.backgroundImage = '';
        profileImage.innerHTML = '<i class="fas fa-user"></i>';
    }
}

// =============================================
// NAVIGATION
// =============================================

function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    showLoadingOverlay();
    
    setTimeout(() => {
        window.location.href = page;
    }, 300);
}

// =============================================
// LOADING OVERLAY
// =============================================

function showLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = 'flex';
        setTimeout(() => {
            overlay.style.opacity = '1';
        }, 10);
    }
}

function hideLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 300);
    }
}

// =============================================
// PUBLICATIONS ÉVÉNEMENTS
// =============================================

function loadEventPublicationsInstantly() {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    console.log('🎫 Chargement INSTANTANÉ des événements...');
    
    displayCachedEventPublications();
    loadFreshEventPublicationsInBackground();
}

function displayCachedEventPublications() {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    try {
        const cachedData = localStorage.getItem(CACHE_KEYS.PUBLICATIONS);
        const cacheTime = localStorage.getItem(CACHE_KEYS.PUB_CACHE_TIME);
        
        if (!cachedData || !cacheTime) {
            showPublicationsSkeleton();
            return;
        }
        
        const cacheAge = Date.now() - parseInt(cacheTime);
        if (cacheAge > CACHE_DURATION) {
            showPublicationsSkeleton();
            return;
        }
        
        publicationsData = JSON.parse(cachedData);
        updateEventPublicationsDisplay(true);
        
        console.log(`🎫 ${publicationsData.length} événements chargés depuis cache`);
        
    } catch (error) {
        console.error('❌ Erreur cache événements:', error);
        showPublicationsSkeleton();
    }
}

async function loadFreshEventPublicationsInBackground() {
    try {
        console.log('🔄 Chargement frais des événements en arrière-plan...');
        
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
        
        // FILTRER SEULEMENT LES ÉVÉNEMENTS (category = 'evenement')
        publicationsData = allData.filter(item => {
            const isEvent = item.category === 'evenement';
            const isPublished = item.status === 'published';
            const isActive = item.active !== false;
            return isEvent && isPublished && isActive;
        });
        
        // Trier par date (les plus récents d'abord)
        publicationsData.sort((a, b) => {
            const dateA = convertFirebaseDate(a.publishedAt || a.createdAt || a.updatedAt);
            const dateB = convertFirebaseDate(b.publishedAt || b.createdAt || b.updatedAt);
            return dateB - dateA;
        });
        
        // Sauvegarder dans le cache
        localStorage.setItem(CACHE_KEYS.PUBLICATIONS, JSON.stringify(publicationsData));
        localStorage.setItem(CACHE_KEYS.PUB_CACHE_TIME, Date.now().toString());
        
        // Mettre à jour l'affichage
        updateEventPublicationsDisplay(false);
        
        console.log(`✅ ${publicationsData.length} événements fraîches chargés`);
        
    } catch (error) {
        console.error('❌ Erreur chargement événements:', error);
    }
}

function showPublicationsSkeleton() {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    container.innerHTML = `
        <div class="skeleton-card">
            <div class="skeleton-image"></div>
            <div class="skeleton-header">
                <div class="skeleton-avatar"></div>
                <div class="skeleton-info">
                    <div class="skeleton-line short"></div>
                    <div class="skeleton-line shorter"></div>
                </div>
            </div>
            <div class="skeleton-content">
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line half"></div>
            </div>
        </div>
        
        <div class="skeleton-card">
            <div class="skeleton-image"></div>
            <div class="skeleton-header">
                <div class="skeleton-avatar"></div>
                <div class="skeleton-info">
                    <div class="skeleton-line short"></div>
                    <div class="skeleton-line shorter"></div>
                </div>
            </div>
            <div class="skeleton-content">
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line half"></div>
            </div>
        </div>
    `;
}

// =============================================
// FONCTION CRÉATION CARTE ÉVÉNEMENT
// =============================================

function createEventCard(publication, index) {
    const card = document.createElement('div');
    card.className = 'event-card';
    card.dataset.id = publication.id;
    card.style.animationDelay = `${index * 0.1}s`;
    
    // Préparer les données
    const category = getCategoryLabel(publication.category || publication.sousCategory || 'evenement');
    const eventImage = publication.image || publication.banniereUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
    const pubDate = publication.publishedAt ? convertFirebaseDate(publication.publishedAt) : new Date();
    const timeAgo = getTimeAgo(pubDate);
    
    // Formater les détails
    const formattedDate = formatEventDetailsDate(publication.date || publication.ticketInfo?.date);
    const formattedTime = formatEventTime(publication.heure || publication.ticketInfo?.heure || publication.date);
    const formattedPrice = formatEventPrice(publication.prix || publication.ticketInfo?.prix);
    const formattedLocation = publication.lieu || publication.ticketInfo?.lieu || 'Lieu non spécifié';
    const formattedVille = publication.ville || '';
    
    // Créer la carte HTML avec votre style
    card.innerHTML = `
        <div class="event-image-container">
            <!-- Fond flou -->
            <div class="event-image-bg" style="background-image: url('${eventImage}')"></div>
            
            <!-- Image principale centrée -->
            <div class="event-image-content">
                <img src="${eventImage}" alt="${publication.title || 'Événement'}" class="event-image-main" 
                     onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';">
            </div>
            
            <!-- Badge catégorie -->
            <div class="category-badge">
                ${category}
            </div>
        </div>
        
        <div class="event-card-content">
            <!-- Titre -->
            <h3 class="event-title">
                ${publication.title || 'ÉVÉNEMENT SANS TITRE'}
            </h3>
            
            <!-- Informations - VOTRE STYLE avec toutes les infos -->
            <div class="event-info">
                <!-- Date -->
                <div class="info-row">
                    <i class="fas fa-calendar-alt"></i>
                    <span>${formattedDate}</span>
                </div>
                
                <!-- Heure -->
                <div class="info-row">
                    <i class="fas fa-clock"></i>
                    <span>${formattedTime}</span>
                </div>
                
                <!-- Prix -->
                <div class="info-row">
                    <i class="fas fa-ticket-alt"></i>
                    <span>${formattedPrice}</span>
                </div>
                
                <!-- Lieu -->
                <div class="info-row">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${formattedLocation}</span>
                </div>
                
                <!-- Ville -->
                ${formattedVille ? `
                <div class="info-row">
                    <i class="fas fa-city"></i>
                    <span>${formattedVille}</span>
                </div>
                ` : ''}
            </div>
            
            <!-- Description avec "En savoir plus" -->
            <div class="event-description">
                <div class="description-text" id="desc-${publication.id}">
                    ${publication.description || 'Aucune description disponible pour cet événement.'}
                </div>
                ${publication.description && publication.description.length > 100 ? `
                <button class="see-more-btn" data-event="${publication.id}">
                    <span>En savoir plus</span>
                    <i class="fas fa-chevron-down"></i>
                </button>
                ` : ''}
            </div>
            
            <!-- Éditeur et date de publication -->
            <div class="event-publisher">
                <div class="publisher-info">
                    <div class="publisher-logo">F</div>
                    <div class="publisher-name">
                        <span>FLEX</span>
                        <i class="fas fa-check-circle"></i>
                    </div>
                </div>
                <div class="post-date">
                    <i class="far fa-clock"></i>
                    <span>${timeAgo}</span>
                </div>
            </div>
            
            <!-- Bouton Acheter -->
            <button class="buy-ticket-btn" data-event="${publication.id}">
                <i class="fas fa-shopping-cart"></i>
                Acheter tickets
            </button>
        </div>
        
        <!-- Modal pour description complète - SIMPLE SANS TITRE ORANGE -->
        <div class="description-modal" id="modal-${publication.id}">
            <div class="description-modal-overlay"></div>
            <div class="description-modal-content">
                <div class="description-modal-header">
                    <button class="close-modal-btn" data-modal="modal-${publication.id}">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="description-modal-body">
                    <div class="modal-description-text">
                        ${publication.description || 'Aucune description disponible.'}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Gestion du clic sur "En savoir plus"
    const seeMoreBtn = card.querySelector('.see-more-btn');
    if (seeMoreBtn) {
        seeMoreBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const eventId = this.dataset.event;
            openDescriptionModal(eventId);
        });
    }
    
    // Gestion du clic sur la carte - REDIRECTION VERS TICKET-ACHAT.HTML
    card.addEventListener('click', function(e) {
        if (e.target.closest('.buy-ticket-btn') || 
            e.target.closest('.see-more-btn') || 
            e.target.closest('.close-modal-btn') ||
            e.target.closest('.event-image-main')) {
            return;
        }
        
        const eventId = this.dataset.id;
        
        console.log('🖱️ Clic sur événement pour achat:', {
            id: eventId,
            title: publication.title
        });
        
        // Stocker les données pour la page d'achat
        sessionStorage.setItem('currentEventId', eventId);
        sessionStorage.setItem('eventFullData', JSON.stringify(publication));
        sessionStorage.setItem('buyingTicket', 'true');
        
        // Rediriger vers la page d'achat
        setTimeout(() => {
            console.log('➡️ Redirection vers ticket-achat.html');
            navigateTo('ticket-achat.html');
        }, 200);
    });
    
    // Bouton acheter un ticket - Rediriger vers ticket-achat.html
    const buyBtn = card.querySelector('.buy-ticket-btn');
    buyBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        handleBuyTicket(publication.id, publication);
    });
    
    // Gestion de la fermeture du modal
    const closeModalBtn = card.querySelector('.close-modal-btn');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const modalId = this.dataset.modal;
            closeDescriptionModal(modalId);
        });
    }
    
    // Gestion du clic sur l'image pour l'agrandir
    const eventImageMain = card.querySelector('.event-image-main');
    if (eventImageMain) {
        eventImageMain.addEventListener('click', function(e) {
            e.stopPropagation();
            openImageModal(eventImage);
        });
    }
    
    return card;
}

// =============================================
// FONCTIONS MODAL DESCRIPTION
// =============================================

function openDescriptionModal(eventId) {
    const modal = document.getElementById(`modal-${eventId}`);
    if (modal) {
        modal.classList.add('active');
        
        // Fermer avec Escape
        const closeOnEscape = (e) => {
            if (e.key === 'Escape') {
                closeDescriptionModal(`modal-${eventId}`);
            }
        };
        document.addEventListener('keydown', closeOnEscape);
        
        // Sauvegarder la fonction pour la nettoyer plus tard
        modal._closeOnEscape = closeOnEscape;
        
        // Fermer en cliquant sur l'overlay
        const overlay = modal.querySelector('.description-modal-overlay');
        if (overlay) {
            overlay.addEventListener('click', function() {
                closeDescriptionModal(`modal-${eventId}`);
            });
        }
    }
}

function closeDescriptionModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        // Supprimer l'écouteur d'événement
        if (modal._closeOnEscape) {
            document.removeEventListener('keydown', modal._closeOnEscape);
        }
        
        modal.classList.remove('active');
    }
}

// =============================================
// MODAL D'IMAGE
// =============================================

function openImageModal(imageUrl) {
    // Créer le modal d'image
    const modal = document.createElement('div');
    modal.className = 'image-modal-overlay';
    modal.innerHTML = `
        <div class="image-modal-content">
            <button class="image-modal-close">
                <i class="fas fa-times"></i>
            </button>
            <img src="${imageUrl}" alt="Image de l'événement" class="modal-image">
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Animation d'entrée
    setTimeout(() => {
        modal.classList.add('active');
    }, 10);
    
    // Gestion de la fermeture
    const closeBtn = modal.querySelector('.image-modal-close');
    closeBtn.addEventListener('click', () => closeImageModal(modal));
    
    // Fermer en cliquant à l'extérieur
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeImageModal(modal);
        }
    });
    
    // Fermer avec Escape
    const escapeHandler = (e) => {
        if (e.key === 'Escape') {
            closeImageModal(modal);
        }
    };
    document.addEventListener('keydown', escapeHandler);
    
    // Sauvegarder le handler pour le nettoyer plus tard
    modal._escapeHandler = escapeHandler;
}

function closeImageModal(modal) {
    if (!modal) return;
    
    modal.classList.remove('active');
    
    // Supprimer l'écouteur d'événement Escape
    if (modal._escapeHandler) {
        document.removeEventListener('keydown', modal._escapeHandler);
    }
    
    setTimeout(() => {
        if (modal.parentElement) {
            modal.parentElement.removeChild(modal);
        }
    }, 300);
}

// =============================================
// GESTION ACHAT TICKET
// =============================================

function handleBuyTicket(eventId, eventData) {
    console.log('🛒 Achat ticket pour événement:', eventId);
    
    // Stocker les données de l'événement pour le processus d'achat
    sessionStorage.setItem('currentEventId', eventId);
    sessionStorage.setItem('eventFullData', JSON.stringify(eventData));
    sessionStorage.setItem('buyingTicket', 'true');
    
    // Afficher message d'information
    showStatus(`Achat de ticket pour "${eventData.title}"`, 'info');
    
    // Rediriger vers la page d'achat
    setTimeout(() => {
        navigateTo('ticket-achat.html');
    }, 500);
}

// =============================================
// FONCTIONS UTILITAIRES
// =============================================

function convertFirebaseDate(firebaseDate) {
    if (!firebaseDate) return new Date();
    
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
    } else if (diffDays < 30) {
        const weeks = Math.floor(diffDays / 7);
        return `Il y a ${weeks} sem`;
    } else if (diffDays < 365) {
        const months = Math.floor(diffDays / 30);
        return `Il y a ${months} mois`;
    } else {
        return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    }
}

function formatEventDetailsDate(dateString) {
    if (!dateString) return 'Date non spécifiée';
    
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    } catch (error) {
        console.log('❌ Erreur format date:', error);
        return dateString;
    }
}

function formatEventTime(timeOrDateString) {
    if (!timeOrDateString) return 'Heure non spécifiée';
    
    // Si c'est déjà une heure (format HH:MM)
    if (typeof timeOrDateString === 'string' && timeOrDateString.includes(':')) {
        const timeParts = timeOrDateString.split(':');
        if (timeParts.length >= 2) {
            const hours = timeParts[0].padStart(2, '0');
            const minutes = timeParts[1].padStart(2, '0');
            return `${hours}:${minutes}`;
        }
    }
    
    // Si c'est une date, extraire l'heure
    try {
        const date = new Date(timeOrDateString);
        if (!isNaN(date.getTime())) {
            return date.toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    } catch (error) {
        console.log('❌ Erreur format heure:', error);
    }
    
    return 'Heure non spécifiée';
}

function formatEventPrice(prix) {
    if (!prix && prix !== 0) return 'Prix non spécifié';
    if (prix === 0) return 'Gratuit';
    
    const prixNum = typeof prix === 'string' ? parseInt(prix) : prix;
    return `${prixNum.toLocaleString('fr-FR')} FCFA`;
}

function getCategoryLabel(category) {
    const labels = {
        'evenement': 'Événement',
        'concert': 'Concert',
        'festival': 'Festival',
        'spectacle': 'Spectacle',
        'sport': 'Sport',
        'conference': 'Conférence',
        'exposition': 'Exposition',
        'theatre': 'Théâtre',
        'cinema': 'Cinéma'
    };
    return labels[category] || 'Événement';
}

// =============================================
// MISE À JOUR AFFICHAGE ÉVÉNEMENTS
// =============================================

function updateEventPublicationsDisplay(fromCache = true) {
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (publicationsData.length === 0) {
        container.innerHTML = `
            <div class="no-publication-message">
                <div class="message-icon">
                    <i class="fas fa-calendar-times"></i>
                </div>
                <h3>Aucun événement disponible</h3>
                <p>Revenez plus tard pour découvrir nos événements à venir.</p>
            </div>
        `;
        return;
    }
    
    if (!fromCache) {
        container.style.opacity = '0';
        container.style.transform = 'translateY(20px)';
        container.style.transition = 'all 0.3s ease';
    }
    
    publicationsData.forEach((publication, index) => {
        const eventCard = createEventCard(publication, index);
        
        if (!fromCache) {
            eventCard.style.opacity = '0';
            eventCard.style.transform = 'translateY(10px)';
            eventCard.style.transition = `all 0.3s ease ${index * 0.05}s`;
            
            setTimeout(() => {
                eventCard.style.opacity = '1';
                eventCard.style.transform = 'translateY(0)';
            }, 50);
        }
        
        container.appendChild(eventCard);
    });
    
    if (!fromCache) {
        setTimeout(() => {
            container.style.opacity = '1';
            container.style.transform = 'translateY(0)';
        }, 100);
    }
}

// =============================================
// GESTION DES FILTRES ET RECHERCHE
// =============================================

function filterEvents(category) {
    console.log('Filtrer par catégorie:', category);
    
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    const allCards = container.querySelectorAll('.event-card');
    
    if (category === 'toutes') {
        // Afficher toutes les cartes
        allCards.forEach(card => {
            card.style.display = 'block';
            card.style.animation = 'fadeInUp 0.5s ease-out';
        });
    } else {
        // Filtrer par catégorie
        allCards.forEach(card => {
            const categoryBadge = card.querySelector('.category-badge');
            if (categoryBadge) {
                const cardCategory = categoryBadge.textContent.toLowerCase();
                if (cardCategory.includes(category.toLowerCase())) {
                    card.style.display = 'block';
                    card.style.animation = 'fadeInUp 0.5s ease-out';
                } else {
                    card.style.display = 'none';
                }
            }
        });
    }
}

function filterBySearch(searchTerm) {
    console.log('Rechercher:', searchTerm);
    
    const container = document.getElementById('publicationsContainer');
    if (!container) return;
    
    const allCards = container.querySelectorAll('.event-card');
    
    if (!searchTerm) {
        // Afficher toutes les cartes si recherche vide
        allCards.forEach(card => {
            card.style.display = 'block';
            card.style.animation = 'fadeInUp 0.5s ease-out';
        });
        return;
    }
    
    // Filtrer par terme de recherche
    allCards.forEach(card => {
        const title = card.querySelector('.event-title')?.textContent.toLowerCase() || '';
        const description = card.querySelector('.description-text')?.textContent.toLowerCase() || '';
        const category = card.querySelector('.category-badge')?.textContent.toLowerCase() || '';
        
        if (title.includes(searchTerm) || 
            description.includes(searchTerm) || 
            category.includes(searchTerm)) {
            card.style.display = 'block';
            card.style.animation = 'fadeInUp 0.5s ease-out';
        } else {
            card.style.display = 'none';
        }
    });
}

// =============================================
// MENU LATÉRAL
// =============================================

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

function addProfilePhoto() {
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
        if (!file) return;
        
        if (file.size > 5 * 1024 * 1024) {
            showStatus('Image trop grande (max 5MB)', 'error');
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
    });
    
    document.body.appendChild(fileInput);
    fileInput.click();
    setTimeout(() => document.body.removeChild(fileInput), 1000);
}

function logout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Déconnexion...';
        logoutBtn.disabled = true;
    }
    
    setTimeout(() => {
        const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
        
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

function contactSupport() {
    const phoneNumber = "0555084758";
    const message = "Bonjour, je souhaite contacter le support FLEX pour les tickets";
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
    closeSideMenu();
    showStatus('Redirection vers WhatsApp...', 'info');
}

// =============================================
// MESSAGES DE STATUT
// =============================================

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
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.style.animation = 'statusSlideOut 0.3s ease forwards';
            setTimeout(() => {
                if (statusEl.parentNode) {
                    statusEl.parentNode.removeChild(statusEl);
                }
            }, 300);
        }
    }, 2500);
}

// =============================================
// INITIALISATION
// =============================================

async function initApp() {
    if (isInitialized) return;
    isInitialized = true;
    
    console.log('🚀 Initialisation page Tickets...');
    
    showLoadingOverlay();
    
    try {
        // 1. Initialiser le menu
        initMenuEvents();
        
        // 2. Charger les données utilisateur (NOM et NUMÉRO) - AJOUT CRITIQUE
        await loadUserData(); // ← Cette ligne est le plus important !
        
        // 3. Charger les événements
        loadEventPublicationsInstantly();
        
        // 4. Initialiser les filtres et recherche
        initFiltersAndSearch();
        
        console.log('✅ Page Tickets initialisée avec données utilisateur');
        
        // Masquer le loading après 1.5 secondes
        setTimeout(hideLoadingOverlay, 1500);
        
    } catch (error) {
        console.error('❌ Erreur initialisation:', error);
        hideLoadingOverlay();
    }
}

function initFiltersAndSearch() {
    // Gestion des filtres
    document.querySelectorAll('.filter').forEach(filter => {
        filter.addEventListener('click', function() {
            document.querySelectorAll('.filter').forEach(f => f.classList.remove('active'));
            this.classList.add('active');
            
            const category = this.textContent.toLowerCase();
            filterEvents(category === 'toutes' ? 'toutes' : category);
        });
    });
    
    // Gestion de la recherche
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            filterBySearch(searchTerm);
        });
    }
}

// =============================================
// DÉMARRAGE DE L'APPLICATION
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM chargé - Démarrage page Tickets...');
    
    // Démarrer un timer de sécurité
    loadingTimeout = setTimeout(() => {
        console.log('⏱️ Timer de sécurité - Arrêt forcé');
        hideLoadingOverlay();
    }, 5000);
    
    setTimeout(() => initApp(), 100);
});

// Gestionnaire d'erreurs
window.addEventListener('error', function(e) {
    console.error('Erreur globale:', e.error);
});

// Gestion de la fermeture de page
window.addEventListener('beforeunload', function() {
    if (loadingTimeout) {
        clearTimeout(loadingTimeout);
    }
});

// Gestion de la visibilité
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') {
        // Redémarrer les animations si nécessaire
        const motoIcon = document.querySelector('.loading-moto');
        if (motoIcon && document.getElementById('loadingOverlay').style.display !== 'none') {
            motoIcon.style.animation = 'motoSpin 1s linear infinite';
        }
    }
});

// Exposer les fonctions globales nécessaires
window.navigateTo = navigateTo;
window.openSideMenu = openSideMenu;
window.contactSupport = contactSupport;

// =============================================
// AJOUT DES STYLES CSS POUR CORRIGER LE SCROLL
// =============================================

const modalScrollStyles = document.createElement('style');
modalScrollStyles.textContent = `
    /* Correction du scroll dans les modals - SIMPLE */
    .description-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0);
        display: none;
        justify-content: center;
        align-items: center;
        z-index: 3000;
        transition: background 0.3s ease;
    }
    
    .description-modal.active {
        display: flex;
        background: rgba(0, 0, 0, 0.8);
    }
    
    .description-modal-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
    }
    
    .description-modal-content {
        position: relative;
        background: white;
        border-radius: 16px;
        max-width: 90%;
        width: 500px;
        max-height: 80vh;
        overflow: hidden;
        z-index: 10;
        animation: modalSlideIn 0.3s ease;
    }
    
    .description-modal-header {
        padding: 16px;
        display: flex;
        justify-content: flex-end;
        align-items: center;
        position: sticky;
        top: 0;
        z-index: 5;
        background: white;
        border-bottom: 1px solid #eee;
    }
    
    .close-modal-btn {
        background: #FF6B35;
        border: none;
        color: white;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 18px;
    }
    
    .close-modal-btn:hover {
        background: #FF8E53;
        transform: rotate(90deg);
    }
    
    .description-modal-body {
        padding: 20px;
        overflow-y: auto;
        max-height: calc(80vh - 70px);
    }
    
    .modal-description-text {
        line-height: 1.6;
        color: #333;
        white-space: pre-line;
        font-size: 15px;
    }
    
    /* Image modal styles */
    .image-modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 3000;
        transition: background 0.3s ease;
    }
    
    .image-modal-overlay.active {
        background: rgba(0, 0, 0, 0.9);
    }
    
    .image-modal-content {
        position: relative;
        max-width: 90%;
        max-height: 90vh;
        animation: modalSlideIn 0.3s ease;
    }
    
    .image-modal-close {
        position: absolute;
        top: -40px;
        right: 0;
        background: #FF6B35;
        color: white;
        border: 2px solid rgba(255, 255, 255, 0.3);
        width: 36px;
        height: 36px;
        border-radius: 50%;
        font-size: 18px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
    }
    
    .image-modal-close:hover {
        background: #FF8E53;
        transform: rotate(90deg);
    }
    
    .modal-image {
        max-width: 100%;
        max-height: 90vh;
        object-fit: contain;
        border-radius: 8px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    }
    
    @keyframes modalSlideIn {
        from {
            opacity: 0;
            transform: translateY(20px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    /* Scrollbar styling */
    .description-modal-body::-webkit-scrollbar {
        width: 6px;
    }
    
    .description-modal-body::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 3px;
    }
    
    .description-modal-body::-webkit-scrollbar-thumb {
        background: #FF6B35;
        border-radius: 3px;
    }
    
    .description-modal-body::-webkit-scrollbar-thumb:hover {
        background: #FF8E53;
    }
    
    @media (max-width: 480px) {
        .description-modal-content {
            max-width: 95%;
            border-radius: 12px;
        }
        
        .description-modal-header {
            padding: 12px;
        }
        
        .description-modal-body {
            padding: 16px;
            max-height: calc(80vh - 60px);
        }
        
        .modal-description-text {
            font-size: 14px;
        }
        
        .close-modal-btn {
            width: 32px;
            height: 32px;
            font-size: 16px;
        }
    }
`;

document.head.appendChild(modalScrollStyles);

// CSS supplémentaire pour les animations
const animationStyles = document.createElement('style');
animationStyles.textContent = `
    @keyframes statusSlideIn {
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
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
    
    @keyframes motoSpin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(animationStyles);

// =============================================
// CORRECTION FLUIDITÉ POUR LE MODAL D'IMAGE
// =============================================

const imageModalFluidStyles = document.createElement('style');
imageModalFluidStyles.textContent = `
    /* CORRECTION FLUIDITÉ MODAL IMAGE */
    
    .image-modal-overlay {
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.3s ease, visibility 0.3s ease;
    }
    
    .image-modal-overlay.active {
        opacity: 1;
        visibility: visible;
    }
    
    .image-modal-content {
        opacity: 0;
        transform: translateY(20px) scale(0.9);
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    
    .image-modal-overlay.active .image-modal-content {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
    
    .modal-image {
        transition: transform 0.3s ease;
    }
    
    .image-modal-close {
        transition: all 0.3s ease;
    }
    
    .image-modal-close:hover {
        transform: rotate(90deg);
    }
`;

// Ajouter au document
document.head.appendChild(imageModalFluidStyles);

// =============================================
// CORRECTION POUR LE MODAL DESCRIPTION
// =============================================

const descModalFluidStyles = document.createElement('style');
descModalFluidStyles.textContent = `
    /* CORRECTION FLUIDITÉ MODAL DESCRIPTION */
    
    .description-modal {
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.3s ease, visibility 0.3s ease;
    }
    
    .description-modal.active {
        opacity: 1;
        visibility: visible;
    }
    
    .description-modal-content {
        opacity: 0;
        transform: translateY(20px) scale(0.9);
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    
    .description-modal.active .description-modal-content {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
    
    .close-modal-btn {
        transition: all 0.3s ease;
    }
    
    .close-modal-btn:hover {
        transform: rotate(90deg);
    }
`;

// Ajouter au document
document.head.appendChild(descModalFluidStyles);